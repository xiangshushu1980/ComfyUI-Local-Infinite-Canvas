import type { WorkflowValue } from "./local-workflow.js";

export const telaSizes = ["1024x576", "1344x736"] as const;
export type TelaSize = typeof telaSizes[number];
export const telaFrames = [124,141,158,192,243,260,294,345,362,481] as const;
export const telaSizeDefault:TelaSize="1024x576";
export type TelaTimingSample = {
    size:TelaSize;frames:number;mode:"direct"|"window";text:"int8"|"int4";refs:number;
    elapsedMs:number;renderMs?:number;ditMs?:number;
};
export function telaProfileIssue(size:TelaSize,frames:number,mode:"direct"|"window"){
    if(!(telaFrames as readonly number[]).includes(frames))return "请选择支持的帧数";
    if(mode==="direct" && frames>(size==="1344x736"?243:362))return "超出当前直出验证上限，请降低时长或选择固定窗口";
    if(mode==="window" && (size==="1344x736"?frames!==345:frames!==481))return size==="1344x736"?"0.99 MP 固定窗口请选择 345 帧":"0.59 MP 固定窗口请选择 481 帧";
}
export function telaWindowFrames(size:TelaSize){return size==="1344x736"?141:243;}
/** Show the measured frame presets first; retain an admitted older selection. */
export function telaFrameChoices(size:TelaSize,mode:"direct"|"window",selected?:number):number[]{
    const choices=mode==="window"?(size==="1344x736"?[345]:[481]):size==="1344x736"?[141,158,243]:[124,192,243,260,294,362];
    if(selected!==undefined&&!choices.includes(selected)&&!telaProfileIssue(size,selected,mode))choices.push(selected);
    return choices.sort((a,b)=>a-b);
}
export function telaRecommendedFrames(size:TelaSize,mode:"direct"|"window"){
    return mode==="window"?(size==="1344x736"?345:481):telaWindowFrames(size);
}
export function telaProfileSelection(values:Record<string,WorkflowValue>,key:"size"|"mode",value:WorkflowValue){
    const next={...values,[key]:value};
    const size=next.size==="1344x736"?"1344x736":"1024x576",mode=next.mode==="window"?"window":"direct";
    // Explicit profile changes pick the measured, full-residency default.
    return {...next,frames:telaRecommendedFrames(size,mode)};
}
const benchmark={
    "1024x576":[[124,89,41],[192,89,54],[243,114,78],[260,121,87],[294,143,107],[362,188,151]],
    "1344x736":[[141,107,74],[158,125,89],[243,221,182]],
} as const;
/** Historical render timings (not entire Canvas task). Interpolate only within the sampled interval;
 * outside it show nearest measured reference, never extrapolate a precise prediction. */
export function telaPerformance(values:Record<string,WorkflowValue>, refs?:number, samples:readonly TelaTimingSample[]=[]){
    const size=values.size==="1344x736"?"1344x736":"1024x576";
    const frames=typeof values.frames==="number"?values.frames:243,mode=values.mode==="window"?"window":"direct",text=values.text==="int4"?"int4":"int8";
    const mp=size==="1344x736"?0.989184:0.589824;
    const limit=telaWindowFrames(size), issue=telaProfileIssue(size,frames,mode);
    const matching=samples.filter(s=>s.size===size&&s.frames===frames&&s.mode===mode&&s.text===text&&s.refs===refs&&Number.isFinite(s.elapsedMs)&&s.elapsedMs>0);
    const median=(xs:number[])=>xs.sort((a,b)=>a-b)[Math.floor(xs.length/2)];
    const warning=issue ?? (mode==="window"?"固定窗口会重复计算重叠帧；可能出现拼接连续性问题。":frames>limit?"超出全驻留推荐区间，可能层卸载、明显增加耗时。":refs!==undefined&&refs>4?"参考图较多，可能降低全驻留上限。":undefined);
    const summary=mp.toFixed(2)+" MP · "+frames+" 帧（"+(frames/24).toFixed(2)+"s）";
    if(issue)return {summary,warning,reference:undefined};
    if(matching.length)return {summary,warning,reference:"历史任务约 "+Math.round(median(matching.map(x=>x.elapsedMs))/1000)+"s（端到端，"+matching.length+" 次同参）"};
    if(mode==="window"){
        const seconds=size==="1344x736"?264:276;
        return {summary,warning,reference:"历史 render 约 "+seconds+"s（INT8，固定窗口）"};
    }
    const rows=benchmark[size],exact=rows.find(r=>r[0]===frames);
    if(exact)return {summary,warning,reference:"历史 render 约 "+exact[1]+"s · DiT "+exact[2]+"s（INT8）"};
    const lo=[...rows].reverse().find(r=>r[0]<frames),hi=rows.find(r=>r[0]>frames);
    if(lo&&hi){
        const t=(frames-lo[0])/(hi[0]-lo[0]),sec=Math.round(lo[1]+(hi[1]-lo[1])*t);
        return {summary,warning,reference:"估算 render 约 "+sec+"s（INT8 实测插值）"};
    }
    const near=lo??hi;
    return {summary,warning,reference:near?"邻近实测 "+(near[0]/24).toFixed(2)+"s 片长 / render "+near[1]+"s（INT8）":undefined};
}
