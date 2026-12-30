#!/usr/bin/env python3
"""CPU-only 2D proxy of SplatTransform fillExterior + carve for WAR-121 R3d."""
from pathlib import Path
from collections import deque
import json, math, hashlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT=Path('/home/sean/projects/canvas-lab')
SRC=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3-cpu-occupancy-20261130')
P3=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P3-20261123')
R3B=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3b-splat-transform-20261130')
DOC=ROOT/'docs/validation/WAR-121/R3d-cpu-parameter-sweep-20261201'
OUT=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3d-cpu-parameter-sweep-20261201')
RES=0.15
ORIGIN=(-4.451126,-3.135412)
SEED=(0.1,-0.6)
CANDIDATES=(0.15,0.30,0.45,0.60)

pgm=np.array(Image.open(SRC/'t05_r015.pgm'),dtype=np.uint8)
occ=(pgm==0)[::-1,:]  # ROS PGM: 0 occupied, 254 free; flip to world +Y.
H,W=occ.shape
p3=json.loads((P3/'p3_blender_report_follow.json').read_text())
route=np.asarray(p3['actorPaths'],dtype=float)[:,:2]
routes=json.loads((P3/'p3_cpu_routes_v2.json').read_text())
door=routes['wallFromAutoGeometry']
table=routes['tableFromAutoYOLO']
meta=json.loads((R3B/'Studio11_500k_R3b.voxel.json').read_text())
door_x=float(door['xWallM']); door_y0=float(door['yMinM']); door_y1=float(door['yMaxM'])
door_width=float(door['widthM'])
table_corners=np.asarray(table['cornerXYZ'],dtype=float)[:,:2]
crop_x0,crop_x1=meta['gridBounds']['min'][0],meta['gridBounds']['max'][0]
crop_y0,crop_y1=-meta['gridBounds']['max'][2],-meta['gridBounds']['min'][2]

def cell(x,y):
    return math.floor((float(x)-ORIGIN[0])/RES), math.floor((float(y)-ORIGIN[1])/RES)
def inside(ix,iy): return 0<=ix<W and 0<=iy<H
def square_dilate(mask,r):
    if r<=0: return mask.copy()
    p=np.pad(mask,r,constant_values=False); out=np.zeros_like(mask,dtype=bool)
    for dy in range(2*r+1):
        for dx in range(2*r+1): out |= p[dy:dy+H,dx:dx+W]
    return out
def disk_dilate(mask,radius_m):
    m=math.ceil(radius_m/RES); p=np.pad(mask,m,constant_values=False)
    out=np.zeros_like(mask,dtype=bool); offsets=[]
    for dy in range(-m,m+1):
        for dx in range(-m,m+1):
            if (dx*RES)**2+(dy*RES)**2 <= radius_m**2+1e-9:
                offsets.append((dx,dy))
                out |= p[m+dy:m+dy+H,m+dx:m+dx+W]
    return out,offsets
def flood_boundary4(free):
    seen=np.zeros_like(free,dtype=bool); q=deque()
    for x in range(W):
        for y in (0,H-1):
            if free[y,x] and not seen[y,x]: seen[y,x]=1; q.append((x,y))
    for y in range(H):
        for x in (0,W-1):
            if free[y,x] and not seen[y,x]: seen[y,x]=1; q.append((x,y))
    while q:
        x,y=q.popleft()
        for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
            if inside(nx,ny) and free[ny,nx] and not seen[ny,nx]: seen[ny,nx]=1; q.append((nx,ny))
    return seen
def components(free):
    seen=np.zeros_like(free,dtype=bool); sizes=[]
    for y in range(H):
        for x in range(W):
            if free[y,x] and not seen[y,x]:
                seen[y,x]=1; q=deque([(x,y)]); n=0
                while q:
                    xx,yy=q.popleft(); n+=1
                    for nx,ny in ((xx-1,yy),(xx+1,yy),(xx,yy-1),(xx,yy+1)):
                        if inside(nx,ny) and free[ny,nx] and not seen[ny,nx]: seen[ny,nx]=1; q.append((nx,ny))
                sizes.append(n)
    return sorted(sizes,reverse=True)
def nearest_free_box(mask,seed,maxr):
    sx,sy=seed
    if not mask[sy,sx]: return (sx,sy),0
    for r in range(1,maxr+1):
        for dy in range(-r,r+1):
            for dx in range(-r,r+1):
                if abs(dx)!=r and abs(dy)!=r: continue
                x,y=sx+dx,sy+dy
                if inside(x,y) and not mask[y,x]: return (x,y),r
    return None,None
