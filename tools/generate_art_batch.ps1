param(
  [ValidateSet('both','local','remote')]
  [string]$Server = 'remote',
  [int]$Block = 0,
  [int]$Limit = 0,
  [switch]$DryRun,
  [switch]$SkipLocalRembg,
  [bool]$ApprovedOnly = $true,
  [string]$LocalUrl = 'http://127.0.0.1:8188',
  [string]$RemoteUrl = 'http://172.18.30.155:8188'
)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$queuePath = Join-Path $PSScriptRoot 'art_queue.json'
$logPath = Join-Path $PSScriptRoot 'art_run_log.md'

if (-not (Test-Path $queuePath)) {
  throw "Queue file not found: $queuePath (run tools\build_art_queue.ps1 first)"
}

$queue = Get-Content -Path $queuePath -Raw -Encoding UTF8 | ConvertFrom-Json

function Save-QueueState {
  $json = $queue | ConvertTo-Json -Depth 6
  [System.IO.File]::WriteAllText($queuePath, $json, [System.Text.UTF8Encoding]::new($false))
}

function Test-ComfyOnline([string]$BaseUrl) {
  try {
    $null = Invoke-RestMethod -Uri ("{0}/system_stats" -f $BaseUrl.TrimEnd('/')) -TimeoutSec 10
    return $true
  } catch {
    return $false
  }
}

function Test-GgufAvailable([string]$BaseUrl) {
  try {
    $info = Invoke-RestMethod -Uri ("{0}/object_info/UnetLoaderGGUF" -f $BaseUrl.TrimEnd('/')) -TimeoutSec 6
    return ($null -ne $info -and ($info.PSObject.Properties.Name -contains 'UnetLoaderGGUF'))
  } catch {
    return $false
  }
}

function Test-RembgAvailable([string]$BaseUrl) {
  try {
    $info = Invoke-RestMethod -Uri ("{0}/object_info/Image%20Rembg%20(Remove%20Background)" -f $BaseUrl.TrimEnd('/')) -TimeoutSec 6
    return ($null -ne $info -and ($info.PSObject.Properties.Name -contains 'Image Rembg (Remove Background)'))
  } catch {
    return $false
  }
}

