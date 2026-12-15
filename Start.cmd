@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -Command "$node=Get-Command node.exe -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Source; if(!$node){$pkg=Get-AppxPackage OpenAI.CodexPrimaryRuntime | Select-Object -First 1; if($pkg){$node=Join-Path $pkg.InstallLocation 'dependencies\node\bin\node.exe'}}; if(!$node){$node=Get-ChildItem 'C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.*\dependencies\node\bin\node.exe' -ErrorAction SilentlyContinue | Select-Object -Last 1 -ExpandProperty FullName}; if(!$node){throw 'Instale o Node.js 22 ou superior'}; if(!$env:GROQ_API_KEY){$s=Read-Host 'Chave da Groq (Enter sem chave = demonstracao sem transcricao)' -AsSecureString; $env:GROQ_API_KEY=[Net.NetworkCredential]::new('', $s).Password}; & $node server.cjs"
pause

