# WAR-121 · R3f CPU-only local floor-support mask experiment

**Status: R3F_CPU_ONLY_LIMITED_PASS**

This is a bounded CPU-only research result on the retained Studio11 500K Gaussian sample, fixed R3b grid and existing P3 proxy route. It is not a production integration, physical-navigation certification, or final R3e acceptance.

**Units:** all distances below are Blender world units (BU). The P3 documents use metre labels, but no independent physical-scale calibration was established. 1 BU = 1 m is an assumption only.

## 1. Why this work continued before Astra finished

The Eric review directory at docs/validation/WAR-121/R3e-astra-high-review-20261201/ contains a partial independent audit of **WAR-121 R3e**, not the I4d Take workflow.

- Astra High P1 mathematics/coordinates: targeted-revision. The transform composition and corrected seed/crop are supported. It found mirrored PGM row sampling in two seed-neighborhood measurements, plus unit-calibration and bounds-precision qualifications. The PGM issue does not block CPU-only work on the fixed R3b grid.
- Astra High P2 voxelization/parity: targeted-revision. The retained R3b final grid matches the independent CPU result at 15,680/15,680 cells. This is final-artifact equality, not proof of raw GPU/CPU intermediate equality.
- Sol Medium's blind P2 review independently decoded the sparse octree and reproduced final-grid equality and cleanup. It also constructed a separate float32 block-face candidate-omission counterexample using ten Gaussian contributions. This proves a general numerical edge case, not that the retained Studio11 payload contains that exact case.
- Astra P3 Fill/Carve/Capsule and P4 final disposition remain incomplete because the Codex usage limit was reached. Their WIP notes are not formal verdicts.

Astra's P3 WIP identified the likely issue worth testing: floor-adjacent layers 7/8/9 overlap the 1.70 BU × 0.28 BU actor capsule; globally deleting those layers restores the proxy route but can delete low furniture. It also notes that the 169 animation-frame positions collapse to only 24 unique 15cm-grid voxels. The WIP explicitly asks for a local floor mask, retained low-obstacle checks and more spatially explicit route tests. This report executes that CPU-only experiment without waiting for the reviewer quota reset and without changing the Astra/Sol sessions or their review files.

## 2. Frozen inputs and scope

| Input | SHA-256 |
|---|---|
| Studio11_500k_sample_world_gaussian.ply (500,000 splats; 10% sample of 5M) | 397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba |
| R3e studio11_r3e_cpu.raw.u8 | 11acddef9ba0d4c760eccba8b01f6f93aa963f439170cea74610edb580a875d0 |
| R3e studio11_r3e_cpu.filtered.u8 | afd783acb03a209a78232d4d89a4d34369202a8319ee3b07f3e6ba83515115d3 |
| P3 p3_blender_report_follow.json | 9795a6828b2f558b03e38b171cda44ea9c7d2a26dc54aeeba16bbd476e3fd67e |
| P3 p3_cpu_routes_v2.json | c0443692f6e6849ace2bdbf360327ef57821e31e07e28abce9b4ea17851e2b6f |

The existing 112×64×84 grid at 0.15 BU resolution was retained. The original R3e raw and filtered arrays, R3b sparse-octree binary, Blender files, product source and production services were not changed.

## 3. Floor-support identification

### 3.1 Gaussian candidate classifier

A candidate floor splat must satisfy all three conditions:

1. Its source-space centre lies in the existing P3 floor-height band [-0.04, 0.075] BU.
2. Its minimum-scale Gaussian axis, transformed by the stored quaternion, is within abs(normalZ) >= 0.90 of world vertical.
3. Its minimum scale divided by the geometric mean of the other two scales is <= 0.15.

Of the 80,032 splats in the P3 height band, 38,540 meet this stricter planar-horizontal candidate rule. The classifier is also exercised against synthetic horizontal floor patch, vertical leg near floor, table top and chair seat cases; only the floor patch is classified as floor support.

