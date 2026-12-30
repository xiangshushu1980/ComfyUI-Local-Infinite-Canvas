import {cpSync,mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {StoryRegistry} from '/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/ai-director/src/director-domain/story-registry.ts';
import {DirectorRuntime} from '/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/ai-director/src/director-service/runtime.ts';
import {nativeTextExecutor,nativeScriptStageExecutor} from '/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/ai-director/src/director-service/professional-text.ts';
const root=process.argv[2],work='/tmp/war174-i5-real-4pn9V0',projectId='war174-i5-d7-story',canvasId='war174-i5-d7',scope={projectId,canvasId,sceneId:'scope'};
const authority=join(root,'stories',projectId),regPath=join(root,'registry'),script=join(root,'deny-runner.py');
assert.ok(!existsSync(authority));mkdirSync(join(root,'stories'),{recursive:true});mkdirSync(regPath,{recursive:true});
if(!existsSync(script))writeFileSync(script,"raise RuntimeError('execution is disabled in integration test')\n");
const runner={script,sha256:createHash('sha256').update(readFileSync(script)).digest('hex')};
assert.ok(!existsSync(join(work,'d7','director-loop.lock')));
cpSync(join(work,'d7'),authority,{recursive:true,errorOnExist:true,force:false});
writeFileSync(join(authority,'director-scope.json'),JSON.stringify({...scope,professional:true,workflowRunner:runner}),{mode:0o600});
const registry=new StoryRegistry(regPath);registry.initialize();registry.register(projectId,canvasId);registry.bindAuthority(projectId,canvasId,authority);
const runtime=new DirectorRuntime(authority,scope,'python3',undefined,{storyWorkspace:regPath,professional:true,professionalText:nativeTextExecutor(),scriptStage:nativeScriptStageExecutor(),workflowRunner:runner});
try{
 const n=runtime.readScriptCandidate('N@1');assert.equal(n.sha256,'668fd74b0d0ac3f6ce99da1c22ab112cf687e0798ec72e9e299134715e3280df');
 const tasks=runtime.snapshot().tasks;assert.ok(tasks.length===4&&tasks.every(t=>t.status==='succeeded'));
 const q=runtime.queryScript({view:'events',eventStatus:'all'});assert.equal(q.snapshotRef,'N@1');
 console.log(JSON.stringify({root,sha:n.sha256,tasks:tasks.map(t=>t.status),docs:n.candidate.analysis.map(a=>a.document.ref)}));
}finally{await runtime.stop();}
