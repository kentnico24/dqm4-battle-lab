(function(root){
const families=["","スライム","ドラゴン","自然","魔獣","物質","悪魔","ゾンビ","？？？"],ranks=["","G","F","E","D","C","B","A","S","X"];
const glyphs={"スライム":"💧","ドラゴン":"🐉","自然":"🌿","魔獣":"🐾","物質":"💎","悪魔":"😈","ゾンビ":"💀","？？？":"❓"};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const key=s=>String(s??"").normalize("NFKC").trim();
let source=null,byName=new Map();
function info(value){if(source!==root.DQM4_DATA){source=root.DQM4_DATA;byName=new Map((source?.rows||[]).map(m=>[key(m.n),m]))}const obj=typeof value==="string"?{n:value}:value||{},db=byName.get(key(obj.n||obj.name));const name=obj.n||obj.name||"不明",rank=typeof obj.rank==="number"?ranks[obj.rank]:obj.rank||db?.rank,f=typeof obj.family==="number"?families[obj.family]:obj.family||db?.family;return{name,rank:ranks.includes(rank)?rank:"",family:families.includes(f)?f:key(f)==="???"?"？？？":""}}
function text(value){const m=info(value);return [m.rank?"["+m.rank+"]":"",glyphs[m.family]?glyphs[m.family]+" "+m.family+"系":"",m.name].filter(Boolean).join(" ")}
function html(value){const m=info(value);return '<span class="monster-name">'+(m.rank?'<span class="monster-rank rank-'+esc(m.rank)+'" title="'+esc(m.rank)+'ランク">'+esc(m.rank)+'</span>':'')+(glyphs[m.family]?'<span class="monster-family" title="'+esc(m.family)+'系" aria-label="'+esc(m.family)+'系">'+glyphs[m.family]+'</span>':'')+'<span class="monster-name-text">'+esc(m.name)+'</span></span>'}
root.DQM4MonsterIcons={info,text,html,glyphs};
})(typeof window!=="undefined"?window:self);