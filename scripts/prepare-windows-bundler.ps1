param(
  [string]$ToolsDirectory = (Join-Path $env:LOCALAPPDATA 'tauri')
)
$ErrorActionPreference = 'Stop'

# Tauri CLI 2.11.2 の公式ソースと同じURL・ハッシュで検証する。
# https://github.com/tauri-apps/tauri/tree/tauri-cli-v2.11.2/crates/tauri-bundler/src/bundle/windows
$cliPackage = Get-Content (Join-Path $PSScriptRoot '../node_modules/@tauri-apps/cli/package.json') -Raw | ConvertFrom-Json
if ($cliPackage.version -ne '2.11.2') { throw 'Tauri CLI changed; review the bundler tool versions and hashes.' }
$stage = Join-Path ([IO.Path]::GetTempPath()) "line-stamp-bundler-$([guid]::NewGuid())"
New-Item -ItemType Directory -Path $stage | Out-Null

function Get-VerifiedTool($Url, $Name, $Algorithm, $Hash) {
  $target = Join-Path $stage $Name
  for ($attempt = 1; $attempt -le 3; $attempt++) {
    try {
      Invoke-WebRequest -Uri $Url -OutFile $target -MaximumRetryCount 3 -RetryIntervalSec 2
      $actualHash = (Get-FileHash -LiteralPath $target -Algorithm $Algorithm).Hash
      if ($actualHash -ne $Hash) { throw "Hash mismatch: $Name" }
      Write-Output "Verified $Name"
      return
    } catch {
      if ($attempt -eq 3) { throw }
      Start-Sleep -Seconds 2
    }
  }
}

Get-VerifiedTool 'https://github.com/tauri-apps/binary-releases/releases/download/nsis-3.11/nsis-3.11.zip' 'nsis.zip' 'SHA1' 'EF7FF767E5CBD9EDD22ADD3A32C9B8F4500BB10D'
Get-VerifiedTool 'https://github.com/tauri-apps/nsis-tauri-utils/releases/download/nsis_tauri_utils-v0.5.3/nsis_tauri_utils.dll' 'nsis_tauri_utils.dll' 'SHA1' '75197FEE3C6A814FE035788D1C34EAD39349B860'
Get-VerifiedTool 'https://github.com/wixtoolset/wix3/releases/download/wix3141rtm/wix314-binaries.zip' 'wix.zip' 'SHA256' '6ac824e1642d6f7277d0ed7ea09411a508f6116ba6fae0aa5f2c7daa2ff43d31'

Expand-Archive -LiteralPath (Join-Path $stage 'nsis.zip') -DestinationPath $stage
$nsis = Join-Path $ToolsDirectory 'NSIS'
$plugin = Join-Path $nsis 'Plugins/x86-unicode/additional'
New-Item -ItemType Directory -Force -Path $nsis, $plugin | Out-Null
Copy-Item -Path (Join-Path $stage 'nsis-3.11/*') -Destination $nsis -Recurse -Force
Copy-Item -LiteralPath (Join-Path $stage 'nsis_tauri_utils.dll') -Destination (Join-Path $plugin 'nsis_tauri_utils.dll') -Force
$wix = Join-Path $ToolsDirectory 'WixTools314'
Expand-Archive -LiteralPath (Join-Path $stage 'wix.zip') -DestinationPath $wix -Force
foreach ($tool in @((Join-Path $nsis 'makensis.exe'), (Join-Path $nsis 'Bin/makensis.exe'), (Join-Path $wix 'candle.exe'), (Join-Path $wix 'light.exe'))) {
  if (!(Test-Path -LiteralPath $tool -PathType Leaf)) { throw "Missing verified tool: $tool" }
}
Write-Output 'Verified Windows installer tools are ready.'
