"""WAR121 P5: Evidence-only semantic candidate markers; 0 new colliders.
Do not touch source P4 Blender or active P3 animation.
"""
import bpy,json
from pathlib import Path
root=Path("I:/BlenderAssets/Incoming/WAR121-P5-20261123")
document=json.loads((root/"p5_three_view_evidence_decision.json").read_text())
assert bpy.app.version[:2]==(5,3)
assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5_000_000
assert bpy.context.scene.camera.name=="P3_Studio11_AutoCam_Baked"
assert bpy.data.collections.get("WAR121_P4_FurnitureColliders")
assert not bpy.data.collections.get("WAR121_P5_VisibilityEvidence")
activeBefore=[x.name for x in bpy.data.objects if x.rigid_body and x.rigid_body.enabled]
assert len(activeBefore)==9
collection=bpy.data.collections.new("WAR121_P5_VisibilityEvidence")
bpy.context.scene.collection.children.link(collection)
index=bpy.data.objects.new("P5_VisibilityConfidence_Index",None)
collection.objects.link(index)
index.empty_display_type="SPHERE";index.empty_display_size=.13
index.location=(0,0,3.2)
index["data_source"]="p5_three_view_evidence_decision.json"
index["scope"]="R2/P4/P5 original video views, no new model weights or renders"
index["new_active_colliders"]=0
index["visible_experiment"]="manual toggling in Outliner when GUI available"
count=0
for sourcegroup in document['sourceEvidence']:
 ref=sourcegroup['reference'];group=ref['id']
 primary="P4_Chair_01_AutoSemantic" if group=="P4_Chair_Cluster_01" else group+"_Unverified"
 node=bpy.data.objects.get(primary)
 assert node is not None, primary
 external=sourcegroup['otherSources']
 status='ACTIVE_EXISTING_P4' if group=="P4_Chair_Cluster_01" else 'UNVERIFIED_NO_NEW_COLLIDER'
 node['p5_status']=status
 node['p5_review_reason']='Sources do not establish full 3D visibility; no new collider' if status.startswith('UNVERIFIED') else 'P4 chair1 collider retained unchanged'
 node['p5_evidence_file']='p5_three_view_evidence_decision.json'
 node['p5_reference_count']=len(external)+1
 node['p5_observed_labels']=','.join(x['source'] for x in external)
 if group!='P4_Chair_Cluster_01':
  node['p5_active_collision_approval']=False
 for e in external:
  source_name=e['source'].replace('P5-','').replace('-','_')
  m=bpy.data.objects.new("P5_"+group+"_"+source_name,None)
  collection.objects.link(m)
  m.location=(*e['centerFootXY'],.45)
  m.empty_display_type="CUBE";m.empty_display_size=.12
  m.show_name=True;m.show_in_front=True
  m["semantic_category"]=ref['class']
  m["source_group"]=group;m["evidence_origin"]=e['source']
  m["source_id"]=e['id'];m["postmatch_xy_delta_m"]=float(e['xyDistanceFromP4M'])
  m["cropped_fraction"]=float(e['croppedFraction'])
  m["crossview_identification_confirmed"]=False
  m["strict_admission"]=bool(e['strictAutoPass'])
  m["new_collider_allowed"]=False
  m.hide_set(True)
  count+=1
# Embed a concise review index in Blender for inspectability.
txt=bpy.data.texts.new('WAR121_P5_Evidence_Index.json')
txt.write(json.dumps({'status':document['status'],'strictAdmissionRule':document['strictAdmissionRule'],
 'groups':[{'id':x['reference']['id'],'ref_xy':x['reference']['centerFootXY'],
 'p5_xy':[{y['source']:y['centerFootXY']} for y in x['otherSources']],
 'strict':[y['strictAutoPass'] for y in x['otherSources']]} for x in document['sourceEvidence']]},
 ensure_ascii=False,indent=2))
index['evidence_marker_count']=count
index['uncertain_root_count']=3
activeAfter=[x.name for x in bpy.data.objects if x.rigid_body and x.rigid_body.enabled]
assert activeBefore==activeAfter
output=root/'WAR121_P5_Studio11_FurnitureVisibilityEvidence_NoNewColliders.blend'
assert not output.exists(),output
bpy.context.scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(output),check_existing=False,compress=True)
receipt={'status':'PASS_EVIDENCE_INDEX_ONLY','outputBlend':str(output),
'activeCollidersRetained':len(activeAfter),'newColliderCount':0,'newEvidenceMarkers':count,
'uncertainRoots':3,'bakedCamera':bpy.context.scene.camera.name,
'gaussianCount':len(bpy.data.objects["Studio11_Gaussian_5M"].data.points),
'noNewColliderReason':'No reliable complete instance geometry for chair B or sofa'}
(root/'p5_evidence_blender_receipt.json').write_text(json.dumps(receipt,indent=2))
print('P5_BLENDER_EVIDENCE_PASS',json.dumps(receipt),flush=True)
