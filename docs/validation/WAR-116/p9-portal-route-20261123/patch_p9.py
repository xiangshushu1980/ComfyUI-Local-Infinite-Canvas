from pathlib import Path
p=Path(__file__).with_name("build_p9_demo.py")
s=p.read_text()
s=s.replace('return all(abs(pt[i]-ob.location[i])>ob.dimensions[i]/2+r for i in range(3))','return any(abs(pt[i]-ob.location[i])>ob.dimensions[i]/2+r for i in range(3))')
s=s.replace('bpy.ops.object.select_all(action="DESELECT");curve.select_set(True);bpy.context.view_layer.objects.active=curve\nbake=S.autocam_bake','''# Collect evaluated rig trajectory before the bake operator modifies evaluation dependencies.
rig_before=[]
for fr in range(1,146):
 S.frame_set(fr)
 rig_before.append(rig.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world.translation.copy())
bpy.ops.object.select_all(action="DESELECT");curve.select_set(True);bpy.context.view_layer.objects.active=curve
bake=S.autocam_bake''')
s=s.replace('mp=rig.evaluated_get(deps).matrix_world.translation.copy()','mp=rig_before[f-1]')
s=s.replace('assert report["status"]=="PASS",report','assert report["status"]=="PASS",json.dumps({"collisions":report["collisions"][:4],"count":report["collisionCount"],"doorOK":doorOK,"maxRigBakeError":max(errors)}))')
p.write_text(s)
print("P9_PATCHED",len(s))
