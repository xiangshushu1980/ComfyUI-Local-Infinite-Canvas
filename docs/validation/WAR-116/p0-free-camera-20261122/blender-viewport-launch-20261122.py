import subprocess,base64
exe=r"C:\Users\xiang\AppData\Local\Programs\Blender Foundation\Blender 5.3.0\blender-5.3.0-windows-x64\blender.exe"
blend=r"I:\BlenderAssets\Incoming\WAR116-camera-p0-20261122\p5-safe-orbit25-20261122\WAR116_P5_Studio11_AutoCamSafeOrbit25_141f.blend"
ps=f"Start-Process -FilePath '{exe}' -ArgumentList @('\\\"{blend}\\\"') -PassThru | Select-Object Id,ProcessName | ConvertTo-Json -Compress"
r=subprocess.run(["/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe","-NoProfile","-NonInteractive","-EncodedCommand",base64.b64encode(ps.encode("utf-16le")).decode()],capture_output=True,text=True,timeout=30)
print("LAUNCH",r.returncode,"OUTPUT",r.stdout[:900],"ERR",r.stderr[:300])
