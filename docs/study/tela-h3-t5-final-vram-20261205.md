# WAR-171 T5 独占显存下15秒直出及10秒拼接对照

用户明确授权测试前停止空闲ComfyUI，15秒只直出，其后10秒窗口拼接。DCR kshell/Hotmail Eric在线，18:14 CST queue 0/0、无Hive占用，comfyui.service 为用户级 active 单元，MainPID430。runner取得Hive GPU租约后复查队列并仅停止该服务，不改自启；正常结束/异常finally退出自有Tela、释放租约并恢复原先运行的ComfyUI。实测停止前used446/free23693MiB，停止后used0/free24138MiB；GPU总24564MiB，驱动reserved约426MiB，空闲可用增加445MiB。
 
T5-A 362f/15.083s、window-frames0，若自动分窗触发则不计直出并停止后续；T5-B 243f/10.125s、window-frames141、overlap39、blend auto、rope local。说明：真正自动窗口长度选择仅在完整序列预计超过预算时触发（v0.4.4 cli.md及实际二进制strings核实），10秒已实测可直出，故不通过人为缩减预算诱导回退，采用显式窗口长度/自动衔接以测拼接；并非验证自动选择长度。两组均Auto VRAM、1024x576/24fps、INT8 DiT/TE、同T3单参、seed31021、LightX2V8、dense FP8、Spark/step-cache/cuda-graph off。两次独立serve启动，避免互相继承请求缓存，不是严格热基准。各组记录wall/DiT/encode/decode/常驻层/采样GPU峰/窗口日志，完整解码并ffprobe；遇失败停止，保留证据，不追加测试。尚未执行24gb自定义预算试验。
 
实际18:16 CST runner PID23542、Hive owner WAR-171-T5，ComfyUI inactive，Tela首组启动。证据目录 ~/projects/tela-lab/WAR-171/v0.4.4/evidence/T5-direct15-window10-20261205/，run_t5.py SHA256 a45dfd073d645bd882d1733bd237e411246ac21e07d71013a3a198a00dd802c9。尚无生成终态。只测试上述两组，不修改生产代码。

## 18:35 CST 终态
T5-A/B均PASS。15.083333s 362f完整序列（无窗口）、HTTP187.524s/client187.569s、DiT150.943s、sample151.548s、encode6.114s、decode6.490s、restore21.119s、峰22630MiB、RAM最低可用24.750GiB、45/50常驻5流式、QKV chunk ON、heap_parks0；音频15.075s。10.125s 243f显式141f/39 overlap自动blend实际pin/local，2窗口各8步，HTTP103.978s/client104.006s、DiT69.526s、sample69.960s、encode6.636s、decode4.440s、峰22884MiB、RAM最低可用26.440GiB、streamed_blocks0/50即采样50层全常驻、QKV chunk OFF、heap_parks1(decode_vram)。两组独立首次请求，完整解码PASS，32kHz双声道。与T3c 15s及T3b-2 10s窗口相比DiT仅少0.58%/0.44%，10s常驻41→50但无显著加速；不能将全部层数变化归因于445MiB释放（此前环境和缓存不同）。15s wall较T3热服务更长，首次restore成本较大。窗口与10s直出T3c的78.741s相比DiT少11.70%，不是严格同缓存对照，主观质量未验。未验证显式24gb预算，也未测真正自动窗口长度选择。结果SHA256 42e2fb4bc203f8c8da2bfbc0fcf16096789466822b0cede67ed026b886917e04。两serve正常退出，18:21:25 CST租约释放，ComfyUI恢复active MainPID27941、GPU空闲used446/free23693MiB，无其他租约。无需新增GPU任务，性能研究可限定收口，替换评估仍待内容质量/社区LoRA及复杂工作流验证。
