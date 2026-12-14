param(
  [string]$RenderDir = '.tmp/promo-s1-landscape/render',
  [string]$AudioPath = '.tmp/promo-s1-audio/s1-master.wav',
  [string]$OutVideo = 'site/promo/splat-street-s1-landscape.mp4',
  [string]$SilentOut = '',
  [switch]$Silent
)

$ErrorActionPreference = 'Stop'

$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../../..'))
$renderPath = [IO.Path]::GetFullPath((Join-Path $root $RenderDir))
$promoDir = Join-Path $root 'site/promo'
$outVideoPath = [IO.Path]::GetFullPath((Join-Path $root $OutVideo))
$coverPng = Join-Path $promoDir 'cover-s1-landscape.png'
$posterWebp = Join-Path $promoDir 'poster-s1-landscape.webp'

$firstFrame = Join-Path $renderPath 'frame_0000.png'
$lastFrame = Join-Path $renderPath 'frame_0899.png'
if (-not (Test-Path -LiteralPath $firstFrame) -or -not (Test-Path -LiteralPath $lastFrame)) {
  throw "Missing rendered S1 PNG sequence in $renderPath (expected frame_0000.png..frame_0899.png)"
}

$manifestPath = Join-Path $renderPath 'capture-manifest.json'
if (Test-Path -LiteralPath $manifestPath) {
  $manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
  if ($manifest.frames -ne 900 -or $manifest.sampling.dsf -ne 2 -or $manifest.width -ne 1280) {
    throw 'Expected S1 landscape capture: 900 frames, DSF=2, 1280px output'
  }
}

if (-not (Test-Path -LiteralPath $coverPng)) {
  & node (Join-Path $PSScriptRoot 'render-s1-cover.mjs')
  if ($LASTEXITCODE -ne 0) { throw 'S1 cover rendering failed' }
}

$framesPattern = Join-Path $renderPath 'frame_%04d.png'
$videoFilter = '[0:v]scale=1280:720:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1[cov];[1:v]scale=1280:720:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE,setsar=1[main];[cov][main]concat=n=2:v=1:a=0,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709,setsar=1[vout]'

if (-not [string]::IsNullOrWhiteSpace($SilentOut)) {
  $silentOutPath = [IO.Path]::GetFullPath((Join-Path $root $SilentOut))
  $silentOutDir = Split-Path -Parent $silentOutPath
  if (-not (Test-Path -LiteralPath $silentOutDir)) {
    New-Item -ItemType Directory -Path $silentOutDir -Force | Out-Null
  }

  & ffmpeg -hide_banner -y `
    -framerate 30 -i $coverPng `
    -framerate 30 -start_number 1 -i $framesPattern `
    -frames:v 900 `
    -filter_complex $videoFilter `
    -map '[vout]' -an `
    -c:v libx264 -preset medium -crf 18 -r 30 `
    -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 `
    -movflags +faststart $silentOutPath
  if ($LASTEXITCODE -ne 0) { throw 'S1 silent MP4 encoding failed' }
  Write-Output "Encoded silent S1 video for audio mixing: $silentOutPath"
  exit 0
}

$outVideoDir = Split-Path -Parent $outVideoPath
if (-not (Test-Path -LiteralPath $outVideoDir)) {
  New-Item -ItemType Directory -Path $outVideoDir -Force | Out-Null
}

$videoRaw = Join-Path $renderPath 's1-landscape-raw.mp4'
$coverJpg = Join-Path $renderPath 'cover-s1-landscape.jpg'

if ($Silent) {
  & ffmpeg -hide_banner -y `
    -framerate 30 -i $coverPng `
    -framerate 30 -start_number 1 -i $framesPattern `
    -frames:v 900 `
    -filter_complex $videoFilter `
    -map '[vout]' -an `
    -c:v libx264 -preset medium -crf 18 -r 30 `
    -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 `
    -movflags +faststart $videoRaw
  if ($LASTEXITCODE -ne 0) { throw 'S1 silent preview encoding failed' }
} else {
  $audioFullPath = [IO.Path]::GetFullPath((Join-Path $root $AudioPath))
  if (-not (Test-Path -LiteralPath $audioFullPath)) {
    throw "Missing S1 audio mix: $audioFullPath (pass -Silent for silent preview or -SilentOut for clean mux input)"
  }

  & ffmpeg -hide_banner -y `
    -framerate 30 -i $coverPng `
    -framerate 30 -start_number 1 -i $framesPattern `
    -i $audioFullPath `
    -frames:v 900 `
    -filter_complex $videoFilter `
    -map '[vout]' -map '2:a' `
    -c:v libx264 -preset medium -crf 18 -r 30 `
    -c:a aac -b:a 192k -ar 48000 -ac 2 -shortest `
    -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 `
    -movflags +faststart $videoRaw
  if ($LASTEXITCODE -ne 0) { throw 'S1 master MP4 encoding failed' }
}

& ffmpeg -hide_banner -y -i $coverPng -frames:v 1 -q:v 2 -update 1 $coverJpg
if ($LASTEXITCODE -ne 0) { throw 'S1 cover JPG conversion failed' }

& ffmpeg -hide_banner -y -i $videoRaw -i $coverJpg -map 0 -map 1 -c copy -disposition:v:1 attached_pic -metadata:s:v:1 title='Cover' -movflags +faststart $outVideoPath
if ($LASTEXITCODE -ne 0) { throw 'S1 attached_pic cover embedding failed' }

Remove-Item -Force -ErrorAction SilentlyContinue $videoRaw, $coverJpg

& ffmpeg -hide_banner -y -i $coverPng -c:v libwebp -q:v 88 -update 1 $posterWebp
if ($LASTEXITCODE -ne 0) { throw 'S1 WebP poster generation failed' }

Write-Output "Encoded S1 landscape promo: $outVideoPath (with embedded attached_pic cover + $posterWebp)"
