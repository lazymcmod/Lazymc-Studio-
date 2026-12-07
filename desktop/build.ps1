# Builds desktop\build\out\Lazymc Studio Setup.exe from the web app in the repo root.
# With -WebOnly it stops after step 2 (any OS with PowerShell 7): that is the input for the
# macOS and Linux apps in src-tauri, built by .github/workflows/release.yml.
#
#   1. downloads math.js, KaTeX, three.js (npm registry) and the Google Fonts the page uses
#   2. build_app.py makes an offline copy of the page that loads them from vendor\
#   3. builds the app window (LazymcStudio.exe, WebView2) and zips it with the page
#   4. builds the installer with that zip embedded
#
# Needs: Windows 10/11, .NET SDK 8 or later, Python 3, internet for step 1.
# Clone to a short path (e.g. C:\src\Lazymc-Studio): Windows paths over 260 characters break the build.
param([switch]$Clean, [switch]$WebOnly)
$ErrorActionPreference = 'Stop'
$env:DOTNET_CLI_TELEMETRY_OPTOUT = 1; $env:DOTNET_NOLOGO = 1
$here = $PSScriptRoot
$build = Join-Path $here 'build'
if ($Clean) { Remove-Item $build -Recurse -Force -ErrorAction SilentlyContinue }
$dl = Join-Path $build 'dl'
New-Item -ItemType Directory -Force $dl | Out-Null

# --- 1. libraries and fonts --------------------------------------------------
$packages = @{ 'katex-0.16.9' = 'katex'; 'mathjs-12.4.2' = 'mathjs'; 'three-0.128.0' = 'three' }
foreach ($p in $packages.Keys) {
  $dir = Join-Path $dl $p
  if (Test-Path $dir) { continue }
  $tgz = "$dir.tgz"
  Write-Host "downloading $p"
  Invoke-WebRequest "https://registry.npmjs.org/$($packages[$p])/-/$p.tgz" -OutFile $tgz
  New-Item -ItemType Directory $dir | Out-Null
  tar -xzf $tgz -C $dir
  if ($LASTEXITCODE) { throw "could not unpack $p" }
}
$fontsCss = Join-Path $dl 'fonts.css'
if (-not (Test-Path $fontsCss)) {
  Write-Host 'downloading font list'
  # a current browser user agent makes Google Fonts answer with woff2 files
  $ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
  Invoke-WebRequest 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Michroma&display=swap' `
    -UserAgent $ua -OutFile $fontsCss
}

# --- 2. offline copy of the page -------------------------------------------
$env:LZ_DL = $dl; $env:LZ_APP = Join-Path $build 'app'
# Windows has python; macOS and Linux have python3 (on Windows python3 is usually the Store placeholder)
$python = if ($IsWindows -or $env:OS -eq 'Windows_NT') { 'python' } else { 'python3' }
& $python (Join-Path $here 'build_app.py')
if ($LASTEXITCODE) { throw 'build_app.py failed' }
if ($WebOnly) { return }

# --- 3. app window -----------------------------------------------------------
dotnet build (Join-Path $here 'src\App') -c Release -o (Join-Path $build 'bin\app') -v q
if ($LASTEXITCODE) { throw 'app build failed' }

$stage = Join-Path $build 'stage'
Remove-Item $stage -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory $stage | Out-Null
foreach ($f in 'LazymcStudio.exe', 'LazymcStudio.exe.config', 'Microsoft.Web.WebView2.Core.dll', 'Microsoft.Web.WebView2.WinForms.dll', 'WebView2Loader.dll') {
  Copy-Item (Join-Path $build "bin\app\$f") $stage
}
Copy-Item (Join-Path $build 'app') (Join-Path $stage 'app') -Recurse
$zip = Join-Path $build 'payload.zip'
Remove-Item $zip -ErrorAction SilentlyContinue
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::CreateFromDirectory($stage, $zip, 'Optimal', $false)

# --- 4. installer ------------------------------------------------------------
dotnet build (Join-Path $here 'src\Setup') -c Release -o (Join-Path $build 'bin\setup') -v q
if ($LASTEXITCODE) { throw 'setup build failed' }
$out = Join-Path $build 'out'
New-Item -ItemType Directory -Force $out | Out-Null
Copy-Item (Join-Path $build 'bin\setup\Lazymc Studio Setup.exe') $out -Force
Get-Item (Join-Path $out 'Lazymc Studio Setup.exe') | Select-Object FullName, @{ n = 'MB'; e = { [math]::Round($_.Length / 1MB, 1) } }
