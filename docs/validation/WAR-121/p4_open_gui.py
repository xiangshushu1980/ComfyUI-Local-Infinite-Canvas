import subprocess,base64
exe=r"C:\Users\xiang\AppData\Local\Programs\Blender Foundation\Blender 5.3.0\blender-5.3.0-windows-x64\blender.exe"
blend=r"I:\BlenderAssets\Incoming\WAR121-P4-20261123\WAR121_P4_Studio11_Chair01Multiview_ColliderNavigation.blend"
ps="Start-Process -FilePath '"+exe+"' -ArgumentList ('\""+blend+"\"') -PassThru | Select-Object Id,ProcessName | ConvertTo-Json -Compress"
r=subprocess.run(["/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe","-NoProfile","-NonInteractive","-EncodedCommand",base64.b64encode(ps.encode("utf-16le")).decode()],capture_output=True,text=True,timeout=40)
print("P4_GUI_OPEN",r.returncode,r.stdout.strip(),flush=True)
assert r.returncode==0
