import os from "node:os";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { createHiveServiceProvider } from "./hive-service-provider.js";
import {createHiveExecutionGate,createExecutionJournal} from "./hive-execution-gate.js";

// Process-level opt-in only. The endpoint and persistent execution journal are
// shared by all local standalone invocations; neither comes from request/env data.
export function standaloneHiveOptions({args=process.argv.slice(2),home=os.userInfo().homedir,comfyUrl=process.env.COMFY_URL||"http://127.0.0.1:8188"}={}){
  if(!args.length)return {};
  if(args.length!==1||!["--enable-hive-execution","--reconcile-hive-execution"].includes(args[0]))throw Error("Unknown Gateway startup argument");
  if(String(comfyUrl).replace(/\/+$/,"")!=="http://127.0.0.1:8188")throw Error("Standalone Hive requires the fixed configured ComfyUI origin");
  const base="http://127.0.0.1:8188";
  const provider=createHiveServiceProvider({
    baseUrl:base,
    readinessConfig:path.join(home,"projects/hivemind/config/resource-backends.json"),
    cliPath:path.join(home,"projects/hivemind/bin/hive-resource"),
  });
  return {comfyUrl:base,hiveProvider:provider,hiveJournalDir:path.join(home,".local/state/canvas-lab/gateway-hive-execution"),reconcileOnly:args[0]==="--reconcile-hive-execution"};
}


// Hold a kernel flock for the process lifetime. Both the real service and
// offline reconciliation use this same journal lock. No stale PID/file cleanup.
export function lockStandaloneHiveJournal(dir){
  fs.mkdirSync(dir,{recursive:true,mode:0o700});
  const fd=fs.openSync(path.join(dir,"standalone.lock"),"a+",0o600);
  try{
    execFileSync("/usr/bin/flock",["-n","3"],{stdio:["ignore","ignore","pipe",fd]});
  }catch(e){fs.closeSync(fd);throw Error("Hive execution journal already locked or flock unavailable",{cause:e});}
  return ()=>fs.closeSync(fd);
}


// Caller holds the exclusive flock until recovery and subsequent service life
// end. No app initialization or HTTP listen before this returns.
export async function recoverStandaloneHive(options,control={}){
  if(!options.hiveProvider)return {state:"disabled"};
  if(!options.hiveJournalDir)throw Error("Missing standalone Hive journal");
  const gate=createHiveExecutionGate({provider:options.hiveProvider,journal:createExecutionJournal(options.hiveJournalDir),baseUrl:options.comfyUrl});
  return gate.recoverInFlight(control);
}
