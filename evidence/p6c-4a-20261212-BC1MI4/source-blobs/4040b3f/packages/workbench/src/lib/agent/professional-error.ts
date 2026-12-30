export function formatStrataFailure(value?:string){
    const code=value?.match(/^(?:本轮未完成：)?(STRATA_[A-Z0-9_]+)$/)?.[1];
    if(!code)return value;
    const messages:Record<string,string>={
        STRATA_MODEL_BUSY:"本地 Strata GPU 正忙，请等待当前任务结束。",
        STRATA_MODEL_TASK_PAUSED:"本地 Strata 资源状态未确认，请先核对 Hive 租约及显存。",
        STRATA_MODEL_UNAVAILABLE:"本地 Strata 模型不可用，请检查服务和配置。",
        STRATA_MODEL_TIMEOUT:"本地 Strata 推理超时。",
        STRATA_PROTOCOL_ERROR:"本地 Strata 流式响应不完整或协议异常，本轮未确认完成。",
        STRATA_MODEL_NETWORK:"无法连接本地 Strata 服务。",
        STRATA_HTTP_401:"本地 Strata 认证失败，请检查本地配置。",
        STRATA_HTTP_403:"本地 Strata 拒绝访问，请检查本地配置。",
        STRATA_TERMINAL_RECEIPT_MISSING:"本地 Strata 终态回执未确认。",
    };
    return `${messages[code]??"本地 Strata 执行失败。"}（${code}）`;
}
