# WAR-121 R3e independent review · P2 voxelization and final parity

**Verdict — targeted-revision.** The retained CPU final agrees with the original R3b sparse binary at **15,680/15,680 voxel addresses**, including all 1,786 empty cells. The CPU implements the same finite-input Gaussian sampling model, but its candidate enumeration is not generally equivalent to the upstream BVH-plus-shader path. A rounded block boundary provides a counterexample below. **No original GPU intermediate occupancy was retained.** Whether the 602,112-cell raw masks or the post-cleanup masks agreed in this run is unknown. These findings do not block CPU-only R3f research on the frozen baseline.

Reviewer: Codex `gpt-6.2-astra`, reasoning effort `high`, 2026-12-01. Verified current session `01a2307b-e20b-7672-930b-61c11dc01f92`, the same session as P1; current turn `01a23085-9a15-7661-98b1-3f6ac6231498`. Scope is P2. The checks read retained bytes and source and performed scalar arithmetic. There was no voxelization, cleanup, fill/carve replay, GPU execution or output generation.

## Sources

Repository paths **E** and **B** below expand to `docs/validation/WAR-121/R3e-cpu-3d-reference-20261201/` and `docs/validation/WAR-121/R3b-splat-transform-20261130/`. **Report** = `E/R3e-cpu-3d-reference-20261201.md`; **C++** = `E/voxelize_cpu.cpp`; **Python** = `E/analyze_3d_cpu_reference.py`. On disk, **IB** = `/mnt/i/BlenderAssets/Incoming/WAR121-R3b-splat-transform-20261130/` and **IE** = `/mnt/i/BlenderAssets/Incoming/WAR121-R3e-cpu-3d-reference-20261201/`.

Upstream line numbers are 1-based lines in the exact `sourcesContent` entries rooted at `../src/lib/` in `/home/sean/.cache/war116-splat-transform/node_modules/@playcanvas/splat-transform/dist/index.mjs.map`. Its SHA-256 still matches P1, `24ef7b80c4eaed5524f152c39ff83fc87950b0c7bd7da057192854c441abfb67`. P1 established the match to SplatTransform 3.12.0 commit `5d5be2b1733b807a2a30a213cc677ce82a4c41ce`. This review uses P1’s transform, seed and grid. **WGSL** below means the active inline `gpu/gpu-voxelization.ts::voxelizeMultiBatchWgsl`, bound at line 324. `gpu/shaders/chunks/gaussian-l2.ts:1–10,21–51` serves decimation costs. `gpu/shaders/chunks/quat-rotation.ts:13–33` contains a different zero-quaternion exit. Neither supplies the active voxel kernel (`gpu/gpu-voxelization.ts:1–33,96–126`).

## Implementation comparison

“Exact” in this table refers to the stated discrete rule or indexing. “Numerically approximate” denotes matching equations with different finite-precision evaluation. General input support and intermediate measurements are assessed separately.

