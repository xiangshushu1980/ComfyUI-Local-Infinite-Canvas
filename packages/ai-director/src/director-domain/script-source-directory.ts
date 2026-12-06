// WAR-174 I3: exact source-version directory and UTF-16 range receipts.
import {z} from "zod";
import {createHash} from "node:crypto";
import type {ScriptSource} from "./script-knowledge.js";
const sha=(text:string)=>createHash("sha256").update(text).digest("hex");
const offset=z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const chapter=z.object({key:z.string().regex(/^[A-Za-z][A-Za-z0-9.]*$/),kind:z.enum(["author","analytical"]),title:z.string().trim().min(1),start:offset,end:offset}).strict();
export const chapterInputs=z.array(chapter).min(1);
export type ChapterInput=z.infer<typeof chapter>;
function boundary(text:string,at:number){
  if(at<0||at>text.length||!Number.isSafeInteger(at))return false;
  if(at===0||at===text.length)return true;
  const before=text.charCodeAt(at-1),after=text.charCodeAt(at);
  return !(before>=0xd800&&before<=0xdbff&&after>=0xdc00&&after<=0xdfff)&&!(before===13&&after===10);
}
export function buildScriptDirectory(source:ScriptSource,raw:unknown){
 const input=chapterInputs.parse(raw),keys=new Set<string>();
 if(sha(source.text)!==source.sha256)throw Error("source integrity mismatch");
 let start=0;
 const chapters=input.map(ch=>{
   if(keys.has(ch.key)||ch.start!==start||ch.end<=start||!boundary(source.text,ch.end)||!source.text.slice(start,ch.end).trim())throw Error("invalid chapter boundary or key");
   keys.add(ch.key);start=ch.end;
   const segments:{key:string;start:number;end:number}[]=[];
   // Keep every byte-equivalent UTF-16 span, including blank lines, so reads
   // and semantic disposition can be accounted for independently.
   const body=source.text.slice(ch.start,ch.end);
   const parts=body.match(/[^\n]*\n|[^\n]+$/g)??[];
   let pos=ch.start;
   for(const part of parts){segments.push({key:ch.key+".P"+(segments.length+1),start:pos,end:pos+part.length});pos+=part.length;}
   if(pos!==ch.end)throw Error("invalid segment coverage");
   return {...ch,segments};
 });
 if(start!==source.text.length)throw Error("directory must cover entire source");
 return {sourceRef:source.ref,sourceSha:source.sha256,sourceLength:source.text.length,chapters};
}
export type ScriptDirectory=ReturnType<typeof buildScriptDirectory>;
export function readScriptRange(source:ScriptSource,directory:ScriptDirectory,key:string,start:number,end:number){
 const chapter=directory.chapters.find(ch=>ch.key===key);
 if(directory.sourceRef!==source.ref||directory.sourceSha!==source.sha256||!chapter||start<chapter.start||end>chapter.end||start>=end||!boundary(source.text,start)||!boundary(source.text,end))throw Error("invalid source range");
 const text=source.text.slice(start,end);
 return {sourceRef:source.ref,sourceSha:source.sha256,chapterKey:key,start,end,text,sha256:sha(text)};
}
