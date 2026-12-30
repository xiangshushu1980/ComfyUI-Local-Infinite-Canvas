import bpy, json, time, math, collections, hashlib
from pathlib import Path
from mathutils import Vector
T0=time.perf_counter()
OUT=Path("I:/BlenderAssets/Incoming/WAR121-first-round-20261123")
DATA=json.loads((OUT/"b_semantic_proxy.json").read_text())
raw=next(o for o in bpy.data.objects if o.name.startswith("WAR116_P10_Studio11_GS_Collision"))
S=bpy.context.scene
assert S.camera and len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
A=bpy.data.collections.new("WAR121_A_WholeMesh_LooseParts_Test")
B=bpy.data.collections.new("WAR121_B_SemanticProxy_Colliders")
S.collection.children.link(A); S.collection.children.link(B)
report={"status":"started","blender":bpy.app.version_string,"inputBlend":bpy.data.filepath,"sourceMesh":raw.name}
# A: actually run Blender's native Separate by Loose Parts on a duplicate of the coarse Mesh.
bpy.ops.object.select_all(action="DESELECT")
dup=raw.copy();dup.data=raw.data.copy();A.objects.link(dup)
dup.name="WAR121_A_GeometricRaw"
dup.hide_set(False);dup.hide_render=True
dup.select_set(True);bpy.context.view_layer.objects.active=dup
before=set(bpy.data.objects)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.separate(type="LOOSE")
bpy.ops.object.mode_set(mode="OBJECT")
parts=[o for o in A.objects if o.type=="MESH"]
parts.sort(key=lambda o:len(o.data.vertices),reverse=True)
for i,o in enumerate(parts):
 o.name="WAR121_A_LooseComponent_%02d"%i
 o.display_type="WIRE";o.hide_render=True
 o.show_name=True
 o["war121_route"]="A_auto_connected_components"
 o["war121_semantic"]="UNLABELED"
 o.hide_set(True)  # toggle on in Outliner for manual inspection
report["routeA"]={"partCount":len(parts),"partVertices":[len(o.data.vertices) for o in parts],"partFaces":[len(o.data.polygons) for o in parts],"autoTable":False,"autoDoorway":False}
# Projected semantic ROIs can be used to audit the raw geometry, but A itself receives NO semantic labels.
tb=DATA["table"];dc=DATA["doorway"];center=Vector(tb["center"])
tableVertices=0;doorVertices=0
for o in parts:
 for v in o.data.vertices:
  p=o.matrix_world@v.co
  dx,dy=p.x-center.x,p.y-center.y
  ang=math.radians(tb["yawDegWorld"])
  uu=dx*math.cos(ang)+dy*math.sin(ang); vv=-dx*math.sin(ang)+dy*math.cos(ang)
  if abs(uu)<tb["tabletopDimsXY"][0]*0.5 and abs(vv)<tb["tabletopDimsXY"][1]*0.5 and 0.0<=p.z<=1.0:tableVertices+=1
  if abs(p.x-2.61)<0.25 and -1.85<=p.y<=-0.16 and 0<=p.z<=2.2:doorVertices+=1
report["routeA"].update({"meshVerticesWithinSemanticTablePrism":tableVertices,"meshVerticesWithinDoorwayPrism":doorVertices,
                          "note":"Counts only, no automatic segment identity. ROI supplied from B and NOT part of route A."})
# Test whether native coarse raw-mesh blocks expected passage volume.
wallHits=[]
for y in (-1.52,-1.12,-0.72,-0.35):
 for z in (0.35,0.75,1.20,1.65):
  origin=Vector((3.10,y,z));end=Vector((2.10,y,z))
  mi=raw.matrix_world.inverted()
  u=mi@origin;v=mi@end-u
  hit,pt,normal,idx=raw.ray_cast(u,v.normalized(),distance=v.length)
  world=raw.matrix_world@pt if hit else None
  blocking=bool(hit and 2.42<=world.x<=2.81)
  wallHits.append({"y":y,"z":z,"hit":bool(hit),"hitWorld":[round(v,3) for v in world] if world else None,"blockingNearWall":blocking})
report["routeA"]["portalAcrossWallRays"]=wallHits
report["routeA"]["portalNearWallBlockedCount"]=sum(1 for r in wallHits if r["blockingNearWall"])
# B: the semantics (polygons/points) are HUMAN LABELED, geometry was CPU multi-view fitted.
def root_obj(name,loc,category,props):
 obj=bpy.data.objects.new(name,None);B.objects.link(obj)
 obj.location=loc;obj.empty_display_type="SPHERE";obj.empty_display_size=0.16
 obj.show_name=True;obj.show_in_front=True
 obj["semantic_category"]=category;obj["war121_route"]="B_human_mask_cpu_backproject"
 obj["auto_label_success"]=False
 for k,v in props.items():obj[k]=v
 return obj