| Stage | Classification | CPU and upstream evidence |
|---|---|---|
| PLY and grid inputs | Exact layout for this sample; general input handling not covered | C++:16–19,43–65 uses a native 68-byte struct, skips to the literal header terminator, reads exactly 500,000 records and checks payload length. P1 verified the field order/endian layout. The generic reader uses property names/offsets (`readers/read-ply.ts:754–806,875–898`). The CPU embeds the initial grid (112,64,84), 0.15 resolution and 4-cell blocks. Upstream computes the padded/aligned domain (`writers/write-voxel.ts:522–538`, `voxel/voxelize.ts:232–253`). |
| Quaternion and scales | Numerically approximate for finite positive scales and nonzero quaternions | C++:73–89,97–105 normalizes (w,x,y,z) in source f32 and evaluates there. Upstream bakes the scene rotation into columns, normalizes in JS then packs f32 (`data-table/transform.ts:119–146`, `gpu/gpu-voxelization.ts:389–436`). Axis scales remain in log form in the record; extent uses exp(log-scale), evaluation uses exp(−log-scale). P1 gives the real-arithmetic equivalence. Quaternion normalization, TRS storage, rounding and exp implementations differ. |
| Rotated bounds | Same conservative box, numerically approximate | C++:80–98 uses the absolute rotation rows times the three local 3σ half-sizes. Upstream uses transformed local boxes, f32 extent arrays and scene extrema (`data-table/gaussian-aabb.ts:86–132`, `render/config.ts:84`). This is not an ellipsoid-distance cutoff. The outer box can admit points outside the 3σ ellipsoid. |
| Broad phase | Semantically different candidate lists; same sufficient overlap test in ideal arithmetic on the aligned grid | C++:112–132 scatters each AABB into 4³-voxel blocks, in PLY order. Upstream queries the BVH once per batch of **up to 16³ blocks**, clips partial end batches, and passes the complete batch list to each participating block. It re-queries after capacity growth; a dispatch cap does not truncate a Gaussian list (`voxel/voxelize.ts:40–58,142–206`, `spatial/gaussian-bvh.ts:190–206,450–493`). Both still perform a per-voxel test. The recorded 704,210 is a CPU Gaussian/block pair count, not an upstream BVH count. |
| Voxel addressing and membership | Exact discrete coverage/index convention; center and overlap numerically approximate | C++:146–167,186–187 visits every block/local triple once, with X contiguous, then tests the closed cube centered at global index + ½. WGSL:85–91,128–150,197–207 maps the 64 Morton-ordered lanes bijectively to the same local triples, then packs **linear** bit x+4y+16z. WGSL builds centers from a packed f32 batch origin, block offset and local offset. C++ uses one global-index expression. Both reject if any absolute offset exceeds extent + half; equality is included. |
| Closest point and distance | Same finite-input sampling model, numerically approximate | C++:158–183 and WGSL:96–125 first apply the AABB test, clamp the mean to the voxel cube, conjugate the quaternion, scale by inverse standard deviations and square/sum. P1’s signed permutation preserves the cube and validates inverse-mapping the CPU sample. The clamp gives the Euclidean closest point. The kernel evaluates Gaussian falloff there; it does not integrate density over the voxel or minimize general anisotropic distance over the cube. |
| Opacity decode | Numerically approximate; different conversion sequence | C++:29–31,103–104 applies sigmoid directly to the stored PLY logit. Upstream’s standard reader stores sigmoid(logit) in an f32 chunk, the writer bridge rematerializes an f32 logit, then WGSL applies sigmoid (`readers/read-ply.ts:897,949–983`, `compat/data-table.ts:416–429,478–485`, `utils/opacity.ts:82–100`, WGSL:123–125). No 8-bit opacity quantization on this path. Rounded endpoint opacities also have explicit logit handling. |
| Accumulation, saturation, threshold | Same decision formula and comparisons; numerically approximate sum | Both add α exp(−d²/2), stop contributing at Σ≥7, compute 1−exp(−Σ), and mark occupied for opacity **≥0.1** (`B/before-submit.json:8–12`, C++:179–187, WGSL:157–201). With finite nonnegative terms, 1−exp(−7)≈0.99909 already exceeds this cutoff. WGSL traverses the supplied BVH order in tiles of 64; the CPU uses PLY order. Parallel CPU blocks own distinct bytes; GPU atomics combine mask bits, not density sums. Values near Σ=−ln(0.9)≈0.105360516 can change classification under rounding, order, contraction or exp differences. No retained per-voxel sums measure those margins. |
| Six-neighbor cleanup | Exact Boolean rule given the same raw bitmap; historical GPU-run cleanup input/output unknown | Python:44–63,307–310 restricts edits to originally mixed blocks, reads a snapshot, and treats out-of-grid neighbors as empty. An occupied voxel survives any occupied face neighbor; an empty one fills if all six are occupied. Upstream `voxel/block-cleanup.ts:50–70,92–109,111–165,169–197,211–226` supplies within-/cross-block faces, uses original masks, and retains solid blocks. All 29 changes between saved CPU arrays have the expected face-neighbor count. The upstream cleanup runs in TS on GPU-produced masks (`writers/write-voxel.ts:538–552`). |
| Packaging, exceptional cases | Semantically different or not covered | CPU uses dense u8 throughout. Upstream collects two u32 masks per nonempty block, distinguishes solid/mixed blocks, and loads a mutable sparse grid (`voxel/voxelize.ts:85–106`, `voxel/block-mask-buffer.ts::addBlock`, `voxel/sparse-voxel-grid.ts:151–158,226–251`, `voxel/block-mask-map.ts:83–95`). Dispatch, storage caps, other formats, nonfinite extents, zero quaternions and alternate grids are outside the validated sample result. C++:75–104,112–125 lacks upstream’s nonfinite-extent branch and can encounter invalid integer conversion for a nonfinite block coordinate. A zero quaternion gives identity-like source-space arithmetic, which need not equal the PC-space fallback for anisotropic scales. P1 documents this condition; a PLY byte hash does not establish its incidence. |

