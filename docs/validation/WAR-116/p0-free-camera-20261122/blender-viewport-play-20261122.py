import subprocess,base64
ps=r"""
$old=Get-Process -Id 11912 -ErrorAction SilentlyContinue
if ($old -and $old.MainWindowTitle -like '(Unsaved)*') { Stop-Process -Id 11912 }
Add-Type -AssemblyName System.Windows.Forms
$s=New-Object -ComObject WScript.Shell
$ok=$s.AppActivate(3864)
Start-Sleep -Milliseconds 900
if ($ok) {
  $s.SendKeys('{NUMPAD0}')
  Start-Sleep -Milliseconds 800
  $s.SendKeys(' ')
}
Write-Output "P5_GUI_FOCUSED=$ok; PLAY_TOGGLE_SENT=$ok; NO_RENDER_REQUESTED"
"""
r=subprocess.run(["/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe","-NoProfile","-NonInteractive","-EncodedCommand",base64.b64encode(ps.encode("utf-16le")).decode()],capture_output=True,text=True,timeout=35)
print("RC",r.returncode,"RESULT",r.stdout[-700:],"ERR",r.stderr[-250:])
