import subprocess,base64,json
exe=r"C:\Users\xiang\AppData\Local\Programs\Blender Foundation\Blender 5.3.0\blender-5.3.0-windows-x64\blender.exe"
blend=r"I:\BlenderAssets\Incoming\WAR116-camera-p0-20261122\p10-gaussian-collision-20261123\WAR116_P10_Studio11_GaussianPlusAlignedCollision.blend"
ps="Start-Process -FilePath '"+exe+"' -ArgumentList ('\""+blend+"\"') -PassThru | Select-Object Id,ProcessName | ConvertTo-Json -Compress"
r=subprocess.run(["/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe","-NoProfile","-NonInteractive","-EncodedCommand",base64.b64encode(ps.encode("utf-16le")).decode()],capture_output=True,text=True,timeout=35)
print("P10_GUI",r.returncode,r.stdout.strip(),flush=True)
assert r.returncode==0