This is a geometric candidate rule, not a semantic label.

### 3.2 Local support plane

For each XY grid column, nearby candidate splats within radius 0.23 BU are collected. A column is accepted only when it has at least 18 candidates and a local plane fit with RMSE <= 0.02 BU and slope <= 0.15.

Results:

- 1,696 of 9,408 XY columns have local floor support.
- Largest 8-connected component: 1,613 columns.
- All 169 P3 route frames lie in the same largest support component.
- Along the route, the original point-neighbourhood test has at least 122 candidate splats per 0.23 BU radius; median 204.
- Local plane RMSE p95 is 0.01037 BU; maximum 0.01869 BU.

This gives strong local geometric support along the tested route, without asserting a complete ground-truth floor mesh.

## 4. Why simple Gaussian partitioning was rejected

A first CPU-only split re-voxelized the same PLY into floor-candidate and non-floor candidate sets, using the same voxelizer and cleanup.

| Array | Occupied voxels |
|---|---:|
| Original raw | 16,327 |
| Original filtered | 16,344 |
| Floor-only filtered | 2,971 |
| Non-floor-only filtered | 16,242 |
| Floor/non-floor overlap | 2,873 |
| Floor-exclusive filtered voxels | 98 |

Most floor-candidate occupancy overlaps voxels also supported by non-floor candidates. Removing only floor-exclusive voxels removes 98 cells and does not clear the route. The separately cleaned floor/non-floor arrays also do not form an exhaustive partition: their union misses four cells from the original filtered array, because cleanup is applied independently and is not additive. Therefore, a simple per-Gaussian or exclusive-voxel split is insufficient. It was not adopted as the mask.

## 5. Local floor-plane mask with vertical-obstacle protection

The next variant builds a 2D local floor plane from the candidate support map and removes only the floor-adjacent voxel slab within 0.15 BU of that local plane.

A protection rule prevents deleting the floor-band cells in a supported XY column when the non-floor occupancy continues above the floor: any non-floor occupancy in source Z [0.30, 1.05] BU protects that column. This preserves the lower contact region of vertical furniture rather than globally deleting fixed Y layers.

| Metric | Result |
|---|---:|
| Local floor-support columns | 1,696 |
| Columns protected by non-floor occupancy above floor | 1,208 |
| Floor-mask voxels without column protection | 3,392 |
| Floor-mask voxels after protection | 2,096 |
| Original filled occupancy | 573,132 |
| Filled occupancy after protected mask | 571,149 |

The external-fill result remains the original R3b/R3e CPU fill; the mask is applied afterwards. The fill algorithm and baseline are not changed.

## 6. Route and capsule validation

The actor capsule is the P3 proxy: radius 0.28 BU, total height 1.70 BU, centre height 0.85 BU. Collision checks use the exact distance from the capsule centreline segment to each occupied voxel AABB, not just the distance to voxel centres.

| Test | Baseline filled grid | Protected local floor mask |
|---|---:|---:|
| Dense continuous route samples at <=0.01 BU spacing | 337/337 collide | **0/337 collide** |
| Original P3 frame samples | 169/169 collide | **0/169 collide** |
| Centre-sampled capsule grid BFS | Route blocked | **169/169 reachable** |
| Conservative voxel-cube grid BFS | Route blocked | 165/169 reachable |

The conservative grid BFS still blocks four frame samples because it rasterizes continuous capsule clearance onto 15cm grid-centre states. The direct continuous capsule-vs-voxel-cube test is the more precise check for the supplied route and reports zero collisions at all 337 samples. Both results are retained rather than hiding the conservative discrepancy. A second implementation independently computed the distance between the voxel AABB and the capsule centreline segment; it reproduced 337/337 baseline collisions and 0/337 collisions after the protected mask.

The P3 route has 169 frame positions but only 24 unique 15cm-grid voxels. The additional 337 direct samples at 0.01 BU spacing reduce the risk of treating repeated frame-to-voxel mappings as independent spatial proof.

