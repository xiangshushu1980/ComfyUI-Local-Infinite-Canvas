import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const exec=promisify(execFile);
type Probe={streams:{codec_type:string;codec_name:string;pix_fmt?:string;width?:number;height?:number}[];format:{duration?:string}};
async function probe(file:string,signal:AbortSignal):Promise<Probe>{
    const {stdout}=await exec(process.env.FFPROBE_BIN||"ffprobe",["-v","error","-show_entries","stream=codec_type,codec_name,pix_fmt,width,height:format=duration","-of","json",file],{timeout:30000,signal});
    return JSON.parse(stdout);
}
/** CPU-only compatibility delivery. The original Comfy bytes have already
 * been checked against the original execution receipt. Never substitute
 * converted bytes for upstream evidence. No model/lease/re-submit here. */
export async function browserVideo(buffer:Buffer,signal:AbortSignal){
    const dir=await mkdtemp(join(tmpdir(),"canvas-h3-video-"));
    try{
        const input=join(dir,"source.mp4"),output=join(dir,"browser.mp4");
        await writeFile(input,buffer);
        const info=await probe(input,signal);
        const stream=info.streams.find(s=>s.codec_type==="video");
        if(!stream||!Number.isFinite(Number(info.format.duration))||Number(info.format.duration)<=0)throw Error("无有效视频成品");
        if(stream.codec_name==="h264"&&stream.pix_fmt==="yuv420p"&&info.streams.filter(s=>s.codec_type==="audio").every(s=>s.codec_name==="aac"))return buffer;
        await exec(process.env.FFMPEG_BIN||"ffmpeg",["-hide_banner","-loglevel","error","-nostdin","-i",input,"-map","0:v:0","-map","0:a?","-c:v","libx264","-threads","2","-pix_fmt","yuv420p","-preset","fast","-crf","18","-c:a","aac","-movflags","+faststart",output],{timeout:600000,signal});
        const result=await probe(output,signal);
        const v=result.streams.find(s=>s.codec_type==="video");
        if(v?.codec_name!=="h264"||v.pix_fmt!=="yuv420p"||v.width!==stream.width||v.height!==stream.height||info.streams.some(s=>s.codec_type==="audio")&&!result.streams.some(s=>s.codec_type==="audio")||Math.abs(Number(result.format.duration)-Number(info.format.duration))>0.15)throw Error("兼容转码验证失败");
        return await readFile(output);
    }finally{await rm(dir,{recursive:true,force:true});}
}


/** Inspect the frozen reference before any upload or lease. H3's installed
 * conditioning node accepts 48..360 frames at 24fps. Do not silently trim. */
export async function verifyH3Reference(buffer:Buffer,requireAudio=false,limitDuration=true){
    const dir=await mkdtemp(join(tmpdir(),"canvas-h3-reference-"));
    try{
        const input=join(dir,"reference");
        await writeFile(input,buffer);
        const info=await probe(input,AbortSignal.timeout(30000));
        const duration=Number(info.format.duration);
        if(!info.streams.some(s=>s.codec_type==="video")||!Number.isFinite(duration)||duration<=0)throw Error("参考视频无有效视频轨");
        if(limitDuration&&(duration<2||duration>15))throw Error("H3 参考视频需为 2–15 秒");
        const hasAudio=info.streams.some(s=>s.codec_type==="audio");
        if(requireAudio&&!hasAudio)throw Error("参考视频没有音轨，请选择生成音频或无声模式");
        return {hasAudio};
    }finally{await rm(dir,{recursive:true,force:true});}
}

/** Conservative initial local reference-audio limit; no silent truncation. */
export async function verifyH3AudioReference(buffer:Buffer,limitDuration=true){
    const dir=await mkdtemp(join(tmpdir(),"canvas-h3-audio-reference-"));
    try{
        const input=join(dir,"reference"); await writeFile(input,buffer);
        const info=await probe(input,AbortSignal.timeout(30000));
        const duration=Number(info.format.duration);
        if(!info.streams.some(s=>s.codec_type==="audio")||!Number.isFinite(duration)||duration<=0||limitDuration&&duration>15)throw Error("Invalid audio reference");
    }finally{await rm(dir,{recursive:true,force:true});}
}
