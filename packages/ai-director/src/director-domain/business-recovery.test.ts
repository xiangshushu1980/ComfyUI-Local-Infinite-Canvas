import {test} from "node:test";
import {DirectorLoopLock} from "./director-loop-lock.js";
import assert from "node:assert/strict";
import {mkdtempSync,mkdirSync,cpSync,rmSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {TaskStore} from "./task-store.js";
import {StoryRegistry} from "./story-registry.js";
import {verifyIdentityRestore,transferIdentityRestore} from "./business-recovery.js";

test("offline recovery refuses older story or registry history and preserves latest allocation",()=>{
    const root=mkdtempSync(join(tmpdir(),"war162-recovery-"));
    const binding={projectId:"recovery-story",canvasId:"recovery-canvas"};
    const paths=(key:string)=>({story:join(root,key,"story"),workspace:join(root,key,"workspace")});
    const current=paths("current"),same=paths("same"),old=paths("old"),registryOld=paths("registry-old");
    const registry=()=>new StoryRegistry(current.workspace);
    const createTask=(commandId:string)=>{
        const s=new TaskStore(current.story);
        try{return s.startProcess({...binding,commandId,tasks:[{key:"one",role:"director",executor:"codex",targetId:"scene",expectedParent:null,policy:"local",parameters:"{}",inputs:[],dependencies:[]}]});}
        finally{s.close();}
    };
    function copy(to:ReturnType<typeof paths>){cpSync(current.story,to.story,{recursive:true});cpSync(current.workspace,to.workspace,{recursive:true});}
    try{
        mkdirSync(current.workspace,{recursive:true});
        const r=registry();r.initialize();assert.equal(r.register(binding.projectId,binding.canvasId).ordinal,1);
        const s=new TaskStore(current.story);
        try{s.createProject(binding.projectId,binding.canvasId);s.createObject(binding.projectId,binding.canvasId,"scene","scene");}finally{s.close();}
        const t1=createTask("first");
        copy(old);
        const t2=createTask("second");
        copy(same);copy(registryOld);
        const exact=verifyIdentityRestore(current,same,binding);assert.equal(exact.identityHistoryMatches,true);assert.equal(exact.counts.tasks,2);
        assert.throws(()=>verifyIdentityRestore(current,old,binding),/business identity history differs/);
        assert.throws(()=>verifyIdentityRestore(current,current,binding),/independently staged/);
        assert.equal(r.register("future","future-canvas").ordinal,2);
        assert.throws(()=>verifyIdentityRestore(current,registryOld,binding),/workspace registry history differs$/);
        assert.equal(r.register("next","next-canvas").ordinal,3);
        assert.equal(r.read("future","future-canvas").ordinal,2);
        const t3=createTask("third"),reopened=new TaskStore(current.story);
        try{
            assert.equal(reopened.resolveBusiness(binding,"T01").taskId,t1.tasks[0].id);
            assert.equal(reopened.resolveBusiness(binding,"T02").taskId,t2.tasks[0].id);
            assert.equal(reopened.resolveBusiness(binding,"T03").taskId,t3.tasks[0].id);
        }finally{reopened.close();}
        writeFileSync(join(same.story,"director-loop.lock"),"");
        const lock=new DirectorLoopLock(same.story);
        try{assert.throws(()=>verifyIdentityRestore(current,same,binding),/stop Director runtime/);}finally{lock.close();}
    }finally{rmSync(root,{recursive:true,force:true});}
});

test("explicit authority binding and verified transfer reject duplicate and stale roots",()=>{
    const root=mkdtempSync(join(tmpdir(),"war162-authority-"));
    const b={projectId:"authority-story",canvasId:"authority-canvas"};
    const path=(name:string)=>({story:join(root,name,"story"),workspace:join(root,name,"workspace")});
    const a=path("a"),candidate=path("candidate"),older=path("older");
    try{
        mkdirSync(a.workspace,{recursive:true});
        const registry=new StoryRegistry(a.workspace);registry.initialize();registry.register(b.projectId,b.canvasId);
        const s=new TaskStore(a.story);try{s.createProject(b.projectId,b.canvasId);s.createObject(b.projectId,b.canvasId,"scene","scene");}finally{s.close();}
        assert.throws(()=>registry.assertAuthority(b.projectId,b.canvasId,a.story),/not bound/);
        assert.equal(registry.bindAuthority(b.projectId,b.canvasId,a.story).ordinal,1);
        cpSync(a.story,older.story,{recursive:true});cpSync(a.workspace,older.workspace,{recursive:true});
        const edit=new TaskStore(a.story);
        try{edit.startProcess({...b,commandId:"first",tasks:[{key:"one",role:"director",executor:"codex",targetId:"scene",expectedParent:null,policy:"local",parameters:"{}",inputs:[],dependencies:[]}]});}finally{edit.close();}
        cpSync(a.story,candidate.story,{recursive:true});cpSync(a.workspace,candidate.workspace,{recursive:true});
        assert.throws(()=>registry.assertAuthority(b.projectId,b.canvasId,candidate.story),/root mismatch/);
        assert.throws(()=>registry.bindAuthority(b.projectId,b.canvasId,candidate.story),/verified transfer required/);
        assert.throws(()=>transferIdentityRestore(a,older,b),/history differs/);
        assert.equal(registry.assertAuthority(b.projectId,b.canvasId,a.story).ordinal,1);
        const lock=new DirectorLoopLock(candidate.story);
        try{assert.throws(()=>transferIdentityRestore(a,candidate,b),/EEXIST/);}finally{lock.close();}
        assert.equal(transferIdentityRestore(a,candidate,b).authorityTransferred,true);
        assert.throws(()=>registry.assertAuthority(b.projectId,b.canvasId,a.story),/root mismatch/);
        assert.equal(registry.assertAuthority(b.projectId,b.canvasId,candidate.story).ordinal,1);
        assert.throws(()=>transferIdentityRestore(a,older,b),/root mismatch/);
    }finally{rmSync(root,{recursive:true,force:true});}
});
