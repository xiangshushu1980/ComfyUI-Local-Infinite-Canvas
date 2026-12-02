import {blockingWorkerSha,verifyBlockingEvidence,executeBlockingReview,type BlockingIntent} from "./blocking-review.js";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {readFileSync,lstatSync,realpathSync,openSync,readSync,closeSync} from "node:fs";
import {createHash} from "node:crypto";
import {join,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {hash,id,type VersionRef} from "../director-domain/store.js";
const exec=promisify(execFile);
const script=fileURLToPath(new URL("../../director-camera/professional_frame.py",import.meta.url));
const digest=(v:unknown)=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
export type CameraIntent=BlockingIntent|{projectId:string;sceneRevision:string;shotId:string;goal:string;primary:string;motion:"PAN_TILT";seconds:number;anchor:string;rank:number;primaryWeight:number};
type FrozenRef=VersionRef&{sha256:string;bytes:number};
export type CameraEvidenceRef={attemptId:string;taskId:string;artifactSha256:string;shotId:string;shotVersion:string;sceneRevision:string;outputBlendSHA256:string;bundleSha256?:string;local?:{kind:"blocking-local-lens/1";basePlanSha256:string;currentPlanSha256:string;baseBlendSHA256:string;sourceBlendSHA256:string;sharedPlanScopeSha256:string;unchangedS01Sha256:string;proofSha256:string;lensMM:number}};
function fileHash(path:string){
    if(!lstatSync(path).isFile()||realpathSync(path)!==path)throw Error("camera evidence file path mismatch");
    const fd=openSync(path,"r"),h=createHash("sha256"),buf=Buffer.allocUnsafe(1024*1024);let n=0,bytes=0;
    try{while((n=readSync(fd,buf,0,buf.length,null))>0){h.update(buf.subarray(0,n));bytes+=n;}}finally{closeSync(fd);}
    return {sha256:h.digest("hex"),bytes};
}
export function cameraWorkerSha(){
    return hash(JSON.stringify([blockingWorkerSha(),...["professional_frame.py","plan.py","execute.py","blender_core.py","blender_apply.py","blender_reopen.py"].map(n=>[n,hash(readFileSync(new URL("../../director-camera/"+n,import.meta.url)))])]));
}
export function verifyCameraEvidence(root:string,attemptId:string,bytes:Buffer,expected?:{requestSha:string;planRef:FrozenRef;shotRef:FrozenRef;canvasId:string}){
    const dir=join(root,"camera-evidence",id(attemptId)),v=JSON.parse(bytes.toString("utf8"));
    if(v.evidenceKind==="blender-cpu-blocking-review")return verifyBlockingEvidence(root,attemptId,v,expected);
    if(realpathSync(dir)!==dir||v.kind!=="shot-evidence/1"||v.professional!==true||v.fixture!==false||v.evidenceKind!=="blender-cpu-camera-review"||
       v.attemptId!==attemptId||v.rendered!==false||v.visibilityVerified!==false||v.pathVerified!==false||v.characterBlockingVerified!==false||
       v.sourceUnchanged!==true||v.reopened!==true||v.reviewOnly!==true||!digest(v.requestSha)||!digest(v.outputBlendSHA256)||
       !Array.isArray(v.previewFrames)||v.previewFrames.length!==2||!Number.isSafeInteger(v.frameCount)||v.frameCount<2)throw Error("invalid CPU camera evidence");
    if(expected&&(v.requestSha!==expected.requestSha||v.canvasId!==expected.canvasId||
       JSON.stringify(v.planRef)!==JSON.stringify(expected.planRef)||JSON.stringify(v.shotRef)!==JSON.stringify(expected.shotRef)))throw Error("camera evidence version scope mismatch");
    const names=["context.json","camera-plan.json","execution/review.blend","execution/receipt.json","execution/verification.json","execution/apply.log","execution/reopen.log"];
    for(const [i,f] of v.previewFrames.entries()){
        const frame=i===0?1:v.frameCount,name="projection-"+String(frame).padStart(4,"0")+".png";
        if(f.frame!==frame||f.kind!=="cpu-target-projection"||f.file!==name||!digest(f.sha256)||typeof f.pngBase64!=="string"||f.pngBase64.length>300000)throw Error("invalid camera projection preview");
        const png=Buffer.from(f.pngBase64,"base64");
        if(!png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||hash(png)!==f.sha256||v.files[name]?.sha256!==f.sha256)throw Error("camera preview SHA mismatch");
        names.push(name);
    }
    if(Object.keys(v.files).length!==names.length)throw Error("camera file inventory mismatch");
    for(const name of names){const actual=fileHash(join(dir,name)),f=v.files[name];if(actual.sha256!==f?.sha256||actual.bytes!==f?.bytes)throw Error("camera evidence missing or changed: "+name);}
    const ctx=JSON.parse(readFileSync(join(dir,"context.json"),"utf8")),r=JSON.parse(readFileSync(join(dir,"execution/receipt.json"),"utf8")),qa=JSON.parse(readFileSync(join(dir,"execution/verification.json"),"utf8")),p=JSON.parse(readFileSync(join(dir,"camera-plan.json"),"utf8"));
    if(hash(ctx.request)!==v.requestSha||ctx.attemptId!==attemptId||ctx.requestSha!==v.requestSha||ctx.projectId!==v.projectId||ctx.canvasId!==v.canvasId||
       JSON.stringify(ctx.planRef)!==JSON.stringify(v.planRef)||JSON.stringify(ctx.shotRef)!==JSON.stringify(v.shotRef)||JSON.stringify(ctx.intent)!==JSON.stringify(v.intent)||
       p.binding.projectId!==v.canvasId||p.intent.shotId!==v.shotId||p.binding.sceneRevision!==v.sceneRevision||p.snapshotSHA256!==v.snapshotSHA256||
       p.sourceBlendSHA256!==v.sourceBlendSHA256||r.status!=="PASS"||r.rendered!==false||r.frames.length!==v.frameCount||r.blender!==v.actualBlender||
       qa.status!=="PASS"||qa.sourceUnchanged!==true||qa.rendered!==false||qa.actualBlender!==v.actualBlender||!qa.reopen.includes("I2_REOPEN_PASS")||
       r.planSHA256!==v.cameraPlanSHA256||v.cameraPlanSHA256!==v.files["camera-plan.json"].sha256||r.sourceSHA256!==v.sourceBlendSHA256||
       r.outputSHA256!==v.outputBlendSHA256||qa.outputSHA256!==v.outputBlendSHA256||v.outputBlendSHA256!==v.files["execution/review.blend"].sha256)throw Error("camera execution receipt mismatch");
    // At explicit consumption (compile/native prepare/dispatch), verify the live
    // registry binding and original source bytes in addition to the archived output.
    const registryPath=fileURLToPath(new URL("../../scenemap/assets/registry.json",import.meta.url));
    const registry=JSON.parse(readFileSync(registryPath,"utf8")),binding=registry.projects?.[v.canvasId],asset=registry.assets?.[v.assetId];
    if(!binding||binding.assetId!==v.assetId||binding.sceneRevision!==v.sceneRevision||asset?.sceneRevision!==v.sceneRevision||
       asset.snapshotSHA256!==v.snapshotSHA256||asset.sceneId!==p.binding.sceneId||asset.sourceQAsha256!==p.binding.sourceQAsha256)throw Error("camera SceneMap binding changed");
    if(fileHash(join(dirname(registryPath),asset.snapshot)).sha256!==v.snapshotSHA256||
       !asset.coordinateSources.some((x:any)=>x.path===p.sourceBlend&&x.sha256===v.sourceBlendSHA256)||
       fileHash(p.sourceBlend).sha256!==v.sourceBlendSHA256)throw Error("camera source asset changed");
    return v;
}
export async function executeProfessionalFrame(root:string,python:string,attemptId:string,expectedWorkerSha:string,expected:{requestSha:string;planRef:FrozenRef;shotRef:FrozenRef;canvasId:string}){
    if(cameraWorkerSha()!==expectedWorkerSha)throw Error("camera worker changed");
    const dir=join(root,"camera-evidence",id(attemptId));
    if(JSON.parse(readFileSync(join(dir,"context.json"),"utf8")).intent.motion==="BLOCKING_REVIEW")return executeBlockingReview(root,python,attemptId,expected);
    await exec(python,["-B",script,dir],{timeout:450000,maxBuffer:1024*1024});
    const bytes=readFileSync(join(dir,"result.json"));
    verifyCameraEvidence(root,attemptId,bytes,expected);
    return bytes;
}
