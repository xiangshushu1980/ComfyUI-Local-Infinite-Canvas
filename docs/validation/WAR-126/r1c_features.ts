/** WAR-126 R1b — Studio11 CPU multi-view semantic fusion using UNMODIFIED
 * segment-3gs SplatGrid / liftMask / SegmentationRegistry functions.
 * Read-only frozen WAR-121 data; no model inference, rendering, or GPU.
 * R1b oracle labels are explicit P4 clusters: they only test known-identity fusion,
 * NOT automatic instance association.
 */
import * as pc from "/tmp/war126-segment-3gs/node_modules/playcanvas/build/playcanvas.mjs";
import { SplatGrid } from "/tmp/war126-segment-3gs/src/segmentation/splatIndex.ts";
import { pixelToWorldRay } from "/tmp/war126-segment-3gs/src/segmentation/capture.ts";
import { liftMask } from "/tmp/war126-segment-3gs/src/segmentation/lift.ts";
import { SegmentationRegistry } from "/tmp/war126-segment-3gs/src/segmentation/registry.ts";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { performance } from "node:perf_hooks";

const WORK="/home/sean/projects/canvas-lab/docs/validation/WAR-126";
const PLY="/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply";
const cameraRows=JSON.parse(readFileSync("/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p2-orbit45-20261122/studio11_orbit45_141f_camera.json","utf8")).frames;
const cameraMap=new Map(cameraRows.map((f:any)=>[f.frame,f]));
const manifest=JSON.parse(readFileSync("/home/sean/projects/canvas-lab/docs/validation/WAR-126/r1c-observations-blind.json","utf8"));
const W=960,H=540;
const input=readFileSync(PLY);
const headerEnd=input.indexOf(Buffer.from("end_header\n"))+11;
if(headerEnd<11||input.byteLength-headerEnd!==500000*68)throw new Error("PLY structure invalid");
const p=new DataView(input.buffer,input.byteOffset+headerEnd,input.byteLength-headerEnd);
const raw=new Float32Array(500000*3);
for(let i=0;i<500000;i++){
  raw[i*3]=p.getFloat32(i*68,true);
  raw[i*3+1]=p.getFloat32(i*68+4,true);
  raw[i*3+2]=p.getFloat32(i*68+8,true);
}
const entity=new pc.Entity("Studio11_gaussian");
entity.setLocalEulerAngles(-90,0,0); // Blender Z-up -> PlayCanvas Y-up
(entity as any).gsplat={resource:{centers:raw}};
const tGrid=performance.now();
const grid=SplatGrid.fromSplatEntity(entity,0.25);
const gridMs=performance.now()-tGrid;
function mul(A:number[][],B:number[][]){return A.map(row=>B[0].map((_:number,j:number)=>row.reduce((s:number,v:number,k:number)=>s+v*B[k][j],0)));}
const T=[[1,0,0],[0,0,1],[0,-1,0]];
function poseForFrame(frame:number){
  const cam:any=cameraMap.get(frame);
  if(!cam) throw new Error("Missing camera "+frame);
  const [w,x,y,z]=cam.quat;
  const R=[
    [1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
    [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
    [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]
  ];
  const rot=mul(T,R);
  const c=cam.loc;
  const center=[c[0],c[2],-c[1]];
  const model=new pc.Mat4();const m=model.data;
  for(let row=0;row<3;row++)for(let col=0;col<3;col++)m[col*4+row]=rot[row][col];
  m[12]=center[0];m[13]=center[1];m[14]=center[2];m[15]=1;
  const view=model.clone().invert();
  const fovY=2*Math.atan(Math.tan(cam.fov_x_rad/2)*H/W)*180/Math.PI;
  const proj=new pc.Mat4().setPerspective(fovY,W/H,0.01,100);
  const vp=new pc.Mat4().mul2(proj,view);
  return {viewMatrix:new Float32Array(view.data),projectionMatrix:new Float32Array(proj.data),viewProjMatrix:new Float32Array(vp.data),invViewProjMatrix:new Float32Array(vp.clone().invert().data),fov:fovY,position:center,width:W,height:H};
}
const poses=new Map([1,24,48,71,94,118,141].map(f=>[f,poseForFrame(f)]));
const maskRows=manifest.observations.map((m:any)=>({...m,data:new Uint8Array(readFileSync(m.binaryPath))}));
function xyzBlender(world:number[]){return [world[0],-world[2],world[1]];}
function groupStats(group:string,registry:SegmentationRegistry,observations:any[],ms:number){
  const objs=registry.list();
  return {group,observations:observations.length,uniqueFrames:[...new Set(observations.map(o=>o.frame))],
    objects:objs.map(o=>({label:o.label,splatCount:o.splatIndices.length,candidates:o.candidateIndices.length,
      sourceViews:o.sourceViews,centerBlenderXYZ:xyzBlender(o.centroid),
      aabbPlayCanvas:o.aabb,
      voteAtLeast2:o.voteCounts.filter(v=>v>=2).length})),liftRuntimeMs:+ms.toFixed(3)};
}
function distance(a:number[],b:number[]){return Math.hypot(...a.map((x,i)=>x-b[i]));}
function overlap(a:Uint32Array,b:Uint32Array){
  let i=0,j=0,inter=0;
  while(i<a.length&&j<b.length){
    if(a[i]===b[j]){inter++;i++;j++;}
    else if(a[i]<b[j])i++; else j++;
  }
  return {intersection:inter,jaccard:+(inter/(a.length+b.length-inter||1)).toFixed(5),
    minCoverage:+(inter/(Math.min(a.length,b.length)||1)).toFixed(5)};
}

const base="/tmp/war126-r1c-lifts";
mkdirSync(base,{recursive:true});
function quantile(a:number[],q:number):number{
 if(a.length===0)return NaN;
 a.sort((x,y)=>x-y);
 const f=(a.length-1)*q;
 const k=Math.floor(f);return a[k]+(a[Math.min(k+1,a.length-1)]-a[k])*(f-k);
}
const t0=performance.now();
const rows:any[]=[];
const bands=[0.35,0.75,1.25,2.5];
for(const o of maskRows){
 if(o.score<0.5)continue;
 const pose=poses.get(o.frame)!;
 const mask={label:o.label,score:o.score,width:W,height:H,data:o.data,bbox:o.bbox};
 const footPixel=[(o.bbox[0]+o.bbox[2])/2,o.bbox[3]-1];
 const ray=pixelToWorldRay(pose,footPixel[0],footPixel[1]);
 const d=ray.dir[1]===0?null:(0-ray.origin[1])/ray.dir[1];
 const foot = d!==null && d>0 && d<50?[ray.origin[0]+d*ray.dir[0],-(ray.origin[2]+d*ray.dir[2])]:null;
 const perBand:any={};
 for(const band of bands){
   const ts=performance.now();
   const lift=liftMask({grid},pose,mask,null,{depthBand:band});
   const indices=lift?.indices??new Uint32Array();
   const path=base+"/"+o.observationId+"-band"+band.toFixed(2)+".bin";
   writeFileSync(path,Buffer.from(indices.buffer,indices.byteOffset,indices.byteLength));
   const xs:number[]=[],ys:number[]=[],zs:number[]=[];
   for(const idx of indices){
     xs.push(grid.centers[idx*3]); // PlayCanvas X=Blender X
     ys.push(-grid.centers[idx*3+2]); // Blender Y=-PC Z
     zs.push(grid.centers[idx*3+1]); // Blender Z=PC Y
   }
   perBand[band.toFixed(2)]={selected:indices.length,indicesPath:path,
    centroidBlenderXYZ:lift?xyzBlender(lift.centroid):null,
    medXYZ:[quantile(xs,0.5),quantile(ys,0.5),quantile(zs,0.5)],
    quantile10XYZ:[quantile(xs,0.1),quantile(ys,0.1),quantile(zs,0.1)],
    quantile90XYZ:[quantile(xs,0.9),quantile(ys,0.9),quantile(zs,0.9)],
    ms:+(performance.now()-ts).toFixed(3)};
 }
 rows.push({
   observationId:o.observationId,label:o.label,frame:o.frame,score:o.score,
   bbox:o.bbox,edgeCropped:o.edgeCropped,maskPixels:o.maskPixels,
   footXY:foot,perBand
 });
}
const report={
 stage:"R1c",dataLeakageGuard:"blind observations only; no P4 candidate group",
 plySha256:"397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba",
 upstream:"d5b6e67d7610473d532f4a866fe4009806732e43",
 gridMs:+gridMs.toFixed(3),gridSize:grid.count,elapsedMs:+(performance.now()-t0).toFixed(3),rows,
 gpuUsed:false,modelUsed:false,sourceEdited:false
};
writeFileSync(WORK+"/r1c-features.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({rows:rows.length,elapsedMs:report.elapsedMs,
 details:rows.map(x=>({id:x.observationId,score:x.score,foot:x.footXY,
  d075:x.perBand["0.75"].selected,median:x.perBand["0.75"].medXYZ,center:x.perBand["0.75"].centroidBlenderXYZ}))},null,2));
