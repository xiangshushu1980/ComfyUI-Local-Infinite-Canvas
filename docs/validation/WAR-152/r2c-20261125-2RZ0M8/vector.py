import json,pathlib as P,time,os,resource
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np,onnxruntime as ort
from tokenizers import Tokenizer
d=P.Path('/tmp/war152-r2c-bench-20261125')
f=json.loads((d/'fixture.json').read_text());keys=list(f['selected'])
tok=Tokenizer.from_file(str(d/'model/tokenizer.json'))
tok.no_padding();tok.no_truncation()
s=ort.SessionOptions();s.intra_op_num_threads=8;s.inter_op_num_threads=1
t=time.perf_counter();sess=ort.InferenceSession(str(d/'model/onnx/model_quantized.onnx'),sess_options=s,providers=['CPUExecutionProvider']);load=time.perf_counter()-t
chunks=[]
for k in keys:
 text=(d/'corpus'/k).read_text(errors='replace');title=next((x[2:] for x in text.splitlines() if x.startswith('# ')),P.Path(k).name)
 offsets=tok.encode(text,add_special_tokens=False).offsets
 for i in range(0,len(offsets),176):
  end=min(i+208,len(offsets));a,b=offsets[i][0],offsets[end-1][1]
  chunks.append({'key':k,'line':text.count('\n',0,a)+1,'text':text[a:b],'title':title})
  if end==len(offsets):break
print('CHUNKS',len(chunks),flush=True)
tok.enable_truncation(max_length=256);tok.enable_padding(pad_id=1,pad_token='<pad>')
def encode(texts):
 e=tok.encode_batch(texts);mask=np.array([x.attention_mask for x in e],dtype=np.int64)
 h=sess.run(None,{'input_ids':np.array([x.ids for x in e],dtype=np.int64),'attention_mask':mask,'token_type_ids':np.array([x.type_ids for x in e],dtype=np.int64)})[0]
 v=(h*mask[:,:,None]).sum(1)/np.maximum(mask.sum(1,keepdims=True),1)
 return (v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-12)).astype(np.float32)
t=time.perf_counter();parts=[]
for i in range(0,len(chunks),16):
 parts.append(encode(['passage: '+x['title'][:120]+'\n'+x['text'] for x in chunks[i:i+16]]))
 if i%160==0:print('EMBED',i,len(chunks),round(time.perf_counter()-t,2),flush=True)
v=np.concatenate(parts);elapsed=time.perf_counter()-t
np.save(d/'vectors.npy',v)
results=[]
for query,rewrite,target in f['cases']:
 t=time.perf_counter();q=encode(['query: '+query])[0];scores=v@q;seen=set();hits=[]
 for j in np.argsort(-scores):
  c=chunks[int(j)];k=c['key']
  if k in seen:continue
  seen.add(k);hits.append({'key':k,'line':c['line'],'title':c['title'],'snippet':c['text'][:650],'score':float(scores[j])})
  if len(hits)==10:break
 results.append({'query':query,'hits':hits,'ms':(time.perf_counter()-t)*1000})
r={'providers':sess.get_providers(),'load_s':load,'embed_s':elapsed,'chunks':len(chunks),'shape':list(v.shape),'peak_rss_kib':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,'vector_bytes':(d/'vectors.npy').stat().st_size,'results':results,'runtime':ort.__version__,'threads':8,'batch':16,'max_length':256}
(d/'vector-results.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print('DONE', {k:x for k,x in r.items() if k!='results'},flush=True)

