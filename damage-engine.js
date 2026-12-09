
(function(){
"use strict";
const dataset=window.DQM4_DAMAGE_DATA;
const kinds={attack:"攻撃力依存",spell:"賢さ依存",fixed:"範囲固定",level:"レベル依存（仮定）",unknown:"計算未対応"};
const normalize=s=>String(s??"").normalize("NFKC").replace(/どく(?=ガード|ブレイク)/g,"毒").replace(/ねむり(?=ガード|ブレイク)/g,"眠り").replace(/こんらん(?=ガード|ブレイク)/g,"混乱");
const familyName=s=>["???","？？？","ハテナ"].includes(s)?"ハテナ":s;
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const uniq=a=>[...new Set(a.map(normalize).filter(Boolean))];
const statBuff=(stage,step)=>clamp(1+stage*step,.1,2);
function battleDamage(m,a,d,settings){
 if(m.type==="unknown")return {unsupported:m.why||"計算未対応"};
 const at=uniq(a.traits),dt=uniq(d.traits),af=familyName(d.family),sameFamily=at.includes(af+"キラー"),superFamily=at.includes("超"+af+"キラー");
 const buffs=[];let factor=1;const apply=(name,mult)=>{factor*=mult;buffs.push(name+" ×"+Number(mult.toFixed(3)))};
 let element="無属性",res=0,rawRes=0,guard=0,br=0;
 if(m.attrs.length){const choices=m.attrs.map(el=>{const i=attrs.indexOf(el);const guard=(d.guardTraits||d.addTraits||[]).reduce((s,t)=>s+(normalize(t)===el+"ガード大"?25:normalize(t)===el+"ガード小"?10:0),0);const br=Math.max(at.includes(el+"ブレイク大")?25:0,at.includes(el+"ブレイク小")?10:0)+(at.includes("全ガードブレイク")?10:0)+(superFamily?10:sameFamily?5:0);const raw=d.res[i];return{el,raw,guard,br,res:raw+guard-br+settings.resStage*25}});choices.sort((x,y)=>x.res-y.res);({el:element,raw:rawRes,guard,br,res}=choices[0]);}
 let low,high;const atk=a.stats[2]*statBuff(settings.atkStage,.25),def=d.stats[3]*statBuff(settings.defStage,.4),wis=a.stats[5]*statBuff(settings.wisStage,.4);
 if(m.type==="attack"){let mult=m.mul;if(m.family)mult*=familyName(m.family)===af?(m.corHi??1):(m.corLo??1);const center=Math.max(1,atk/2-def/4)*mult;low=center*.9375;high=center*1.0625;}
 if(m.type==="spell"){const center=m.lo+(m.hi-m.lo)*clamp((wis-m.wm)/(m.wx-m.wm),0,1);low=center*.95;high=center*1.05;}
 if(m.type==="fixed"){low=m.lo;high=m.hi}
 if(m.type==="level"){low=m.lo+settings.level*m.mul;high=m.hi+settings.level*m.mul;const spread=Math.max(Math.abs(m.corLo??0),Math.abs(m.corHi??0));low=Math.max(0,low-spread);high+=spread}
 if(!Number.isFinite(low)||!Number.isFinite(high))return{unsupported:"威力データが不足"};
 if(element!=="無属性"&&at.includes(element+"のコツ"))apply(element+"のコツ",1.15);
 if(superFamily)apply("超"+af+"キラー",3);else if(sameFamily)apply(af+"キラー",2);
 if(at.includes(d.size==="L"?"ラージキラー":"スモールキラー"))apply(d.size==="L"?"ラージキラー":"スモールキラー",1.2);
 if(at.includes("ロケットスタート"))apply("ロケットスタート",settings.round<=3?1.2:.9);
 if(at.includes("とうそうほんのう")&&settings.aHalf)apply("とうそうほんのう",1.25);
 if(at.includes("おいうち")&&settings.dStatus)apply("おいうち",2);
 if(dt.includes("ぼうえいほんのう")&&settings.dHalf)apply("ぼうえいほんのう",.75);
 if(dt.includes("メタルボディ")&&!at.includes("メタルキラー"))apply("メタルボディ",1/3);
 if(settings.defending)apply("防御",.5);
 const rf=element==="無属性"?1:(1-res/100);
 const heal=rf<0;const multiplier=Math.abs(rf)*factor;
 const oneLow=Math.max(0,Math.floor(low*multiplier)),oneHigh=Math.max(0,Math.ceil(high*multiplier));
 const min=oneLow*(m.h1||1),max=oneHigh*(m.h2||1);
 const mp=m.mp===null?null:Math.ceil(m.mp*(at.includes("メタルボディ")?2:1)*(element!=="無属性"&&at.includes(element+"のコツ")?.5:1)*(at.includes("消費MPせつやく")?.75:1));
 return {min,max,oneLow,oneHigh,heal,element,res,rawRes,guard,br,buffs,atk,def,wis,mp,base:[low,high],factor,random:m.target==="ランダム"};
}
window.DQM4DamageEngine={battleDamage,kinds};
const el=id=>document.getElementById(id), val=id=>el(id).value, opt=(name,v=name)=>'<option value="'+esc(v)+'">'+esc(name)+'</option>';
const legacyAUp=[...["火","水","風","地","爆発","氷結","電撃","光","闇"].flatMap(x=>[x+"のコツ",x+"ブレイク小",x+"ガード小"]),...["弱体化","幻惑","封じ","MP吸収","混乱","眠り","マヒ","休み","毒","即死"].map(x=>x+"ガード小"),...["スライム","ドラゴン","自然","魔獣","物質","悪魔","ゾンビ","ハテナ"].map(x=>x+"キラー"),"メタルキラー","とうそうほんのう","ぼうえいほんのう","消費MPせつやく","その他（補正なし）"];
const damageUpgradeChoices=()=>[...new Set([...equipmentTraitChoices(),...legacyAUp])];
function stageOpts(){return [-2,-1,0,1,2].map(n=>'<option value="'+n+'" '+(n===0?"selected":"")+'>'+({ "-2":"2段階低下","-1":"1段階低下","0":"なし","1":"1段階上昇","2":"2段階上昇"}[n])+'</option>').join("")}
function renderSide(side,title,defaultId){
 const G=window.DQM4Growth,p=side,skills=[...new Set([...(window.DQM4_DATA?.talents||[]),...Object.keys(dataset.talents)])].sort((a,b)=>a.localeCompare(b,"ja")),access=Object.keys(EQ.accessories).sort((a,b)=>a.localeCompare(b,"ja"));
 el(p+"Panel").innerHTML='<h3>'+title+'</h3><label>パーティから読込<select id="'+p+'Copy"><option value="">選択しない</option></select></label><label>モンスター名検索<input id="'+p+'Query" placeholder="名前で絞り込み"></label><label>モンスター<select id="'+p+'Monster"></select></label><div class="grid"><label>サイズ<select id="'+p+'Size"><option>S</option><option>L</option></select></label><label>性格<select id="'+p+'Nature">'+opt("補正なし","")+Object.keys(natureMap).map(x=>opt(natureLabel(x),x)).join("")+'</select></label></div><label>能力値の計算モード<select id="'+p+'Basis"><option value="build">育成条件から計算（通常）</option><option value="theory">S/L理論値（各能力の個別最大）</option></select></label><label>プラス値<select id="'+p+'Plus"></select></label><small id="'+p+'LineageSummary" class="muted"></small><details><summary>両親・祖父母の系統（初期：バランス型）</summary><div class="grid">'+G.presets.balanced.map((f,j)=>'<label>'+(j<2?"親"+(j+1):"祖父母"+(j-1))+'<select id="'+p+'Ancestor'+j+'">'+opt("なし","")+Object.keys(G.families).map(n=>opt(G.familyLabel(n),n)).join("")+'</select></label>').join("")+'</div></details><div id="'+p+'Traits" style="margin:8px 0"></div><label>アクセサリー<select id="'+p+'Item">'+opt("なし","")+access.map(x=>opt(equipmentLabel(x),x)).join("")+'</select></label><label>強化段階<select id="'+p+'UpgradeLevel">'+opt("未強化","0")+opt("＋","1")+opt("＋＋","2")+'</select></label>'+[0,1].map(i=>'<label>強化特性'+(i+1)+'<select id="'+p+'Up'+i+'">'+opt("なし","")+damageUpgradeChoices().map(x=>opt(x)).join("")+'</select></label>').join("")+'<details><summary>スキル・育成設定（任意）</summary>'+[0,1,2].map(i=>'<label>スキル'+(i+1)+'<input id="'+p+'Skill'+i+'" list="damageSkillList" placeholder="選択・検索（最大SP）"></label>').join("")+'<small>能力上限・最大SP・家系補正を自動反映。実測値は最終値として優先します。基礎能力未確認のモンスターは実測値が必要です。</small><div class="stats">'+[0,1,2,3,4,5].map(i=>'<label>'+labels[i]+' 実測値<input id="'+p+'Actual'+i+'" type="number" min="0" placeholder="自動"></label>').join("")+'</div></details><div id="'+p+'Stats" class="stats" style="margin-top:12px"></div>';
 filterSide(p,defaultId);G.presets.balanced.forEach((f,j)=>el(p+'Ancestor'+j).value=f);resetPlus(p);
 el(p+"Monster").addEventListener("change",()=>{clearSideStats(p);resetPlus(p);el(p+"Skill0").value=DB[+val(p+"Monster")]?.skill||"";damageRender()});
 el(p+"Size").addEventListener("change",()=>{clearSideStats(p);damageRender()});
 el(p+"Query").addEventListener("input",()=>{const old=val(p+"Monster");filterSide(p,old);if(old!==val(p+"Monster")){clearSideStats(p);resetPlus(p);el(p+"Skill0").value=DB[+val(p+"Monster")]?.skill||""}damageRender()});
 el(p+"Copy").addEventListener("change",()=>copyParty(p));
 el(p+"Skill0").value=DB[+val(p+"Monster")]?.skill||"";
}
function resetPlus(p,selected){const G=window.DQM4Growth,d=DB[+val(p+"Monster")];const target=el(p+"Plus");if(!d||val(p+"Monster")===""){target.innerHTML="";return}const cap=G.cap(d);target.innerHTML=Array.from({length:cap+1},(_,i)=>opt("+"+i+(i===cap?"（MAX）":""),i)).join("");target.value=String(G.plus(d,selected))}
function clearSideStats(p){[0,1,2,3,4,5].forEach(i=>el(p+"Actual"+i).value="")}
function filterSide(p,selected){const target=el(p+"Monster"),q=matchKey(val(p+"Query"));const rows=DB.map((d,i)=>({d,i})).filter(x=>matchKey(x.d.n).includes(q)).sort((a,b)=>(a.d.no||9999)-(b.d.no||9999));target.innerHTML=rows.map(x=>opt(DQM4MonsterIcons.text(x.d),x.i)).join("");if(rows.some(x=>String(x.i)===String(selected)))target.value=String(selected)}
function refreshParty(){for(const p of ["da","dd"]){const e=el(p+"Copy");if(!e)continue;const cur=e.value;e.innerHTML=opt("選択しない","")+team.members.map((m,i)=>opt(DQM4MonsterIcons.text(DB[m.id])+" "+m.size,i)).join("");if([...e.options].some(o=>o.value===cur))e.value=cur}}
function copyParty(p){const selected=val(p+"Copy");if(selected==="")return;const m=team.members[+selected];if(!m)return;el(p+"Query").value="";filterSide(p,m.id);el(p+"Size").value=m.size;el(p+"Nature").value=m.nature||"";el(p+"Basis").value="build";resetPlus(p,m.plus);(m.ancestors||window.DQM4Growth.presets.balanced).forEach((f,j)=>el(p+"Ancestor"+j).value=f);const ac=equipmentState(m);el(p+"Item").value=ac.item;el(p+"UpgradeLevel").value=String(ac.level);el(p+"Up0").value=ac.upgrades[0]||"";el(p+"Up1").value=ac.upgrades[1]||"";[0,1,2].forEach(i=>el(p+"Skill"+i).value=m.skills[i]||"");clearSideStats(p);[0,1,2,3,4,5].forEach(i=>{const old=m.actual?.[i];if(old!==null&&old!==undefined&&old!=="")el(p+"Actual"+i).value=old});damageRender()}
function readSide(p){if(val(p+"Monster")==="")return null;const id=+val(p+"Monster"),m=DB[id],size=val(p+"Size"),native=uniq(m.t.concat(size==="L"?m.l:[])),item=val(p+"Item");let level=item?+val(p+"UpgradeLevel"):0;el(p+"UpgradeLevel").disabled=!item;const upEls=[el(p+"Up0"),el(p+"Up1")];upEls.forEach((e,i)=>{e.disabled=i>=level;if(e.disabled)e.value=""});if(upEls[0].value&&upEls[0].value===upEls[1].value)upEls[1].value="";const upgrades=upEls.map(e=>e.value).filter(Boolean),skills=uniq([0,1,2].map(i=>val(p+"Skill"+i))),skillTraits=skills.flatMap(n=>dataset.talents[n]?.traits||[]),addTraits=uniq([...skillTraits,...upgrades]).filter(n=>!native.includes(n)),all=uniq([...native,...addTraits]);const multi=all.reduce((min,x)=>Math.min(min,({"1〜2回行動":.9,"1〜3回行動":.8,"2回行動":.8,"2〜3回行動":.7})[x]||1),1);const equipment=EQ.accessories[item]?.[level]||[0,0,0,0,0,0];
 const G=window.DQM4Growth,ancestors=[0,1,2,3,4,5].map(i=>val(p+"Ancestor"+i)),skillStats=labels.map((_,i)=>skills.reduce((s,n)=>s+(dataset.talents[n]?.stats?.[i]||0),0)),actual=labels.map((_,i)=>val(p+"Actual"+i));const growth=G.calculate(m,{size,plus:val(p+"Plus"),ancestors,traits:all,nature:natureMap[val(p+"Nature")],skill:skillStats,equipment,actual});const theory=G.theory(m,size),useTheory=val(p+"Basis")==="theory";const stats=useTheory?theory.stats.map((v,i)=>actual[i]!==""&&Number.isFinite(+actual[i])&&+actual[i]>=0?+actual[i]:v===null?null:Math.max(0,v+skillStats[i]+equipment[i])):growth.stats;
 el(p+"LineageSummary").textContent=m.rank+"ランク：+"+growth.p+" / 最大+"+G.cap(m)+" ｜ 完成時の系統補正："+growth.rates.map((v,i)=>labels[i]+" +"+(v*growth.p).toFixed(2)+"%").join(" / ")+" ｜ ＋値を掛ける前："+growth.rates.map((v,i)=>labels[i]+" "+v.toFixed(2)+"%").join(" / ")+"（親0.04%・祖父母0.02%・4系統0.04%）";
 if(useTheory)el(p+"LineageSummary").textContent="理論値モード：＋値・性格・家系の選択は無視（各能力を独立に最大化）。スキル・装備・実測値は反映。";
 el(p+"Traits").innerHTML='<small>固有特性</small><div>'+native.map(n=>'<span class="tag">'+esc(n)+'</span>').join("")+'</div>'+(addTraits.length?'<small>追加特性</small><div>'+addTraits.map(n=>'<span class="tag">'+esc(n)+'</span>').join("")+'</div>':"");
 el(p+"Stats").innerHTML=stats.map((v,i)=>'<div class="stat"><small>'+labels[i]+'</small><b>'+(v==null?'未確認':v)+'</b></div>').join("")+(!growth.baseKnown?'<p class="notice" style="grid-column:1/-1">このモンスターの基礎ステータスは未公開です。実測値を入力すると計算できます。</p>':'')+(useTheory?'<p class="notice" style="grid-column:1/-1">個別最大値は同じ1体では同時に実現できません。上限比較用です。</p>':'')+'<div style="grid-column:1/-1"><small>'+(theory.verified?'Game8掲載理論値（スキル・装備なし）':theory.provisional?'理論値推定（別資料の暫定種族値）':'Game8条件による理論値推定（個別ページ未照合）')+'</small><div class="muted">'+theory.stats.map((v,i)=>labels[i]+' '+(v===null?'—':v)).join(' / ')+'</div></div>';
 const guardTraits=[...skillTraits,...upgrades.filter(n=>!native.includes(normalize(n)))].map(normalize);return {name:m.n,family:m.family,size,stats,traits:all,addTraits,guardTraits,res:m.r,skills};
}
let lastMoves="";
function damageRender(){
 if(!el("daMonster"))return;
 const a=readSide("da"),d=readSide("dd"),output=el("damageResult");if(!a||!d){output.innerHTML="<p>攻撃側・防御側を選択してください。</p>";el("damageCompare").innerHTML="";return}if(a.stats.some(v=>v==null)||d.stats.some(v=>v==null)){output.innerHTML="<p class=\"notice\">基礎ステータスが未確認のモンスターを選択しています。スキル・育成設定から6項目の実測値を入力してください。未入力のままではダメージを計算しません。</p>";el("damageCompare").innerHTML="";return}
 const q=matchKey(val("damageQuery")),filter=val("damageType"),learned=el("damageLearned").checked,choices=dataset.moves.filter(m=>(filter==="all"||m.type===filter)&&matchKey(m.n).includes(q)&&(!learned||m.n==="通常攻撃"||m.learn.some(x=>a.skills.includes(x.n))));
 const options=choices.map(m=>opt(m.n+" / "+kinds[m.type],m.n)).join("");const moveSelect=el("damageMove"),old=moveSelect.value;if(options!==lastMoves){moveSelect.innerHTML=options;lastMoves=options;if(choices.some(m=>m.n===old))moveSelect.value=old}
 const settings={atkStage:+val("damageAtkBuff"),defStage:+val("damageDefBuff"),wisStage:+val("damageWisBuff"),resStage:+val("damageResBuff"),level:+val("damageLevel"),round:+val("damageRound"),aHalf:el("damageAHalf").checked,dHalf:el("damageDHalf").checked,dStatus:el("damageStatus").checked,defending:el("damageDefending").checked};
 const m=choices.find(x=>x.n===moveSelect.value);if(!m){output.innerHTML="<p>該当する技がありません。検索条件を変更してください。</p>";return}
 const r=battleDamage(m,a,d,settings),hp=d.stats[0],current=el("damageDHalf").checked?Math.floor(hp/2):hp,uses=+val("damageUses");
 const display=(m,r)=>r.unsupported?esc(r.unsupported):r.heal?"回復 "+r.min+"〜"+r.max:r.min+"〜"+r.max;
 if(r.unsupported)output.innerHTML='<h3>'+esc(m.n)+'</h3><p class="notice">'+esc(r.unsupported)+'。数値は表示しません。</p>';
 else{const ratio=x=>hp?(100*x/hp).toFixed(1):"—";let result=r.heal?"HP回復":r.max===0?"無効 / ダメージなし":r.min>=current?"モデル上1回で撃破":r.max>=current?"1回で撃破する可能性あり":"1回では倒せない";const tmin=r.max?Math.ceil(current/r.max):Infinity,tmax=r.min?Math.ceil(current/r.min):Infinity;
 output.innerHTML='<h3>'+DQM4MonsterIcons.html(a.name)+' → '+DQM4MonsterIcons.html(d.name)+'</h3><div class="big">'+esc(display(m,r))+'</div><p>'+esc(m.n)+' / '+esc(kinds[m.type])+' / '+esc(r.element)+' / '+esc(m.target)+' / MP '+(r.mp??'不明')+'</p><div class="stats"><div class="stat"><small>相手最大HP</small><b>'+hp+'</b></div><div class="stat"><small>HP割合</small><b>'+ratio(r.min)+'〜'+ratio(r.max)+'%</b></div><div class="stat"><small>判定</small><b style="font-size:13px">'+result+'</b></div></div><div style="margin:12px 0;height:12px;background:#354156;border-radius:6px;overflow:hidden"><div style="height:12px;background:#76dec5;width:'+clamp(100*r.max/Math.max(1,hp),0,100)+'%"></div></div>'+
 (!r.heal&&r.max>0?'<p>撃破に必要な使用回数：'+tmin+'〜'+(Number.isFinite(tmax)?tmax:'未確定')+'回（同一条件）</p><p>'+uses+'回使用後の残HP：'+Math.max(0,current-r.max*uses)+'〜'+Math.max(0,current-r.min*uses)+'</p>':'')+
 (r.element!=="無属性"?'<small>属性耐性：基礎 '+r.rawRes+' ＋ ガード '+r.guard+' − ブレイク '+r.br+' ＋ 戦闘補正 '+settings.resStage*25+' ＝ '+r.res+'</small><br>':"")+
 '<small>適用倍率：'+(r.buffs.length?r.buffs.map(esc).join(" / "):"なし")+'</small><br><small>攻撃力 '+Math.round(r.atk)+' / 守備力 '+Math.round(r.def)+' / 賢さ '+Math.round(r.wis)+' / 1ヒット '+r.oneLow+'〜'+r.oneHigh+'</small>'+
 (r.random?'<p class="notice">ランダム技は全ヒットがこの1体に集中した場合の総量。他の敵がいる場合は分散します。</p>':"")+
 (settings.aHalf||settings.dHalf?'<p class="muted">HP半分以下の条件を維持した場合。連続使用中の特性発動変化は未反映。</p>':"")+
 (m.type==="level"?'<p class="notice">レベル依存は前作式を参考にした近似（基礎値＋レベル×倍率、補正幅）。</p>':"")+
 (m.learn.length?'<details><summary>習得スキル</summary><p class="muted">'+m.learn.map(x=>esc(x.n)+' '+x.sp+'SP').join(" / ")+'</p></details>':"");}
 const ranked=choices.filter(x=>x.type!=="unknown").map(x=>({m:x,r:battleDamage(x,a,d,settings)})).filter(x=>!x.r.unsupported).sort((x,y)=>(y.r.heal?0:(y.r.min+y.r.max))-(x.r.heal?0:(x.r.min+x.r.max)));
 el("damageCompare").innerHTML='<div class="scroll"><table><thead><tr><th>特技</th><th>推定ダメージ</th><th>MP</th><th>相手HP比</th></tr></thead><tbody>'+ranked.map(({m,r})=>'<tr><td><button class="damage-pick" data-move="'+esc(m.n)+'">'+esc(m.n)+'</button><br><small>'+esc(kinds[m.type])+' / '+esc(m.target)+'</small></td><td>'+esc(display(m,r))+'</td><td>'+(r.mp??"—")+'</td><td>'+(r.heal?'回復':hp?(100*r.max/hp).toFixed(1)+'%':"—")+'</td></tr>').join("")+'</tbody></table></div><small>候補 '+ranked.length+'技。ランダム技は1体に集中した場合。習得条件を指定しないと未習得技も含みます。</small>';
 el("damageCompare").querySelectorAll(".damage-pick").forEach(b=>b.addEventListener("click",()=>{moveSelect.value=b.dataset.move;damageRender();output.scrollIntoView({block:"start",behavior:"smooth"})}));
}
window.initDamage=function(){
 if(!dataset||!window.DQM4_EQUIPMENT){el("damageResult").textContent="ダメージ・装備DBの読込失敗。再読み込みしてください。";return}
 renderSide("da","攻撃側",0);renderSide("dd","防御側",1);["damageAtkBuff","damageDefBuff","damageWisBuff","damageResBuff"].forEach(id=>el(id).innerHTML=stageOpts());el("damageSkillList").innerHTML=[...new Set([...(window.DQM4_DATA?.talents||[]),...Object.keys(dataset.talents)])].map(x=>opt(x)).join("");el("damageLevel").innerHTML=[100,99,90,80,70,60,50,40,30,20,10,1].map(n=>opt(n)).join("");el("damageRound").innerHTML=[1,2,3,4,5,6,7,8,9,10].map(n=>opt(n)).join("");el("damageUses").innerHTML=[1,2,3,4,5,6,8,10].map(n=>opt(n)).join("");el("damage").addEventListener("change",damageRender);el("damageQuery").addEventListener("input",damageRender);refreshParty();damageRender();
};
window.refreshDamage=function(){if(el("daMonster")&&dataset){refreshParty();damageRender()}};
})();