def flood_seed(free,seed):
    sx,sy=seed; seen=np.zeros_like(free,dtype=bool)
    if not inside(sx,sy) or not free[sy,sx]: return seen
    q=deque([(sx,sy)]); seen[sy,sx]=1
    while q:
        x,y=q.popleft()
        for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
            if inside(nx,ny) and free[ny,nx] and not seen[ny,nx]: seen[ny,nx]=1; q.append((nx,ny))
    return seen
def sample(mask,xy):
    ix,iy=cell(xy[0],xy[1])
    return bool(inside(ix,iy) and mask[iy,ix])

seed_cell=cell(*SEED)
assert inside(*seed_cell) and not occ[seed_cell[1],seed_cell[0]]
assert occ.sum()==1321 and (H,W)==(43,76) and len(route)==169
actor_r=math.ceil(0.28/RES)
door_ix=cell(door_x,0.5*(door_y0+door_y1))[0]
door_cells=[iy for iy in range(H) if door_y0 <= ORIGIN[1]+(iy+0.5)*RES <= door_y1]
assert len(door_cells)>=8

occupied_cells=np.argwhere(occ)
route_clearance=[]
for x,y in route:
    ix,iy=cell(x,y)
    if inside(ix,iy):
        route_clearance.append(float(np.sqrt(((occupied_cells[:,1]-ix)**2+(occupied_cells[:,0]-iy)**2)).min()*RES))
    else: route_clearance.append(0.0)

results=[]; masks={}
for radius in CANDIDATES:
    half=math.ceil(radius/RES)
    dilated=square_dilate(occ,half)
    exterior=flood_boundary4(~dilated)
    seed_reached=bool(exterior[seed_cell[1],seed_cell[0]])
    if seed_reached:
        filled=occ.copy(); fill_applied=False; ext_dil=np.zeros_like(occ,dtype=bool)
    else:
        ext_dil=square_dilate(exterior,half); filled=occ|ext_dil; fill_applied=True
    cap_box=square_dilate(filled,actor_r)
    cap_disk,disk_offsets=disk_dilate(filled,0.28)
    snap,shell=nearest_free_box(cap_box,seed_cell,12)
    reach=flood_seed(~cap_box,snap) if snap is not None else np.zeros_like(occ)
    route_fill_free=sum(not sample(filled,p) for p in route)
    route_box_free=sum(not sample(cap_box,p) for p in route)
    route_disk_free=sum(not sample(cap_disk,p) for p in route)
    door_orig_free=sum(not occ[iy,door_ix] for iy in door_cells)
    door_fill_free=sum(not filled[iy,door_ix] for iy in door_cells)
    door_box_free=sum(not cap_box[iy,door_ix] for iy in door_cells)
    door_disk_free=sum(not cap_disk[iy,door_ix] for iy in door_cells)
    comps=components(~filled)
    added=int((filled&~occ).sum())
    route_box_frames=[i+1 for i,p in enumerate(route) if sample(cap_box,p)]
    route_disk_frames=[i+1 for i,p in enumerate(route) if sample(cap_disk,p)]
    resj={
      "radius_m":radius,"voxel_half_extent":half,"effective_half_extent_m":half*RES,
      "fill_applied":fill_applied,"seed_reached_from_boundary_after_initial_dilation":seed_reached,
      "exterior_reachable_cells_after_initial_dilation":int(exterior.sum()),
      "exterior_cells_after_second_dilation":int(ext_dil.sum()),"newly_filled_cells":added,
      "free_components_after_fill":len(comps),"largest_free_components_after_fill":comps[:8],
      "seed_cell_free_after_fill":not filled[seed_cell[1],seed_cell[0]],
      "door_cells_total":len(door_cells),"door_free_cells_original":door_orig_free,
      "door_free_cells_after_fill":door_fill_free,"door_free_cells_after_box_clearance":door_box_free,
      "door_free_cells_after_disk_clearance":door_disk_free,
      "p3_route_points_free_after_fill":route_fill_free,
      "p3_route_points_free_after_box_clearance":route_box_free,
      "p3_route_points_free_after_disk_clearance":route_disk_free,
      "p3_route_points_reachable_from_2d_seed_snap":sum(sample(reach,p) for p in route),
      "seed_2d_box_clearance_snap_cell":list(snap) if snap else None,
      "seed_2d_box_clearance_snap_world_center":[ORIGIN[0]+(snap[0]+0.5)*RES,ORIGIN[1]+(snap[1]+0.5)*RES] if snap else None,
      "seed_2d_box_clearance_snap_shell_voxels":shell,
      "seed_2d_box_clearance_snap_distance_m":math.hypot((ORIGIN[0]+(snap[0]+0.5)*RES)-SEED[0],(ORIGIN[1]+(snap[1]+0.5)*RES)-SEED[1]) if snap else None,
      "p3_route_box_blocked_frames":route_box_frames,"p3_route_disk_blocked_frames":route_disk_frames,
      "note":"2D height-collapsed proxy only; not a 3D GPU result."
    }
    results.append(resj); masks[radius]=(filled,cap_box,cap_disk,exterior,ext_dil)

