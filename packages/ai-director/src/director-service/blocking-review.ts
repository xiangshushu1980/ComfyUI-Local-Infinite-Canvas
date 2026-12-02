// Local operator-staged, content-addressed shared Blender blocking bundle.
// This is not an arbitrary Blender script or a claim of rendered visibility.
import {readFileSync,lstatSync,realpathSync,statSync,createReadStream} from "node:fs";
import {createHash} from "node:crypto";
import {join,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {hash,id,type VersionRef} from "../director-domain/store.js";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
const exec=promisify(execFile);
const sha=/^[a-f0-9]{64}$/;
const read=(p:string)=>JSON.parse(readFileSync(p,"utf8"));
export const blockingScript=fileURLToPath(new URL("../../../../docs/validation/WAR-44/I3ca-evidence/blocking.py",import.meta.url));
const worker=fileURLToPath(new URL("../../director-camera/blocking_review.py",import.meta.url));
const registryPath=fileURLToPath(new URL("../../scenemap/assets/registry.json",import.meta.url));
export type BlockingIntent={projectId:string;shotId:string;sceneRevision:string;motion:"BLOCKING_REVIEW";seconds:number;bundleSha256:string};
type Frozen=VersionRef&{sha256:string;bytes:number};
type Expected={requestSha:string;planRef:Frozen;shotRef:Frozen;canvasId:string};
export const bundleNames=["director-package.json","blocking.blend","blocking-receipt.json","reopen-receipt.json","source-c8.json","source-courtyard.json","reference-manifest.json","picture1.png","picture2.png","picture3.png","S01-proxy-projection.png","S02-proxy-projection.png"];
function checkedFile(path:string,d:{sha256:string;bytes:number}){
    if(!lstatSync(path).isFile()||realpathSync(path)!==path||statSync(path).size!==d.bytes||hash(readFileSync(path))!==d.sha256)throw Error("blocking bundle file changed: "+path.split("/").at(-1));
}
function localSource(v:any){
    if(typeof v.source!=="string"||!/^I:\\BlenderAssets\\Incoming\\WAR105-[^:]+\.blend$/i.test(v.source))throw Error("unsupported registered blocking source path");
    return "/mnt/i/"+v.source.slice(3).replaceAll("\\","/");
}
export function blockingWorkerSha(){return hash(JSON.stringify([blockingScript,worker].map(p=>hash(readFileSync(p)))));}
export function verifyBlockingBundle(root:string,intent:BlockingIntent,planSha:string){
    if(!sha.test(intent.bundleSha256)||!sha.test(intent.sceneRevision)||!["S01","S02"].includes(intent.shotId)||intent.seconds!==4)throw Error("invalid blocking intent");
    const dir=join(root,"blocking-bundles",intent.bundleSha256),manifest=readFileSync(join(dir,"manifest.json")),m=JSON.parse(manifest.toString());
    if(realpathSync(dir)!==dir||hash(manifest)!==intent.bundleSha256||m.kind!=="blocking-bundle/1"||m.planSha256!==planSha||m.sceneRevision!==intent.sceneRevision||m.assetId!=="old-courtyard"||
       Object.keys(m.files).length!==bundleNames.length)throw Error("blocking bundle identity mismatch");
    for(const name of bundleNames)checkedFile(join(dir,name),m.files[name]);
    const pkg=read(join(dir,"director-package.json")),r=read(join(dir,"blocking-receipt.json")),rr=read(join(dir,"reopen-receipt.json")),c8=read(join(dir,"source-c8.json")),base=read(join(dir,"source-courtyard.json")),refs=read(join(dir,"reference-manifest.json"));
    if(m.files["director-package.json"].sha256!==planSha||pkg.plan.shots.find((s:any)=>s.id===intent.shotId)?.timing.estimatedSeconds!==intent.seconds)throw Error("blocking Plan mismatch");
    const snapshot=(key:string)=>pkg.sourceSnapshots.find((s:any)=>s.sourceId==="source:"+key)?.text;
    if(!snapshot("BLOCKING")?.includes(m.files["blocking-receipt.json"].sha256)||!snapshot("BLOCKING")?.includes(m.files["blocking.blend"].sha256)||
       !snapshot("ASSETS")?.includes(m.files["reference-manifest.json"].sha256))throw Error("blocking provenance missing from Plan");
    if(r.status!=="PASS"||r.rendered!==false||r.metricConfirmed!==false||r.gaussianVisibilityVerified!==false||r.facialPerformanceVerified!==false||r.footContactVerified!==false||
       r.blendSHA256!==m.files["blocking.blend"].sha256||rr.status!=="PASS"||rr.blendSHA256!==r.blendSHA256||rr.exactActorAndCameraRecords!==true||rr.frames!==4||
       r.sourceSHA256!==c8.sha256||r.frames.length!==4||r.actualBlender!=="5.3.0")throw Error("blocking receipt invalid");
    const point=(x:any)=>x.objects.find((o:any)=>o.type==="POINTCLOUD");
    const a=point(c8),b=point(base);
    if(a.count!==b.count||a.count!==r.scenePointCount||a.localPositionSHA256!==b.localPositionSHA256||a.localPositionSHA256!==r.pointPositionSHA256||JSON.stringify(a.matrix)!==JSON.stringify(b.matrix))throw Error("blocking coordinate source mismatch");
    const reg=read(registryPath),binding=reg.projects[intent.projectId],asset=reg.assets[m.assetId];
    if(!binding||binding.assetId!==m.assetId||binding.sceneRevision!==intent.sceneRevision||asset.sceneRevision!==intent.sceneRevision||
       hash(readFileSync(join(dirname(registryPath),asset.snapshot)))!==asset.snapshotSHA256||
       !asset.coordinateSources.some((v:any)=>v.path===localSource(base)&&v.sha256===base.sha256))throw Error("blocking SceneMap binding changed");
    for(const src of [base,c8])if(hash(readFileSync(localSource(src)))!==src.sha256)throw Error("blocking original source changed");
    if(refs.references.length!==3)throw Error("blocking reference inventory");
    for(const [i,ref] of refs.references.entries())if(ref.picture!==i+1||ref.sha256!==m.files["picture"+(i+1)+".png"].sha256)throw Error("blocking reference slot mismatch");
    return {dir,m,r,asset};
}
export function verifyBlockingEvidence(root:string,attemptId:string,v:any,expected?:Expected){
    const dir=join(root,"camera-evidence",id(attemptId)),ctx=read(join(dir,"context.json"));
    if(realpathSync(dir)!==dir||v.kind!=="shot-evidence/1"||v.evidenceKind!=="blender-cpu-blocking-review"||v.professional!==true||v.fixture!==false||v.attemptId!==attemptId||
       v.rendered!==false||v.visibilityVerified!==false||v.characterBlockingVerified!==false||v.proxyBlockingVerified!==true||v.reopened!==true||v.reviewOnly!==true||
       hash(ctx.request)!==ctx.requestSha||v.requestSha!==ctx.requestSha||JSON.stringify(v.intent)!==JSON.stringify(ctx.intent)||
       JSON.stringify(v.planRef)!==JSON.stringify(ctx.planRef)||JSON.stringify(v.shotRef)!==JSON.stringify(ctx.shotRef)||v.canvasId!==ctx.canvasId||v.projectId!==ctx.projectId||v.shotId!==ctx.shotId)throw Error("blocking evidence scope mismatch");
    if(expected&&(v.requestSha!==expected.requestSha||v.canvasId!==expected.canvasId||JSON.stringify(v.planRef)!==JSON.stringify(expected.planRef)||JSON.stringify(v.shotRef)!==JSON.stringify(expected.shotRef)))throw Error("blocking frozen version mismatch");
    const bundle=verifyBlockingBundle(root,v.intent,v.planRef.sha256);
    if(v.sceneRevision!==v.intent.sceneRevision||v.assetId!==bundle.m.assetId||v.outputBlendSHA256!==bundle.r.blendSHA256||v.sourceBlendSHA256!==bundle.r.sourceSHA256||
       v.snapshotSHA256!==bundle.asset.snapshotSHA256||v.bundleSha256!==v.intent.bundleSha256||v.frameCount!==2||v.durationFrames!==96)throw Error("blocking result identity mismatch");
    const names=["context.json","execution/reopen-receipt.json","execution/reopen.log"];
    if(Object.keys(v.files).length!==names.length)throw Error("blocking evidence inventory mismatch");
    for(const name of names)checkedFile(join(dir,name),v.files[name]);
    const rr=read(join(dir,"execution/reopen-receipt.json"));
    if(rr.status!=="PASS"||rr.blendSHA256!==v.outputBlendSHA256||rr.exactActorAndCameraRecords!==true||rr.frames!==4||rr.rendered!==false)throw Error("blocking actual reopen failed");
    const [f]=v.previewFrames??[];
    const png=readFileSync(join(bundle.dir,v.shotId+"-proxy-projection.png"));
    if(v.previewFrames.length!==1||f.kind!=="cpu-target-projection"||f.frame!==(v.shotId==="S01"?1:97)||f.sha256!==hash(png)||f.pngBase64!==png.toString("base64"))throw Error("blocking preview mismatch");
    return v;
}
export async function executeBlockingReview(root:string,python:string,attemptId:string,expected:Expected){
    const dir=join(root,"camera-evidence",id(attemptId)),ctx=read(join(dir,"context.json"));
    const b=verifyBlockingBundle(root,ctx.intent,expected.planRef.sha256);
    await exec(python,["-B",worker,dir,b.dir,blockingScript],{timeout:190000,maxBuffer:1024*1024});
    const bytes=readFileSync(join(dir,"result.json"));
    verifyBlockingEvidence(root,attemptId,JSON.parse(bytes.toString()),expected);
    return bytes;
}
