$Installer = $args -contains '-Installer'
$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $projectRoot

function New-OfflineWindowsPackage {
  $electronDist = Join-Path $projectRoot 'node_modules\electron\dist'
  if (-not (Test-Path (Join-Path $electronDist 'electron.exe'))) {
    throw 'Local Electron runtime was not found. Run npm install first.'
  }

  $releaseRoot = Join-Path $projectRoot 'release'
  $appOut = Join-Path $releaseRoot 'Desktop Pet-win32-x64'
  $appDir = Join-Path $appOut 'resources\app'

  if (Test-Path $appOut) {
    Get-Process -ErrorAction SilentlyContinue |
      Where-Object { $_.Path -and $_.Path.StartsWith($appOut, [System.StringComparison]::OrdinalIgnoreCase) } |
      Stop-Process -Force
    Remove-Item -LiteralPath $appOut -Recurse -Force
  }

  New-Item -ItemType Directory -Path $appOut | Out-Null
  Copy-Item -Path (Join-Path $electronDist '*') -Destination $appOut -Recurse -Force
  Rename-Item -LiteralPath (Join-Path $appOut 'electron.exe') -NewName 'Desktop Pet.exe'

  New-Item -ItemType Directory -Path $appDir -Force | Out-Null
  Copy-Item -Path (Join-Path $projectRoot 'src') -Destination $appDir -Recurse -Force
  Copy-Item -Path (Join-Path $projectRoot 'assets') -Destination $appDir -Recurse -Force
  Copy-Item -Path (Join-Path $projectRoot 'generated-sprites') -Destination $appDir -Recurse -Force
  Copy-Item -Path (Join-Path $projectRoot 'package.json') -Destination $appDir -Force

  $rootImages = Get-ChildItem -LiteralPath $projectRoot -Filter '*.png' -File
  if (-not $rootImages) {
    throw 'No root png image assets were found.'
  }

  foreach ($image in $rootImages) {
    Copy-Item -LiteralPath $image.FullName -Destination $appDir -Force
  }
}

Write-Host '== Desktop Pet EXE package ==' -ForegroundColor Cyan
Write-Host "Project: $projectRoot"

if (-not (Test-Path (Join-Path $projectRoot 'node_modules'))) {
  Write-Host 'Installing dependencies...'
  npm install
}

Write-Host 'Running tests...'
npm test

if ($Installer) {
  Write-Host 'Building Windows installer exe...'
  $distSucceeded = $false

  try {
    npm run dist
    $distSucceeded = $true
  } catch {
    Write-Host ''
    Write-Warning 'Installer build failed. This usually happens when electron-builder cannot download NSIS components.'
    Write-Host 'Falling back to electron-packager unpacked Windows exe...'
    try {
      npm run package:win
    } catch {
      Write-Host ''
      Write-Warning 'electron-packager also failed. Creating an offline package from the local Electron runtime...'
      New-OfflineWindowsPackage
    }
  }
} else {
  Write-Host 'Creating offline Windows exe from the local Electron runtime...'
  New-OfflineWindowsPackage
}

$searchRoots = @(
  (Join-Path $projectRoot 'dist'),
  (Join-Path $projectRoot 'release')
) | Where-Object { Test-Path $_ }

$exe = Get-ChildItem -Path $searchRoots -Filter '*.exe' -File -Recurse |
  Where-Object { $_.Name -notmatch 'uninstall' } |
  Sort-Object @{ Expression = { if ($distSucceeded -and $_.DirectoryName -eq (Join-Path $projectRoot 'dist')) { 0 } else { 1 } } }, LastWriteTime -Descending |
  Select-Object -First 1

if (-not $exe) {
  throw 'Build finished, but no exe file was found in dist or release.'
}

Write-Host ''
Write-Host 'Build complete:' -ForegroundColor Green
Write-Host $exe.FullName
explorer.exe /select,"$($exe.FullName)"
