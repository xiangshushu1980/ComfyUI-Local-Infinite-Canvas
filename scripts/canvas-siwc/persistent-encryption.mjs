import {spawn} from "node:child_process";
import {randomBytes,createCipheriv,createDecipheriv,createHmac} from "node:crypto";
import {mkdir,lstat,chmod,readFile,writeFile} from "node:fs/promises";
import {join} from "node:path";
const powershell="/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe";
// Only a random storage key crosses the WSL boundary, through stdin/stdout,
// never through command arguments, environment variables or logs.
function dpapi(operation,value){
 return new Promise((resolve,reject)=>{
  const code='Add-Type -AssemblyName System.Security; $v=[Convert]::FromBase64String([Console]::ReadLine()); $r=[Security.Cryptography.ProtectedData]::'+operation+'($v,$null,"CurrentUser"); [Console]::WriteLine([Convert]::ToBase64String($r))';
  const p=spawn(powershell,["-NoProfile","-NonInteractive","-Command",code],{stdio:["pipe","pipe","ignore"]});
  let output="";const timer=setTimeout(()=>p.kill(),10000);
  p.stdout.on("data",b=>{output+=b.toString();if(output.length>8192)p.kill()});
  p.stdin.on("error",()=>{});p.on("error",()=>{clearTimeout(timer);reject(Error("DPAPI unavailable"))});
  p.on("close",status=>{clearTimeout(timer);const s=output.trim();if(status!==0||!s||Buffer.from(s,"base64").toString("base64")!==s)reject(Error("DPAPI operation failed"));else resolve(Buffer.from(s,"base64"))});
  p.stdin.end(value.toString("base64")+"\n");
 });
}
export async function persistentEncryption(dir){
 await mkdir(dir,{recursive:true,mode:0o700});
 const info=await lstat(dir);if(!info.isDirectory()||info.uid!==process.getuid())throw Error("Unsafe session directory");
 await chmod(dir,0o700);
 const path=join(dir,"storage-key.dpapi");
 let key;
 try{
  const f=await lstat(path);if(!f.isFile()||f.uid!==process.getuid()||(f.mode&0o077))throw Error("Unsafe key file");
  key=await dpapi("Unprotect",await readFile(path));
 }catch(e){
  if(e.code!=="ENOENT")throw e;
  // If the key was lost, never silently replace it alongside saved credentials.
  try{await lstat(join(dir,"chatgpt-auth.json"));throw Error("Saved credentials exist but storage key is missing")}catch(e){if(e.code!=="ENOENT")throw e}
  key=randomBytes(32);await writeFile(path,await dpapi("Protect",key),{mode:0o600,flag:"wx"});
 }
 if(key.length!==32)throw Error("Invalid storage key");
 return {
  localSecret:createHmac("sha256",key).update("canvas-siwc-local-bridge-v1").digest("hex"),
  encryption:{
   id:"windows-dpapi-aes256gcm-v1",
   async isAvailable(){return true},
   async encrypt(value){const iv=randomBytes(12),c=createCipheriv("aes-256-gcm",key,iv);return Buffer.concat([iv,c.update(value,"utf8"),c.final(),c.getAuthTag()])},
   async decrypt(value){const v=Buffer.from(value);if(v.length<28)throw Error("Invalid encrypted credential");const c=createDecipheriv("aes-256-gcm",key,v.subarray(0,12));c.setAuthTag(v.subarray(-16));return Buffer.concat([c.update(v.subarray(12,-16)),c.final()]).toString("utf8")}
  }
 };
}
