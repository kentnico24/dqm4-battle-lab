(function(root){
const key=s=>String(s??"").normalize("NFKC").trim().toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[～〜~]/g,"〜");
function catalog(rows){return [...new Set(rows.flatMap(m=>[...(m.t||[]),...(m.l||[])]))].sort((a,b)=>a.localeCompare(b,"ja"))}
function compare(rows,G,q={}){
 const sizes=q.size==="both"?["S","L"]:[q.size==="L"?"L":"S"],wanted=[q.trait,q.second].filter(Boolean).map(key),result=[],index=Number(q.sort),j=Number.isInteger(index)&&index>=0&&index<6?index:4;
 for(const m of rows)for(const size of sizes){
  const normal=m.t||[],large=size==="L"?(m.l||[]):[],all=[...normal,...large];
  if(!wanted.every(t=>all.some(x=>key(x)===t)))continue;
  if(q.family&&m.family!==q.family)continue;
  if(q.rank&&m.rank!==q.rank)continue;
  const stats=q.basis==="theory"?G.theory(m,size).stats:G.known(m)?(q.basis==="raw"?m.s.slice():G.calculate(m,{size,plus:0,rates:[0,0,0,0,0,0],traits:all}).stats):Array(6).fill(null);
  result.push({m,size,stats,normal,large,matched:wanted});
 }
 return result.sort((a,b)=>{const x=a.stats[j],y=b.stats[j];if(x===null&&y!==null)return 1;if(y===null&&x!==null)return -1;if(x!==null&&y!==null&&x!==y)return q.order==="asc"?x-y:y-x;return (a.m.no||9999)-(b.m.no||9999)||a.m.n.localeCompare(b.m.n,"ja")||a.size.localeCompare(b.size)});
}
root.DQM4TraitCompare={key,catalog,compare};
})(typeof window!=="undefined"?window:self);