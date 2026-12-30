param(
  [switch]$Pilot,
  [switch]$Avatars,
  [switch]$Patrons,
  [string[]]$RelativePaths,
  [string]$Model = 'birefnet-general-lite',
  [switch]$AlphaMatting,
  [switch]$SoftAlpha,
  [switch]$KeepMainComponent,
  [switch]$SkipDone,
  [switch]$NoOverwrite,
  [string]$PreviewDir = '',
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
if ($Pilot) { $pyArgs += '--pilot' }
if ($Avatars) { $pyArgs += '--avatars' }
if ($Patrons) { $pyArgs += '--patrons' }
if ($RelativePaths -and $RelativePaths.Count -gt 0) {
  $pyArgs += '--paths'
  $pyArgs += $RelativePaths
}
if (-not $Pilot -and -not $Avatars -and -not $Patrons -and (-not $RelativePaths -or $RelativePaths.Count -eq 0)) {
  throw 'Specify -Pilot, -Avatars, -Patrons, or -RelativePaths <path1,path2,...>'
}

if ($AlphaMatting) { $pyArgs += '--alpha-matting' }
if ($SoftAlpha) { $pyArgs += '--soft-alpha' }
if ($KeepMainComponent) { $pyArgs += '--keep-main-component' }
if ($SkipDone) { $pyArgs += '--skip-done' }
if ($NoOverwrite) { $pyArgs += '--no-overwrite' }
if ($PreviewDir) { $pyArgs += @('--preview-dir', $PreviewDir) }
if ($AllowOpaqueCorners) { $pyArgs += '--allow-opaque-corners' }
if ($QaOut) { $pyArgs += @('--qa-out', $QaOut) }

& $PythonExe @pyArgs
if ($LASTEXITCODE -ne 0) {
  exit $LASTEXITCODE
}
