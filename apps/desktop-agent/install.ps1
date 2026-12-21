$ErrorActionPreference = 'Stop'
$binary = Join-Path $PSScriptRoot 'dist\Tovaro.exe'
if (-not (Test-Path -LiteralPath $binary -PathType Leaf)) {
    throw 'Build the Windows assistant with .\build.ps1 before installing.'
}
$folder = Join-Path $env:LOCALAPPDATA 'Programs\Tovaro'
New-Item -ItemType Directory -Force -Path $folder | Out-Null
$target = Join-Path $folder 'Tovaro.exe'
Copy-Item -LiteralPath $binary -Destination $target
$menu = [Environment]::GetFolderPath('Programs')
$link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $menu 'Tovaro.lnk'))
$link.TargetPath = $target
$link.WorkingDirectory = $folder
$link.Save()
Write-Output 'Installed for this user. Open Tovaro from Start to begin.'
