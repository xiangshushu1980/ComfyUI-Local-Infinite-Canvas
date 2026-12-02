// Narrow local worker. Legacy cameraWorkerSha and legacy verifier stay unchanged.
import {readFileSync,lstatSync,realpathSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {isDeepStrictEqual as eq} from "node:util";
import {hash,id,type VersionRef} from "../director-domain/store.js";
import {blockingScript,blockingWorkerSha} from "./blocking-review.js";
import {verifyLocalLensPlan,localBlockingIntent} from "./blocking-local-contract.js";
type Frozen=VersionRef&{sha256:string;bytes:number};
type Expected={requestSha:string;planRef:Frozen;shotRef:Frozen;canvasId:string};
const worker=fileURLToPath(new URL("../../director-camera/blocking_local.py",import.meta.url));
const blender=fileURLToPath(new URL("../../director-camera/blocking_local_blender.py",import.meta.url));
const names=["context.json","execution/proof.json","execution/local.blend","execution/apply.json","execution/reopen.json","execution/apply.log","execution/reopen.log","execution/S02-local-projection.png"];
const read=(p:string)=>JSON.parse(readFileSync(p,"utf8"));
export function localWorkerSha(){return hash(JSON.stringify([blockingWorkerSha(),hash(readFileSync(worker)),hash(readFileSync(blender)),hash(readFileSync(new URL("../../director-camera/execute.py",import.meta.url)))]));}
export function verifyLocalLensEvidence(root:string,attemptId:string,bytes:Buffer,expected:Expected,planBytes:Buffer){
    const dir=join(root,"camera-evidence",id(attemptId)),v=JSON.parse(bytes.toString()),ctx=read(join(dir,"context.json"));
    const req=JSON.parse(ctx.request),intent=localBlockingIntent.parse(ctx.intent);
    if(realpathSync(dir)!==dir||v.kind!=="shot-evidence/1"||v.evidenceKind!=="blender-cpu-blocking-local-lens"||v.professional!==true||v.fixture!==false||v.attemptId!==attemptId||ctx.attemptId!==attemptId||
       ctx.requestSha!==expected.requestSha||hash(ctx.request)!==expected.requestSha||v.requestSha!==expected.requestSha||req.attemptId!==attemptId||
       req.projectId!==expected.planRef.projectId||v.projectId!==req.projectId||ctx.projectId!==req.projectId||v.canvasId!==expected.canvasId||ctx.canvasId!==expected.canvasId||intent.projectId!==expected.canvasId||
       v.shotId!=="S02"||ctx.shotId!=="S02"||!eq(v.intent,intent)||!eq(JSON.parse(req.parameters).intent,intent)||
       !eq(v.planRef,expected.planRef)||!eq(v.shotRef,expected.shotRef)||!eq(ctx.planRef,expected.planRef)||!eq(ctx.shotRef,expected.shotRef)||
       !req.inputs.some((r:Frozen)=>eq(r,expected.planRef))||!req.inputs.some((r:Frozen)=>eq(r,expected.shotRef))||req.inputs.length!==2||
       hash(planBytes)!==expected.planRef.sha256||planBytes.length!==expected.planRef.bytes)throw Error("local evidence frozen lineage mismatch");
    const p=verifyLocalLensPlan(root,intent,planBytes);
    if(!eq(p,v.localProof)||!eq(p,ctx.localProof)||!eq(p,read(join(dir,"execution/proof.json")))||
       v.bundleSha256!==p.sharedBundleSha256||v.baseBlendSHA256!==p.baseBlendSha256||v.sourceBlendSHA256!==p.sourceBlendSha256||v.sceneRevision!==p.sceneRevision||
       v.frameCount!==2||v.durationFrames!==96||v.actualBlender!=="5.3.0"||v.sourceUnchanged!==true||v.reopened!==true||v.rendered!==false||
       v.reviewOnly!==true||v.proxyBlockingVerified!==true||v.characterBlockingVerified!==false||v.visibilityVerified!==false||v.pathVerified!==false)throw Error("local evidence proof mismatch");
    if(!v.files||Object.keys(v.files).length!==names.length)throw Error("local evidence file inventory mismatch");
    for(const n of names){
        const path=join(dir,n);
        if(!lstatSync(path).isFile()||realpathSync(path)!==path)throw Error("local evidence path mismatch");
        const b=readFileSync(path);
        if(v.files[n]?.bytes!==b.length||v.files[n]?.sha256!==hash(b))throw Error("local evidence file changed: "+n);
    }
    const a=read(join(dir,"execution/apply.json")),rr=read(join(dir,"execution/reopen.json"));
    const base=read(join(root,"blocking-bundles",p.sharedBundleSha256,"blocking-receipt.json"));
    if(a.kind!=="local-lens-apply/1"||rr.kind!=="local-lens-reopen/1"||a.status!=="PASS"||rr.status!=="PASS"||
       a.actualBlender!==v.actualBlender||rr.actualBlender!==v.actualBlender||a.rendered!==false||rr.rendered!==false||a.sourceUnchanged!==true||
       a.baseBlendSHA256!==p.baseBlendSha256||a.outputBlendSHA256!==v.outputBlendSHA256||rr.outputBlendSHA256!==v.outputBlendSHA256||
       v.files["execution/local.blend"].sha256!==v.outputBlendSHA256||v.outputBlendSHA256===p.baseBlendSha256||
       !eq(a.before.actors,base.actors)||!eq(a.before.frames,base.frames)||!eq(a.after.actors,base.actors)||
       !eq(a.before.sharedFingerprints,a.after.sharedFingerprints)||!Array.isArray(a.before.sharedFingerprints)||a.before.sharedFingerprints.length!==4||
       !a.before.sharedFingerprints.every((x:unknown)=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x))||
       !eq(a.after,rr.observed)||!eq(a.after.frames.slice(0,2),base.frames.slice(0,2))||a.after.frames.length!==4)throw Error("local apply/reopen proof mismatch");
    for(let k=2;k<4;k++){
        const f=a.after.frames[k],b=base.frames[k];
        if(f.lens!==p.lensMM||!["shot","frame","location","quaternion","sideOfAxisBU"].every(key=>eq(f[key],b[key])))throw Error("local camera parameter mismatch");
        const woman=f.actors.woman.parts.find((x:any)=>x.name.includes("HEAD")).rect,man=f.actors.man.parts.find((x:any)=>x.name.includes("HEAD")).rect;
        if(![woman,man].every(x=>Array.isArray(x)&&x.length===4&&x.every(Number.isFinite))||
          !(woman[0]>.025&&woman[1]>.025&&woman[2]<.975&&woman[3]<.975&&woman[3]-woman[1]>.32&&woman[3]-woman[1]<.78&&man[2]<0&&f.actors.woman.otherProxyHeadRayClear===true))throw Error("local proxy geometry mismatch");
    }
    const png=readFileSync(join(dir,"execution/S02-local-projection.png")),f=v.previewFrames?.[0];
    if(v.previewFrames?.length!==1||f.frame!==97||f.kind!=="cpu-target-projection"||f.sha256!==hash(png)||f.pngBase64!==png.toString("base64")||!png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error("local preview mismatch");
    return v;
}
export async function executeLocalLens(root:string,python:string,attemptId:string,workerSha:string,expected:Expected,plan:Buffer){
    if(localWorkerSha()!==workerSha)throw Error("local camera worker changed");
    const dir=join(root,"camera-evidence",id(attemptId)),ctx=read(join(dir,"context.json")),proof=verifyLocalLensPlan(root,ctx.intent,plan);
    if(!eq(proof,ctx.localProof))throw Error("local context proof mismatch");
    await promisify(execFile)(python,["-B",worker,dir,join(root,"blocking-bundles",proof.sharedBundleSha256),blockingScript,blender],{timeout:390000,maxBuffer:1024*1024});
    const bytes=readFileSync(join(dir,"result.json"));
    verifyLocalLensEvidence(root,attemptId,bytes,expected,plan);
    return bytes;
}
