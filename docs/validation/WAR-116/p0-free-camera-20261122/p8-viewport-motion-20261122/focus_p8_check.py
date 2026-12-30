import subprocess,base64
ps=r"""
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class GUIFocus {
 [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd,int nCmdShow);
 [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd,out uint processId);
}
'@
$p=Get-Process -Id 25804 -ErrorAction Stop
[GUIFocus]::ShowWindow($p.MainWindowHandle,9) | Out-Null
$f=[GUIFocus]::SetForegroundWindow($p.MainWindowHandle)
Start-Sleep -Milliseconds 850
$pidcheck=[uint32]0
[GUIFocus]::GetWindowThreadProcessId([GUIFocus]::GetForegroundWindow(),[ref]$pidcheck) | Out-Null
Write-Output "FOCUS_REQUEST=$f FRONT_PID=$pidcheck TARGET_PID=25804"
"""
r=subprocess.run(["/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe","-NoProfile","-NonInteractive","-EncodedCommand",base64.b64encode(ps.encode("utf-16le")).decode()],capture_output=True,text=True,timeout=35)
print("RC",r.returncode,"OUT",r.stdout[-500:],"ERR",r.stderr[-350:])
