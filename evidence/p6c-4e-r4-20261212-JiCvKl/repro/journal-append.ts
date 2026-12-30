test("R4 F1 syntactically valid truncated journal silently loses history",async t=>{
 const f=await fixture(t),j=await crashAt(t,f,0);
 const changes=j.changes.filter(c=>c.after.key===f.main.threadId||c.after.key===key(f.main.threadId));
 assert.equal(changes.length,2);
 await writeFile(f.journal,JSON.stringify({...j,changes}));
 await f.reopen();
 assert.equal((await f.runs.read(projectId,f.main.threadId)).model,"gpt-6.1-terra");
 assert.equal((await f.runs.listAgents(projectId)).filter(a=>a.archived&&!a.parentThreadId&&!a.nodeTalk).length,0);
 assert.equal(!!(await f.runs.read(projectId,f.side.threadId)).archived,false);
 assert.equal(await exists(f.journal),false);
});