### Block and voxel boundaries

For one axis let [L,H] be the Gaussian AABB, G the grid minimum and S the block width. Closed overlap with block b means G+bS ≤ H and G+(b+1)S ≥ L. Before clamping, the inclusive integer range is **ceil((L−G)/S)−1 through floor((H−G)/S)**. This includes the preceding block at an exact lower-face touch and the following block at an exact upper-face touch. Under exact arithmetic, a voxel cube is contained in its parent block, so this enumeration retains every possible contributor. C++:112–125 implements the lower endpoint via floor(nextafter(v,−∞)); it adjusts an already-rounded quotient. The upper endpoint has no outward rounding. Independent clamping to the nearest grid edge can introduce an extra candidate for a wholly outside splat; the voxel overlap test normally rejects it. The CPU's zero initialization and complete nested loops cover 28×16×21×64 = 602,112 addresses without holes. Upstream skips a batch with zero candidates, implicitly representing empty cells.

**Scalar counterexample to a universal completeness claim.** Use the actual initial PC Z origin −6 and a hypothetical finite Gaussian with center Z=1.5 and Z half-extent 1.5 (e.g. isotropic σ=0.5). Its upper face is exactly Z=3, the mathematical start of block 15. C++ evaluates f32(9/f32(0.60)) = **14.999999046325684**, so it bins only through block 14. The upstream first Z batch covers blocks 0–15 and includes the splat. For block 15, local z=0, WGSL’s f32 expression gives center **3.075000047683716**; the axis distance and extent + half both round to **1.5750000476837158**. Its inclusive narrow-phase test can accept the splat. The CPU global-center expression instead gives **3.075000762939453**. Thus increasing a candidate guard alone would not establish identical narrow-phase decisions. These are scalar f32 calculations with the other axes inside the voxel, not a Studio11 mismatch observation. The terms at a box face can be nonzero. Candidate membership need not change the final 0.1 decision. The original GPU lists, masks and margins are unavailable.

## What the parity measurement compares

