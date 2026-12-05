(function(root){
const names=["","スライム","ドラゴン","自然","魔獣","物質","悪魔","ゾンビ","？？？"];
const key=s=>String(s??"").normalize("NFKC").trim(),all=[1,2,3,4,5,6,7,8],code=(a,b)=>a*10+b;
function create(D){
 const M=new Map(D.monsters.map(m=>[m.id,m])),byName=new Map(D.monsters.map(m=>[key(m.n),m])),S=new Map(D.selectors.map(s=>[s.id,s])),pairs=D.recipes.filter(r=>r.p.length===2),quads=D.recipes.filter(r=>r.p.length===4),byChild=new Map(),qByChild=new Map();
 for(const r of pairs){if(!byChild.has(r.c))byChild.set(r.c,[]);byChild.get(r.c).push(r)}
 for(const r of quads){if(!qByChild.has(r.c))qByChild.set(r.c,[]);qByChild.get(r.c).push(r)}
 const fam=id=>M.get(id)?.family||S.get(id)?.family||0;
 // Allow rank changes in family selectors conservatively; the editor does not claim an exact species route.
 const matches=(s,id)=>s===id||(S.has(s)&&fam(s)===fam(id));
 const childFamCache=new Map();
 function childFamilies(a,b){const k=a+":"+b;if(childFamCache.has(k))return childFamCache.get(k);const z=new Set([fam(a),fam(b)].filter(Boolean));for(const r of pairs)if((matches(r.p[0],a)&&matches(r.p[1],b))||(matches(r.p[0],b)&&matches(r.p[1],a)))z.add(fam(r.c));childFamCache.set(k,[...z]);return [...z]}
 function quadVariants(r){const [a,b,c,d]=r.p;return [[a,b,c,d],[a,c,b,d],[a,d,b,c]].flatMap(([x,y,z,w])=>{const result=[];for(const v of [[x,y],[y,x]])for(const t of [[z,w],[w,z]]){result.push([...v,...t],[...t,...v])}return result})}
 const parentCodes=new Map();
 for(const m of D.monsters){const z=new Set();for(const f of all){z.add(code(m.family,f));z.add(code(f,m.family))}for(const r of byChild.get(m.id)||[]){const a=fam(r.p[0]),b=fam(r.p[1]);if(a&&b){z.add(code(a,b));z.add(code(b,a))}}for(const r of qByChild.get(m.id)||[])for(const v of quadVariants(r))for(const a of childFamilies(v[0],v[1]))for(const b of childFamilies(v[2],v[3]))z.add(code(a,b));parentCodes.set(m.id,z)}
 const profiles=new Map(),familyProfile=new Map(all.map(f=>[f,new Set()]));
 for(const m of D.monsters)for(const c of parentCodes.get(m.id))familyProfile.get(m.family).add(c);
 function profile(id){if(profiles.has(id))return profiles.get(id);const f=fam(id),z=M.has(id)?parentCodes.get(id):familyProfile.get(f);const result=z?[[f,z]]:[];profiles.set(id,result);return result}
 const any=all.map(f=>[f,familyProfile.get(f)]),cache=new Map();
 function patterns(n){const m=byName.get(key(n));if(!m)return null;if(cache.has(m.id))return cache.get(m.id);const out=[];function add(left,right){for(const [a,aa] of left)for(const [b,bb] of right)out.push({a,b,aa,bb})}
 add(profile(m.id),any);add(any,profile(m.id));
 for(const r of byChild.get(m.id)||[]){add(profile(r.p[0]),profile(r.p[1]));add(profile(r.p[1]),profile(r.p[0]))}
 for(const r of qByChild.get(m.id)||[])for(const v of quadVariants(r)){const f=v.map(fam);if(f.some(x=>!x))continue;for(const a of childFamilies(v[0],v[1]))for(const b of childFamilies(v[2],v[3]))out.push({a,b,aa:new Set([code(f[0],f[1])]),bb:new Set([code(f[2],f[3])])})}
 cache.set(m.id,out);return out}
 const ids=a=>Array.from({length:6},(_,i)=>Math.max(0,names.indexOf(a?.[i]||"")));
 function fit(z,x,y){if(x&&y)return z.has(code(x,y));if(!x&&!y)return z.size>0;for(const c of z)if((!x||Math.floor(c/10)===x)&&(!y||c%10===y))return true;return false}
 function compatible(n,a){const p=patterns(n);if(!p)return null;const [x,y,g1,g2,g3,g4]=ids(a);return p.some(r=>(!x||x===r.a)&&(!y||y===r.b)&&fit(r.aa,g1,g2)&&fit(r.bb,g3,g4))}
 function choices(n,a,i){const cur=Array.from({length:6},(_,j)=>a?.[j]||"");if(compatible(n,cur)===null)return names.slice(1);return names.slice(1).filter(f=>{const test=cur.slice();test[i]=f;return compatible(n,test)})}
 function defaultAncestors(n,preferred){const p=patterns(n);if(!p)return ["","","","","",""];const result=Array(6).fill("");for(let i=0;i<6;i++){const avail=choices(n,result,i);result[i]=avail.includes(preferred?.[i])?preferred[i]:avail[0]||""}return result}
 return{compatible,choices,defaultAncestors,known:n=>byName.has(key(n))};
}
root.DQM4FamilyRules={create,names};
})(typeof self!=="undefined"?self:globalThis);