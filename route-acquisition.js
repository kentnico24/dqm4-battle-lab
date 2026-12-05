(function(root){
function plan(D,q,config={}){
 const target=D.monsters.find(m=>m.id===q.target),all=q.skills||[],special=(D.specialAcquisition||[]).filter(s=>all.includes(s.id)),post=q.useSpecialProof!==false?special:[],goal=all.filter(id=>!post.some(s=>s.id===id));
 if(!target||all.length!==3||new Set(all).size!==3||all.some(id=>!D.skills.some(s=>s.id===id)))return{error:"異なる3スキルを選択してください"};
 const flags=[[],[1,0,0,0,1,1],[1,1,1,0,0,0],[0,0,0,1,1,1],[0,1,0,1,1,0],[0,0,1,1,0,1],[0,1,1,1,0,0],[1,1,0,0,1,0],[1,0,1,0,0,1]];
 const names=["HP","MP","攻撃力","守備力","素早さ","賢さ"],b=q.bonuses||[],blocked=b.filter(x=>flags[target.family]?.[x.stat]!==1);
 const direct=D.recipes.filter(r=>r.c===target.id);
 const conflict=blocked.length>0&&direct.length===0;
 const diagnostics={special,post,conflict,blocked:conflict?blocked.map(x=>({stat:x.stat,mode:x.mode,name:names[x.stat]})):[],targetFamily:root.DQM4Pedigree.familyNames[target.family],collab:target.no>573};
 if(conflict)return {plan:null,heuristic:true,complete:false,stopped:false,baseCount:D.monsters.filter(m=>q.source==="all"||m.places.length||(q.source==="owned"&&m.id===target.id)).length,closure:all.length,diagnostics,missing:[]};
 const query={...q,skills:goal};let r=root.DQM4Pedigree.solve(D,query,config);
 if(!r.plan&&!r.error&&!b.length&&!q.ancestors?.some(Boolean)&&!post.length&&root.DQM4Route){const old=root.DQM4Route.solve(D,query,{ms:8000,operations:40000000});if(old.plan)r=old}
 if(r.plan&&post.length&&!goal.every(id=>r.plan.skills.includes(id)))return{error:"遺伝と証の組み合わせを検証できませんでした。"};
 r.diagnostics=diagnostics;r.postProof=post;r.missing=(r.missing||[]).filter(id=>!special.some(s=>s.id===id));if(post.length)r.scrollAlternative=null;return r;
}
root.DQM4Acquisition={plan};
})(typeof self!=="undefined"?self:globalThis);