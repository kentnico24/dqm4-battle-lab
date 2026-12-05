
(function(root){
function solve(D,query,config={}){
 const start=Date.now(),limit=config.ms||30000,cap=config.operations||120000000;let ops=0,stopped=false,changed=false;
 const M=new Map(D.monsters.map(x=>[x.id,x])),S=new Map(D.skills.map(x=>[x.id,x])),goal=query.skills;
 if(goal.length!==3||new Set(goal).size!==3||!M.has(query.target)||goal.some(x=>!S.has(x)))throw Error("異なる3スキルを選択してください");
 const wanted=new Set(goal);let more=true;while(more){more=false;for(const e of D.evo)if(wanted.has(e.c))for(const p of e.p)if(!wanted.has(p)){wanted.add(p);more=true}}
 if(wanted.size>27)return{error:"必要な進化スキルが多すぎます。条件を変えて検索してください。"};
 const keys=[...wanted],bits=new Map(keys.map((x,i)=>[x,1<<i])),bit=x=>bits.get(x)||0,mask=arr=>arr.reduce((m,x)=>m|bit(x),0),goalMask=mask(goal),decode=m=>keys.filter(x=>m&bit(x)),count=x=>{let n=0;while(x){x&=x-1;n++}return n};
 const evol=D.evo.filter(x=>wanted.has(x.c)&&x.p.every(p=>wanted.has(p))).map(x=>({c:bit(x.c),p:mask(x.p),source:x.p,id:x.c}));
 const subsetCache=new Map();function subsets(v){if(subsetCache.has(v))return subsetCache.get(v);const a=[];for(let x=v;x;x=(x-1)&v)if(count(x)===Math.min(3,count(v)))a.push(x);if(!v)a.push(0);if(subsetCache.size<20000)subsetCache.set(v,a);return a}
 const maps=new Map(D.monsters.map(m=>[m.id,new Map()]));const selectMap=new Map(D.selectors.map(x=>[x.id,x]));
 const members=new Map();for(const s of D.selectors)members.set(s.id,D.monsters.filter(m=>m.family===s.family&&(s.rank===10||m.rank===s.rank)).map(m=>m.id));
 const matches=(sel,id)=>sel===id||(members.get(sel)||[]).includes(id);
 const base= query.source==="all"?D.monsters:D.monsters.filter(m=>m.places.length||(query.source==="owned"&&m.id===query.target));
 const baseIds=new Set(base.map(m=>m.id));
 function add(dest,plan){const old=dest.get(plan.mask);if(old&&old.cost<=plan.cost)return false;for(const [k,p] of dest)if((k&plan.mask)===plan.mask&&p.cost<=plan.cost)return false;for(const [k,p] of dest)if((k&plan.mask)===k&&p.cost>=plan.cost)dest.delete(k);dest.set(plan.mask,plan);changed=true;return true}
 for(const m of base){const initial=[m.skill];if(m.places.length&&m.extra)initial.push(m.extra);for(const k of subsets(mask(initial)))add(maps.get(m.id),{id:m.id,mask:k,cost:0,kind:"source",actual:initial,where:m.places[0]||"",owned:!m.places.length})}
 const pairs=D.recipes.filter(r=>r.p.length===2&&!r.plus),quads=D.recipes.filter(r=>r.p.length===4&&!r.plus);
 const quadPairs=new Map();for(const r of quads)for(let j=0;j<4;j+=2){const p=r.p.slice(j,j+2),k=p.join(",");if(!quadPairs.has(k))quadPairs.set(k,{p,recipes:pairs.filter(x=>(matches(x.p[0],p[0])&&matches(x.p[1],p[1]))||(matches(x.p[1],p[0])&&matches(x.p[0],p[1])))})}
 let rounds=0,complete=false;const pairMemo=new Map();const active=()=>{if(++ops>cap||((ops&1023)===0&&Date.now()-start>limit))stopped=true;return !stopped};
 function combine(left,right,c,dest,kind="pair",memo=new Map()){
  const innate=bit(M.get(c)?.skill);
  for(const a of left.values())for(const b of right.values()){
   if(!active())return;
   const cost=a.cost+b.cost+1,goalCost=maps.get(query.target).get(goalMask)?.cost??Infinity;if(cost>goalCost)continue;
   const union=a.mask|b.mask;if((memo.get(union)??Infinity)<=cost)continue;memo.set(union,cost);let pool=union|innate;
   for(const e of evol)if((union&e.p)===e.p)pool|=e.c;
   for(const k of subsets(pool)){if(!active())return;const old=dest.get(k);if(old&&old.cost<=cost)continue;const evolved=evol.filter(e=>(k&e.c)&&!(union&e.c)&&!(innate&e.c)&&(union&e.p)===e.p).filter((e,i,arr)=>arr.findIndex(z=>z.c===e.c)===i).map(e=>({id:e.id,from:e.source}));
    add(dest,{id:c,mask:k,cost,kind,a,b,evolved});
   }
  }
 }
 for(rounds=1;rounds<=18&&!stopped;rounds++){
  changed=false;const groups=new Map();function get(sel){if(maps.has(sel))return maps.get(sel);if(!groups.has(sel)){const z=new Map();for(const id of members.get(sel)||[])for(const p of maps.get(id).values()){const old=z.get(p.mask);if(!old||p.cost<old.cost)z.set(p.mask,p)}groups.set(sel,z)}return groups.get(sel)}
  for(const r of pairs){if(stopped)break;const k=r.id??r.c+":"+r.p.join(",");if(!pairMemo.has(k))pairMemo.set(k,new Map());combine(new Map(get(r.p[0])),new Map(get(r.p[1])),r.c,maps.get(r.c),"pair",pairMemo.get(k))}
  if(stopped)break;
  const intermediates=new Map();
  for(const [k,q] of quadPairs){if(stopped)break;const z=new Map();for(const r of q.recipes){if(stopped)break;const temporary=new Map();const before=changed;combine(new Map(maps.get(q.p[0])||[]),new Map(maps.get(q.p[1])||[]),r.c,temporary);changed=before;for(const [m,p] of temporary){const old=z.get(m);if(!old||p.cost<old.cost)z.set(m,p)}}if(!q.recipes.length){const before=changed;combine(new Map(maps.get(q.p[0])||[]),new Map(maps.get(q.p[1])||[]),null,z,'intermediate');changed=before}intermediates.set(k,z)}
  for(const r of quads){if(stopped)break;combine(intermediates.get(r.p.slice(0,2).join(","))||new Map(),intermediates.get(r.p.slice(2).join(","))||new Map(),r.c,maps.get(r.c),"quad")}
  const answer=maps.get(query.target).get(goalMask);if(answer&&answer.cost<=1){complete=true;break}if(!changed){complete=true;break}
 }
 const answer=maps.get(query.target).get(goalMask);
 function serialize(p){return{id:p.id,skills:decode(p.mask),cost:p.cost,kind:p.kind,actual:p.actual,where:p.where,owned:p.owned,evolved:p.evolved,a:p.a?serialize(p.a):null,b:p.b?serialize(p.b):null}}
 const scrollAlternative=goal.filter(x=>x!==M.get(query.target).skill).every(x=>S.get(x).scroll)?goal.filter(x=>x!==M.get(query.target).skill).map(x=>S.get(x).scroll):null;
 return{plan:answer?serialize(answer):null,complete,stopped:!complete,rounds,ops,baseCount:baseIds.size,closure:wanted.size,scrollAlternative,partial:[...maps.get(query.target).values()].sort((a,b)=>count(b.mask&goalMask)-count(a.mask&goalMask)||a.cost-b.cost).slice(0,1).map(serialize),missing:goal.filter(x=>!D.monsters.some(m=>m.skill===x||m.extra===x)&&!D.evo.some(e=>e.c===x))}
}
root.DQM4Route={solve};
})(typeof self!=="undefined"?self:globalThis);