### Doorway

The nominal P3 opening is 1.45 BU wide. At actor-centre height 0.85 BU, with capsule radius already included in the collision test, the measured free centre interval is:

- 0.65 BU wide at wall offsets -0.075 and 0 BU.
- 0.70 BU wide at wall offset +0.075 BU.

The existing P3 route crosses near source XY (2.6079, -0.8474), inside the measured free centre interval. The route crossing is collision-free. The entire nominal opening is not certified clear; residual geometry remains near the jambs.

## 7. Low-obstacle retention checks

The P4 chair and table volumes remain provisional candidate regions, not ground-truth meshes. These checks compare occupancy in those regions before and after the protected floor mask.

| Candidate region | Before | After | Retained |
|---|---:|---:|---:|
| Table top OBB | 60 | 60 | 100% |
| Table underbody low band, 0.13–0.375 BU | 23 | 23 | 100% |
| Table underbody high band, 0.375–0.755 BU | 114 | 114 | 100% |
| P4 Chair 1 provisional box below 0.375 BU | 14 | 13 | 92.9% |
| P4 Chair 1 provisional box above 0.375 BU | 35 | 35 | 100% |

This is materially safer than global deletion of layers 7/8/9. It does not prove that the provisional furniture boxes are accurate or that every chair/table leg is reconstructed correctly.

## 8. Verdict and limitations

**R3f CPU-only limited PASS for the retained Studio11/P3 proxy route.** A locally fitted floor-support surface, combined with protection of columns containing non-floor occupancy above the floor, clears the supplied route without globally deleting the low-obstacle region. The route passes 337 direct continuous capsule samples and remains connected in the centre-sampled grid BFS.

This does **not** establish:

- CPU/GPU raw voxelization parity. Astra and Sol both found general float32 candidate-boundary counterexamples; neither established that the retained Studio11 payload contains that exact counterexample.
- A physically calibrated metre scale. All values are BU unless a 1 BU = 1 m assumption is explicitly adopted.
- A ground-truth floor mesh, full furniture reconstruction, Bullet dynamics or physical navigation.
- Full doorway clearance beyond the measured route corridor.
- Production readiness or R3e overall acceptance. Astra P3/P4 and Sol's final independent P2 verdict remain pending.

Resource boundary: CPU-only. No GPU/Hive lease, ComfyUI, Blender, H3, Codex generation, production service or production-code changes.

## 9. Next actions

1. Keep this result isolated as the R3f CPU reference; do not integrate the mask into production yet.
2. When the Codex usage limit resets, complete the existing Astra P3/P4 review and Sol blind P2 report in their original sessions. This remains necessary for the overall R3e verdict; it was not used as a reason to stop the bounded R3f CPU experiment.
3. The next engineering decision should be based on Astra/Sol's final review plus a targeted validation of the local floor mask against more than this one P3 route and the provisional furniture geometry. Do not expand into GPU or Blender work without a separate authorization.

## 10. Evidence files

Research directory:

docs/validation/WAR-121/R3f-cpu-floor-support-20261201/

Key artifacts:

- voxelize_cpu_r3f.cpp and voxelize_cpu_r3f: isolated CPU voxelizer with all/floor/nonfloor modes.
- run_r3f_floor_support.py: floor Gaussian classifier, split experiment and first-pass metrics.
- run_r3f_surface_mask.py: local floor-plane map and floor-band sweep.
- finalize_r3f.py: protected-column variant and final QA.
- r3f-floor-support-metrics.json
- r3f-local-floor-surface-mask-metrics.json
- r3f-final-qa.json
- independent-r3f-qa.json
- protected-column-variant.json

Large voxel masks and NumPy arrays are stored under:

/mnt/i/BlenderAssets/Incoming/WAR121-R3f-cpu-floor-support-20261201/

The final QA JSON records input and output hashes. This report and its evidence are additive; original R3e and Astra/Sol review artifacts remain untouched.
