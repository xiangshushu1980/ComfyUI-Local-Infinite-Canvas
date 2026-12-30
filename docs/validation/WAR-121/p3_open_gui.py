import subprocess,base64,json
exe=r"C:\Users\xiang\AppData\Local\Programs\Blender Foundation\Blender 5.3.0\blender-5.3.0-windows-x64\blender.exe"
blend=r"I:\BlenderAssets\Incoming\WAR121-P3-20261123\WAR121_P3_Studio11_FollowActor_AutoCam_CoarseConstrained.blend"
ps="Start-Process -FilePath '"+exe+"' -ArgumentList ('\""+blend+"\"') -PassThru | Select-Object Id,ProcessName | ConvertTo-Json -Compress"
r=subprocess.run(["/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe","-NoProfile","-NonInteractive","-EncodedCommand",base64.b64encode(ps.encode("utf-16le")).decode()],capture_output=True,text=True,timeout=40)
print("P3_GUI_LAUNCH",r.returncode,r.stdout.strip(),r.stderr[:400],flush=True)
if r.returncode!=0:raise SystemExit(r.returncode)
