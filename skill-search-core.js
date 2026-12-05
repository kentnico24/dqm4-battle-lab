(function(root){
const key=s=>String(s??"").normalize("NFKC").toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\s・]/g,"").replace(/どく/g,"毒").replace(/ねむり/g,"眠り").replace(/こんらん/g,"混乱").replace(/ひょうけつ/g,"氷結");
function search(data,query,mode="move",match="all",sort="sp"){
 const terms=String(query??"").split(/[\s,、，]+/).map(key).filter(Boolean);
 const rows=[];
 for(const s of data){
  const pool=s.entries.filter(e=>mode==="all"||(mode==="trait"?e.type!=="move":e.type==="move"));
  const searchable=mode==="name"?[]:pool;
  const hits=terms.map(t=>searchable.filter(e=>key(e.n).includes(t)));
  const nameHits=terms.map(t=>key(s.n).includes(t));
  const checks=terms.map((t,i)=>mode==="name"?nameHits[i]:mode==="all"?nameHits[i]||hits[i].length>0:hits[i].length>0);
  if(terms.length&&(match==="any"?!checks.some(Boolean):!checks.every(Boolean)))continue;
  const found=[...new Set(hits.flat())].sort((a,b)=>a.sp-b.sp);
  const needed=hits.filter(a=>a.length).map(a=>Math.min(...a.map(e=>e.sp)));
  const sp=needed.length?Math.max(...needed):null;
  rows.push({s,found,sp,exact:found.some(e=>terms.includes(key(e.n)))});
 }
 return rows.sort((a,b)=>sort==="name"?a.s.n.localeCompare(b.s.n,"ja"):(a.sp??Infinity)-(b.sp??Infinity)||Number(b.exact)-Number(a.exact)||a.s.n.localeCompare(b.s.n,"ja"));
}
root.DQM4SkillSearch={key,search};
})(typeof self!=="undefined"?self:globalThis);