def col_box(name,loc,dims,yaw=0,parent=None,category=""):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
 obj=bpy.context.object;obj.name=name
 for c in list(obj.users_collection):c.objects.unlink(obj)
 B.objects.link(obj)
 obj.rotation_euler[2]=yaw
 obj.scale=dims
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if parent:
  M=obj.matrix_world.copy();obj.parent=parent;obj.matrix_world=M
 obj.display_type="WIRE";obj.show_name=True;obj.show_in_front=True;obj.hide_render=True
 obj["war121_route"]="B_human_mask_cpu_backproject"
 obj["semantic_category"]=category
 obj["collider_shape"]="BOX"
 bpy.context.view_layer.objects.active=obj
 bpy.ops.rigidbody.object_add()
 obj.rigid_body.type="PASSIVE"
 obj.rigid_body.collision_shape="BOX"
 obj.rigid_body.friction=0.5
 return obj
c=tb["center"]; z=tb["tabletopZ"];angle=math.radians(tb["yawDegWorld"]);di=tb["tabletopDimsXY"]
table=root_obj("WAR121_B_Table_01",(c[0],c[1],z),"table",
  {"recovered_position_m":[round(x,4) for x in c],"approx_dimensions_m":[di[0],di[1],z],"yaw_degrees":tb["yawDegWorld"],"height_from_gaussian_mode":True,"mask_frames":"1,71,94","unverified":"table legs, exact side contours"})
table_top=col_box("WAR121_B_Table_01_Collider_Top",(c[0],c[1],z-.035),(di[0],di[1],.07),angle,table,"table")
# Supports are schematic placement, not recovered from semantic masks.
ux,uy=math.cos(angle),math.sin(angle)
for i,shift in enumerate((-.50,.50),1):
 leg=col_box("WAR121_B_Table_01_Collider_Support_%s"%i,(c[0]+shift*ux,c[1]+shift*uy,0.365),(.22,.28,.73),angle,table,"table_support_assumed")
 leg["inferred_not_measured"]=True
dw=dc["width"];L=Vector(dc["openingTopLeft"]);R=Vector(dc["openingTopRight"])
dcenter=(L+R)*0.5
door=root_obj("WAR121_B_Door_Passage_01",(dcenter.x,dcenter.y,dcenter.z*.5),"doorway",
 {"opening_width_m":round(dw,4),"estimated_top_z_m":round(dcenter.z,4),"wall_normal":[1.,0.,0.],"floor_z_assumed":0.,"jamb_depth_assumed_m":0.15,"label_source":"manual multiview corner tracing","unverified":"actual floor and wall thickness"})
# A passage is empty; only structural jambs and lintel receive collider geometry.
wall_depth=.15;pillar=.12;door_h=dcenter.z
for tag,y in (("Left",L.y-pillar*.5),("Right",R.y+pillar*.5)):
 col_box("WAR121_B_Door_Passage_01_Collider_"+tag,(dcenter.x,y,door_h*.5),(wall_depth,pillar,door_h),0,door,"door_frame")
col_box("WAR121_B_Door_Passage_01_Collider_Lintel",(dcenter.x,dcenter.y,door_h+.09),(wall_depth,dw+2*pillar,.18),0,door,"door_frame")
# Readability: source Gaussian remains untouched; coarse baseline hidden by default in the derived copy.
raw.hide_set(True)
S.frame_set(71)
# scene units / selection
S.unit_settings.system="METRIC";S.unit_settings.scale_length=1.0
bpy.ops.object.select_all(action="DESELECT")
table.select_set(True);bpy.context.view_layer.objects.active=table
out=OUT/"WAR121_R1_Studio11_Table_Door_Proxies.blend"
bpy.ops.wm.save_as_mainfile(filepath=str(out),check_existing=False,compress=True)
report["routeB"]={"table":dict(tb),"doorway":dict(dc),"objects":[o.name for o in B.objects],
 "colliders":[{"name":o.name,"type":o.rigid_body.collision_shape,"dimensions":[round(x,4) for x in o.dimensions]} for o in B.objects if o.rigid_body],
 "rigidBodyObjects":sum(bool(o.rigid_body) for o in B.objects)}
report["outputBlend"]=str(out);report["seconds"]=round(time.perf_counter()-T0,3);report["status"]="PASS_CREATED_NOT_GEOMETRICALLY_VERIFIED"
(OUT/"r1_blender_build_report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
print("WAR121_R1_RESULT",json.dumps({"out":str(out),"routeA":{k:v for k,v in report["routeA"].items() if k!="portalAcrossWallRays"},"routeB":report["routeB"]["colliders"],"seconds":report["seconds"]},ensure_ascii=False)[:5000],flush=True)
