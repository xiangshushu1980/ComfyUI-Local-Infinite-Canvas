# WAR-169 P5b-3b4R 共享 ComfyUI CUDA 健康恢复（2026-12-02）

**BLOCKED：WSL GPU 接口异常，ComfyUI 当前已停止，真实 CPU 回执验收未执行。** 用户授权排查、确认无其他任务受影响后必要时重启 ComfyUI；允许原生缓存维护，禁止 Gateway /free、GPU 推理及正式切换。一次真实 Hive 租约及小型 CPU 工作流授权仍未消耗（0 acquire/submit/cancel/free）。

## 检查与操作

- 重启前：旧 ComfyUI PID485 /system_stats HTTP500，CUDA unknown error；Hive API_NOT_HEALTHY。同 venv 新 Python 进程仅查询 CUDA（不执行模型/计算 kernel）成功：torch 2.13.0+cu130、CUDA13.0、mem_get_info(24104665088,25756696576)；当时 NVML 可查 RTX4090，无可见计算进程。正式 Gateway 26条任务均终态（19 completed/6 cancelled/1 failed），ComfyUI 队列及 Hive 租约均空，未发现运行中的 WSL 生成或渲染进程。WSL 对 Windows GPU 进程的可见性有限；Windows PowerShell 查询被 DCR 安全检查拒绝未运行，因此不能证明 Windows 端无其他计算。仅重启 ComfyUI 自身，不重置 GPU/WSL/Windows，不影响其他服务进程。
- 21:34:50 CST 执行一次授权的 systemctl --user restart comfyui.service；未改 unit、启动参数或配置。新进程无法初始化 CUDA，RuntimeError Found no NVIDIA driver on your system；NVML 随后持续 Generic operating system error；WSL dmesg 显示 dxgkio_escape failed -22（重启前）及 dxgvmb_send_create_process failed -75（重启后）。/dev/dxg 和 WSL libcuda/libnvidia-ml 文件仍存在。只能确认异常已涉及 WSL GPU 通道，不能断定 Windows 驱动、休眠、硬件或重启是根因。
- 原 unit Restart=on-failure /5s，已自动重启7次；21:35:57 再确认 NVML 失败、8188 无监听、无任何 Hive lease 后停止该异常服务以避免循环。当前 inactive/dead，MainPID=0，unit 仍 enabled，配置未改；不是 GPU reset。ComfyUI 当前不可用，任何依赖它的生成暂停。Canvas Lab web/agent/gateway 仍 active，PID432/430/431 不变。候选10fc57c、正式根d6b6731、I4e 0d05520不变。
- 未启动 GPU 推理、未调用 /free、未真实取消、未申请租约、未提交 CPU graph，未修改正式代码或切换。原生启动过程包含现有 ComfyUI-Manager 初始化；未主动安装依赖或改变 Python 环境。未重启 WSL/Windows，不尝试重装驱动。

## 接续

先在 Windows 宿主确认 NVIDIA GPU/驱动是否健康、其他 Windows/WSL 工作是否已保存。若 Windows nvidia-smi 正常而 WSL 失败，考虑由用户在确认影响范围后执行 wsl --shutdown 并重新启动 Eric/WSL；该操作会停止整个 WSL 和 DCR，必须另行授权或由用户操作，不能在本次 ComfyUI 重启授权下执行。若 Windows nvidia-smi 也失败，先排查宿主驱动，必要时另行授权 Windows 重启。不预设重装或 GPU reset。

恢复 GPU 通道后启动原 comfyui.service，确认 /system_stats、/queue、Hive eligible、实际 instance 和源文件契约，确认外部工作安全，再使用原未消耗的一次真实 Hive 租约及 PrimitiveString→SaveText CPU 图谱；用户已允许 ComfyUI 原生缓存维护，不调用 Gateway /free、不真实取消、不使用模型/GPU 推理、不正式切换。P5b-3 整体门仍未签，保持 P5b-3b4 不跳入 P5c。

证据：/home/sean/projects/canvas-lab-worktrees/war-169-gateway-maintenance-20261202/evidence/P5b-3b4R

manifest SHA：0bd9e6ed88eb285c1d20aad6af81ba284ad340879b5c7697d571b8d0cbcad527
