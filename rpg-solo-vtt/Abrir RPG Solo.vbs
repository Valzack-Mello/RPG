' Abre o RPG Solo VTT SEM a janela preta.
' Na primeira vez (ainda sem o Electron instalado) usa o Iniciar.bat para instalar.
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
pasta = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = pasta
exe = pasta & "\node_modules\electron\dist\electron.exe"
If fso.FileExists(exe) Then
  sh.Run """" & exe & """ """ & pasta & """", 0, False
ElseIf WScript.Arguments.Count > 0 Then
  MsgBox "Nao consegui instalar o programa. Rode o Iniciar.bat e veja a mensagem de erro.", 48, "RPG Solo VTT"
Else
  sh.Run """" & pasta & "\Iniciar.bat""", 1, False
End If
