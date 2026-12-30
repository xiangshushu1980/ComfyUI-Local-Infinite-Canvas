import subprocess,base64,json
exe=r"C:\Users\xiang\AppData\Local\Programs\Blender Foundation\Blender 5.3.0\blender-5.3.0-windows-x64\blender.exe"
blend=r"I:\BlenderAssets\Incoming\WAR116-camera-p0-20261122\p8-dolly-viewport-20261122\WAR116_P8_Studio11_AutoCamDolly_ViewPlayable_141f.blend"
ps="Start-Process -FilePath '"+exe+"' -ArgumentList ('\""+blend+"\"') -PassThru | Select-Object Id,ProcessName | ConvertTo-Json -Compress"
r=subprocess.run(["/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe","-NoProfile","-NonInteractive","-EncodedCommand",base64.b64encode(ps.encode("utf-16le")).decode()],capture_output=True,text=True,timeout=35)
print("OPEN_P8",r.returncode,r.stdout.strip())
assert r.returncode==0,r.stderr[-800:]
