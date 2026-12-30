import subprocess,hashlib,json,time,concurrent.futures
from pathlib import Path
root=Path.home()/'projects/models/comfy'
jobs=[
('E3','Comfy-Org/SeedVR2','e8c35f26a326859854fd8da533cde462f3d4b65d','diffusion_models/seedvr2_7b_int8_convrot.safetensors','diffusion_models/seedvr2_7b_int8_convrot.safetensors',8334897976,'5aa0d25fc9d35e449b659d0c9a5dcb22e2a4fa04032101b95a39da42b32c1be6'),
('E4','kandinskylab/Kandinsky-ImageSR-2.0-INT8-ConvRot','ac2ac3ea087bce5895ea433528cbf0f6e8f8af67','Kandinsky-ImageSR-2.0-INT8-ConvRot.safetensors','diffusion_models/Kandinsky-ImageSR-2.0-INT8-ConvRot.safetensors',4002479920,'0235bdb16fa3c6c1169975b247f70f52127ceecae76b58399955a2172ddaf084'),
('E4-VAE','black-forest-labs/FLUX.1-schnell','6b3a268cdf1b45cec28ff31b87f2d21b9ef0304e','ae.safetensors','vae/ae.safetensors',335304388,'afc8e28272cd15db3919bacdb6918ce9c1ed22e96cb12c4d5ed0fba823529e38')]
def sha(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  for b in iter(lambda:f.read(8*1024*1024),b''):h.update(b)
 return h.hexdigest()
def run(j):
 label,repo,rev,path,dest,size,digest=j; p=root/dest;tmp=p.with_name('.'+p.name+'.war186.part');t=time.monotonic()
 if p.exists():
  assert p.stat().st_size==size and sha(p)==digest, 'existing mismatch '+str(p)
 else:
  url='https://www.modelscope.cn/api/v1/models/'+repo+'/repo?Revision='+rev+'&FilePath='+path
  subprocess.run(['curl','-fL','-sS','--connect-timeout','15','--max-time','900','-C','-','-o',str(tmp),url],check=True)
  assert tmp.stat().st_size==size and sha(tmp)==digest,'download integrity failure'
  assert not p.exists();tmp.rename(p)
 r={'label':label,'repo':repo,'revision':rev,'path':str(p),'size':size,'sha256':digest,'elapsed':time.monotonic()-t};Path(label+'-download.json').write_text(json.dumps(r,indent=2));print(r,flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as e:
 for x in e.map(run,jobs): pass