frames_lt_028=[i+1 for i,d in enumerate(route_clearance) if d<0.28]
frames_lt_030=[i+1 for i,d in enumerate(route_clearance) if d<0.30]
first=results[0]; mid=results[2]
metrics={
 "status":"R3D_CPU_PROXY_ANALYSIS_COMPLETE","date":"2026-12-01",
 "source_map":{"file":"I:/BlenderAssets/Incoming/WAR121-R3-cpu-occupancy-20261130/t05_r015.pgm",
  "resolution_m":RES,"origin_xy":list(ORIGIN),"shape_height_width":[H,W],
  "occupied_cells":int(occ.sum()),"free_cells":int((~occ).sum()),"source_height_band_m":[0.05,1.70],
  "source_method":"splat-navmap footprint accumulation / centre counting; 2D projection"},
 "seed_xy":list(SEED),"seed_cell_xy":list(seed_cell),
 "p3_final_route":{"frames":len(route),"start_xy":route[0].tolist(),"end_xy":route[-1].tolist()},
 "automatic_door":{"wall_x_m":door_x,"y_min_m":door_y0,"y_max_m":door_y1,"width_m":door_width,
  "door_grid_column":door_ix,"door_sampled_cells":len(door_cells)},
 "automatic_table":{"center_xy":table['centerXYZ'][:2],"corners_xy":table_corners.tolist()},
 "r3b_crop_xy":[crop_x0,crop_y0,crop_x1,crop_y1],
 "fill_exterior_2d_model":{"algorithm":"square dilation -> 4-connected boundary flood -> if seed not exterior-reachable, dilate exterior visited by same radius -> OR into original occupancy",
  "radius_to_voxel_rule":"halfExtent = ceil(radius_m / 0.15m)","candidates":results},
 "carve_shape_audit":{"source":"SplatTransform carve.ts + gpu-dilation.ts","voxel_resolution_m":RES,
  "capsule_radius_m":0.28,"kernelR_voxels":actor_r,"horizontal_box_half_extent_m":actor_r*RES,
  "capsule_height_m":1.70,"vertical_half_extent_voxels":math.ceil(1.70/(2*RES)),
  "vertical_half_extent_m":math.ceil(1.70/(2*RES))*RES,
  "horizontal_box_kernel_cells":(2*actor_r+1)**2,"hypothetical_disk_kernel_cells":len(disk_offsets),
  "route_points_blocked_by_source_box_kernel":len(mid['p3_route_box_blocked_frames']),
  "route_points_blocked_by_hypothetical_disk_kernel":len(mid['p3_route_disk_blocked_frames']),
  "route_frames_blocked_by_box_kernel":mid['p3_route_box_blocked_frames'],
  "route_frames_blocked_by_disk_kernel":mid['p3_route_disk_blocked_frames'],
  "route_min_euclidean_clearance_to_projected_occupied_cell_m":min(route_clearance),
  "route_frames_euclidean_clearance_below_0_28m":frames_lt_028,
  "route_frames_euclidean_clearance_below_0_30m":frames_lt_030,
  "warning":"2D horizontal comparison only. Source also dilates vertically by yHalfExtent=6 voxels; PGM has collapsed height."},
 "evidence":{"source_ply_sha256":"397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba",
  "r3a_pgm_sha256":hashlib.sha256((SRC/'t05_r015.pgm').read_bytes()).hexdigest(),
  "p3_report_sha256":hashlib.sha256((P3/'p3_blender_report_follow.json').read_bytes()).hexdigest(),
  "p3_routes_sha256":hashlib.sha256((P3/'p3_cpu_routes_v2.json').read_bytes()).hexdigest(),
  "r3b_voxel_meta_sha256":hashlib.sha256((R3B/'Studio11_500k_R3b.voxel.json').read_bytes()).hexdigest()},
 "conclusion":{"fill_parameter":"0.45m is the best provisional candidate among tested 0.15/0.30/0.45m in this 2D proxy: it is the smallest tested radius reaching the same final 2D occupancy as 0.60m; 0.30m leaves 78 more cells unfilled and two more free components. The 1.45m target doorway remains unchanged by external fill in this map.",
  "important_limit":"Not proof that 0.45m is correct in the 3D Gaussian voxel grid. It may close other openings <=0.90m; their semantics are unknown.",
  "carve":"The current carve capsule is a separable axis-aligned box dilation. On this 2D proxy it blocks 29/169 final P3 route samples, versus 8/169 for a hypothetical circular 0.28m footprint. Projected minimum clearance is 0.212m at frames 47-54.",
  "seed":"2D projection says seed is free before/after fill but blocked by horizontal box clearance; a 2D nearest-free snap cannot establish the 3D seed result because height was collapsed."}
}

fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
font=ImageFont.truetype(fontpath,18) if Path(fontpath).exists() else ImageFont.load_default()
small=ImageFont.truetype(fontpath,12) if Path(fontpath).exists() else ImageFont.load_default()
scale=8; panel_w=W*scale; map_h=H*scale; header=42; footer=36
def xy_to_px(x,y):
    return int(round((float(x)-ORIGIN[0])/RES*scale)),int(round((H-1-(float(y)-ORIGIN[1])/RES)*scale))
def render_panel(radius):
    filled,cap_box,cap_disk,exterior,ext_dil=masks[radius]
    base=np.where(occ,30,246).astype(np.uint8)
    rgb=np.stack([base,base,base],axis=-1)
    img=Image.fromarray(rgb,'RGB').resize((panel_w,map_h),Image.Resampling.NEAREST).convert('RGBA')
    over=Image.new('RGBA',img.size,(0,0,0,0)); d=ImageDraw.Draw(over)
    for iy,ix in np.argwhere(filled&~occ):
        d.rectangle((ix*scale,(H-1-iy)*scale,ix*scale+scale-1,(H-1-iy)*scale+scale-1),fill=(255,155,40,190))
    img=Image.alpha_composite(img,over); d=ImageDraw.Draw(img)
    p1=xy_to_px(crop_x0,crop_y0); p2=xy_to_px(crop_x1,crop_y1)
    d.rectangle((p1[0],p2[1],p2[0],p1[1]),outline=(155,70,210,255),width=3)
    pts=[xy_to_px(x,y) for x,y in table_corners]
    d.line(pts+[pts[0]],fill=(230,35,35,255),width=3)
    d.line([xy_to_px(door_x,door_y0),xy_to_px(door_x,door_y1)],fill=(0,170,220,255),width=5)
    rpts=[xy_to_px(x,y) for x,y in route]
    d.line(rpts,fill=(20,160,70,255),width=3)
    for i,(x,y) in enumerate(route):
        if sample(cap_box,(x,y)):
            px,py=xy_to_px(x,y); d.ellipse((px-4,py-4,px+4,py+4),fill=(235,25,25,255),outline=(255,255,255,255),width=1)
    sx,sy=xy_to_px(*SEED); d.ellipse((sx-6,sy-6,sx+6,sy+6),fill=(255,220,0,255),outline=(0,0,0,255),width=2)
    canvas=Image.new('RGB',(panel_w,map_h+header+footer),(248,248,248))
    canvas.paste(img.convert('RGB'),(0,header)); cd=ImageDraw.Draw(canvas)
    resj=next(x for x in results if abs(x['radius_m']-radius)<1e-8)
    cd.text((8,10),f"external-fill {radius:.2f}m | {resj['voxel_half_extent']} voxels | +{resj['newly_filled_cells']} cells",font=font,fill=(15,15,15))
    cd.text((8,map_h+header+8),"Orange=added fill | Green=P3 route | Red dots=box-clearance blocked | Cyan=door | Red=table | Purple=crop | Yellow=seed",font=small,fill=(15,15,15))
    return canvas
