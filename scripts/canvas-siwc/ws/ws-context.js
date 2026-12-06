import {isDeepStrictEqual as eq} from 'node:util';
import {createHash} from 'node:crypto';
const allowed=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>keys.includes(k));
const hash=x=>createHash('sha256').update(x).digest('hex');
const equal=(a,b)=>eq(a,b);
// Only projections explicitly recognized from the installed Provider are accepted.
// No fuzzy text, no omission of reasoning or tool results.
export function outputMatches(raw,input){
 if(equal(raw,input))return true;
 if(!raw||!input||typeof raw!=='object'||typeof input!=='object')return false;
 if(raw.type==='message'&&raw.role==='assistant'&&input.role==='assistant'){
   if(!allowed(raw,['type','id','role','status','content','phase'])||!allowed(input,['type','role','content','phase']))return false;
   if(input.type!==undefined&&input.type!=='message')return false;
   if(raw.status!==undefined&&raw.status!=='completed')return false;
   if((raw.phase??null)!==(input.phase??null)||typeof input.content!=='string'||!Array.isArray(raw.content)||raw.content.length!==1)return false;
   const c=raw.content[0];return allowed(c,['type','text','annotations','logprobs'])&&c.type==='output_text'&&c.text===input.content&&(!c.annotations||c.annotations.length===0)&&(!c.logprobs||c.logprobs.length===0);
 }
 if(raw.type==='reasoning'&&input.type==='reasoning'){
   if(!allowed(raw,['type','id','status','encrypted_content','summary'])||!allowed(input,['type','id','encrypted_content','summary']))return false;
   return (raw.status===undefined||raw.status==='completed')&&typeof raw.encrypted_content==='string'&&raw.encrypted_content===input.encrypted_content&&raw.id===input.id&&equal(raw.summary,input.summary);
 }
 if(raw.type==='function_call'&&input.type==='function_call'){
   if(!allowed(raw,['type','id','status','call_id','name','arguments','namespace','async','caller'])||!allowed(input,['type','call_id','name','arguments','namespace','async','caller']))return false;
   if(raw.status!==undefined&&raw.status!=='completed')return false;
   return ['call_id','name','arguments','namespace','async','caller'].every(k=>equal(raw[k],input[k]));
 }
 return false;
}
export function config(body){const {input,stream,...rest}=body;return rest}
export function chooseDelta(state,body){
 if(!state?.id||!Array.isArray(state.input)||!Array.isArray(state.output)||!equal(state.config,config(body)))return null;
 const n=state.input.length,m=state.output.length;
 if(!Array.isArray(body.input)||body.input.length<=n+m)return null;
 if(!state.input.every((x,i)=>equal(x,body.input[i])))return null;
 if(!state.output.every((x,i)=>outputMatches(x,body.input[n+i])))return null;
 return {previous_response_id:state.id,input:body.input.slice(n+m)};
}
export const authFingerprint=token=>hash(token);