function Invoke-LocalRembgCutout([string]$LocalBaseUrl, [string]$ImagePath, [string]$TaskId) {
  $url = $LocalBaseUrl.TrimEnd('/')
  Add-Type -AssemblyName System.Net.Http
  $client = New-Object System.Net.Http.HttpClient
  $client.Timeout = [TimeSpan]::FromSeconds(60)
  try {
    $mp = New-Object System.Net.Http.MultipartFormDataContent
    $fileBytes = [System.IO.File]::ReadAllBytes($ImagePath)
    $byteContent = New-Object System.Net.Http.ByteArrayContent -ArgumentList (, $fileBytes)
    $byteContent.Headers.ContentType = [System.Net.Http.Headers.MediaTypeHeaderValue]::Parse('image/png')
    $uploadName = ("dt_rembg_{0}.png" -f $TaskId)
    $mp.Add($byteContent, 'image', $uploadName)
    $mp.Add((New-Object System.Net.Http.StringContent('true')), 'overwrite')
    $uploadResp = $client.PostAsync("$url/upload/image", $mp).GetAwaiter().GetResult()
    $uploadResp.EnsureSuccessStatusCode() | Out-Null
    $uploadJson = $uploadResp.Content.ReadAsStringAsync().GetAwaiter().GetResult() | ConvertFrom-Json
    $imgName = if ($uploadJson.subfolder) { "$($uploadJson.subfolder)/$($uploadJson.name)" } else { [string]$uploadJson.name }

    $wf = [ordered]@{
      '1' = [ordered]@{
        class_type = 'LoadImage'
        inputs = [ordered]@{
          image = $imgName
        }
      }
      '2' = [ordered]@{
        class_type = 'Image Rembg (Remove Background)'
        inputs = [ordered]@{
          images = @('1', 0)
          transparency = $true
          model = 'isnet-general-use'
          post_processing = $false
          only_mask = $false
          alpha_matting = $false
          alpha_matting_foreground_threshold = 240
          alpha_matting_background_threshold = 10
          alpha_matting_erode_size = 10
          background_color = 'none'
        }
      }
      '3' = [ordered]@{
        class_type = 'SaveImage'
        inputs = [ordered]@{
          images = @('2', 0)
          filename_prefix = ("dream_teahouse_rembg/{0}" -f $TaskId)
        }
      }
    }

    $body = (@{ prompt = $wf } | ConvertTo-Json -Depth 12)
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($body)
    $resp = Invoke-RestMethod -Uri "$url/prompt" -Method Post -ContentType 'application/json; charset=utf-8' -Body $bytes -TimeoutSec 30
    $promptId = $resp.prompt_id
    if (-not $promptId) { throw "Local RemBG returned no prompt_id for $TaskId" }

    $deadline = (Get-Date).AddSeconds(90)
    $savedImg = $null
    while ((Get-Date) -lt $deadline) {
      Start-Sleep -Seconds 2
      $hist = Invoke-RestMethod -Uri "$url/history/$promptId" -TimeoutSec 10
      if ($hist.PSObject.Properties.Name -contains $promptId) {
        $entry = $hist.$promptId
        if ($entry.status -and $entry.status.status_str -eq 'error') {
          throw "Local RemBG error for $TaskId ($promptId)"
        }
        if ($entry.outputs -and ($entry.outputs.PSObject.Properties.Name -contains '3')) {
          $imgs = $entry.outputs.'3'.images
          if ($imgs -and $imgs.Count -gt 0) {
            $savedImg = $imgs[0]
            break
          }
        }
      }
    }
    if (-not $savedImg) { throw "Timed out waiting for local RemBG on $TaskId" }

    $fn = [System.Uri]::EscapeDataString([string]$savedImg.filename)
    $sf = [System.Uri]::EscapeDataString([string]$savedImg.subfolder)
    $tp = [System.Uri]::EscapeDataString([string]$savedImg.type)
    $viewUrl = "$url/view?filename=$fn&subfolder=$sf&type=$tp"
    $tmpPath = "$ImagePath.rembg.tmp"
    Invoke-WebRequest -Uri $viewUrl -OutFile $tmpPath -TimeoutSec 60 | Out-Null
    Move-Item -Path $tmpPath -Destination $ImagePath -Force
    return $true
  } finally {
    $client.Dispose()
  }
}

function Build-ZImageWorkflow($task, [bool]$HasRembg) {
  $wf = [ordered]@{
    '1' = [ordered]@{
      class_type = 'UNETLoader'
      inputs = [ordered]@{
        unet_name = 'z_image_turbo_bf16.safetensors'
        weight_dtype = 'default'
      }
    }
    '2' = [ordered]@{
      class_type = 'ModelSamplingAuraFlow'
      inputs = [ordered]@{
        model = @('1', 0)
        shift = 3.0
      }
    }
    '3' = [ordered]@{
      class_type = 'CLIPLoader'
      inputs = [ordered]@{
        clip_name = 'qwen_3_4b.safetensors'
        type = 'lumina2'
      }
    }
    '4' = [ordered]@{
      class_type = 'VAELoader'
      inputs = [ordered]@{
        vae_name = 'ae.safetensors'
      }
    }
    '5' = [ordered]@{
      class_type = 'CLIPTextEncode'
      inputs = [ordered]@{
        clip = @('3', 0)
        text = [string]$task.prompt
      }
    }
    '6' = [ordered]@{
      class_type = 'ConditioningZeroOut'
      inputs = [ordered]@{
        conditioning = @('5', 0)
      }
    }
    '7' = [ordered]@{
      class_type = 'EmptySD3LatentImage'
      inputs = [ordered]@{
        width = [int]$task.width
        height = [int]$task.height
        batch_size = 1
      }
    }
    '8' = [ordered]@{
      class_type = 'KSampler'
      inputs = [ordered]@{
        model = @('2', 0)
        positive = @('5', 0)
        negative = @('6', 0)
        latent_image = @('7', 0)
        seed = [int]$task.seed
        steps = 9
        cfg = 1.0
        sampler_name = 'euler'
        scheduler = 'simple'
        denoise = 1.0
      }
    }
    '9' = [ordered]@{
      class_type = 'VAEDecode'
      inputs = [ordered]@{
        samples = @('8', 0)
        vae = @('4', 0)
      }
    }
  }

  $saveInput = @('9', 0)
  if ([bool]$task.transparent -and $HasRembg) {
    $wf['10'] = [ordered]@{
      class_type = 'Image Rembg (Remove Background)'
      inputs = [ordered]@{
        images = @('9', 0)
        transparency = $true
        model = 'isnet-general-use'
        post_processing = $false
        only_mask = $false
        alpha_matting = $false
        alpha_matting_foreground_threshold = 240
        alpha_matting_background_threshold = 10
        alpha_matting_erode_size = 10
        background_color = 'none'
      }
    }
    $saveInput = @('10', 0)
  }

  $wf['11'] = [ordered]@{
    class_type = 'SaveImage'
    inputs = [ordered]@{
      images = $saveInput
      filename_prefix = ("dream_teahouse/{0}" -f $task.id)
    }
  }
  return $wf
}

