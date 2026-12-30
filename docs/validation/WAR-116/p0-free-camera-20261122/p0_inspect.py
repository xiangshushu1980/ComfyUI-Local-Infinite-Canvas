# WAR116 diagnose editable AutoCam rig after reopening without modifying scene
import bpy,json,math
from pathlib import Path
from mathutils import Vector
OUT=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122")
baseline=json.loads((OUT/"p0_report.json").read_text(encoding="utf-8"))
scene=bpy.context.scene
names=["AutoCam_Rig01_Camera","AutoCam_Rig01_Camera_Baked","AutoCam_Rig01_Dolly","AutoCam_Rig01_Gimbal","AutoCam_Rig01_Aim","AutoCam_Rig01_Path","WAR116_DollyCamera","WAR116_CraneCamera"]
data={"frame_start":scene.frame_start,"frame_end":scene.frame_end,"loaded":bpy.data.filepath,"objects":{},"handlers":[x.__name__ for x in bpy.app.handlers.load_post]}
for name in names:
    ob=bpy.data.objects.get(name)
    if not ob: continue
    item={"type":ob.type,"parent":ob.parent.name if ob.parent else None,"constraints":[{"type":c.type,"target":c.target.name if hasattr(c,"target") and c.target else None,"offset_factor":getattr(c,"offset_factor",None),"mute":c.mute,"influence":c.influence} for c in ob.constraints]}
    item["samples"]={}
    for f in [1,37,73,109,145]:
        scene.frame_set(f)
        bpy.context.view_layer.update()
        eval_ob=ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
        m=eval_ob.matrix_world
        item["samples"][str(f)]={"loc":[round(float(x),5) for x in m.translation],"rot":[round(float(x),5) for x in m.to_quaternion()]}
        if name=="AutoCam_Rig01_Dolly":
            item["samples"][str(f)]["offset_factor"]=round(float(ob.constraints[0].offset_factor),5) if len(ob.constraints) else None
    data["objects"][name]=item
(OUT/"p0_reopen_diagnostic.json").write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding="utf-8")
for name in ["AutoCam_Rig01_Camera","AutoCam_Rig01_Camera_Baked","AutoCam_Rig01_Dolly","AutoCam_Rig01_Aim"]:
    if name in data["objects"]:
        print("DIAG",name, data["objects"][name]["parent"],data["objects"][name]["constraints"],data["objects"][name]["samples"],flush=True)
print("DIAG_LOAD_HANDLERS",data["handlers"],flush=True)
