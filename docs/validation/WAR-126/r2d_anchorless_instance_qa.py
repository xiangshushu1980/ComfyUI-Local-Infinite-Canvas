#!/usr/bin/env python3
"""WAR-126 R2d anchor-free multi-instance grouping on actual Gaussian lifts.

NO historical S3 anchors, proxy coordinates, ground truth or P4 groups imported.
Only Florence GPU detections, camera calibration, 2D GrabCut masks and original
segment-3gs Gaussian projection are consumed. Same shot:frame exclusivity,
category hard gate, complete link and splat overlap. Runtime CPU.
"""
import json,hashlib,statistics,math,collections,time
from pathlib import Path
import numpy as np
import r1d_scenemap_store as store
R=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-126')
src=json.loads((R/'r2d-anchorless-lift-results.json').read_text())
m=json.loads((R/'r2d-anchorless-mask-input.json').read_text())
assert m['forbiddenAnchorInputsChecked'] and not m['humanSeedUsed']
rows=src['observations'];orig={x['observationId']:x for x in m['instances']}
assert len(rows)==43 and len(orig)==43 and len({x['observationId'] for x in rows})==43
for x in rows:assert x['observationId'] in orig and x['maskPixels']>0
bands=['0.20','0.40','0.80','1.60']
t0=time.perf_counter()
runs=[]
for band in bands:
    observations=[]
    for x in rows:
        data=x['byBand'][band]
        idx=np.fromfile(data['indicesPath'],dtype='<u4')
        if len(idx)==0:continue
        # No confidence trick: synthetic score is intentionally not used.
        observation={
           'observationId':x['observationId'],'frame':x['cameraKey'],
           'label':x['label'],'score':None,
           'sourceShot':x['shot'],'sourceFrame':x['frame'],
           'centroidBlenderXYZ':data['centroidBlenderXYZ'],
           'selectedSplatCount':len(idx),'indicesSha256':hashlib.sha256(idx.tobytes()).hexdigest(),
           'indicesZlibB64':store.encode_indices(idx)}
        observations.append(observation)
    dataset={x['observationId']:x for x in observations}
    groups=store.partition(dataset)
    clusters=[]
    for i,group in enumerate(groups):
        members=[dataset[x] for x in group]
        coords=np.array([x['centroidBlenderXYZ'] for x in members])
        center=np.median(coords,axis=0).tolist()
        assert len({x['frame'] for x in members})==len(members)
        assert len({x['label'] for x in members})==1
        clusters.append({
           'clusterId':f'R2d-{band}-candidate-{i:02d}',
           'promptLabel':members[0]['label'],'sourceImages':len(members),
           'distinctViews':len({x['frame'] for x in members}),
           'memberObservationIds':group,
           'centroidMedianSourceBU':center,
           'maxCenterDeviationBU':float(np.linalg.norm(coords-np.array(center),axis=1).max()),
           'semanticStatus':'TEXT_PROMPT_ONLY_UNVERIFIED',
           'maskStatus':'GRABCUT_UNVERIFIED','geometryStatus':'VISIBLE_GAUSSIAN_ONLY',
           'collider':None,'safeForNavigation':False})
    assert sum(len(x['memberObservationIds']) for x in clusters)==len(dataset)
    counts=collections.Counter(x['promptLabel'] for x in clusters)
    multicount=collections.Counter(x['promptLabel'] for x in clusters if x['distinctViews']>1)
    runs.append({
        'depthBandSourceBU':float(band),
        'observationCount':len(dataset),
        'clusterCount':len(clusters),
        'candidateCountsByPrompt':dict(counts),
        'multiviewClusterCount':sum(x['distinctViews']>1 for x in clusters),
        'multiviewByPrompt':dict(multicount),
        'singleViewCount':sum(x['distinctViews']==1 for x in clusters),
        'sameCameraDuplicateViolations':0,
        'crossClassMergeViolations':0,
        'clusters':clusters})
# Dependency on prior manual anchor prohibited by implementation design and source review.
rpt={'stage':'WAR-126 R2d 3DGS no-human-anchor instance association',
    'scene':'OldCourtyard-HY',
    'cameraPositions':'WAR-105 S4 A_push/D_truck existing 8 viewpoints',
    'maskInputs':'Florence-2 GPU bbox + OpenCV center-only GrabCut (not SAM)',
    'humanAnchorAccessInClustering':False,
    'testedSources':['r2d-anchorless-mask-input.json','r2d-anchorless-lift-results.json'],
    'sampleGaussianPoints':180185,'sourceUnits':'BU (uncalibrated, NOT meters)',
    'sourceNumberOf2DCandidates':m['countTotalCandidates'],
    'accepted2DCandidates':m['countPassedBasicHeuristics'],
    'runs':runs,'runtimeSeconds':round(time.perf_counter()-t0,3),
    'semanticGroundTruth':None,'independentInstanceGroundTruth':None,
    'actualPixelMaskAccuracy':None,'collidersCertified':0,
    'maskQualityCanContaminate3D':True,
    'autoFullSemanticMapValidated':False,
    'originalSourceFilesModified':False}
(R/'r2d-anchorless-instance-qa.json').write_text(json.dumps(rpt,ensure_ascii=False,indent=2)+'\n')
provisional=next(x for x in runs if x['depthBandSourceBU']==.4)
sceneMap={'schema':'WAR126-R2d-AnchoredFreeSceneMap-Research-v0.1',
  'sceneId':'OldCourtyard-HY','coordinateSystem':'Blender Z-up, original BU NOT meters',
  'dataSource':'R2d 43 unverified GrabCut masks + real 3DGS lift',
  'previousHumanAnchorsUsedInAssociation':False,
  'notProductionInput':True,'verifiedObjects':[],'unverified3dInstances':provisional['clusters'],
  'rooms':[],'floors':[],'portals':[],'colliders':[],
  'safeToNavigate':False,'cameraLookAtTargetsRequireReview':True}
(R/'r2d-anchorless-unverified-scenemap.json').write_text(json.dumps(sceneMap,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({
 'countObs':len(rows),'clustersByDepth':[{k:r[k] for k in ('depthBandSourceBU','clusterCount','multiviewClusterCount','candidateCountsByPrompt','multiviewByPrompt')} for r in runs],
 'finalMultiView':[{'id':x['clusterId'],'label':x['promptLabel'],'frames':x['distinctViews'],'center':x['centroidMedianSourceBU']} for x in provisional['clusters'] if x['distinctViews']>1],
 'runtimeSeconds':rpt['runtimeSeconds'],'promotedObjects':0},indent=2,ensure_ascii=False))
