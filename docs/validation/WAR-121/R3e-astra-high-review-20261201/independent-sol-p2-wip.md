# WAR-121 R3e · Sol Medium 独立 P2 复核中断记录

> **状态：独立复核尚未完成，不是正式 reviewer verdict。**  
> 此文件仅记录 Sol Medium 在 usage limit 前已实际完成的只读验证，不能替代其最终报告。

## 执行信息
- 模型：`gpt-6.2-sol` / Medium
- 独立 session：`01a2308e-3714-7321-8144-2a7e0dea89cf`
- turn：`01a2308e-3cda-7320-9550-844b0b506c6b`
- Hindsight MCP 在此独立 session 中禁用；未读取 Astra P1/P2 报告。
- 日志：`logs/independent-sol-p2.jsonl`
- 中断：Codex usage limit，retry at 6:30 PM；未保存正式 reviewer 报告。

## 已完成的独立证据核验

1. Sol 独立遍历 R3b sparse-octree binary，未只信任历史 parity JSON：
   - voxel.bin：1,584 bytes，SHA-256 `6a9b2c348a50eb34fa81c216b2549ab18078f7fdf3072ba3b51e18445ffe7c8d`
   - grid bounds：[-3,-0.6,-1.8] 至 [1.2,3.6,1.2]，resolution 0.15，grid 28×28×20。
   - tree：180 solid nodes、57 interior、53 mixed leaves；233 non-empty blocks；245 grid blocks。
   - 独立解码 grid SHA-256：`7e8b370e6cdba2dee64d6228ad6ceff6c97241a1f8eb82d27f3a77ed77259fd2`
   - `cpu_actual_r3b_final.u8` 与 `actual_r3b_decoded_grid.u8` 都有同一 SHA；逐格 Counter 为 13,894 个 (1,1)、1,786 个 (0,0)，0 mismatch。
   - 历史 NPY shape (20,28,28), uint8，bytes 与独立解码相同。
2. Sol 独立重做 6-neighbor block cleanup，确认 raw 16,327 occupied → filtered 16,344；移除 6、填充 23，与保留 filtered array 完全一致。
3. Sol 独立发现一个更强的 synthetic float32 block-face candidate omission：
   - grid origin X = -9.6000003815；block size = 0.60000002384；block face = -8.4000005722。
   - Gaussian center = -8.7750005722，3σ extent = 0.375，upper endpoint 恰好落在 -8.4000005722。
   - CPU 计算的 block ratio = 1.9999996424，floor 得到 block max 1；shader 的 float32 overlap test 接受相邻 block 2 的采样中心 -8.3250007629。
   - voxel-to-Gaussian distance d²=9，单 Gaussian 对 extinction 的贡献约 0.011105；10 个相同 Gaussian 累积 opacity 约 0.105108，超过 0.1 cutoff。
   - 这证明对一般输入存在可构造的 CPU candidate omission / occupancy difference；**没有扫描 Studio11 500K PLY 证明本次样本实际含有该反例**。
4. Sol 已完成最终 sparse-octree 解码和 raw cleanup 检查；但因额度中断，未写最终报告、未给 P2 disposition，也未完成所有边界/算法差异讨论。

## 恢复步骤

1. 在 Codex quota reset 后，使用同一 Sol session `01a2308e-3714-7321-8144-2a7e0dea89cf` resume。
2. 让它读取本文件和自身日志，完成 P2 独立 reviewer 报告；不得读取 Astra P1/P2 结果，直到 reviewer 报告已写完。
3. 完成后由 Astra 主审在 P4 读取并逐项回应 Sol reviewer 的发现。
