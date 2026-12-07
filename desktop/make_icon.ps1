# Builds art\lazymc.ico (16-256 px) and art\setup-logo.png from logo.webp with Windows' own image codecs.
# Usage: .\make_icon.ps1 -Logo ..\logo.webp -OutDir art
param([string]$Logo, [string]$OutDir)
Add-Type -AssemblyName PresentationCore, WindowsBase
$ErrorActionPreference = 'Stop'

$fs = [IO.File]::OpenRead($Logo)
$dec = [Windows.Media.Imaging.BitmapDecoder]::Create($fs, 'PreservePixelFormat', 'OnLoad')
$src = $dec.Frames[0]; $fs.Close()
"logo: $($src.PixelWidth)x$($src.PixelHeight)"
$k = $src.PixelWidth / 2000.0

function Save-Png($bmp, $path) {
  $enc = New-Object Windows.Media.Imaging.PngBitmapEncoder
  $enc.Frames.Add([Windows.Media.Imaging.BitmapFrame]::Create($bmp))
  $ms = New-Object IO.MemoryStream; $enc.Save($ms)
  if ($path) { [IO.File]::WriteAllBytes($path, $ms.ToArray()) }
  return ,$ms.ToArray()
}
function Crop-Scale($x, $y, $w, $h, $outW, $outH) {
  $r = New-Object Windows.Int32Rect ([int]($x*$k)), ([int]($y*$k)), ([int]($w*$k)), ([int]($h*$k))
  $c = New-Object Windows.Media.Imaging.CroppedBitmap $src, $r
  $sc = New-Object Windows.Media.ScaleTransform ($outW / $c.PixelWidth), ($outH / $c.PixelHeight)
  $t = New-Object Windows.Media.Imaging.TransformedBitmap $c, $sc
  # draw through a visual so the scaling uses high-quality filtering
  $dv = New-Object Windows.Media.DrawingVisual
  [Windows.Media.RenderOptions]::SetBitmapScalingMode($dv, 'HighQuality')
  $dc = $dv.RenderOpen(); $dc.DrawImage($c, (New-Object Windows.Rect 0, 0, $outW, $outH)); $dc.Close()
  $rt = New-Object Windows.Media.Imaging.RenderTargetBitmap $outW, $outH, 96, 96, ([Windows.Media.PixelFormats]::Pbgra32)
  $rt.Render($dv); return $rt
}

# icon: the 3-D "LMS" emblem, square crop
$sizes = 256, 128, 64, 48, 32, 24, 16
$pngs = foreach ($s in $sizes) { ,(Save-Png (Crop-Scale 470 180 1120 1120 $s $s) $null) }
$ico = New-Object IO.MemoryStream; $bw = New-Object IO.BinaryWriter $ico
$bw.Write([UInt16]0); $bw.Write([UInt16]1); $bw.Write([UInt16]$sizes.Count)
$off = 6 + 16 * $sizes.Count
for ($i = 0; $i -lt $sizes.Count; $i++) {
  $s = $sizes[$i]; $d = $pngs[$i]
  $bw.Write([byte]($s % 256)); $bw.Write([byte]($s % 256)); $bw.Write([byte]0); $bw.Write([byte]0)
  $bw.Write([UInt16]1); $bw.Write([UInt16]32); $bw.Write([UInt32]$d.Length); $bw.Write([UInt32]$off)
  $off += $d.Length
}
foreach ($d in $pngs) { $bw.Write($d) }
[IO.File]::WriteAllBytes((Join-Path $OutDir 'lazymc.ico'), $ico.ToArray())
Save-Png (Crop-Scale 470 180 1120 1120 256 256) (Join-Path $OutDir 'icon-preview.png') | Out-Null

# 1024 px source for the Mac and Linux icon set (src-tauri\icons, made with: npx @tauri-apps/cli icon art\icon-1024.png)
Save-Png (Crop-Scale 470 180 1120 1120 1024 1024) (Join-Path $OutDir 'icon-1024.png') | Out-Null

# installer banner: whole logo, square
Save-Png (Crop-Scale 0 0 2000 2000 360 360) (Join-Path $OutDir 'setup-logo.png') | Out-Null
"ico: $((Get-Item (Join-Path $OutDir 'lazymc.ico')).Length) bytes"

