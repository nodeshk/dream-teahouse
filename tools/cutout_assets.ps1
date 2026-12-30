param(
  [switch]$Pilot,
  [string[]]$RelativePaths,
  [string]$Model = 'birefnet-general-lite',
  [switch]$AlphaMatting,
  [string]$BackupDir = 'tools/opaque_backup',
  [string]$QaOut = '',
  [switch]$AllowOpaqueCorners,
  [string]$PythonExe = 'C:\Users\phariswu\AppData\Local\Comfy-Desktop\ComfyUI-Installs\ComfyUI\ComfyUI\.venv\Scripts\python.exe'
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path $PythonExe)) {
  throw "Python venv not found: $PythonExe"
}

$scriptPath = Join-Path $PSScriptRoot 'cutout_assets.py'
if (-not (Test-Path $scriptPath)) {
  throw "Cutout script not found: $scriptPath"
}

$pyArgs = @($scriptPath, '--model', $Model, '--backup-dir', $BackupDir)
if ($Pilot) {
  $pyArgs += '--pilot'
} elseif ($RelativePaths -and $RelativePaths.Count -gt 0) {
  $pyArgs += '--paths'
  $pyArgs += $RelativePaths
} else {
  throw 'Specify -Pilot or -RelativePaths <path1,path2,...>'
}

if ($AlphaMatting) {
  $pyArgs += '--alpha-matting'
}
if ($AllowOpaqueCorners) {
  $pyArgs += '--allow-opaque-corners'
}
if ($QaOut) {
  $pyArgs += @('--qa-out', $QaOut)
}

& $PythonExe @pyArgs
if ($LASTEXITCODE -ne 0) {
  exit $LASTEXITCODE
}
