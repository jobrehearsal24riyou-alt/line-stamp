param([Parameter(Mandatory)][string]$Tag)
$ErrorActionPreference = 'Stop'
if ($Tag -notmatch '^app-v(?<version>\d+\.\d+\.\d+)$') { throw 'Invalid release tag' }
$version = $Matches.version
# タグ指定のREST APIは下書きを返さないため、認証付き一覧から取得する。
$releasesJson = gh api "repos/$env:GITHUB_REPOSITORY/releases?per_page=100"
if ($LASTEXITCODE -ne 0) { throw 'Cannot read release metadata' }
$release = ($releasesJson | ConvertFrom-Json) | Where-Object { $_.tag_name -eq $Tag } | Select-Object -First 1
if (!$release) { throw "Release not found: $Tag" }
$installer = "prompt_make_projects_${version}_x64-setup.exe"
$msi = "prompt_make_projects_${version}_x64_en-US.msi"
$required = @('latest.json', $installer, "$installer.sig", $installer.Replace('.exe', '.zip'), $msi, "$msi.sig")
foreach ($name in $required) {
  $asset = $release.assets | Where-Object { $_.name -eq $name }
  if (!$asset -or $asset.size -le 0) { throw "Missing or empty release asset: $name" }
}
$verifyDir = Join-Path $env:RUNNER_TEMP "verify-release-$version"
New-Item -ItemType Directory -Force -Path $verifyDir | Out-Null
gh release download $Tag --pattern 'latest.json' --dir $verifyDir --clobber
if ($LASTEXITCODE -ne 0) { throw 'Cannot download updater manifest' }
$manifestPath = Join-Path $verifyDir 'latest.json'
$manifest = Get-Content $manifestPath -Raw | ConvertFrom-Json
if ($manifest.version -ne $version) { throw 'Updater version does not match app version' }
foreach ($platform in @('windows-x86_64', 'windows-x86_64-nsis', 'windows-x86_64-msi')) {
  $entry = $manifest.platforms.$platform
  if (!$entry -or !$entry.signature) { throw "Missing signed updater platform: $platform" }
  $artifact = $release.assets | Where-Object {
    $_.url -eq $entry.url -or $_.browser_download_url -eq $entry.url -or
      ($entry.url.StartsWith("https://github.com/$env:GITHUB_REPOSITORY/releases/download/untagged-") -and
        ([Uri]::UnescapeDataString(([Uri]$entry.url).Segments[-1]) -eq $_.name))
  }
  if (!$artifact -or $artifact.name -notin @($installer, $msi)) { throw "Updater asset does not belong to this release: $platform" }
  gh release download $Tag --pattern "$($artifact.name).sig" --dir $verifyDir --clobber
  if ($LASTEXITCODE -ne 0) { throw 'Cannot download updater signature' }
  $signature = (Get-Content (Join-Path $verifyDir "$($artifact.name).sig") -Raw).Trim()
  if ($entry.signature.Trim() -ne $signature) { throw "Updater signature does not match artifact: $platform" }
  # 下書き中のbrowser_download_urlは一時的なuntagged URLなので採用しない。
  $entry.url = "https://github.com/$env:GITHUB_REPOSITORY/releases/download/$Tag/$([Uri]::EscapeDataString($artifact.name))"
  Write-Output "Verified version and signature: $platform"
}
$manifest | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $manifestPath -Encoding utf8NoBOM
gh release upload $Tag $manifestPath --clobber
if ($LASTEXITCODE -ne 0) { throw 'Cannot upload verified updater manifest' }
gh release edit $Tag --draft=false --latest
if ($LASTEXITCODE -ne 0) { throw 'Cannot publish release' }
Write-Output "Published verified release: $Tag"
