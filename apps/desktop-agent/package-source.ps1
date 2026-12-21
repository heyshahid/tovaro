$ErrorActionPreference = 'Stop'
$public = Join-Path $PSScriptRoot '..\web\public'
$root = Join-Path $PSScriptRoot '..\..'
$files = @('agent.py','actions.py','voice.py','test_agent.py','README.md','requirements.txt','build.ps1','install.ps1') | ForEach-Object { Join-Path $PSScriptRoot $_ }
$files += Join-Path $root 'LICENSE'
Compress-Archive -LiteralPath $files -DestinationPath (Join-Path $public 'Tovaro-Windows-source.zip') -Force
Copy-Item -LiteralPath (Join-Path $root 'LICENSE') -Destination (Join-Path $public 'license.txt')
Copy-Item -LiteralPath (Join-Path $root '.env.example') -Destination (Join-Path $public 'environment-reference.txt')
