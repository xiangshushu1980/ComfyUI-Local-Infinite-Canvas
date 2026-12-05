import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readFile,writeFile,stat,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {persistentEncryption} from "./persistent-encryption.mjs";
test("DPAPI-protected storage survives independent processes and preserves unreadable credentials",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"canvas-siwc-fixture-"));
 try{
  const moduleURL=new URL("./persistent-encryption.mjs",import.meta.url).href;
  const start=code=>{
   const r=spawnSync(process.execPath,["--input-type=module","-e",`import {persistentEncryption} from ${JSON.stringify(moduleURL)}; import {readFile,writeFile} from "node:fs/promises"; import {join} from "node:path"; const dir=process.argv[1]; const {encryption,localSecret}=await persistentEncryption(dir); ${code}`,dir],{encoding:"utf8",timeout:30000});
   assert.equal(r.status,0,r.stderr);assert.equal(r.stdout.trim(),"PASS");
  };
  start('await writeFile(join(dir,"chatgpt-auth.json"),await encryption.encrypt("fixture-only"),{mode:0o600}); await writeFile(join(dir,"fixture-bridge-check"),localSecret,{mode:0o600}); console.log("PASS")');
  start('if(await encryption.decrypt(await readFile(join(dir,"chatgpt-auth.json")))!=="fixture-only")throw Error("decrypt"); if(await readFile(join(dir,"fixture-bridge-check"),"utf8")!==localSecret)throw Error("bridge changed"); console.log("PASS")');
  assert.equal((await stat(dir)).mode&0o777,0o700);
  assert.equal((await stat(join(dir,"storage-key.dpapi"))).mode&0o777,0o600);
  const ciphertext=await readFile(join(dir,"chatgpt-auth.json"));
  assert.equal(ciphertext.includes(Buffer.from("fixture-only")),false);
  await rm(join(dir,"storage-key.dpapi"));
  await assert.rejects(persistentEncryption(dir),/storage key is missing/);
  assert.deepEqual(await readFile(join(dir,"chatgpt-auth.json")),ciphertext);
 }finally{await rm(dir,{recursive:true,force:true})}
});
