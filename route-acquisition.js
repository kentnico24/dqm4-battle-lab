(function(root){
function searchPreferred(D,query,config={}){
 const wanted=new Set(query.skills);let changed=true;
 while(changed){changed=false;for(const e of D.evo)if(wanted.has(e.c))for(const id of e.p)if(!wanted.has(id)){wanted.add(id);changed=true}}
 const guaranteed=new Set(D.monsters.map(m=>m.skill).filter(Boolean));changed=true;
 while(changed){changed=false;for(const e of D.evo)if(!guaranteed.has(e.c)&&e.p.every(id=>guaranteed.has(id))){guaranteed.add(e.c);changed=true}}
 const relevant=D.monsters.filter(m=>m.extra&&m.places.length&&wanted.has(m.extra)&&m.extra!==m.skill);
 const missing=query.skills.filter(id=>!guaranteed.has(id));
 const variant=keep=>({...D,monsters:D.monsters.map(m=>m.extra&&!keep(m)?{...m,extra:null}:m)});
 const attempts=[];
 function run(data,stage){
  let r=root.DQM4Pedigree.solve(data,query,config);
  if(!r.plan&&!r.error&&!query.bonuses?.length&&!query.ancestors?.some(Boolean)&&root.DQM4Route&&query.skills.length===3){const old=root.DQM4Route.solve(data,query,{ms:config.ms||8000,operations:40000000});if(old.plan)r=old}
  attempts.push({stage,found:!!r.plan,stopped:!!r.stopped});return r
 }
 let result;
 if(!missing.length){result=run(variant(()=>false),"guaranteed");if(result.plan||result.error||!relevant.length)return {...result,sourcePreference:{stage:"guaranteed",attempts,missing}}}
 const unavoidable=relevant.filter(m=>!guaranteed.has(m.extra));
 if(unavoidable.length&&unavoidable.length<relevant.length){result=run(variant(m=>wanted.has(m.extra)&&!guaranteed.has(m.extra)),"necessary-random");if(result.plan||result.error)return {...result,sourcePreference:{stage:"necessary-random",attempts,missing}}}
 result=run(variant(m=>wanted.has(m.extra)),"random-fallback");
 return {...result,sourcePreference:{stage:"random-fallback",attempts,missing}};
}

function plan(D,q,config={}){
 const target=D.monsters.find(m=>m.id===q.target),all=q.skills||[],special=(D.specialAcquisition||[]).filter(s=>all.includes(s.id)),post=q.useSpecialProof!==false?special:[],goal=all.filter(id=>!post.some(s=>s.id===id));
 if(!target||all.length!==3||new Set(all).size!==3||all.some(id=>!D.skills.some(s=>s.id===id)))return{error:"異なる3スキルを選択してください"};
 const flags=[[],[1,0,0,0,1,1],[1,1,1,0,0,0],[0,0,0,1,1,1],[0,1,0,1,1,0],[0,0,1,1,0,1],[0,1,1,1,0,0],[1,1,0,0,1,0],[1,0,1,0,0,1]];
 const names=["HP","MP","攻撃力","守備力","素早さ","賢さ"],b=q.bonuses||[],blocked=b.filter(x=>flags[target.family]?.[x.stat]!==1);
 const direct=D.recipes.filter(r=>r.c===target.id);
 const conflict=blocked.length>0&&direct.length===0;
 const diagnostics={special,post,conflict,blocked:conflict?blocked.map(x=>({stat:x.stat,mode:x.mode,name:names[x.stat]})):[],targetFamily:root.DQM4Pedigree.familyNames[target.family],collab:target.no>573};
 if(conflict)return {plan:null,heuristic:true,complete:false,stopped:false,baseCount:D.monsters.filter(m=>q.source==="all"||m.places.length||(q.source==="owned"&&m.id===target.id)).length,closure:all.length,diagnostics,missing:[]};
 const query={...q,skills:goal};let r=searchPreferred(D,query,config);
 if(r.plan&&post.length&&!goal.every(id=>r.plan.skills.includes(id)))return{error:"遺伝と証の組み合わせを検証できませんでした。"};
 r.diagnostics=diagnostics;r.postProof=post;r.missing=(r.missing||[]).filter(id=>!special.some(s=>s.id===id));if(post.length)r.scrollAlternative=null;return r;
}
root.DQM4Acquisition={plan,searchPreferred};
})(typeof self!=="undefined"?self:globalThis);