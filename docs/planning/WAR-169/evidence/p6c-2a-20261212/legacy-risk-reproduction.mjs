// Pure fixture reproduction: import the verified legacy compiled gate by explicit path.
// This is a historical-behaviour probe, not a passing acceptance test of the new implementation.
// No realStrataLifecycle(), filesystem lease manipulation, HTTP, GPU, or production config.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const { createStrataExecutionGate, recoverStaleStrataLeases } =
  await import(pathToFileURL(process.env.LEGACY_GATE_FIXTURE).href);
const now = () => new Date(Date.now()+3600000).toISOString();
const mkLease=(owner,caller='canvas-lab')=>({id:'11111111-1111-4111-8111-111111111111',owner,resources:['gpu:0'],expiresAt:now(),metadata:{caller,pid:123,bootId:'fixture-boot',pidStartTime:'42',serviceId:'strata-qwen4'}});
function fixture({external=false,releaseFailure=false,stalePrecheck=false}={}) {
 const calls=[];let active=external?mkLease('canvas-lab-strata-script-dcr-caller-fixture','strata-caller'):null,loaded=false,proof=!!external;
 const io={
  async acquire(owner){calls.push('acquire');active=mkLease(owner);if(stalePrecheck)loaded=true;return structuredClone(active)},
  async check(l){calls.push('check');assert.equal(active?.id,l.id);assert.equal(active?.owner,l.owner)},
  async renew(l){calls.push('renew');return {...l,expiresAt:now()}},
  async release(l){calls.push('release');assert.equal(active?.id,l.id);if(releaseFailure)throw Error('synthetic DELETE failure');active=null},
  async listLeases(){calls.push('list');return active?[structuredClone(active)]:[]},
  async ownerAlive(){calls.push('ownerDead');return false},
  async writeLease(){calls.push('writeProof');proof=true},
  async clearLease(){calls.push('clearProof');proof=false},
  async health(){calls.push('health');return {status:'ok',service:'strata',model:'qwen4-35b-a3b-ud-iq4_xs',loaded}},
  async assertGpuIdle(){calls.push('gpuIdle')},
  async assertStrataGpuOnly(){calls.push('strataOnly')},
  async assertNoStrataGpuProcess(){calls.push('noStrata')},
  async load(){calls.push('load');loaded=true},
  async unload(){calls.push('unload');loaded=false}
 };
 return {io,calls,proof:()=>proof,lease:()=>active};
}
const run={role:'script',runId:'fixture-run'};
const signal=()=>new AbortController().signal;
test('LEGACY RISK REPRODUCED: same-prefix abandoned external caller is released by generic recovery',async()=>{
 const f=fixture({external:true});
 assert.equal(await recoverStaleStrataLeases(f.io),1);
 assert.ok(f.calls.includes('release')&&f.calls.includes('clearProof'));
 assert.equal(f.lease(),null);
});
test('LEGACY RISK REPRODUCED: DELETE failure occurs after private proof is cleared',async()=>{
 const f=fixture({releaseFailure:true});
 const gate=createStrataExecutionGate(f.io,{resident:false});
 await assert.rejects(gate(run,signal(),async()=>42),/资源清理未能确认/);
 assert.ok(f.calls.indexOf('clearProof')<f.calls.indexOf('release'));
 assert.equal(f.proof(),false);
 assert.ok(f.lease());
});
test('LEGACY RISK REPRODUCED: health used for load decision predates lease acquisition',async()=>{
 const f=fixture({stalePrecheck:true});
 const gate=createStrataExecutionGate(f.io,{resident:false});
 await gate(run,signal(),async()=>42);
 const a=f.calls.indexOf('acquire'),b=f.calls.indexOf('load');
 assert.ok(a>=0&&b>a);
 assert.ok(!f.calls.slice(a+1,b).includes('health'));
});
