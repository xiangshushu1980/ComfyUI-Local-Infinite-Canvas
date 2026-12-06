import { h3SizePresets, h3SizeInfo, validTelaSize } from "@infinite-canvas/shared/tela-performance";
import { validWorkflowValue, type WorkflowField } from "@infinite-canvas/shared/local-workflow";
import { computeVideoSize, inferMediaRatio, parseAspectRatio, parsePixelSize, parseVideoResolutionOption, videoResolutionOptionLabel } from "../media-size";
import type { GenerationOptions } from "../generation-options";

export type H3SizePreference = { resolution:string; ratio:string };

export function h3VideoSize(resolution:string,ratio:string) {
    const option=parseVideoResolutionOption(resolution);
    if(!option||!parseAspectRatio(ratio))return undefined;
    // Preserve the established H3 MP sizes, including measured pixel budgets.
    const preset=(h3SizePresets as Record<string,Record<string,string>>)[String(option.value)]?.[ratio];
    return option.unit==="mp"&&preset ? preset : computeVideoSize(option.key,ratio,32);
}

export function validComfyH3Size(size:string,fields:readonly WorkflowField[]) {
    const pixel=parsePixelSize(size);
    const width=fields.find(f=>f.key==="width"),height=fields.find(f=>f.key==="height");
    return !!pixel&&!!width&&!!height&&validWorkflowValue(width,pixel.width)&&validWorkflowValue(height,pixel.height)&&pixel.width*pixel.height<=1344*768;
}

export function h3VideoOptions(size:string,options:GenerationOptions,valid:(size:string)=>boolean,preferred?:H3SizePreference) {
    const pixel=parsePixelSize(size);
    const preset=h3SizeInfo(size);
    const existing=preferred&&h3VideoSize(preferred.resolution,preferred.ratio)===size?preferred:undefined;
    const exactRatio=options.videoRatio.find(o=>options.videoResolution.some(r=>h3VideoSize(r.value,o.value)===size))?.value;
    const ratio=existing?.ratio??preset?.ratio??exactRatio??inferMediaRatio(size,"16:9");
    const candidates=options.videoResolution.filter(o=>o.enabled&&parseVideoResolutionOption(o.value));
    const matching=candidates.find(o=>h3VideoSize(o.value,ratio)===size);
    const resolution=existing?.resolution??(preset?preset.tier+"mp":matching?.value??String(pixel?Math.min(pixel.width,pixel.height):576));
    const resolutions=[...candidates];
    if(!resolutions.some(o=>o.value===resolution))resolutions.unshift({value:resolution,label:videoResolutionOptionLabel(resolution),enabled:true});
    const ratios=options.videoRatio.filter(o=>o.enabled&&parseAspectRatio(o.value));
    if(!ratios.some(o=>o.value===ratio))ratios.unshift({value:ratio,label:ratio,enabled:true});
    const resolve=(r:string,a:string)=>{const next=h3VideoSize(r,a);return next&&valid(next)?next:undefined;};
    return {
        resolution,ratio,
        resolutions:resolutions.filter(o=>o.value===resolution||resolve(o.value,ratio)),
        ratios:ratios.filter(o=>o.value===ratio||resolve(resolution,o.value)),
        resolve,
    };
}
export function h3SizeValidator(isTela:boolean,fields:readonly WorkflowField[]){
    return isTela?validTelaSize:(size:string)=>validComfyH3Size(size,fields);
}

/** Keep saved values and the recommended fallback accessible even when preferences hide them. */
export function preferredH3Frames(allowed:readonly number[], options:GenerationOptions, current?:number, recommended?:number){
    const enabled=new Set(options.videoFrames.filter(o=>o.enabled).map(o=>Number(o.value)));
    const values=allowed.filter(n=>enabled.has(n)||n===current);
    if(!values.length&&allowed.length)values.push(recommended!==undefined&&allowed.includes(recommended)?recommended:allowed[0]);
    return values;
}
