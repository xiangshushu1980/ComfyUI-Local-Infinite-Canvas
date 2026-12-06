import { validWorkflowValue, type WorkflowField, type WorkflowValue } from "@infinite-canvas/shared/local-workflow";
import { telaSizes, telaFrames } from "@infinite-canvas/shared/tela-performance";

export function comfyH3Presets(fields:readonly WorkflowField[],values:Record<string,WorkflowValue>,preferredFrames:readonly number[]=telaFrames){
    const width=fields.find(f=>f.key==="width"),height=fields.find(f=>f.key==="height"),length=fields.find(f=>f.key==="length");
    if(!width||!height||!length)return undefined;
    const validSize=(size:string)=>{
        const [w,h]=size.split("x").map(Number);
        return validWorkflowValue(width,w)&&validWorkflowValue(height,h)&&w*h<=1344*768;
    };
    const selectedSize=values.width!==undefined&&values.height!==undefined?values.width+"x"+values.height:undefined;
    const sizes:string[]=telaSizes.filter(validSize);
    if(selectedSize&&validSize(selectedSize)&&!sizes.includes(selectedSize))sizes.push(selectedSize);
    let frames:number[]=[...new Set(preferredFrames)].filter(f=>validWorkflowValue(length,f));
    const selectedFrame=typeof values.length==="number"&&validWorkflowValue(length,values.length)?values.length:undefined;
    if(selectedFrame!==undefined&&!frames.includes(selectedFrame)){
        // An existing request such as 121 aligns to 124 in Comfy. Keep its
        // original value without showing two choices for the same clip.
        frames=frames.filter(f=>alignFrame(f)!==alignFrame(selectedFrame));
        frames.push(selectedFrame);
    }
    return {sizes,frames:frames.sort((a,b)=>a-b),selectedSize,selectedFrame};
}
export function comfyH3SizeLabel(size:string){
    const [w,h]=size.split("x").map(Number);
    return (w*h/1e6).toFixed(2)+" MP · "+w+"×"+h;
}
const alignFrame=(frames:number)=>Math.ceil((frames-5)/17)*17+5;
export function comfyH3FrameLabel(frames:number){
    const actual=alignFrame(frames);
    return actual+" 帧（"+(actual/24).toFixed(2)+"s）"+(actual!==frames?" · 原请求 "+frames:"");
}
