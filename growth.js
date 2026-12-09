(function(){
const maxPlus={G:3,F:5,E:10,D:20,C:35,B:50,A:70,S:85,X:100};
const families={"スライム":[1,0,0,0,1,1],"ドラゴン":[1,1,1,0,0,0],"自然":[0,0,0,1,1,1],"魔獣":[0,1,0,1,1,0],"悪魔":[0,1,1,1,0,0],"ゾンビ":[1,1,0,0,1,0],"物質":[0,0,1,1,0,1],"？？？":[1,0,1,0,0,1]};
function familyLabel(n){const a=families[n];if(!a)return n||'なし';const short=['HP','MP','攻','守','速','賢'];return n+'（'+a.map((v,i)=>v?short[i]+'↑':'').filter(Boolean).join(' ')+'）'}
const presets={balanced:["スライム","悪魔","ドラゴン","自然","魔獣","物質"],none:["","","","","",""]};
function lineage(anc){const a=Array.isArray(anc)?anc:presets.balanced;const diverse=a.slice(2,6).every(f=>families[f])&&new Set(a.slice(2,6)).size===4;return Array.from({length:6},(_,i)=>((diverse?4:0)+a.reduce((n,f,j)=>n+(families[f]?.[i]||0)*(j<2?4:2),0))/100)}
function cap(d){return maxPlus[String(d.rank||'').toUpperCase()]??100}
function levelBonus(total){total=Math.max(20,Math.min(200,Math.trunc(Number(total)||20)));return total===200?20:total>=180?18:Math.floor(total/10)-1}
function childPlus(d,a,b,lvA,lvB){return Math.min(cap(d),Math.max(0,Number(a)||0,Number(b)||0)+levelBonus((Number(lvA)||10)+(Number(lvB)||10)))}
function plus(d,value){return value===""||value==null?cap(d):Math.max(0,Math.min(cap(d),Math.trunc(Number(value)||0)))}
function known(d){return Array.isArray(d.s)&&d.s.length===6&&d.s.every(v=>Number.isFinite(v)&&v>0)}
function calculate(d,o={}){const baseKnown=known(d),p=plus(d,o.plus),rates=o.rates??lineage(o.ancestors),traits=o.traits||d.t.concat(o.size==="L"?d.l:[]),mult=traits.reduce((min,x)=>Math.min(min,({"1〜2回行動":.9,"1〜3回行動":.8,"2回行動":.8,"2〜3回行動":.7})[String(x).replace(/～/g,"〜")]||1),1);
const stats=d.s.map((v,i)=>{let a=o.actual?.[i];if(a!==null&&a!==undefined&&String(a).trim()!==""&&Number.isFinite(+a)&&+a>=0)return +a;if(!baseKnown)return null;const base=Math.floor(v*(1+(Number(rates[i])||0)*p/100)*(o.size==="L"?(i<2?1.5:1.1):1)*mult+1e-8);return Math.max(0,base+(o.nature?.[i]||0)+(o.skill?.[i]||0)+(o.equipment?.[i]||0)+(Number(o.extra?.[i])||0))});return {stats,p,rates,mult,baseKnown}}
// Independent maximum for each stat; not a simultaneous legal build.
function theory(d,size="S"){
 const exact=d.theory?.[size];
 if(Array.isArray(exact)&&exact.length===6&&exact.every(v=>Number.isFinite(v)&&v>0))return {stats:exact.slice(),source:d.theory.source,verified:true};
 if(!known(d)||!families[d.family]||!(d.rank in maxPlus))return {stats:Array(6).fill(null),verified:false};
 const rates=families[d.family].map(v=>v?0.20:0.14);
 const stats=calculate(d,{size,plus:cap(d),rates,nature:Array(6).fill(200),traits:[...(d.t||[]),...(size==="L"?(d.l||[]):[])]}).stats;
 return {stats,verified:false,provisional:!!d.statsProvisional,source:d.statsSource||""};
}
window.DQM4Growth={theory,maxPlus,families,familyLabel,presets,lineage,cap,plus,known,calculate,levelBonus,childPlus};
})();