function Invoke-ComfyTask([string]$BaseUrl, $task, [bool]$HasRembg) {
  $url = $BaseUrl.TrimEnd('/')
  $workflow = Build-ZImageWorkflow $task $HasRembg
  $body = (@{ prompt = $workflow } | ConvertTo-Json -Depth 12)
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($body)

  $resp = Invoke-RestMethod -Uri "$url/prompt" -Method Post -ContentType 'application/json; charset=utf-8' -Body $bytes -TimeoutSec 30
  $promptId = $resp.prompt_id
  if (-not $promptId) {
    throw "No prompt_id returned for $($task.id)"
  }

  $deadline = (Get-Date).AddSeconds(300)
  $savedImg = $null
  while ((Get-Date) -lt $deadline) {
    Start-Sleep -Seconds 2
    $hist = Invoke-RestMethod -Uri "$url/history/$promptId" -TimeoutSec 15
    if ($hist.PSObject.Properties.Name -contains $promptId) {
      $entry = $hist.$promptId
      if ($entry.status -and $entry.status.status_str -eq 'error') {
        throw "ComfyUI reported execution error for prompt $promptId"
      }
      if ($entry.outputs -and ($entry.outputs.PSObject.Properties.Name -contains '11')) {
        $imgs = $entry.outputs.'11'.images
        if ($imgs -and $imgs.Count -gt 0) {
          $savedImg = $imgs[0]
          break
        }
      }
    }
  }

  if (-not $savedImg) {
    throw "Timed out waiting for ComfyUI output on $($task.id) ($promptId)"
  }

  $fn = [System.Uri]::EscapeDataString([string]$savedImg.filename)
  $sf = [System.Uri]::EscapeDataString([string]$savedImg.subfolder)
  $tp = [System.Uri]::EscapeDataString([string]$savedImg.type)
  $viewUrl = "$url/view?filename=$fn&subfolder=$sf&type=$tp"

  $destPath = Join-Path $root ($task.outputPath -replace '/', '\')
  $destDir = Split-Path -Parent $destPath
  if (-not (Test-Path $destDir)) {
    New-Item -ItemType Directory -Force -Path $destDir | Out-Null
  }
  Invoke-WebRequest -Uri $viewUrl -OutFile $destPath -TimeoutSec 60 | Out-Null
  return $destPath
}

$runTargets = @()
if ($Server -eq 'both' -or $Server -eq 'local') {
  $runTargets += [pscustomobject]@{ key = 'local'; url = $LocalUrl; label = '127.0.0.1:8188 (light)' }
}
if ($Server -eq 'both' -or $Server -eq 'remote') {
  $runTargets += [pscustomobject]@{ key = 'remote'; url = $RemoteUrl; label = '172.18.30.155:8188 (heavy)' }
}

$timestamp = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
$summaryLines = @()
$summaryLines += "## Run $timestamp $(if ($DryRun) { '(DRY RUN)' } else { '' })"

foreach ($target in $runTargets) {
  $online = Test-ComfyOnline $target.url
  Write-Output ("[{0}] Online: {1}" -f $target.label, $online)
  if (-not $online) {
    $note = if ($target.key -eq 'remote') {
      "OFFLINE — deferred cleanly (172.18.30.155:8188 not yet ready)."
    } else {
      "OFFLINE — local server unreachable."
    }
    Write-Output ("  -> {0}" -f $note)
    $summaryLines += ("- **{0}**: {1}" -f $target.label, $note)
    continue
  }

  if ($ApprovedOnly) {
    $pending = @($queue.tasks | Where-Object { $_.server -eq $target.key -and $_.status -eq 'pending' -and [bool]$_.approved -eq $true })
  } else {
    $pending = @($queue.tasks | Where-Object { $_.server -eq $target.key -and $_.status -eq 'pending' })
  }
  if ($Block -gt 0) {
    $selectedBlock = $Block
  } elseif ($pending.Count -gt 0) {
    $selectedBlock = ($pending | Measure-Object -Property block -Minimum).Minimum
  } else {
    Write-Output ("  -> All tasks completed for {0}!" -f $target.label)
    $summaryLines += ("- **{0}**: ONLINE — queue complete (0 pending)." -f $target.label)
    continue
  }

  $batch = @($pending | Where-Object { $_.block -eq $selectedBlock })
  if ($Limit -gt 0 -and $batch.Count -gt $Limit) {
    $batch = @($batch | Select-Object -First $Limit)
  }

  if ($batch.Count -eq 0) {
    Write-Output ("  -> No pending tasks in Block {0} for {1}." -f $selectedBlock, $target.label)
    $summaryLines += ("- **{0}**: ONLINE — 0 pending in Block {1}." -f $target.label, $selectedBlock)
    continue
  }

  Write-Output ("  -> Selected Block {0}: {1} task(s)" -f $selectedBlock, $batch.Count)
  if ($DryRun) {
    foreach ($t in $batch | Select-Object -First 5) {
      Write-Output ("     [DRY] {0} | {1}x{2} | {3} -> {4}" -f $t.id, $t.width, $t.height, $t.pipeline, $t.outputPath)
    }
    if ($batch.Count -gt 5) {
      Write-Output ("     [DRY] ... and {0} more in Block {1}" -f ($batch.Count - 5), $selectedBlock)
    }
    $summaryLines += ("- **{0}**: ONLINE (DRY RUN) — would run Block {1} ({2} tasks)." -f $target.label, $selectedBlock, $batch.Count)
    continue
  }

  $ggufChecked = $false
  $ggufOk = $false
  $rembgOk = Test-RembgAvailable $target.url
  $localRembgChecked = $false
  $localRembgOk = $false
  Write-Output ("  -> RemBG node available: {0}" -f $rembgOk)
  $doneCount = 0
  $skipCount = 0
  $errCount = 0
  $completedIds = @()

  foreach ($task in $batch) {
    if ($task.pipeline -eq 'sprite_generator') {
      if (-not $ggufChecked) {
        $ggufOk = Test-GgufAvailable $target.url
        $ggufChecked = $true
      }
      if (-not $ggufOk) {
        $task.note = 'Waiting for ComfyUI-GGUF on 172.18.30.155:8188'
        $skipCount++
        Write-Output ("  [SKIP] {0}: Waiting for ComfyUI-GGUF" -f $task.id)
        continue
      }
      $task.note = 'Sprite-generator workflow execution pending manual template hookup'
      $skipCount++
      Write-Output ("  [SKIP] {0}: Sprite-generator workflow requires Qwen-Image-Edit template" -f $task.id)
      continue
    }

    try {
      $useAlpha = ([bool]$task.transparent -and $rembgOk)
      Write-Output ("  [RUN] {0} ({1}x{2}, remoteAlpha={3})..." -f $task.id, $task.width, $task.height, $useAlpha)
      $savedFile = Invoke-ComfyTask $target.url $task $rembgOk
      $cutoutNote = ''
      if ([bool]$task.transparent -and -not $rembgOk -and -not $SkipLocalRembg -and $target.key -eq 'remote') {
        if (-not $localRembgChecked) {
          $localRembgOk = (Test-ComfyOnline $LocalUrl) -and (Test-RembgAvailable $LocalUrl)
          $localRembgChecked = $true
          Write-Output ("  -> Local RemBG post-process available ({0}): {1}" -f $LocalUrl, $localRembgOk)
        }
        if ($localRembgOk) {
          try {
            Write-Output ("  [CUTOUT] {0} via local RemBG..." -f $task.id)
            $null = Invoke-LocalRembgCutout $LocalUrl $savedFile $task.id
            $cutoutNote = 'Cutout via local RemBG'
            Write-Output ("  [OK]  {0} transparent cutout applied" -f $task.id)
          } catch {
            $localRembgOk = $false
            $cutoutNote = 'Saved opaque (local RemBG failed; skipped for rest of run)'
            Write-Warning ("  [WARN] {0} local RemBG failed, keeping opaque image and disabling local RemBG for this run: {1}" -f $task.id, $_.Exception.Message)
          }
        } else {
          $cutoutNote = 'Saved opaque (no RemBG available)'
        }
      } elseif ([bool]$task.transparent -and -not $rembgOk) {
        $cutoutNote = 'Saved opaque (server lacks Image Rembg node)'
      }
      $task.status = 'done'
      $task.generatedAt = (Get-Date).ToString('o')
      $task.serverUsed = $target.url
      $task.note = $cutoutNote
      $doneCount++
      $completedIds += $task.id
      Save-QueueState
      Write-Output ("  [OK]  {0} -> {1}" -f $task.id, $savedFile)
    } catch {
      $errCount++
      $task.note = $_.Exception.Message
      Save-QueueState
      Write-Warning ("  [ERR] {0}: {1}" -f $task.id, $_.Exception.Message)
    }
  }

  $completedList = ''
  if ($completedIds.Count -gt 0) {
    $completedList = ' (`' + ($completedIds -join ', ') + '`)'
  }
  $summaryLines += ("- **{0}**: Block {1} - completed {2}, skipped {3}, errors {4}{5}" -f `
    $target.label, $selectedBlock, $doneCount, $skipCount, $errCount, $completedList)
}

$approvedAll = @($queue.tasks | Where-Object { [bool]$_.approved -eq $true })
$approvedDone = @($approvedAll | Where-Object { $_.status -eq 'done' }).Count
$approvedRem = @($approvedAll | Where-Object { $_.status -eq 'pending' }).Count
$heldCount = @($queue.tasks | Where-Object { [bool]$_.approved -ne $true }).Count
$doneAll = @($queue.tasks | Where-Object { $_.status -eq 'done' }).Count
$summaryLines += ('- **Approved Remaining**: `{0}` / `{1}` (Completed `{2}` / `{1}`)' -f $approvedRem, $approvedAll.Count, $approvedDone)
$summaryLines += ('- **Held (Unapproved)**: `{0}` | **Completed Total (incl. prior tests)**: `{1}` / `{2}`' -f $heldCount, $doneAll, $queue.tasks.Count)
$summaryLines += ''

if (-not $DryRun) {
  $existingLog = if (Test-Path $logPath) { Get-Content -Path $logPath -Raw -Encoding UTF8 } else { "# Dream Teahouse Artwork Batch Log`r`n`r`n" }
  $newLog = $existingLog + ($summaryLines -join "`r`n") + "`r`n"
  [System.IO.File]::WriteAllText($logPath, $newLog, [System.Text.UTF8Encoding]::new($false))
}

Write-Output ""
Write-Output ("=== SUMMARY ===")
$summaryLines | ForEach-Object { Write-Output $_ }