1. **CPU branch.** PLY → C++:43–65,73–132,146–187,200–214 → raw u8. Python:20–24 reshapes [Z,Y,X] and asserts its occupancy count; lines 307–310 compute and save the filtered u8. The in-memory filtered array then enters the actual-seed, radius-1.6 case. Python:166–201 implements exterior dilation, boundary flood, combination and crop, then capsule-box clearance; lines 208–238 trace seed snap, reachability, dilation of the reachable set and cropped inversion. Lines 139–152,357–376 save only this case as `cpu_actual_r3b_final.u8`, with separate shape and bounds. The final ones denote occupied cells in the inverted navigation result. The corrected-seed and other-radius runs do not produce the compared file.
2. **R3b branch.** The retained run records 500K Gaussians, BVH, voxelization, filtering, exterior fill, carve, crop, mesh, tree and three outputs (`B/splat-transform-run.log:1–6,11–42`, `B/exit-code.txt:1`). The pinned writer builds a BVH from transformed Gaussian columns and extents, dispatches voxelization, filters, clears the raw buffer, loads the filtered sparse grid, then clears the filtered buffer (`writers/write-voxel.ts:481–507,522–552,578–589`). Follow the actual fill/carve path at lines 600–643, `voxel/fill-exterior.ts:124–142,183–207`, and `voxel/carve.ts:41–80,95–125`. Upstream applies a final navigable crop with one block of margin (`writers/write-voxel.ts:287–321`); CPU computes its final box during cropped inversion. Upstream serializes the resulting tree, and writes the GLB separately. The GLB is not a comparison input.
3. **Original binary → occupancy.** `writers/write-voxel.ts:355–390,649–665` writes node words followed by leaf-data words. For this small grid the writer uses sorted Morton streams (`writers/sparse-octree.ts:246–247,582–597,619–651`; `voxel/morton.ts:13–25`). Interior high byte = child presence, low 24 bits = first child; present children are ordered by octant. Absent child means empty. Solid marker = 0xff000000, including possible collapsed solid subtrees. Mixed leaf = index into **pairs** of u32 masks. See `writers/sparse-octree.ts:21–35,826–851,1068–1101,1125–1168`. Historical `E/decode_r3b_sparse_octree.py:7–45` walks the original words downward, fills a zero-initialized dense [Z,Y,X] array, then writes its own distinct target at lines 46–53. I checked every native root-to-voxel address directly against the CPU bytes without running that decoder or constructing a new dense volume.
4. **Independence and common assumptions.** The CPU producer has no read of the R3b final binary or decoded array; the decoder has no read of the CPU final. This excludes a circular comparison in the inspected producer code. The matching inputs intentionally share the PLY, target coordinate system, parameters and bit meanings. The CPU fixes count, resolution, domain, threshold and seed; P1 independently checked the domain. Its six embedded expected bounds only feed a diagnostic (C++:135–144). Python:24,382–405 asserts the known raw count and embeds several reference numbers, including candidate count and final expected bounds; the working crop and occupancy are calculated separately. The parity JSON and repeated hashes are summaries of the same bytes. They do not provide independent trials. No frozen build/launch trace binds today's C++ source to the historical executable, and no separate parity-JSON producer was found among the E Python scripts. The direct native-word comparison removes dependence on that summary or on the saved decoder for the final equality claim.
5. **Limits of inference.** Final equality tests all labels and their spatial ordering over both classes in the original cropped output. It is strong evidence for this artifact, version, asset and recorded parameter set. Cleanup deletes isolated cells, fill can overwrite differences, carve keeps a reachable region and inverts it, and cropping removes most of the original domain. These maps are many-to-one. Even perfect equality cannot recover a raw mask, a candidate list, or a fill-stage route count. It also does not test a CPU octree encoder, GLB equivalence, physical scene accuracy or alternate inputs. No original GPU raw or post-cleanup occupancy was retained; both available full-size volumes come from the CPU branch. The 2D projection in Report:87 has a different target.

## Independent read-only checks

The commands below use the path expansions above. All manifest entries resolved and matched. The PLY was streamed for its requested SHA check only; I did not scan its Gaussian records. The current compiled CPU executable was hashed, never invoked (32,864 bytes, SHA-256 `c319d4698df01abbe227603c92805c8fbd297facb4321f9b9d7b7e44940bc26a`; outside the frozen manifest).

~~~sh
(cd "$B" && sha256sum -c input-sha256.txt output-sha256.txt)   # 1 input + 3 outputs OK
(cd "$E" && sha256sum -c r3e-evidence-sha256.txt)              # 18/18 OK
(cd "$IE" && sha256sum -c "$E/output-sha256.txt")              # E absolute; 3/3 OK
(cd "$IE" && cmp cpu_actual_r3b_final.u8 actual_r3b_decoded_grid.u8)  # exit 0
~~~

