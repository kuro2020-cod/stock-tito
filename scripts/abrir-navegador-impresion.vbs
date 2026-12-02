' Abre Chrome o Edge con impresion directa a la impresora predeterminada.
' Uso: wscript abrir-navegador-impresion.vbs http://localhost:3001
Option Explicit
Dim sh, fso, url, navegador, perfil, cmd

Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

If WScript.Arguments.Count > 0 Then
  url = WScript.Arguments(0)
Else
  url = "http://localhost:3001"
End If

navegador = BuscarNavegador()
If navegador = "" Then
  sh.Run url, 1, False
  WScript.Quit 0
End If

perfil = sh.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\SistemaStock\chrome"
If Not fso.FolderExists(sh.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\SistemaStock") Then
  fso.CreateFolder sh.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\SistemaStock"
End If

cmd = """" & navegador & """ --user-data-dir=""" & perfil & """ --kiosk-printing --no-first-run --disable-session-crashed-bubble --app=""" & url & """"
sh.Run cmd, 1, False
WScript.Quit 0

Function BuscarNavegador()
  Dim candidatos, ruta, i
  candidatos = Array( _
    sh.ExpandEnvironmentStrings("%ProgramFiles%") & "\Google\Chrome\Application\chrome.exe", _
    sh.ExpandEnvironmentStrings("%ProgramFiles(x86)%") & "\Google\Chrome\Application\chrome.exe", _
    sh.ExpandEnvironmentStrings("%LocalAppData%") & "\Google\Chrome\Application\chrome.exe", _
    sh.ExpandEnvironmentStrings("%ProgramFiles%") & "\Microsoft\Edge\Application\msedge.exe", _
    sh.ExpandEnvironmentStrings("%ProgramFiles(x86)%") & "\Microsoft\Edge\Application\msedge.exe" _
  )
  For i = 0 To UBound(candidatos)
    ruta = candidatos(i)
    If ruta <> "" And fso.FileExists(ruta) Then
      BuscarNavegador = ruta
      Exit Function
    End If
  Next
  BuscarNavegador = ""
End Function
