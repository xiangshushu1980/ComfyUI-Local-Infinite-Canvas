"""WAR121 P4 validate saved .blend reopens and P3 animation remains exact."""
import bpy,math,json
from mathutils import Vector
from pathlib import Path
P4=Path('I:/BlenderAssets/Incoming/WAR121-P4-20261123')
P3=Path('I:/BlenderAssets/Incoming/WAR121-P3-20261123')
ref=json.loads((P3/'p3_blender_report_follow.json').read_text())
S=bpy.context.scene
assert bpy.app.version[:2]==(5,3)
assert len(bpy.data.objects['Studio11_Gaussian_5M'].data.points)==5000000
assert S.frame_start==1 and S.frame_end==169 and S.render.fps==24
assert S.camera.name=='P3_Studio11_AutoCam_Baked'
r=bpy.data.objects['P4_Chair_01_MultiviewBox_Collider']
q=bpy.data.objects['P4_Chair_01_ApproxBox_Collider']
assert r.rigid_body.enabled and r.rigid_body.collision_shape=='BOX'
assert not q.rigid_body.enabled
assert len(bpy.data.collections['WAR121_P4_UnverifiedFurniture_NoColliders'].objects)==3
active=[o for o in bpy.data.objects if o.rigid_body and o.rigid_body.enabled]
inactive=[o for o in bpy.data.objects if o.rigid_body and not o.rigid_body.enabled]
assert len(active)==9 and len(inactive)==11,(len(active),len(inactive))
actor=bpy.data.objects['P3_KinematicPerson_Capsule']
cam=S.camera
maxdelta=0.
samples=[]
for frame in (1,18,35,60,85,110,135,169):
 S.frame_set(frame)
 deps=bpy.context.evaluated_depsgraph_get()
 p=actor.evaluated_get(deps).matrix_world.translation
 c=cam.evaluated_get(deps).matrix_world.translation
 pe=Vector(ref['actorPaths'][frame-1]);ce=Vector(ref['cameraPaths'][frame-1])
 delta=max((p-pe).length,(c-ce).length);maxdelta=max(maxdelta,delta)
 samples.append({'frame':frame,'actor':list(p),'camera':list(c),'maxDeltaM':delta})
assert maxdelta<0.0005,maxdelta
receipt={'status':'REOPEN_PASS','blender':bpy.app.version_string,'source':bpy.data.filepath,
'splatCount':5000000,'activeRigidBodies':len(active),'inactiveRigidBodies':len(inactive),
'activeChairCollider':r.name,'discardedChairCollider':q.name,
'otherUnverifiedMarkers':len(bpy.data.collections['WAR121_P4_UnverifiedFurniture_NoColliders'].objects),
'activeCamera':cam.name,'animationSamples':samples,'maxDeviationFromP3Meters':maxdelta}
(P4/'p4_final_reopen_receipt.json').write_text(json.dumps(receipt,indent=2))
print('WAR121_P4_REOPEN_PASS',json.dumps({k:v for k,v in receipt.items() if k!='animationSamples'}),flush=True)