| Retained artifact | Bytes | Shape / result | SHA-256 |
|---|---:|---|---|
| Original Studio11 PLY, absolute path in `B/input-sha256.txt:1` | 34,000,527 | Frozen input | `397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba` |
| IB/Studio11_500k_R3b.voxel.json | 641 | v1.1, 0.15 | `6f747fa7d5cb092504dfe186f63d4a01f7a48a924546a275386ddcefa7c26004` |
| IB/Studio11_500k_R3b.voxel.bin | 1,584 | (290+106) little-endian u32 words | `6a9b2c348a50eb34fa81c216b2549ab18078f7fdf3072ba3b51e18445ffe7c8d` |
| IB/Studio11_500k_R3b.collision.glb | 3,224 | Separate R3b output | `91a9abb456ce8c3edf2e9161e54dff225d464fbc260c24d370e31e6f55d58737` |
| IE/studio11_r3e_cpu.raw.u8 | 602,112 | ZYX (84,64,112), 16,327 ones | `11acddef9ba0d4c760eccba8b01f6f93aa963f439170cea74610edb580a875d0` |
| IE/studio11_r3e_cpu.filtered.u8 | 602,112 | Same shape, 16,344 ones | `afd783acb03a209a78232d4f89a4d34369202a8319ee3b07f3e6ba83515115d3` |
| IE/cpu_actual_r3b_final.u8 and IE/actual_r3b_decoded_grid.u8 | 15,680 each | ZYX (20,28,28), 13,894 ones each | `7e8b370e6cdba2dee64d6228ad6ceff6c97241a1f8eb82d27f3a77ed77259fd2` each |
| IE/actual_r3b_decoded_grid.npy | 15,808 | v1.0, C-order u1, same shape and identical payload | `cfd21468c18c52d561b4c2dedf49d5cc441ef88ea18fc62022f268f238bee5ea` |

All four u8 arrays contained only 0 and 1. Direct face-neighbor inspection in the original CPU raw array found 6 removals with zero occupied neighbors and 23 additions with six. Empty/mixed/solid **block** counts were (8565,843,0) for both raw and filtered, and (12,53,180) for the final. CPU and decoded bytes yielded TP=13,894, TN=1,786, FP=FN=0, occupied IoU=1. The direct binary lookup visited all 290 nodes (57 interior, 180 solid markers and 53 distinct mixed leaves); all 106 leaf words were accounted for.

The retained CPU and native minima agree exactly in PC XYZ. CPU minus native maxima are **(0, −4.440892098500626e−16, −4.440892098500626e−16)** world units. Both represent the same discrete 28×28×20 domain. `IE/cpu_actual_r3b_final.meta.json:2–16`, `B/voxel-metadata.json:6–17,30–36`; the repository copy of R3b JSON differs from the native 641-byte file only by a trailing LF. The digest of the CPU meta JSON was `3a938985018c13d560b92f4e046555e3daffea4164b08c205c6942c44a78deab`. `E/actual-r3b-decoded-grid-meta.json:2–11` and `E/r3e-final-parity.json:2–11` agree with the independent discrete checks.

### Direct binary comparison command

This is the coordinate lookup used in the read-only Python check, shown with its input setup. It follows one path per CPU voxel and compares immediately. The historical decoder instead walks nodes once and expands leaves into slices. No array is written.

