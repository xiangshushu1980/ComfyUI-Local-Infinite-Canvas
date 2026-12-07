import {test} from "node:test";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {mkdtempSync,mkdirSync,rmSync,writeFileSync,statSync,symlinkSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {DirectorLoopLock} from "./director-loop-lock.js";
import {PersonalCanvasPool} from "../director-service/personal-canvas-pool.js";
import {StoryRegistry} from "./story-registry.js";

test("stable inode, legacy empty/stale PID contents, contention and release",()=>{
 const root=mkdtempSync(join(tmpdir(),"war175-lock-")),file=join(root,"director-loop.lock");
 try{
  writeFileSync(file,"");const inode=statSync(file).ino;
  const lock=new DirectorLoopLock(root);
  try{assert.throws(()=>new DirectorLoopLock(root),/occupied lock/);}finally{lock.close();}
  writeFileSync(file,JSON.stringify({pid:process.pid,bootId:"previous-boot"}));
  const next=new DirectorLoopLock(root);next.close();
  assert.equal(statSync(file).ino,inode);
  rmSync(file);symlinkSync("/dev/null",file);
  assert.throws(()=>new DirectorLoopLock(root));
 }finally{rmSync(root,{recursive:true,force:true});}
});

test("SIGKILL frees all story locks, duplicate pool blocked, data survives",async()=>{
 const root=mkdtempSync(join(tmpdir(),"war175-pool-"));
 const module=new URL("../director-service/personal-canvas-pool.ts",import.meta.url).href;
 const child=spawn(process.execPath,["--import","tsx","--input-type=module","-e",
  "import {PersonalCanvasPool} from "+JSON.stringify(module)+";const p=new PersonalCanvasPool(process.argv[1]);p.prepare('war175-A').importScriptSource('原文 A');p.prepare('war175-B').importScriptSource('原文 B');console.log('READY');setInterval(()=>{},1000);",root],
  {stdio:["ignore","pipe","inherit"]});
 const exited=once(child,"exit");
 let pool:PersonalCanvasPool|undefined;
 try{
  await new Promise<void>((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error("child readiness timeout")),15000);
   let output="";child.stdout.on("data",d=>{output+=d;if(output.includes("READY")){clearTimeout(timer);resolve();}});
   child.once("exit",code=>{clearTimeout(timer);reject(Error("child exited "+code));});
   child.once("error",e=>{clearTimeout(timer);reject(e);});
  });
  assert.throws(()=>new PersonalCanvasPool(root),/occupied lock/);
  child.kill("SIGKILL");assert.equal((await exited)[1],"SIGKILL");
  const registry=new StoryRegistry(join(root,"registry"));
  assert.equal(registry.list().length,2);
  // Simulate the old empty files found after a machine reboot.
  for(const e of registry.list())writeFileSync(join(e.authorityRoot!,"director-loop.lock"),"");
  pool=new PersonalCanvasPool(root);
  assert.equal(pool.lookup("war175-A")?.readScriptSource()?.text,"原文 A");
  assert.equal(pool.lookup("war175-B")?.readScriptSource()?.text,"原文 B");
  await pool.stop();pool=new PersonalCanvasPool(root);
  assert.equal(pool.lookup("war175-B")?.readScriptSource()?.text,"原文 B");
 }finally{
  if(child.exitCode===null&&child.signalCode===null){child.kill("SIGKILL");await exited;}
  await pool?.stop();rmSync(root,{recursive:true,force:true});
 }
});
