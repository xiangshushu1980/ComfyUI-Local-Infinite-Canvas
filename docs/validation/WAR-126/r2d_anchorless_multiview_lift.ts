/** WAR-126 R2 CPU courtyard multi-view lifted YOLO masks from existing frames.
 * Actual original segment-3gs SplatGrid / liftMask; no GPU/renderer, no scene changes.
 * Coordinates: source courtyard PLY XYZ Blender-like Z-up, BU not meters.
 * Camera: WAR-105 S4 Blender per-frame quatWXYZ, 28mm/36mm sensor, 960x540.
 * WARNING: YOLO COCO potted plant semantic predictions are NOT trusted as physical labels.
 */
import * as pc from "/tmp/war126-segment-3gs/node_modules/playcanvas/build/playcanvas.mjs";
import { SplatGrid } from "/tmp/war126-segment-3gs/src/segmentation/splatIndex.ts";
import { liftMask } from "/tmp/war126-segment-3gs/src/segmentation/lift.ts";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import {performance} from "node:perf_hooks";
const ROOT="/home/sean/projects/canvas-lab/docs/validation/WAR-126";
const COURT="/mnt/c/Users/xiang/Pictures/360/scene.ply";
const CAMERA="/home/sean/projects/canvas-lab/docs/validation/WAR-105/s4-camera-basics-20261121";
const masks=JSON.parse(readFileSync(ROOT+"/r2d-anchorless-mask-input.json","utf8"));
const bytes=readFileSync(COURT),head=bytes.indexOf(Buffer.from("end_header\n"))+11;
if(head<=11||bytes.length-head!==1801850*56)throw new Error("PLY byte count mismatch");
const dv=new DataView(bytes.buffer,bytes.byteOffset+head,bytes.length-head);
const stride=10,ns=180185;
const positions=new Float32Array(ns*3);
for(let i=0;i<ns;i++){
 const offset=i*stride*56;
 positions[i*3]=dv.getFloat32(offset,true);
 positions[i*3+1]=dv.getFloat32(offset+4,true);
 positions[i*3+2]=dv.getFloat32(offset+8,true);
}
const e=new pc.Entity("Courtyard-CPU");
e.setLocalEulerAngles(-90,0,0);
(e as any).gsplat={resource:{centers:positions}};
const tGrid=performance.now();
const grid=SplatGrid.fromSplatEntity(e,.22);
const gridMs=performance.now()-tGrid;
const W=960,H=540;
const fovX=2*Math.atan(36/(2*28));
const fovY=2*Math.atan(Math.tan(fovX/2)*H/W)*180/Math.PI;
const T=[[1,0,0],[0,0,1],[0,-1,0]];
function mul(A:number[][],B:number[][]){return A.map(row=>B[0].map((_:number,j:number)=>row.reduce((s:number,v:number,k:number)=>s+v*B[k][j],0)));}
const camRows=new Map();
for(const shot of ["A_push","D_truck"]){
 const rows=JSON.parse(readFileSync(CAMERA+"/"+shot+"_trajectory.json","utf8")).frames;
 for(const frame of rows)camRows.set(shot+"-"+frame.frame,frame);
}
function pose(shot:string,frame:number){
 const info:any=camRows.get(shot+"-"+frame);
 if(!info)throw new Error("Camera metadata missing "+shot+"-"+frame);
 const [w,x,y,z]=info.quatWXYZ;
 const rot=[
 [1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
 [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
 [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]];
 const R=mul(T,rot),pos=info.xyz;
 const c=[pos[0],pos[2],-pos[1]];
 const m=new pc.Mat4(),d=m.data;
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)d[j*4+i]=R[i][j];
 d[12]=c[0];d[13]=c[1];d[14]=c[2];d[15]=1;
 const view=m.clone().invert();
 const proj=new pc.Mat4().setPerspective(fovY,W/H,.02,100);
 const vp=new pc.Mat4().mul2(proj,view);
 return {viewMatrix:new Float32Array(view.data),projectionMatrix:new Float32Array(proj.data),
 viewProjMatrix:new Float32Array(vp.data),invViewProjMatrix:new Float32Array(vp.clone().invert().data),
 position:c,fov:fovY,width:W,height:H};
}
const tmp="/tmp/war126-r2d-anchorless-lifts";
mkdirSync(tmp,{recursive:true});
const start=performance.now(), obs:any[]=[];
function centerBlender(p:number[]){return [p[0],-p[2],p[1]];}
for(const source of masks.instances){
 const rec:any={
  observationId:source.observationId,
  cameraKey:source.shot+":"+source.frame,
  frame:source.frame,shot:source.shot,label:source.label,
  confidence:null,scoreIsSyntheticAPIPlaceholder:true,maskFile:source.maskFile,
  sourceMaskSHA256:source.sourceMaskSHA256,
  bbox:source.boxXYXY,maskPixels:source.maskPixelCount,byBand:{}};
 const binary=new Uint8Array(readFileSync(source.maskBinary));
 const mask={label:source.label,score:1.0,width:W,height:H,data:binary,
   bbox:source.boxXYXY};
 for(const depthBand of [.20,.4,.8,1.6]){
  const t=performance.now();
  const lifted=liftMask({grid},pose(source.shot,source.frame),mask,null,{depthBand});
  const selected=lifted?.indices||new Uint32Array();
  const indicesPath=tmp+"/"+rec.observationId+"-d"+depthBand.toFixed(2)+".bin";
  writeFileSync(indicesPath,Buffer.from(selected.buffer,selected.byteOffset,selected.byteLength));
  const bb=lifted?.aabb;
  rec.byBand[depthBand.toFixed(2)]={
   count:selected.length,indicesPath,
   centroidBlenderXYZ:lifted?centerBlender(lifted.centroid):null,
   aabbPC:bb||null,elapsedMs:+(performance.now()-t).toFixed(3)};
 }
 obs.push(rec);
}
const output={
 stage:"WAR-126 R2d anchor-free heuristic candidate masks actual segment-3gs lift",
 upstreamSha:"d5b6e67d7610473d532f4a866fe4009806732e43",
 scenario:"independent OldCourtyard",coordinateSystem:"Source Courtyard BU, Blender Z-up, NOT meters",
 sourceGaussianCount:1801850, sampleGaussianCount:ns,sampleStride:10,
 gridCellSizeBU:0.22,gridMs:+gridMs.toFixed(3),gridCells:grid.stats.cells,
 model:"Florence-2 GPU text bbox + center-seeded OpenCV GrabCut heuristic; NOT SAM2 or pixel GT",
 cameraPaths:"WAR-105 S4 A_push D_truck same source scene, different paths",
 observations:obs,
 totalMaskCount:obs.length,
 elapsedMs:+(performance.now()-start).toFixed(3),
 semanticObjectGroundTruthAvailable:false,
 semanticLabelsTrusted:false,
  sourceTextGroundedRoiWithPriorAnchor:false,
 anchorCoordinatesEverUsed:false,scoreIsSyntheticAPIPlaceholder:true,
 sourceSemanticRisks:["Center-seeded GrabCut is not prompt segmentation and can include background",
 "Multi-view splat overlap might be caused by background or occlusion",
 "Class phrase comes from the prompt, not an independent image label",
 "Images are from similar camera paths and no object-level ground truth is available"],
 colliderCertified:false,roomFloorPortalCertified:false,GPUUsed:false,originalDataModified:false
};
writeFileSync(ROOT+"/r2d-anchorless-lift-results.json",JSON.stringify(output,null,2)+"\n");
console.log(JSON.stringify({gridMs:output.gridMs,liftElapsedMs:output.elapsedMs,
 obs:obs.map(o=>({id:o.observationId,label:o.label,score:o.confidence,counts:Object.fromEntries(
 Object.entries(o.byBand).map(([k,v]:any)=>[k,v.count])),centerBU:o.byBand["0.40"].centroidBlenderXYZ}))},null,2));
