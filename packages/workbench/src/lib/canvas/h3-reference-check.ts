/** Inspect the prompt that actually reaches native generation, not canvas edge order guesses. */
export type H3ReferenceSlot = { index: number; context: string; native: boolean };
export function inspectH3References(prompt: string, connectedCount: number, maxImages: number, kind: "image" | "video" | "audio" = "image") {
    const refs = new Map<number, H3ReferenceSlot>();
    const named = new Set<string>();
    const namedContexts = new Map<string, string>();
    const unsupported = new Set<string>();
    const definitions = prompt.match(/^subject_definitions:[ \t]*([\s\S]*?)(?=^summary:|(?![\s\S]))/m)?.[1] ?? "";
    const label = {image:"Picture",video:"Video",audio:"Audio"}[kind];
    const matches = prompt.matchAll(kind==="image" ? /<Picture\s+(\d+)>|(?:@\s*)?(?:<|\[)?(?:Image|Picture|参考图|图片)\s*(\d+)(?:>|\])?/gi
        : new RegExp("(?:<|\\[|@\\s*)(?:"+label+"|"+(kind==="video"?"视频":"音频")+")\\s*(\\d+)(?:>|\\])?","gi"));
    const contextAt = (index: number) => {
        const start = prompt.lastIndexOf("\n", index - 1) + 1;
        const end = prompt.indexOf("\n", index);
        return prompt.slice(Math.max(start, index - 90), Math.min(end < 0 ? prompt.length : end, index + 180)).trim();
    };
    for (const m of matches) {
        const index = Number(m[1] ?? m[2]);
        if (!Number.isSafeInteger(index) || index < 1) { unsupported.add(m[0]); continue; }
        const native = m[0] === `<${label} ${index}>`;
        const lines = definitions.split("\n");
        const line = lines.find(s => new RegExp(`^\\s*<${label}\\s+${index}>`, "i").test(s))
            || lines.find(s => new RegExp(`<${label}\\s+${index}>`, "i").test(s))
            || contextAt(m.index!);
        const context = line.trim().slice(0, 240);
        const prior = refs.get(index);
        if (!prior || native && !prior.native) refs.set(index, { index, context, native });
        if (!native) named.add(m[0]);
    }
    if(kind==="image") for (const m of prompt.matchAll(/@\[([^\]\n]{1,120})\]/g)) {
        if (/audio|video|音频|视频/i.test(m[1])) unsupported.add(m[0]);
        else { named.add(m[0]); namedContexts.set(m[0], contextAt(m.index!)); }
    }
    if(kind==="image") for (const m of prompt.matchAll(/(?:<|\[|@\s*)(?:Audio|Video|音频|视频)\s*\d+(?:>|\])?/gi)) unsupported.add(m[0]);
    const slots = [...refs.values()].sort((a,b)=>a.index-b.index);
    const missing = slots.filter(s=>s.index>connectedCount).map(s=>s.index);
    const unused = Array.from({length:connectedCount},(_,i)=>i+1).filter(i=>!refs.has(i));
    const invalid = slots.filter(s=>s.index>maxImages).map(s=>s.index);
    const gaps = slots.length ? Array.from({length:Math.min(slots.at(-1)!.index,maxImages)},(_,i)=>i+1).filter(i=>!refs.has(i)) : [];
    return {slots, missing, unused, invalid, gaps, named:[...named], namedContexts:[...namedContexts].map(([label,context])=>({label,context})), unsupported:[...unsupported]};
}

export function h3MediaIssue(kind: "image"|"video"|"audio", item: {type:string;durationMs?:number}, workflowId: string) {
    if(workflowId!=="h3-fast-v1"&&workflowId!=="tela-h3-ref2va")return;
    const formats={
        image:["image/png","image/jpeg","image/webp"],
        video:["video/mp4","video/webm"],
        audio:["audio/wav","audio/x-wav","audio/mpeg","audio/flac","audio/ogg","audio/mp4","audio/x-m4a"],
    };
    if(!formats[kind].includes(item.type))return "格式不支持："+item.type;
    if(workflowId==="tela-h3-ref2va")return; // duration guidance is not a Tela admission limit
    const ms=item.durationMs;
    if(ms===undefined||!Number.isFinite(ms)||ms<=0)return;
    if(kind==="video"&&(ms<2000||ms>15000))return `视频 ${(ms/1000).toFixed(1)}s，需 2–15s`;
    if(kind==="audio"&&ms>15000)return `音频 ${(ms/1000).toFixed(1)}s，最长 15s`;
}

export function h3InputGroups(prompt: string, inputs: readonly {kind:"image"|"video"|"audio";min:number;max:number}[], counts: Record<"image"|"video"|"audio",number>) {
    return (["image","video","audio"] as const).map(kind=>{
        const role=inputs.find(role=>role.kind===kind);
        const check=inspectH3References(prompt,counts[kind],role?.max??0,kind);
        // Prompt requirements are not the same as backend minimums.
        const required=check.slots.at(-1)?.index??0;
        return {kind,role,check,required,connected:counts[kind],missing:check.missing.length,minimumMissing:Math.max(0,(role?.min??0)-counts[kind]),unsupported:!role&&(required>0||counts[kind]>0)};
    });
}
