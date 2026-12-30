import subprocess,base64
s="Get-Process blender -ErrorAction SilentlyContinue | Select-Object Id,MainWindowTitle,StartTime | ConvertTo-Json -Compress"
r=subprocess.run(["/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe","-NoProfile","-NonInteractive","-EncodedCommand",base64.b64encode(s.encode("utf-16le")).decode()],capture_output=True,text=True,timeout=20)
print("RC",r.returncode,"STDOUT",r.stdout[:1200],"STDERR",r.stderr[:1200])