~~~python
from pathlib import Path
import json, struct
root = Path("/mnt/i/BlenderAssets/Incoming")
b = root / "WAR121-R3b-splat-transform-20261130"
e = root / "WAR121-R3e-cpu-3d-reference-20261201"
meta = json.loads((b / "Studio11_500k_R3b.voxel.json").read_bytes())
cpu = (e / "cpu_actual_r3b_final.u8").read_bytes()
n, l = meta["nodeCount"], meta["leafDataCount"]
w = struct.unpack("<" + "I" * (n + l), (b / "Studio11_500k_R3b.voxel.bin").read_bytes())
g = meta["gridBounds"]
nx, ny, nz = [round((v-u)/meta["voxelResolution"]) for u, v in zip(g["min"], g["max"])]
seen, leaves = set(), set()
mismatches = 0
for z in range(nz):
    for y in range(ny):
        for x in range(nx):
            i = v = 0
            for d in range(meta["treeDepth"], -1, -1):
                assert 0 <= i < n
                seen.add(i)
                a = w[i]
                if a == 0xff000000:
                    v = 1
                    break
                if d == 0:
                    assert 2*a + 1 < l
                    leaves.add(a)
                    bit = x%4 + 4*(y%4) + 16*(z%4)
                    v = (w[n + 2*a + bit//32] >> (bit%32)) & 1
                    break
                shift = d + 1
                octant = ((x>>shift)&1) + 2*((y>>shift)&1) + 4*((z>>shift)&1)
                mask = a >> 24
                if not (mask & (1<<octant)):
                    break
                i = (a & 0xffffff) + (mask % (1<<octant)).bit_count()
            mismatches += v != cpu[x + nx*(y + ny*z)]
print(nx*ny*nz, mismatches, len(seen), len(leaves))  # 15680 0 290 53
~~~

## Findings and R3f impact

| Severity | Finding and impact | Recommended correction or qualification | Blocks R3f CPU-only? |
|---|---|---|---|
| P2 | **Candidate completeness at f32 boundaries is unproved for Studio11 and false in general.** Report:68 calls the block table equivalent. C++:112–125,155–167 versus `voxel/voxelize.ts:142–165` and WGSL:146–150 give the block-15 counterexample above. Differences can affect counts or marginal voxels. | Describe an ideal-arithmetic equivalence and a numerical approximation. If strict parity becomes a requirement, align candidate and voxel-center calculations with upstream, and cover exact touches and their adjacent f32 values. | No for the frozen final. A raw-mask equivalence claim needs stronger evidence. |
| P2 | **The final comparison cannot validate intermediate masks.** Report:5,91–103,168 and the producer/decoder trace establish exact final occupancy. Stage outputs in Python:166–238 and raw→filtered changes can hide differences. | Keep the final equality without qualification on its measured cells. Label intermediate masks, fill counts and route samples as CPU results. Preserve “unknown” for historical GPU raw and post-cleanup equality. | No. Use the retained final as a fixed regression target. |
| P3 | **More numerical differences exist than accumulation order.** The opacity round trip, quaternion/extent staging, grouped center arithmetic, exp and float accumulation differ (source rows above; Report:64–70,103). Degenerate/nonfinite inputs lack equivalent domain guarantees. | Scope the model to this fixed-schema finite-input use. Document these paths before generalizing to other assets or thresholds. | No. No divergent saved final bit was observed. |
| P3 | **“Exactly the same bounds” is too strong for floating metadata.** Report:126 and the two native/CPU bounds records above differ by 4.44e−16 on two maxima. | State exact shape, origin and occupancy; compare numeric upper bounds with a tolerance. | No. Both endpoints describe the same integer grid. |
| P3 | **Historical lineage is partly declarative.** Python:24,382–405, `E/r3e-evidence-sha256.txt:1–18`, `B/before-submit.json:6–16` and the run log cannot independently attest every build/argv field or candidate number. The comparison branch computations and original binary lookup are independent of the summary. | Cite the CPU meta file for the measured candidate count and the native lookup for equality. Distinguish the recorded run configuration from a fresh reproducibility demonstration. | No. The retained bytes themselves are verifiable. |

**P2 disposition — targeted-revision for voxelization and parity only.** Accept the exact final-occupancy result on the recorded R3b run. Keep CPU↔GPU intermediate equality unresolved. P3 and P4 remain pending.
