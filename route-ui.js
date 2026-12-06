
(function(){
const E=id=>document.getElementById(id);let worker=null,ready=false;const statNames=["HP","MP","攻撃力","守備力","素早さ","賢さ"];let ancestors=Array(6).fill(""),routePlus=null,lastTarget="";
const normalizeAncestors=(a,G=window.DQM4Growth)=>Array.from({length:6},(_,i)=>Object.prototype.hasOwnProperty.call(G.families,a?.[i])?a[i]:"");
function currentMonster(){return window.DQM4_ROUTE_DATA.monsters.find(m=>String(m.id)===E("routeMon").value)}
function refreshFamilies(){const m=currentMonster(),G=window.DQM4Growth,valid=m?FamilyRules.compatible(m.n,ancestors):null;
for(let i=0;i<6;i++){const avail=m?FamilyRules.choices(m.n,ancestors,i):Object.keys(G.families);E("routeFamily"+i).innerHTML=["",...Object.keys(G.families)].map(f=>'<option value="'+esc(f)+'" '+(f===ancestors[i]?'selected ':'')+(f&&!avail.includes(f)?'disabled ':'')+'>'+esc(G.familyLabel(f)+(f&&!avail.includes(f)?'（条件外）':''))+'</option>').join("");}
const el=E("routeFamilyStatus");el.className=valid===false?"notice":"muted";el.textContent=valid===false?"現在の家系は登録配合と両立しません。該当欄を「なし」に戻すか、家系を全クリアしてください。":ancestors.some(f=>!f)?"「なし」は検索時に系統を指定しません。指定した枠だけを満たす配合を探します。":"6枠すべての系統を指定しています。登録配合に矛盾しない家系です（具体的な素材・スキルは検索で確認）。";
const rates=valid===false?Array(6).fill(0):G.lineage(ancestors),cap=m?[0,3,5,10,20,35,50,70,85,100][m.rank]:null,plus=routePlus??cap;
E("routeFamilyRates").textContent=(plus==null?"":"現在の系統補正（＋"+plus+"）："+rates.map((v,i)=>statNames[i]+" +"+(v*plus).toFixed(2)+"%").join(" / ")+"。 ")+"＋値を掛ける前："+rates.map((v,i)=>statNames[i]+" "+v.toFixed(2)+"%").join(" / ");}
function targetChanged(){const id=E("routeMon").value;if(id!==lastTarget){lastTarget=id;routePlus=null;ancestors=Array(6).fill("");refreshFamilies()}}
function bindFamilies(){for(let i=0;i<6;i++)E("routeFamily"+i).onchange=()=>{const m=currentMonster(),v=E("routeFamily"+i).value;if(!v||!m||FamilyRules.choices(m.n,ancestors,i).includes(v))ancestors[i]=v;refreshFamilies()};E("routeFamilyClear").onclick=()=>{ancestors=Array(6).fill("");refreshFamilies()};E("routeFamilyDefault").onclick=()=>{const m=currentMonster();ancestors=m?FamilyRules.defaultAncestors(m.n,window.DQM4Growth.presets.balanced):Array(6).fill("");refreshFamilies()};E("routeMon").onchange=targetChanged;lastTarget=E("routeMon").value;refreshFamilies()}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const opt=(n,id)=>'<option value="'+esc(id)+'">'+esc(n)+'</option>';
function filter(input,select,rows){const q=E(input).value.normalize("NFKC").toLowerCase().trim(),el=E(select),old=el.value;el.innerHTML=opt("選択してください","")+rows.filter(x=>x.n.toLowerCase().includes(q)).map(x=>opt(input==="routeMonQuery"?DQM4MonsterIcons.text(x):x.n,x.id)).join("");if(old&&[...el.options].some(o=>o.value===old))el.value=old;else if(q&&el.options.length===2)el.selectedIndex=1}

function partyImportValues(member,db,D,G){
 const key=s=>String(s??"").normalize("NFKC").trim();
 const name=db[member.id]?.n||member.monsterName||"";
 const target=D.monsters.find(m=>key(m.n)===key(name));
 const names=[0,1,2].map(i=>String(member.skills?.[i]??"").trim());
 const skills=names.map(n=>D.skills.find(s=>key(s.n)===key(n))?.id??null);
 return {target:target?.id??null,name,skills,names,ancestors:normalizeAncestors(Array.isArray(member.ancestors)?member.ancestors:member.lineage&&Object.values(member.lineage).some(v=>String(v)!=="")?[]:partyAncestors(member),G),manual:!Array.isArray(member.ancestors)&&!!member.lineage&&Object.values(member.lineage).some(v=>String(v)!=="")};
}
function partySources(){return [{id:"draft",label:"編集中："+(team.name||"名称未設定"),value:team},...saved.map((t,i)=>({id:"saved:"+i,label:"保存済み："+t.name,value:t}))]}
function refreshPartyPicker(){
 const el=E("routeParty"),old=el.value,options=partySources();el.innerHTML=options.map(t=>opt(t.label,t.id)).join("");
 if(options.some(t=>t.id===old))el.value=old;
 refreshPartyMembers();
}
function refreshPartyMembers(){
 const t=partySources().find(x=>x.id===E("routeParty").value)?.value,el=E("routePartyMember"),old=el.value;
 el.innerHTML=(t?.members||[]).map((m,i)=>opt((i+1)+". "+DQM4MonsterIcons.text(DB[m.id]||m.monsterName||"不明")+" ("+m.size+")",i)).join("");
 if([...el.options].some(x=>x.value===old))el.value=old;
 E("routePartyImport").disabled=!el.options.length;
}
function importParty(source,index){
 const t=partySources().find(x=>x.id===source)?.value,m=t?.members?.[index];if(!m)return;
 const D=window.DQM4_ROUTE_DATA,G=window.DQM4Growth,result=partyImportValues(m,DB,D,G);
 worker?.terminate();worker=null;E("routeRun").disabled=false;E("routeCancel").hidden=true;
 E("routeParty").value=source;refreshPartyMembers();E("routePartyMember").value=String(index);
 function setChoice(input,select,rows,id){
  E(input).value="";filter(input,select,rows);const el=E(select);
  if(id===null){el.value="";}else el.value=String(id);
 }
 setChoice("routeMonQuery","routeMon",D.monsters,result.target);
 const skills=D.skills.slice().sort((a,b)=>a.n.localeCompare(b.n,"ja"));
 for(let i=0;i<3;i++)setChoice("routeSkillQuery"+i,"routeSkill"+i,skills,result.skills[i]);
 ancestors=result.ancestors.slice();lastTarget=E("routeMon").value;routePlus=DB[m.id]?G.plus(DB[m.id],m.plus):null;refreshFamilies();
 const messages=[result.name+" ("+m.size+") を読み込みました。"];
 if(result.target===null)messages.push("モンスターが遺伝DBに未登録です。選び直してください。");
 for(let i=0;i<3;i++)if(result.skills[i]===null)messages.push("スキル"+(i+1)+"："+(result.names[i]||"未設定")+"。選び直してください。");
 if(result.manual)messages.push("旧手入力補正は家系に変換できません。系統を選択してください。");else messages.push("両親・祖父母の6枠をそのまま読み込みました。");
 E("routePartyStatus").textContent=messages.join(" ");
 E("routeResult").textContent="読み込んだ条件を確認して「最短候補を検索」を押してください。素材の所持条件は変更していません。";
}

function init(){if(ready){refreshPartyPicker();return;}const D=window.DQM4_ROUTE_DATA;if(!D){E("routeResult").textContent="配合DBの読込失敗";return}ready=true;const mons=D.monsters,skills=D.skills.slice().sort((a,b)=>a.n.localeCompare(b.n,"ja"));filter("routeMonQuery","routeMon",mons);E("routeMonQuery").oninput=()=>{filter("routeMonQuery","routeMon",mons);targetChanged()};for(let i=0;i<3;i++){const a="routeSkillQuery"+i,b="routeSkill"+i;filter(a,b,skills);E(a).oninput=()=>filter(a,b,skills)}const m=mons.find(x=>x.n==="真邪黒鳥テペル");if(m)E("routeMon").value=m.id;["すばやさアップ4","絶望","かしこさアップ4"].forEach((s,i)=>{const z=skills.find(x=>x.n===s);if(z)E("routeSkill"+i).value=z.id});bindFamilies();refreshPartyPicker();E("routeParty").onchange=refreshPartyMembers;E("routePartyImport").onclick=()=>{if(E("routePartyMember").value!=="")importParty(E("routeParty").value,+E("routePartyMember").value)};E("routeRun").onclick=run;E("routeCancel").onclick=()=>{worker?.terminate();worker=null;E("routeRun").disabled=false;E("routeCancel").hidden=true;E("routeResult").textContent="探索を中止しました。"}}
function run(){const D=window.DQM4_ROUTE_DATA;const query={target:+E("routeMon").value,skills:[0,1,2].map(i=>+E("routeSkill"+i).value),source:E("routeSource").value,bonuses:[],ancestors:ancestors.slice(),useSpecialProof:E("routeSpecialProof").checked};if(currentMonster()&&FamilyRules.compatible(currentMonster().n,ancestors)===false){E("routeResult").textContent="登録配合と両立しない家系です。系統を確認してください。";return}if(E("routeMon").value===""||[0,1,2].some(i=>E("routeSkill"+i).value==="")||new Set(query.skills).size!==3||!D.monsters.some(m=>m.id===query.target)||query.skills.some(x=>!D.skills.some(s=>s.id===x))){E("routeResult").textContent="モンスターと異なる3スキルを選んでください。";return}worker?.terminate();E("routeRun").disabled=true;E("routeCancel").hidden=false;E("routeResult").textContent="登録配合を探索中…（進化スキルを含む場合は時間がかかります。中止できます）";try{worker=new Worker("./route-worker.js?v=113");worker.onmessage=e=>{worker.terminate();worker=null;E("routeRun").disabled=false;E("routeCancel").hidden=true;render(e.data,query)};worker.onerror=e=>{worker?.terminate();worker=null;E("routeRun").disabled=false;E("routeCancel").hidden=true;E("routeResult").textContent="探索エラー。ページを再読み込みしてください。"};worker.postMessage(query)}catch(e){E("routeRun").disabled=false;E("routeCancel").hidden=true;E("routeResult").textContent="ブラウザで探索を起動できませんでした。"}}
function materialAcquisition(p,m,skillName){const random=!!m?.extra&&m.extra!==m.skill&&p.skills.includes(m.extra);if(random)return {label:"野生スカウト（ランダムスキル）",detail:"配合で作るだけでは習得しません。「"+skillName(m.extra)+"」を持つ個体をスカウトするか、すでに所持している同スキル持ちを使ってください。仲間にしたらスキルを確認してください。",place:m.places?.join(" / ")||"入手場所要確認",random:true};return {label:(p.skills.length&&p.skills.every(id=>id===m?.skill)?"固有スキル（確定） / ":"")+(p.owned?"入手済みと仮定":p.where?"スカウト候補":"入手場所要確認"),place:p.owned?"":p.where||"",detail:"",random:false}}
function render(r,q){const D=window.DQM4_ROUTE_DATA,M=new Map(D.monsters.map(m=>[m.id,m])),S=new Map(D.skills.map(s=>[s.id,s])),n=id=>id===null?"任意の子（4体配合用）":M.get(id)?.n||"不明",mh=id=>DQM4MonsterIcons.html(M.get(id)||n(id)),sn=id=>S.get(id)?.n||"不明",tags=a=>a.length?a.map(x=>'<span class="tag">'+esc(sn(x))+'</span>').join(""):"<small>指定スキルなし</small>";if(r.error){E("routeResult").textContent=r.error;return}let out='<h3>'+mh(q.target)+'</h3><div>'+tags(q.skills)+'</div>';
 if(r.sourcePreference){const s=r.sourcePreference;out+='<p class="muted">素材優先：'+(s.stage==='guaranteed'?'固有スキルのみの探索':s.missing.length?'固有スキルと登録進化だけでは入手元を確認できないスキルがあるため、ランダム素材も許可':'固有スキルだけでは探索範囲内に候補が見つからず、ランダム素材も許可')+'。'+(s.missing.length?'対象：'+s.missing.map(id=>esc(sn(id))).join('・')+'。':'')+'</p>'}
 if(q.ancestors?.some(Boolean))out+='<p>指定家系：'+q.ancestors.map((f,i)=>esc((i<2?"親"+(i+1):"祖父母"+(i-1))+"："+(f||"指定なし"))).join(" / ")+'</p>';if(r.diagnostics?.special?.length){out+='<h3>特殊スキルの入手</h3>'+r.diagnostics.special.map(s=>'<div class="panel"><b>'+esc(s.n)+'</b><p>証：'+esc(s.proof)+'（'+esc(s.method||"ちいさなメダル"+s.medals+"枚の報酬")+'）。<a href="'+esc(s.url)+'" target="_blank" rel="noopener">入手方法</a></p></div>').join("")}if(r.diagnostics?.conflict){const d=r.diagnostics;out+='<p class="notice">家系条件の不一致：完成モンスターは'+esc(d.targetFamily)+'系。新規に作る配合レシピがDBにないため、同種を親にするルートでは '+d.blocked.map(x=>esc(x.name)+(x.mode===2?"＋":"")).join("・")+' の両親条件を満たせません。</p><p>この条件を外すか、別の能力に変更してください。未登録の特殊配合が存在する可能性は残ります。</p>'}if(r.plan){out+='<p class="big">'+r.plan.cost+'回の配合</p><p class="muted">'+(r.heuristic?"条件を満たす配合候補（候補圧縮による探索・最短保証なし）":r.complete?"旧探索の登録条件内で最少":"探索上限までに発見した候補")+'</p>';if(r.pedigree){const p=r.pedigree,tree=[r.plan.a,r.plan.b,r.plan.a?.a,r.plan.a?.b,r.plan.b?.a,r.plan.b?.b];out+='<h3>完成時の家系</h3><div class="grid">'+tree.map((x,i)=>'<div class="stat"><small>'+(i<2?"親"+(i+1):"祖父母"+(i-1))+'</small><b style="font-size:14px">'+(x?mh(x.id):"未指定")+'</b><small>'+esc(p.names[i])+'</small></div>').join("")+'</div><p>'+(p.diverse?"祖父母4系統ボーナスあり":"祖父母4系統ボーナスなし／未確認")+'</p><div class="scroll"><table><thead><tr><th>能力</th><th>＋1あたり</th><th>素材＋0・両親Lv100想定で＋'+p.routePlus+'</th><th>MAX＋'+p.maxPlus+'時</th></tr></thead><tbody>'+p.rates.map((v,i)=>'<tr><td>'+statNames[i]+'</td><td>'+v.toFixed(2)+'%</td><td>+'+(v*p.routePlus).toFixed(2)+'%</td><td>+'+(v*p.maxPlus).toFixed(2)+'%</td></tr>').join("")+'</tbody></table></div><p class="muted">素材の＋値は0と仮定し、各配合の親をLv100にした場合の到達見込み。MAX欄は同じ家系で上限まで上げた参考値。未指定の祖父母は補正0として計算。'+(p.routePlus<p.maxPlus?" この配合順だけでは＋値MAXに届かないため、最終配合前に親の＋値を別途育成してください（追加配合は回数に含まない）。":"")+'</p>'}const steps=[],materials=[];function visit(p){if(p.kind==="source"){const k=materials.length+1;materials.push(p);return "素材"+k}const a=visit(p.a),b=visit(p.b),i=steps.length+1;steps.push({p,a,b,i});return "手順"+i}
 visit(r.plan);out+='<h3>必要な素材</h3>'+materials.map((p,i)=>{const a=materialAcquisition(p,M.get(p.id),sn);return '<div class="panel" style="padding:10px"><b>素材'+(i+1)+'：'+mh(p.id)+'</b><div>'+tags(p.skills)+'</div><small>'+esc(a.label)+(a.place?' / '+esc(a.place):'')+'</small>'+(a.random?'<p class="notice">'+esc(a.detail)+'</p>':'')+'</div>'}).join("");out+='<h3>配合順</h3>'+steps.map(({p,a,b,i})=>'<div class="panel" style="padding:12px"><b>'+i+'. '+mh(p.a.id)+' × '+mh(p.b.id)+'</b><br><small>'+a+' ＋ '+b+(p.kind==="quad"?" / 4体配合":p.kind==="same"?" / 親と同じ種族を選択":"")+'</small><h3 style="margin-top:8px">→ '+mh(p.id)+'</h3><div>'+tags(p.skills)+'</div>'+((p.evolved||[]).map(x=>'<p class="notice">'+x.from.map(z=>esc(sn(z))+' '+(S.get(z)?.sp||"要確認")+'SP').join(" ＋ ")+' を配合前に最大まで振る → '+esc(sn(x.id))+'</p>').join(""))+'<small>指定スキルを引き継ぎ、空き枠は任意。</small></div>').join("")}
 else{out+='<p class="notice">指定スキルと系統条件を満たすルートは'+(r.heuristic?"今回の探索候補からは見つかりませんでした。素材条件や系統条件を変えて試してください。配合不可能とは断定できません。":r.complete?"登録済み条件内では見つかりませんでした。":"探索上限に達しました。配合が不可能という意味ではありません。")+'</p>';if(r.missing?.length)out+='<p>素材データ不足：'+r.missing.map(x=>esc(sn(x))).join("、")+'</p>';}
 if(r.plan&&r.postProof?.length)out+='<h3>最後に証を使用</h3><p>配合で得た指定スキルを残し、不要な枠を以下の証で入れ替えます。</p>'+r.postProof.map(s=>'<p><b>'+esc(s.proof)+' → '+esc(s.n)+'</b></p>').join("")+'<small>証を所持・入手できる場合の候補。証の消費は配合回数に含めません。</small>';if(r.scrollAlternative)out+='<details open><summary>配合を減らす別案：スキルの証</summary><p>対象モンスターをすでに所持し、以下の証をすべて入手できる場合は、配合なしで直接習得できます。系統条件は別途満たす必要があります。証の入手可否や費用は別途確認してください。</p><p>'+r.scrollAlternative.map(esc).join(" / ")+'</p></details>';
 out+='<small>素材候補 '+r.baseCount+'種 / 必要スキルの探索範囲 '+r.closure+'種。素材のスカウト、レベル上げ、SP稼ぎの時間は回数に含みません。親と同じ種族を再選択する配合にも対応。系統条件つき探索は候補を圧縮しているため、全家系・全組み合わせの最短や最大補正は保証しません。配合の＋値条件つき5件、登録済みの能力アップ1は野生スカウト時のランダムスキルとして扱います。所持済みの場合も指定スキルを持つ個体が必要です。未収録の初期スキル・お見合い・卵からの遺伝は探索外（登録済み卵限定SPの証ルートは別途表示）。系統配合はDB記載ランクで両親を選ぶ保守的条件。実機未検証。</small>';E("routeResult").innerHTML=out}
window.initRoute=init;window.importRouteParty=(source,index)=>{init();if(ready)importParty(source,index)};
})();