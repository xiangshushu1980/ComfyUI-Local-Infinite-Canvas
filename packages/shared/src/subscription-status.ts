export const subscriptionLoginRequired=(value?:string)=>Boolean(value&&/^(?:本轮未完成：)?(?:MODEL_HTTP_401|CHATGPT_SUBSCRIPTION_RELOGIN_REQUIRED)$/.test(value));
export const subscriptionRecoveryPrefix="subscription-recovered:";
export const subscriptionRecoveryText="ChatGPT 订阅登录已恢复，可以继续当前对话。";
export type SubscriptionRecoveryStatus={ready:boolean;noticeId?:string};
