import subprocess,base64
exe=r"C:\Users\xiang\AppData\Local\Programs\Blender Foundation\Blender 5.3.0\blender-5.3.0-windows-x64\blender.exe"
blend=r"I:\BlenderAssets\Incoming\WAR116-camera-p0-20261122\p9-portal-route-20261123\WAR116_P9_PortalRoute_AtoB_AutoCam_145f.blend"
ps="Start-Process -FilePath '"+exe+"' -ArgumentList ('\""+blend+"\"') -PassThru | Select-Object Id,ProcessName | ConvertTo-Json -Compress"
r=subprocess.run(["/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe","-NoProfile","-NonInteractive","-EncodedCommand",base64.b64encode(ps.encode("utf-16le")).decode()],capture_output=True,text=True,timeout=35)
print("P9_GUI_OPEN",r.returncode,r.stdout.strip(),flush=True)
assert r.returncode==0