panels=[render_panel(r) for r in CANDIDATES]
gap=16
canvas=Image.new('RGB',(panel_w*2+gap*3,(map_h+header+footer)*2+gap*3),(225,225,225))
for i,panel in enumerate(panels):
    canvas.paste(panel,(gap+(i%2)*(panel_w+gap),gap+(i//2)*(map_h+header+footer+gap)))
image_path=OUT/'r3d-fill-sweep-and-carve-shape.png'
canvas.save(image_path,optimize=True)
metrics_path=OUT/'r3d-cpu-metrics.json'
metrics_path.write_text(json.dumps(metrics,indent=2)+'\n')
(DOC/'r3d-cpu-metrics.json').write_text(json.dumps(metrics,indent=2)+'\n')
(DOC/'output-sha256.txt').write_text(hashlib.sha256(image_path.read_bytes()).hexdigest()+'  '+image_path.name+'\n'+hashlib.sha256(metrics_path.read_bytes()).hexdigest()+'  '+metrics_path.name+'\n')

rows='\n'.join(f"| {r['radius_m']:.2f}m | {r['voxel_half_extent']} | {r['exterior_reachable_cells_after_initial_dilation']} | {r['newly_filled_cells']} | {r['free_components_after_fill']} | {r['door_free_cells_after_fill']}/{r['door_cells_total']} |" for r in results)
report=f"""# WAR-121 · R3d CPU 参数敏感性分析（2026-12-01）

## 范围与证据

本阶段只运行 CPU 2D 代理分析；**没有调用 GPU、没有申请 Hive 租约、没有执行 Blender、没有生成 H3、没有修改原始 Gaussian/Blender 工程或生产服务**。

输入为 R3a 的 Studio11 500k Gaussian 2D footprint map：t05_r015.pgm，15cm 分辨率、z 投影带 0.05–1.70 BU，地图 76×43，1321 occupied / 1947 free。原始 PLY SHA256 为 397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba。P3 最终路径使用 169 个 actorPaths 样本；门洞与桌面使用 P3 自动几何结果。

**重要限制：** PGM 是把 0.05–1.70 BU 高度范围投影到 XY 的 2D 图，丢失 Z 高度、上下层和局部表面关系。因此这轮是对 fillExterior 算法形态与平面占用图的 CPU 敏感性测试，不是对原 3D SparseVoxelGrid / GPU 结果的等价重跑。结论只用于缩小参数候选和定位算法问题。

## CPU 代理算法

按 fill-exterior.ts 的控制流程，在 2D 平面做对应运算：

1. 按 halfExtent=ceil(radius/0.15) 对 occupied 做方形（Chebyshev）膨胀；
2. 从地图边界对自由 cell 做 4 邻接 flood；
3. 若 seed 可从外部到达，则跳过 fill；否则将 exterior visited 再按同一半径膨胀，并 OR 回原始 occupancy；
4. 独立模拟 carve 的水平 clearance，分别比较源码方形 kernel 与理论圆形 footprint。

gpuDilate3 在源码中是分离 X/Z/Y 三轴 dilation pass，半范围精确传入 shader；chunk halo 对齐到 4 voxel 只影响读取边界，不额外增加实际 kernel 半径。

## External-fill 参数结果

| external-fill | halfExtent | 外部 flood cells | 新增填充 cells | 填充后自由连通分量 | 目标门洞填充后自由 cells |
|---:|---:|---:|---:|---:|---:|
{rows}

- seed 在四组参数下都没有从地图边界被 flood 到达，因此 fill 均执行；fill 后 seed 的 2D cell 仍 free。
- 目标门洞（X={door_x:.3f}，Y=[{door_y0:.3f},{door_y1:.3f}]，自动宽度 {door_width:.2f}m）在四组参数下均未被 external fill 写入；原图与填充后均为 {results[0]['door_free_cells_original']}/{results[0]['door_cells_total']} 个 free cells。
- 0.15m 时新增填充 {results[0]['newly_filled_cells']} cells、自由分量 {results[0]['free_components_after_fill']}；0.30m 时新增 {results[1]['newly_filled_cells']} cells、自由分量 {results[1]['free_components_after_fill']}；0.45m 时新增 {results[2]['newly_filled_cells']} cells、自由分量 {results[2]['free_components_after_fill']}。
- 0.60m 与 0.45m 在这张 2D 图上得到相同的填充结果（{results[3]['newly_filled_cells']} cells、{results[3]['free_components_after_fill']} 个分量）。因此 **0.45m 是本轮候选集合中最小的“结果平台”参数**；它比 0.30m 少 78 个新增填充 cell，并减少 2 个自由分量。
- 新增填充 cell 数随着 radius 增大而下降，不是因为膨胀变弱，而是较大的预膨胀先阻断了更多外部泄漏通道，使 flood 不再进入内部空间；这正是 fillExterior 的目的。不能把新增填充 cell 数简单理解为“墙变厚多少”。

**限定建议：** 在当前 2D proxy 上，0.45m 优于 0.30m，作为后续 3D 对照的首选候选；但它会在 flood 判定阶段封闭宽度不超过约 0.90m 的通道。其他小门洞/开口是否应保留尚无语义真值，因此 0.45m 不是已批准生产参数，也不能据此直接重跑 GPU。

## 目标门洞与人物通行

- 自动门洞宽 1.45m；2D PGM 在门洞平面采样 {results[0]['door_cells_total']} 个 cell，其中原始 map {results[0]['door_free_cells_original']} 个 free。
- 四组 external-fill 结果对该门洞均无影响，说明在这张高度投影图中，门洞不是外部 flood 的泄漏通道。
- 对人物半径 0.28m，源码 carve.ts 计算 kernelR=ceil(0.28/0.15)=2。源码随后调用 gpuDilate3(gridA,kernelR,yHalfExtent)；该算子为 X/Z/Y 分离 box dilation，不是球形/胶囊距离核。
- 在 2D map 上，源码 box kernel 使门洞平面只剩 {results[2]['door_free_cells_after_box_clearance']}/{results[2]['door_cells_total']} 个 free cells；假设改成真正 0.28m 圆形 footprint，则为 {results[2]['door_free_cells_after_disk_clearance']}/{results[2]['door_cells_total']}。这是 2D 代理的对照，不是建议直接改源码。
- P3 最终路线 169 帧在原始 map 中全部位于 free cells。External-fill 后四组均仍为 169/169；但水平 box clearance 后只有 {results[2]['p3_route_points_free_after_box_clearance']}/169 个采样点 free，圆形 footprint 对照为 {results[2]['p3_route_points_free_after_disk_clearance']}/169。
- 最终路线与原始投影 occupancy 的最小欧氏距离为 {min(route_clearance):.3f}m；低于 0.28m 的帧数为 {len(frames_lt_028)}，低于 0.30m 的帧数为 {len(frames_lt_030)}。box kernel 额外排除的点来自方形/离散 voxel 余量，不能等同于真实圆形胶囊碰撞。

**第二项算法问题：** 当前 capsuleRadius 参数名容易让人误以为是真正 capsule。实现实际是水平 X/Z 方形半范围 {actor_r} voxels（{actor_r*RES:.2f}m）与垂直半范围 ceil(1.70/(2×0.15))=6 voxels（0.90m）的轴对齐 box dilation。它在斜向通道可能比圆形半径 0.28m 更保守。应单独评估圆形/球形距离核或真实 capsule clearance，不要与 external-fill 参数同时改动。

## 结论与下一步

1. **R3d CPU 代理分析完成。** 0.45m 是 0.15/0.30/0.45m 中最小的 2D 稳定平台候选；目标 1.45m 门洞在该代理中未被外部填充封闭。
2. 不应把此前的“0.30m 后理论剩余 0.85m 胶囊中心通道”当成实际 SplatTransform 输出：external-fill 不是简单缩窄最终门洞；carve 也不是圆形 capsule，而是 box dilation。
3. 2D 投影仍不能证明真实 3D seed、门洞高度、外墙孔洞和 1.70m 人体净空。尤其 PGM 把桌面、墙面及其他高度的 Gaussian 投影到同一平面，可能过度阻塞地面路径。
4. 下一步应先做 **R3e 3D 证据准备**：确认 R3b 的实际命令/全部参数和原始 3D voxel 输入能否恢复；若无法恢复，准备一次独立 3D CPU 重建/参考模型，至少明确与 SplatTransform GPU voxelization 的差异。随后再决定是否做单次 GPU 对照（0.30m vs 0.45m），需另行授权。**本阶段未授权 GPU 重跑，不接入生产、不生成 H3。**

## 复现与输出

- 脚本：本目录 run-r3d-cpu-sweep.py
- 结构化结果：I:/BlenderAssets/Incoming/WAR121-R3d-cpu-parameter-sweep-20261201/r3d-cpu-metrics.json
- 叠加图：I:/BlenderAssets/Incoming/WAR121-R3d-cpu-parameter-sweep-20261201/r3d-fill-sweep-and-carve-shape.png
- 本报告：docs/validation/WAR-121/R3d-cpu-parameter-sweep-20261201/R3d-cpu-parameter-sweep-20261201.md
"""
(DOC/'R3d-cpu-parameter-sweep-20261201.md').write_text(report)
print(json.dumps(metrics,indent=2))
print('IMAGE',image_path)
print('REPORT',DOC/'R3d-cpu-parameter-sweep-20261201.md')
