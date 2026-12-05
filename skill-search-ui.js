(function(){
const E=id=>document.getElementById(id),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let initialized=false,current=null;
const stats=["HP","MP","攻撃力","守備力","すばやさ","かしこさ"];
const option=(n,id)=>'<option value="'+esc(id)+'">'+esc(n)+'</option>';
function init(){
 if(initialized)return;
 const data=window.DQM4_SKILL_DATA;if(!data?.length||!window.DQM4SkillSearch){E("skillFindResults").textContent="スキルDBを読み込めません。再読み込みしてください。";return}
 initialized=true;
 for(const id of ["skillFindQuery","skillFindMode","skillFindMatch","skillFindSort"])E(id).addEventListener(id==="skillFindQuery"?"input":"change",render);
 E("skillFindClear").onclick=()=>{E("skillFindQuery").value="";render()};
 E("skillFindBrowse").innerHTML='<option value="">スキルを選択</option>'+data.slice().sort((a,b)=>a.n.localeCompare(b.n,"ja")).map(s=>option(s.n,s.id)).join("");
 E("skillFindBrowse").onchange=()=>{const id=E("skillFindBrowse").value;if(id)detail(+id,true)};
 render();
}
function render(){
 const data=window.DQM4_SKILL_DATA,mode=E("skillFindMode").value,query=E("skillFindQuery").value;
 const rows=window.DQM4SkillSearch.search(data,query,mode,E("skillFindMatch").value,E("skillFindSort").value);
 E("skillFindCount").textContent=rows.length+"件 / "+data.length+"スキル";
 E("skillFindResults").innerHTML=rows.length?rows.map(({s,found,sp})=>'<button type="button" data-skill="'+s.id+'" class="skill-find-row" style="display:block;width:100%;text-align:left;margin:6px 0;padding:11px"><div class="row"><b class="grow">'+esc(s.n)+'</b>'+(sp!==null?'<b style="color:#76dec5">'+sp+' SP</b>':'<small>最大 '+s.max+' SP</small>')+'</div>'+(found.length?'<small>'+found.map(e=>esc(e.n)+' '+e.sp+'SP').join(" / ")+'</small>':'')+(s.evo.length?'<br><small>進化スキル</small>':'')+'</button>').join(""):'<p class="muted">該当するスキルがありません。表記を変えるか、検索条件を見直してください。</p>';
 E("skillFindResults").querySelectorAll("button[data-skill]").forEach(b=>b.onclick=()=>detail(+b.dataset.skill,true));
 if(current!==null&&!rows.some(x=>x.s.id===current)){current=null;E("skillFindDetail").hidden=true;E("skillFindBrowse").value=""}
}
function detail(id,scroll){
 const data=window.DQM4_SKILL_DATA,D=window.DQM4_ROUTE_DATA,M=new Map(D.monsters.map(x=>[x.id,x])),S=new Map(data.map(x=>[x.id,x])),s=S.get(id);if(!s)return;
 current=id;E("skillFindBrowse").value=String(id);
 const query=E("skillFindQuery").value,mode=E("skillFindMode").value,found=window.DQM4SkillSearch.search([s],query,mode,E("skillFindMatch").value)[0]?.found||[];
 const highlights=new Set(found.map(x=>x.type+":"+x.id+":"+x.sp));
 const link=(id)=>'<button type="button" data-open-skill="'+id+'" style="margin:3px 0">'+esc(S.get(id)?.n||"不明")+'</button>';
 const totals=stats.map((n,i)=>s.entries.reduce((a,e)=>a+(e.stat?.[i]||0),0));
 let out='<div class="row"><h2 class="grow">'+esc(s.n)+'</h2><button id="skillFindClose">閉じる</button></div><p>最大 '+s.max+' SP / '+s.entries.length+'段階</p>';
 if(totals.some(Boolean))out+='<div class="stats">'+totals.map((v,i)=>v?'<div class="stat"><small>'+stats[i]+'</small><b>+'+v+'</b></div>':"").join("")+'</div>';
 out+='<div class="scroll"><table><thead><tr><th>必要SP（累計）</th><th>習得内容</th><th>分類 / MP</th></tr></thead><tbody>'+s.entries.map(e=>'<tr'+(highlights.has(e.type+":"+e.id+":"+e.sp)?' style="background:rgba(118,222,197,.13)"':'')+'><td><b>'+e.sp+'</b></td><td>'+esc(e.n)+'</td><td><small>'+(e.type==="move"?esc(e.kind)+(e.mp===null?"":" / "+e.mp):e.type==="stat"?"能力上昇":"特性")+'</small></td></tr>').join("")+'</tbody></table></div>';
 out+='<h3 style="margin-top:18px">進化条件</h3>';
 if(s.evo.length){out+='<p>次のいずれかの組み合わせを満たして配合し、子の継承候補から選択してください。</p>'+s.evo.map((p,i)=>'<div class="panel" style="padding:10px;margin:8px 0"><small>条件 '+(i+1)+'</small><div>'+p.map(t=>link(t)+' <b>'+ (S.get(t)?.max??"未確認")+' SP</b>').join(' ＋ ')+'</div><small>各スキルの親2体合計SPを最大にする（同じスキルは合算可）。</small></div>').join("")}else out+='<p class="muted">進化元の登録なし。</p>';
 if(s.next.length)out+='<h3>進化先</h3><div>'+s.next.map(link).join(" ")+'</div><small>進化先を選ぶと、その進化条件を表示します。</small>';
 out+='<h3 style="margin-top:18px">入手候補</h3>';
 if(s.holders.length)out+='<p><b>固有スキル所持モンスター（'+s.holders.length+'種）</b></p><div>'+s.holders.map(x=>'<span class="tag">'+DQM4MonsterIcons.html(M.get(x)||"不明")+'</span>').join("")+'</div>';
 if(s.egg)out+='<p>卵限定フラグあり（公開DB）</p>';
 if(s.scroll)out+='<p>証の登録：'+esc(s.scroll)+'（入手可否・入手先は別途確認）</p>';
 if(!s.holders.length&&!s.scroll&&!s.egg&&!s.evo.length)out+='<p class="muted">入手経路データ未登録。</p>';
 out+='<div class="row" style="margin-top:12px"><button id="skillFindRoute" class="primary">このスキルを遺伝検索へ</button><select id="skillFindSlot" aria-label="遺伝検索のスキル枠">'+[0,1,2].map(i=>option("スキル枠"+(i+1),i)).join("")+'</select></div><small>指定した枠だけを変更します。完成モンスターや他の枠は保持します。</small>';
 const el=E("skillFindDetail");el.hidden=false;el.innerHTML=out;
 el.querySelectorAll("[data-open-skill]").forEach(b=>b.onclick=()=>detail(+b.dataset.openSkill,true));
 E("skillFindClose").onclick=()=>{el.hidden=true;current=null;E("skillFindBrowse").value=""};
 E("skillFindRoute").onclick=()=>{const i=+E("skillFindSlot").value;tab("route");const q=E("routeSkillQuery"+i),select=E("routeSkill"+i);if(!q||!select)return;q.value="";q.dispatchEvent(new Event("input"));select.value=String(id);const result=E("routeResult");if(result)result.textContent="スキル枠"+(i+1)+"に「"+s.n+"」を設定しました。条件を確認して検索してください。";select.scrollIntoView({block:"center",behavior:"smooth"})};
 if(scroll)el.scrollIntoView({block:"start",behavior:"smooth"});
}
window.initSkillFind=init;
})();