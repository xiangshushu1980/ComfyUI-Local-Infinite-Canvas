"""Provisional anchor diagnostic: one DA3 projected surface vs frozen X1 guessed scene.
This is an assumptions-vs-model test, not validated meter registration.
"""
import json,hashlib
from pathlib import Path
import numpy as np
R=Path(__file__).resolve().parents[1]
rois=json.loads((R/'roi-glb-analysis.json').read_text())['rois']
l=json.loads((R.parent/'consistency-x1/run3_cpu_fused_r2/reference-layout.json').read_text())
objects={i['id']:i for i in l['objects']}
def center(item):
 return (np.array(item['box_min'])+np.array(item['box_max']))/2
norms={k:np.array(rois[k]['plane']['normal']) for k in ['floor_central','east_wall']}
ez=-norms['floor_central'];ez/=np.linalg.norm(ez)
ex0=-norms['east_wall'];ex0/=np.linalg.norm(ex0)
ey=np.cross(ez,ex0);ey/=np.linalg.norm(ey)
ex=np.cross(ey,ez);ex/=np.linalg.norm(ex)
rot=np.stack([ex,ey,ez])
anchor=np.array(rois['floor_central']['median_position_da3_units'])
pairs=[('paper_stack','documents'),('blue_folder','blue_folder'),('key_K','key_K')]
target=np.stack([center(objects[b]) for a,b in pairs])
measured=np.stack([rot@(np.array(rois[a]['median_position_da3_units'])-anchor) for a,b in pairs])
# Single similarity scale along table X, then translation mean on desk objects;
# not an independent scale anchor.
xmeasured=measured[:,0]
xtarget=target[:,0]
scale=float(np.sum((xmeasured-xmeasured.mean())*(xtarget-xtarget.mean()))/np.sum((xmeasured-xmeasured.mean())**2))
trans=np.mean(target-measured*scale,axis=0)
fitted=measured*scale+trans
door_measured=rot@(np.array(rois['door_panel']['median_position_da3_units'])-anchor)
door_target=center(objects['east_door'])
door_pred=door_measured*scale+trans
result={'method':'Orientation from manually selected DA3 floor/east wall normal; scale fitted to desk item X separations; XYZ translation fitted to 3 desk item centers',
 'scale_fitted_m_per_DA3_unit':round(scale,6),'translation_m':trans.round(5).tolist(),
 'anchor_residual_m_assumed':{a:(fitted[i]-target[i]).round(5).tolist() for i,(a,b) in enumerate(pairs)},
 'door_center_frozen_layout':door_target.round(5).tolist(),
 'door_center_approx_da3_fit':door_pred.round(5).tolist(),
 'door_residual_m_assumed':(door_pred-door_target).round(5).tolist(),
 'door_y_gap_to_key_comparison':{'frozen_layout_m_assumed':round(float(target[2,1]-door_target[1]),4),
 'da3_projected_with_desk_scale_m_assumed':round(float((measured[2,1]-door_measured[1])*scale),4)},
 'not_a_valid_metric_test':True,
 'warnings':['reference-layout.json belongs to X1 fused hypotheses, not proven X2 scene meter truth',
   'Single-view DA3 has no calibrated camera pose/metric scale; samples are manual pixel ROIs',
   'Door panel ROI and model wall planes cannot prove actual opening topology',
   'Visualize disagreement only; errors in assumed meters are NOT physical reconstruction error']}
path=R/'provisional-anchor-comparison.json'
assert not path.exists()
path.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print('ANCHOR_COMPARISON',json.dumps(result,ensure_ascii=False))
print('SHA',hashlib.sha256(path.read_bytes()).hexdigest())
