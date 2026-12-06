(function(root){
const familyNames=["","スライム","ドラゴン","自然","魔獣","物質","悪魔","ゾンビ","？？？"];
const flags=[[],[1,0,0,0,1,1],[1,1,1,0,0,0],[0,0,0,1,1,1],[0,1,0,1,1,0],[0,0,1,1,0,1],[0,1,1,1,0,0],[1,1,0,0,1,0],[1,0,1,0,0,1]];
const caps=[0,3,5,10,20,35,50,70,85,100];
function rates(f){const diverse=f.slice(2).length===4&&f.slice(2).every(Boolean)&&new Set(f.slice(2)).size===4;return Array.from({length:6},(_,i)=>((diverse?4:0)+f.reduce((a,v,j)=>a+(flags[v]?.[i]||0)*(j<2?4:2),0))/100)}
function solve(D,q,config={}){
const begin=Date.now(),deadline=config.ms||10000,M=new Map(D.monsters.map(x=>[x.id,x])),S=new Map(D.skills.map(x=>[x.id,x])),T=M.get(q.target),goals=q.skills,conditions=(q.bonuses||[]).filter(x=>Number.isInteger(x.stat)&&x.stat>=0&&x.stat<6&&[1,2].includes(x.mode));
if(!T||goals.length>3||new Set(goals).size!==goals.length||goals.some(x=>!S.has(x)))return{error:"異なる3スキルを選択してください"};
if(new Set(conditions.map(x=>x.stat)).size!==conditions.length)return{error:"異なる能力を選んでください"};
const requested=Array.from({length:6},(_,i)=>Math.max(0,familyNames.indexOf(q.ancestors?.[i]||""))),exactFamily=requested.some(Boolean);const fits=(p,i)=>!requested[i]||family(p||{})===requested[i];
const parOK=f=>conditions.every(x=>flags[f]?.[x.stat]===1),gpOK=f=>conditions.filter(x=>x.mode===2).every(x=>flags[f]?.[x.stat]===1),needGP=conditions.some(x=>x.mode===2);
const want=new Set(goals);let change=true;while(change){change=false;for(const e of D.evo)if(want.has(e.c))for(const k of e.p)if(!want.has(k)){want.add(k);change=true}}
if(want.size>24)return{error:"進化条件が多すぎます。条件を減らしてください。"};
const keys=[...want],bits=new Map(keys.map((x,i)=>[x,1<<i])),bit=x=>bits.get(x)||0,mask=a=>a.reduce((n,x)=>n|bit(x),0),goalMask=mask(goals),decode=v=>keys.filter(x=>v&bit(x)),pc=v=>{let n=0;while(v){v&=v-1;n++}return n};
const evolution=D.evo.filter(e=>want.has(e.c)).map(e=>({id:e.c,b:bit(e.c),req:mask(e.p),from:e.p})),subCache=new Map();
function options(v){if(subCache.has(v))return subCache.get(v);let a=[];const n=Math.min(3,pc(v));for(let k=v;k;k=(k-1)&v)if(pc(k)===n)a.push(k);if(!v)a.push(0);if(subCache.size<20000)subCache.set(v,a);return a}
const sources=D.monsters.filter(m=>q.source==="all"||m.places.length||(q.source==="owned"&&m.id===q.target));
const sourceIds=new Set(sources.map(m=>m.id)),selectors=new Map(D.selectors.map(x=>[x.id,x])),members=new Map(D.selectors.map(s=>[s.id,D.monsters.filter(m=>m.family===s.family&&(s.rank===10||s.rank===m.rank)).map(m=>m.id)]));
const match=(s,id)=>s===id||(members.get(s)||[]).includes(id);
const pairs=D.recipes.filter(r=>r.p.length===2&&!r.plus),quads=D.recipes.filter(r=>r.p.length===4&&!r.plus),targetPairs=pairs.filter(r=>r.c===T.id),targetQuads=quads.filter(r=>r.c===T.id);
// Among equal synthesis counts prefer fewer scarce, unscoutable and high-rank starting materials.
const burden=m=>[m.extra&&m.extra!==m.skill&&m.places.length&&bit(m.extra)?1:0,m.no>573?1:0,m.places.length?0:1,m.rank||10];
const sumBurden=(a,b)=>a.map((v,i)=>v+b[i]);
const cmpBurden=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0};
const better=(a,b)=>!b||a.cost<b.cost||(a.cost===b.cost&&(cmpBurden(a.burden,b.burden)<0||(cmpBurden(a.burden,b.burden)===0&&a.plus>b.plus)));
const owned=new Map();function source(m){const actual=[m.skill];if(m.extra&&m.places.length)actual.push(m.extra);return {id:m.id,mask:mask(actual),actual,cost:0,kind:"source",where:m.places[0]||"",owned:!m.places.length,plus:0,burden:burden(m)}}
for(const m of sources)owned.set(m.id,source(m));
function make(a,b,id,k,kind="pair"){const union=a.mask|b.mask,innate=bit(M.get(id).skill);const ev=evolution.filter(e=>(k&e.b)&&!(union&e.b)&&!(innate&e.b)&&(union&e.req)===e.req).filter((e,i,l)=>l.findIndex(x=>x.id===e.id)===i).map(e=>({id:e.id,from:e.from}));return{id,mask:k,cost:a.cost+b.cost+1,kind,a,b,evolved:ev,burden:sumBurden(a.burden,b.burden),plus:Math.min(caps[M.get(id).rank]||100,Math.max(a.plus||0,b.plus||0)+20)}}
function pool(a,b,id){let v=a.mask|b.mask|bit(M.get(id).skill);const u=a.mask|b.mask;for(const e of evolution)if((u&e.req)===e.req)v|=e.b;return v}
function cheapest(sel){if(M.has(sel))return owned.get(sel);let out;for(const id of members.get(sel)||[]){const p=owned.get(id);if(p&&better(p,out))out=p}return out}
function acquire(id,a,b,kind){if(!a||!b)return false;const cost=a.cost+b.cost+1;if(owned.has(id)&&owned.get(id).cost<cost)return false;const k=options(pool(a,b,id)).slice().sort((x,y)=>pc(y&goalMask)-pc(x&goalMask))[0];const plan=make(a,b,id,k,kind);if(!better(plan,owned.get(id)))return false;owned.set(id,plan);return true}
for(let i=0;i<24;i++){let changed=false;for(const r of pairs)changed=acquire(r.c,cheapest(r.p[0]),cheapest(r.p[1]),"pair")||changed;for(const r of quads){const p=r.p.map(id=>owned.get(id));if(p.every(Boolean)){const a=make(p[0],p[1],p[0].id,options(pool(p[0],p[1],p[0].id))[0],"same"),b=make(p[2],p[3],p[2].id,options(pool(p[2],p[3],p[2].id))[0],"same");changed=acquire(r.c,a,b,"quad")||changed}}if(!changed)break}
const family=p=>M.get(p.id)?.family||0;
const ancestry=p=>[family(p.a||{}),family(p.b||{}),family(p.a?.a||{}),family(p.a?.b||{}),family(p.b?.a||{}),family(p.b?.b||{})];
const famMaps=new Map(Array.from({length:8},(_,i)=>[i+1,new Map()])),exact=new Map();
const tracked=new Set([T.id]);for(const r of [...targetPairs,...targetQuads])for(const id of r.p)if(M.has(id))tracked.add(id);
for(const id of [...tracked])for(const r of pairs.filter(x=>x.c===id))for(const p of r.p)if(M.has(p))tracked.add(p);
function put(map,p){const old=map.get(p.mask);if(better(p,old)){map.set(p.mask,p);return true}return false}
for(const id of tracked)exact.set(id,new Map());
for(const p of owned.values()){put(famMaps.get(family(p)),p);if(exact.has(p.id))put(exact.get(p.id),p)}
function compact(maps){const z=new Map();for(const m of maps)for(const p of m.values())put(z,p);return z}
function get(sel,filter=()=>true){if(M.has(sel)){if(!filter(M.get(sel).family))return new Map();const m=exact.get(sel);return m||new Map(owned.has(sel)?[[owned.get(sel).mask,owned.get(sel)]]:[])}
const s=selectors.get(sel);if(!s||!filter(s.family))return new Map();if(s.rank===10)return famMaps.get(s.family);let z=new Map();for(const id of members.get(sel)||[]){const p=owned.get(id);if(p)put(z,p);if(exact.has(id))for(const p of exact.get(id).values())put(z,p)}for(const p of famMaps.get(s.family).values())if(M.get(p.id).rank===s.rank)put(z,p);return z}
let best=null,ops=0,timeout=false;function active(){if((++ops&2047)===0&&Date.now()-begin>deadline)timeout=true;return !timeout}
function compare(a,b){if(!b)return true;if(a.cost!==b.cost)return a.cost<b.cost;const ra=rates(ancestry(a)),rb=rates(ancestry(b));const score=r=>conditions.reduce((n,x)=>n+r[x.stat],0);return score(ra)>score(rb)+1e-9||(Math.abs(score(ra)-score(rb))<1e-9&&better(a,b))}
function finish(a,b,id=T.id,kind="pair"){if(!parOK(family(a))||!parOK(family(b)))return;const anc=[a.a,a.b,b.a,b.b];if(exactFamily&&![a,b,...anc].every(fits))return;if(needGP&&anc.some(p=>!p||!gpOK(family(p))))return;if(best&&a.cost+b.cost+1>best.cost)return;if((pool(a,b,id)&goalMask)!==goalMask)return;const p=make(a,b,id,goalMask,kind);if(compare(p,best))best=p}
function merge(left,right,dest,id=null,kind="same",budget=Infinity,reverse=false){const memo=new Map();let changed=false;for(const a of left.values())for(const b of right.values()){if(!active())return changed;const c=id??a.id,cost=a.cost+b.cost+1;if(cost>budget)continue;const v=pool(a,b,c);const k=c+":"+v;if((memo.get(k)??Infinity)<cost)continue;memo.set(k,cost);for(const sub of options(v)){const old=dest.get(sub);if(old&&old.cost<cost)continue;changed=put(dest,reverse?make(b,a,c,sub,kind):make(a,b,c,sub,kind))||changed}}return changed}
function checkExact(){
 const budget=best?best.cost-1:14,accept=(f,i)=>!requested[i]||f===requested[i];
 const familyPool=i=>compact([...famMaps].filter(([f])=>accept(f,i)).map(x=>x[1]));
 function slot(side){
  const at=side,ga=2+2*side,gb=ga+1,byId=new Map(),byFamily=new Map(),byRank=new Map();
  const map=(dict,key)=>{if(!dict.has(key))dict.set(key,new Map());return dict.get(key)};
  function add(p){if(!fits(p,at)||!fits(p.a,ga)||!fits(p.b,gb))return;put(map(byId,p.id),p);put(map(byFamily,family(p)),p);put(map(byRank,family(p)+":"+M.get(p.id).rank),p)}
  for(const p of owned.values())add(p);for(const m of [...famMaps.values(),...exact.values()])for(const p of m.values())add(p);
  if(requested[ga]||requested[gb]){
   const left=familyPool(ga),right=familyPool(gb);
   for(let f=1;f<=8&&!timeout;f++)if(accept(f,at)){
    const list=[famMaps.get(f),...([...exact].filter(([id])=>M.get(id).family===f).map(x=>x[1]))];
    for(const candidates of list){const z=new Map();if(accept(f,ga))merge(candidates,right,z,null,"same",budget);for(const p of z.values())add(p);
     const zz=new Map();if(accept(f,gb))merge(candidates,left,zz,null,"same",budget,true);for(const p of zz.values())add(p)}
   }
   for(const r of pairs){if(timeout)break;if(!accept(M.get(r.c).family,at))continue;for(const [x,y] of [r.p,r.p.slice().reverse()]){const a=get(x,f=>accept(f,ga)),b=get(y,f=>accept(f,gb));if(!a.size||!b.size)continue;const z=new Map();merge(a,b,z,r.c,"pair",budget);for(const p of z.values())add(p)}}
  }
  return {any:compact([...byFamily.values()]),get(sel){if(M.has(sel))return byId.get(sel)||new Map();const s=selectors.get(sel);return s?(s.rank===10?byFamily.get(s.family):byRank.get(s.family+":"+s.rank))||new Map():new Map()}};
 }
 const L=slot(0),R=slot(1);
 function finalMerge(a,b,kind){for(const x of a.values())for(const y of b.values()){if(!active())return;finish(x,y,T.id,kind)}}
 finalMerge(L.get(T.id),R.any,"same");finalMerge(L.any,R.get(T.id),"same");
 for(const r of targetPairs){if(timeout)break;finalMerge(L.get(r.p[0]),R.get(r.p[1]),"pair");finalMerge(L.get(r.p[1]),R.get(r.p[0]),"pair")}
 for(const r of targetQuads){if(timeout)break;const [a,b,c,d]=r.p;
  for(const groups of [[[a,b],[c,d]],[[c,d],[a,b]]]){
   const z=groups.map((pair,side)=>{const out=new Map(),ga=2+side*2,gb=ga+1;for(const [x,y] of [pair,pair.slice().reverse()]){
    if(!accept(M.get(x)?.family,ga)||!accept(M.get(y)?.family,gb))continue;
    const children=new Set([x,y,...pairs.filter(p=>(match(p.p[0],x)&&match(p.p[1],y))||(match(p.p[1],x)&&match(p.p[0],y))).map(p=>p.c)]);
    for(const id of children){if(!accept(M.get(id).family,side))continue;const tmp=new Map();merge(get(x),get(y),tmp,id,id===x||id===y?"same":"pair",budget);for(const p of tmp.values())put(out,p)}
   }return out});finalMerge(z[0],z[1],"quad")
  }
 }
}

function checkFinal(){if(exactFamily){checkExact();return}
const normal=compact([...famMaps].filter(([f])=>parOK(f)).map(x=>x[1]));
let parentsByFamily=famMaps,parentsExact=exact;
if(needGP){
const eligible=compact([...famMaps].filter(([f])=>gpOK(f)).map(x=>x[1]));
parentsByFamily=new Map();parentsExact=new Map();
for(let f=1;f<=8;f++){const z=new Map();if(parOK(f)&&gpOK(f))merge(famMaps.get(f),eligible,z,null,"same",best?best.cost-1:Infinity);parentsByFamily.set(f,z)}
for(const id of tracked){const z=new Map();const f=M.get(id).family;if(parOK(f)&&gpOK(f))merge(get(id),eligible,z,id,"same",best?best.cost-1:Infinity);parentsExact.set(id,z)}
for(const r of pairs){if(timeout)break;const f=M.get(r.c).family;if(!parOK(f))continue;const a=get(r.p[0],gpOK),b=get(r.p[1],gpOK);if(!a.size||!b.size)continue;const z=parentsExact.get(r.c)||parentsByFamily.get(f);merge(a,b,z,r.c,"pair",best?best.cost-1:Infinity);if(parentsExact.has(r.c))for(const p of z.values())put(parentsByFamily.get(f),p)}
}
function finalGet(sel){if(!needGP)return get(sel,parOK);if(M.has(sel)){return parentsExact.get(sel)||new Map([...parentsByFamily.get(M.get(sel).family)].filter(([,p])=>p.id===sel))}const s=selectors.get(sel);if(!s||!parOK(s.family))return new Map();return new Map([...parentsByFamily.get(s.family)].filter(([,p])=>s.rank===10||M.get(p.id).rank===s.rank))}
const any=needGP?compact([...parentsByFamily].filter(([f])=>parOK(f)).map(x=>x[1])):normal;
if(parOK(T.family))for(const a of finalGet(T.id).values())for(const b of any.values()){if(!active())return;finish(a,b,T.id,"same")}
for(const r of targetPairs)for(const a of finalGet(r.p[0]).values())for(const b of finalGet(r.p[1]).values()){if(!active())return;finish(a,b)}
for(const r of targetQuads){if(needGP&&!r.p.every(id=>gpOK(M.get(id)?.family)))continue;const groups=[];for(let j=0;j<4;j+=2){const a=r.p[j],b=r.p[j+1],z=new Map();const children=new Set([a,b,...pairs.filter(x=>(match(x.p[0],a)&&match(x.p[1],b))||(match(x.p[1],a)&&match(x.p[0],b))).map(x=>x.c)]);for(const c of children)if(parOK(M.get(c).family)){const zz=new Map();merge(get(a),get(b),zz,c,c===a||c===b?"same":"pair",best?best.cost-1:Infinity);for(const p of zz.values())put(z,p)}groups.push(z)}for(const a of groups[0].values())for(const b of groups[1].values()){if(!active())return;finish(a,b,T.id,"quad")}}
}
checkFinal();
for(let round=0;round<8&&!timeout;round++){
let changed=false;const global=compact([...famMaps.values()]);const budget=best?best.cost-1:14;
for(const [f,m] of famMaps){if(timeout)break;changed=merge(new Map(m),global,m,null,"same",budget)||changed}
for(const [id,m] of exact){if(timeout)break;changed=merge(new Map(m),global,m,id,"same",budget)||changed;for(const p of m.values())put(famMaps.get(family(p)),p)}
for(const r of pairs.filter(x=>tracked.has(x.c))){if(timeout)break;const z=exact.get(r.c);changed=merge(new Map(get(r.p[0])),new Map(get(r.p[1])),z,r.c,"pair",budget)||changed;for(const p of z.values())put(famMaps.get(family(p)),p)}
if(!timeout)checkFinal();if(!changed)break;
}
function serialize(p){return{id:p.id,skills:decode(p.mask),cost:p.cost,kind:p.kind,actual:p.actual,where:p.where,owned:p.owned,evolved:p.evolved,plus:p.plus,burden:p.burden,a:p.a?serialize(p.a):null,b:p.b?serialize(p.b):null}}
const scrollAlternative=goals.filter(x=>x!==T.skill).every(x=>S.get(x).scroll)?goals.filter(x=>x!==T.skill).map(x=>S.get(x).scroll):null;
const f=best?ancestry(best):null;return{plan:best?serialize(best):null,complete:false,stopped:timeout,heuristic:true,baseCount:sourceIds.size,closure:want.size,scrollAlternative,missing:goals.filter(x=>!D.monsters.some(m=>m.skill===x||m.extra===x)&&!D.evo.some(e=>e.c===x)),pedigree:f?{families:f,names:f.map(x=>familyNames[x]||"不明"),rates:rates(f),maxPlus:caps[T.rank],routePlus:best.plus,conditions,diverse:f.slice(2).every(Boolean)&&new Set(f.slice(2)).size===4}:null,ops};
}
root.DQM4Pedigree={solve,rates,familyNames};
})(typeof self!=="undefined"?self:globalThis);