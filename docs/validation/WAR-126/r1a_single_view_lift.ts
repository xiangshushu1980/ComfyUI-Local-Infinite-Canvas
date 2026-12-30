/** WAR-126 R1a CPU smoke: original segment-3gs SplatGrid + liftMask with
 * frozen WAR-121 frame1 YOLO table mask and Studio11 500k Gaussian centers.
 * Compile on Eric: cd /tmp/war126-segment-3gs &&
 * ./node_modules/.bin/esbuild /home/sean/projects/canvas-lab/docs/validation/WAR-126/r1a_single_view_lift.ts --bundle --platform=node --format=esm --outfile=/tmp/war126-r1a-single-view-lift.mjs
 * Run: node /tmp/war126-r1a-single-view-lift.mjs
 * No GPU, model inference, asset mutation or browser launch.
 */
import * as pc from "/tmp/war126-segment-3gs/node_modules/playcanvas/build/playcanvas.mjs";
import { SplatGrid } from "/tmp/war126-segment-3gs/src/segmentation/splatIndex.ts";
import { liftMask } from "/tmp/war126-segment-3gs/src/segmentation/lift.ts";
import { projectWorldPoint } from "/tmp/war126-segment-3gs/src/segmentation/capture.ts";
import { readFileSync, writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";

const src="/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply";
const camPath="/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p2-orbit45-20261122/studio11_orbit45_141f_camera.json";
const maskMeta=JSON.parse(readFileSync("/tmp/war126-r1a-table-f1-mask.json","utf8"));
const rawMask=readFileSync("/tmp/war126-r1a-table-f1-mask.bin");
const cam=JSON.parse(readFileSync(camPath,"utf8")).frames.find((x:any)=>x.frame===1);
const W=960,H=540;
if(!cam || rawMask.length!==W*H)throw new Error("Input camera/mask mismatch");
const buf=readFileSync(src);
const headerEnd=buf.indexOf(Buffer.from("end_header\n"))+11;
if(headerEnd<11 || (buf.length-headerEnd)!==500000*68)throw new Error("Input PLY stride mismatch");
const dv=new DataView(buf.buffer,buf.byteOffset+headerEnd,buf.length-headerEnd);
const raw=new Float32Array(500000*3);
for(let i=0;i<500000;i++){
 const off=i*68;
 raw[i*3]=dv.getFloat32(off,true);
 raw[i*3+1]=dv.getFloat32(off+4,true);
 raw[i*3+2]=dv.getFloat32(off+8,true);
}
const entity=new pc.Entity("Studio11GaussianReadOnly");
entity.setLocalEulerAngles(-90,0,0); // Blender Z-up => PlayCanvas Y-up: (x,z,-y)
(entity as any).gsplat={resource:{centers:raw}};
const startGrid=performance.now();
const grid=SplatGrid.fromSplatEntity(entity,0.25);
const gridMs=performance.now()-startGrid;
const [w,x,y,z]=cam.quat;
const R=[
 [1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
 [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
 [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]
];
// T maps Blender RH Z-up to PlayCanvas RH Y-up (equivalent X=-90deg).
const T=[[1,0,0],[0,0,1],[0,-1,0]];
const mul=(A:number[][],B:number[][])=>A.map(row=>B[0].map((_:number,j:number)=>row.reduce((s:number,v:number,k:number)=>s+v*B[k][j],0)));
const Rw=mul(T,R);
const c=cam.loc;
const center=[c[0],c[2],-c[1]];
const model=new pc.Mat4();
const m=model.data;
for(let row=0;row<3;row++)for(let col=0;col<3;col++)m[col*4+row]=Rw[row][col];
m[12]=center[0];m[13]=center[1];m[14]=center[2];m[15]=1;
const view=model.clone().invert();
const fovY=2*Math.atan(Math.tan(cam.fov_x_rad/2)*H/W)*180/Math.PI;
const proj=new pc.Mat4().setPerspective(fovY,W/H,0.01,100);
const vp=new pc.Mat4().mul2(proj,view);
const pose={viewMatrix:new Float32Array(view.data),projectionMatrix:new Float32Array(proj.data),viewProjMatrix:new Float32Array(vp.data),invViewProjMatrix:new Float32Array(vp.clone().invert().data),fov:fovY,position:center,width:W,height:H};

// Compare actual upstream projection against the frozen WAR-121 Blender camera formula.
const fc=480/Math.tan(cam.fov_x_rad/2);
let n=0,maxErr=0,avgErr=0;
for(let i=0;i<raw.length/3;i+=97) {
 const bx=raw[i*3],by=raw[i*3+1],bz=raw[i*3+2];
 const dx=bx-c[0],dy=by-c[1],dz=bz-c[2];
 const local=[
  dx*R[0][0]+dy*R[1][0]+dz*R[2][0],
  dx*R[0][1]+dy*R[1][1]+dz*R[2][1],
  dx*R[0][2]+dy*R[1][2]+dz*R[2][2]
 ];
 const depth=-local[2];
 if(depth<0.03)continue;
 const expected=[480+fc*local[0]/depth,270-fc*local[1]/depth];
 // Camera-pixel accuracy applies to visible frame points; off-screen extreme projections are numerically ill-conditioned.
 if (expected[0]<0||expected[0]>=W||expected[1]<0||expected[1]>=H) continue;
 const actual=projectWorldPoint(pose,bx,bz,-by);
 const err=Math.hypot(expected[0]-actual.px,expected[1]-actual.py);
 if(Number.isFinite(err)){maxErr=Math.max(maxErr,err);avgErr+=err;n++;}
}
if(n===0||maxErr>0.03)throw new Error("Blender->PlayCanvas camera projection mismatch: "+maxErr+" / n="+n);
const mask={label:"dining table",score:1.0,width:W,height:H,data:new Uint8Array(rawMask),bbox:maskMeta.bbox};
const startLift=performance.now();
const result=liftMask({grid},pose,mask,null,{depthBand:2.5});
const liftMs=performance.now()-startLift;
if(!result||!result.indices.length)throw new Error("Original segment-3gs liftMask produced no indices");
const pcCentroid=result.centroid;
const blenderCentroid=[pcCentroid[0],-pcCentroid[2],pcCentroid[1]];
const out={
 step:"R1a",sample:"f1 YOLO table mask (frozen WAR-121)",
 upstreamRevision:"d5b6e67d7610473d532f4a866fe4009806732e43",
 playcanvasVersion:"2.19.0",face:"Blender Z-up -> PlayCanvas Y-up via entity Euler X=-90°",
 cameraFrame:1,sourceMask:maskMeta.maskSource,sourceMaskPixels:maskMeta.active,
 frameMaskSize:[W,H],cameraFovXRad:cam.fov_x_rad,derivedFovYDeg:fovY,
 actualUpstreamFunctions:["SplatGrid.fromSplatEntity","capture.projectWorldPoint","liftMask"],
 worldBounds: grid.worldBounds,gaussianCount:grid.count,gridCellSize:0.25,gridCells:grid.stats.cells,
 gridBuildMs:+gridMs.toFixed(2),frameProjectionCheckedPoints:n,maxProjectionResidualPx:+maxErr.toFixed(6),
 meanProjectionResidualPx:+(avgErr/n).toFixed(6),
 selectedGaussianCount:result.indices.length,liftMs:+liftMs.toFixed(2),
 selectedCentroidPlayCanvasXYZ:pcCentroid,selectedCentroidBlenderXYZ:blenderCentroid,
 centroidRelativeToR2TableM:Math.hypot(blenderCentroid[0]-1.123944,blenderCentroid[1]+1.574955,blenderCentroid[2]-0.825),
 status:"single-view upstream CPU lift worked; instance identity, occlusion, 3D shape/Collider and browser rendering unverified",
 gpuUsed:false,segmentationModelExecuted:false,sourceFilesModified:false
};
writeFileSync("/home/sean/projects/canvas-lab/docs/validation/WAR-126/r1a-single-view-lift.json",JSON.stringify(out,null,2)+"\n");
console.log(JSON.stringify(out,null,2));
