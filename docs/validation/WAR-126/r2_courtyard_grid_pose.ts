/** WAR-126 R2 independent Courtyard CPU-only true upstream SplatGrid + camera projection.
 * Input: old courtyard 1.8M PLY, WAR-105 S4 existing 4x144 frame trajectory metadata.
 * Validates source coordinate and poses, NOT semantic multi-view segmentation.
 */
import * as pc from "/tmp/war126-segment-3gs/node_modules/playcanvas/build/playcanvas.mjs";
import { SplatGrid } from "/tmp/war126-segment-3gs/src/segmentation/splatIndex.ts";
import { projectWorldPoint } from "/tmp/war126-segment-3gs/src/segmentation/capture.ts";
import { readFileSync, writeFileSync } from "node:fs";
import {performance} from "node:perf_hooks";
const root="/home/sean/projects/canvas-lab/docs/validation/WAR-126";
const source="/mnt/c/Users/xiang/Pictures/360/scene.ply";
const trajectories="/home/sean/projects/canvas-lab/docs/validation/WAR-105/s4-camera-basics-20261121";
const bytes=readFileSync(source);
const end=bytes.indexOf(Buffer.from("end_header\n"))+11;
if(end<=11||bytes.length-end!==1801850*56) throw new Error("PLY binary offset/stride mismatch");
const dv=new DataView(bytes.buffer,bytes.byteOffset+end,bytes.length-end);
const stride=10, n=180185;
const coords=new Float32Array(n*3);
for(let i=0;i<n;i++){
 const off=i*10*56;
 coords[i*3]=dv.getFloat32(off,true);
 coords[i*3+1]=dv.getFloat32(off+4,true);
 coords[i*3+2]=dv.getFloat32(off+8,true);
}
const ent=new pc.Entity("independent-old-courtyard");
ent.setLocalEulerAngles(-90,0,0);
(ent as any).gsplat={resource:{centers:coords}};
const start=performance.now();
const grid=SplatGrid.fromSplatEntity(ent,0.22); // source courtyard BU, approximate from R2 parse trimmed span
const gridMs=performance.now()-start;
const anchors=JSON.parse(readFileSync("/home/sean/projects/canvas-lab/docs/validation/WAR-105/s3-scale-calibration-20261120/anchor_measurements.json","utf8"));
const anchorTests:any[]=[];
for(const anchor of anchors.anchors){
 const p=anchor.top?.medianXYZ;
 if(!p)continue;
 const pos:[number,number,number]=[p[0],p[2],-p[1]];
 let hits=0;
 grid.queryBox([pos[0]-.20,pos[1]-.20,pos[2]-.20],[pos[0]+.20,pos[1]+.20,pos[2]+.20],()=>hits++);
 anchorTests.push({name:anchor.name,worldPointBlenderXYZ:p,nearbySampledSplatCount:hits});
}
function mul(A:number[][],B:number[][]){return A.map(row=>B[0].map((_:number,j:number)=>row.reduce((s:number,v:number,k:number)=>s+v*B[k][j],0)));}
const T=[[1,0,0],[0,0,1],[0,-1,0]];
const W=960,H=540, lensMm=28,sensorMm=36;
const fovX=2*Math.atan(sensorMm/(2*lensMm));
const fovY=2*Math.atan(Math.tan(fovX/2)*H/W)*180/Math.PI;
const checks:any[]=[];
for(const shot of ["A_push","B_pull","C_pan","D_truck"]){
 const rows=JSON.parse(readFileSync(trajectories+"/"+shot+"_trajectory.json","utf8")).frames;
 for(const f of [1,72,144]){
  const cam=rows.find((x:any)=>x.frame===f);
  if(!cam)throw new Error("Missing camera metadata "+shot+" "+f);
  const [w,x,y,z]=cam.quatWXYZ;
  const R=[
    [1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
    [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
    [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]
  ];
  const rot=mul(T,R), xyz=cam.xyz;
  const c=[xyz[0],xyz[2],-xyz[1]];
  const model=new pc.Mat4();const m=model.data;
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)m[j*4+i]=rot[i][j];
  m[12]=c[0];m[13]=c[1];m[14]=c[2];m[15]=1;
  const view=model.clone().invert();
  const proj=new pc.Mat4().setPerspective(fovY,W/H,.02,100);
  const vp=new pc.Mat4().mul2(proj,view);
  const pose={viewProjMatrix:new Float32Array(vp.data),width:W,height:H};
  const look=cam.aimXYZ;
  const projected=projectWorldPoint(pose,look[0],look[2],-look[1]);
  const residualPx=Math.hypot(projected.px-W/2,projected.py-H/2);
  if(!Number.isFinite(residualPx)||residualPx>1||projected.depth<=0)throw new Error("Camera center alignment failed "+shot+" "+f+" "+residualPx);
  const sourceAnchor=anchors.anchors.find((a:any)=>a.name==="fence_center")?.top?.medianXYZ;
  const landmark=sourceAnchor?projectWorldPoint(pose,sourceAnchor[0],sourceAnchor[2],-sourceAnchor[1]):null;
  checks.push({shot,frame:f,centerAimResidualPx:+residualPx.toFixed(5),lookDepth:projected.depth,
    anchorFenceProjectedPixel:landmark?[+landmark.px.toFixed(2),+landmark.py.toFixed(2)]:null,
    anchorFenceInFront:landmark?landmark.depth>0:null});
 }
}
const result={
 stage:"WAR-126 R2 courtyard true upstream index / camera-metadata compatibility",
 source:"WAR-105 S4 existing camera paths and old courtyard original PLY",
 sourceGaussianCount:1801850, sampleGaussianCount:n, sampleStride:stride,renderNewFrames:false,
 originalSceneUnits:"unscaled Blender/source units, NOT meters",
 gridMethod:"actual segment-3gs SplatGrid.fromSplatEntity", gridCellSizeInSourceUnits:0.22,
 gridMs:+gridMs.toFixed(2),gridCells:grid.stats.cells,worldBoundsPlayCanvas:grid.worldBounds,
 anchorNeighborhoods:anchorTests,knownLandmarksWithSupport:anchorTests.filter(x=>x.nearbySampledSplatCount>0).length,
 cameraProjectionChecks:checks,referenceFramesInspected:12,
 maxCenterAimResidualPx:Math.max(...checks.map(x=>x.centerAimResidualPx)),
 sourceRendererImagesExistFromWAR105:true,
 segmentationMaskAvailability:"no independent semantic masks verified for this courtyard",
 semanticEntityReconstructionVerified:false, roomPortalVerified:false, blenderAgentApiVerified:false,
 GPUUsed:false,sourcePlyOrBlenderModified:false,
 notes:"Camera aim test is metadata self-consistency, NOT pixel-level image/landmark reprojection ground-truth. No masks or semantic object linkage, so R2 scene-transfer semantics remain unverified."
};
writeFileSync(root+"/r2-courtyard-index-pose-compat.json",JSON.stringify(result,null,2)+"\n");
console.log(JSON.stringify({gridMs:result.gridMs,gridCells:result.gridCells,anchors:result.anchorNeighborhoods,
 cameraChecks:result.referenceFramesInspected,maxAimError:result.maxCenterAimResidualPx,
 semanticVerified:false},null,2));
