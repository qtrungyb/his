@echo off
chcp 65001 >nul
setlocal
title Cap nhat tien ich HIS Auto-Fill

set "BAT_FILE=%~f0"
set "WORK_DIR=%~dp0"

powershell -NoProfile -ExecutionPolicy Bypass -Command "$c = [System.IO.File]::ReadAllText($env:BAT_FILE, [System.Text.Encoding]::UTF8); $m = '#===PS' + '_START==='; $i = $c.IndexOf($m); & ([scriptblock]::Create($c.Substring($i + $m.Length)))"

echo.
pause
exit /b

#===PS_START===
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$Repo    = 'qtrungyb/his'
$WorkDir = [System.IO.Path]::GetFullPath($env:WORK_DIR).TrimEnd('\')
$BatPath = [System.IO.Path]::GetFullPath($env:BAT_FILE)
$TmpDir  = Join-Path $WorkDir '_tmp_his_update'
$ZipPath = Join-Path $TmpDir 'release.zip'
$ExtDir  = Join-Path $TmpDir 'extracted'

Write-Host '========================================================' -ForegroundColor Cyan
Write-Host '   TAI VA CAP NHAT TIEN ICH HIS AUTO-FILL' -ForegroundColor Cyan
Write-Host '========================================================' -ForegroundColor Cyan
Write-Host "Thu muc cai dat: $WorkDir`n" -ForegroundColor DarkGray

try {
    Write-Host "Dang kiem tra phien ban moi nhat tu GitHub ($Repo)..." -ForegroundColor Yellow
    $headers = @{
        'User-Agent' = 'HIS-AutoFill-Updater'
        'Accept'     = 'application/vnd.github+json'
    }
    $rel = Invoke-RestMethod -Uri "https://api.github.com/repos/$Repo/releases/latest" -Headers $headers

    $verTag = if ($rel.tag_name) { $rel.tag_name } else { $rel.name }
    $zipAsset = $null
    if ($rel.assets) {
        $zipAsset = $rel.assets | Where-Object { $_.name -match '\.zip$' } | Select-Object -First 1
    }
    $downloadUrl = if ($zipAsset) { $zipAsset.browser_download_url } else { $rel.zipball_url }
    if (-not $downloadUrl) {
        throw 'Khong tim thay lien ket tep .zip trong ban Release nay.'
    }

    if (Test-Path -LiteralPath $TmpDir) {
        Remove-Item -LiteralPath $TmpDir -Recurse -Force
    }
    [void][System.IO.Directory]::CreateDirectory($ExtDir)

    Write-Host "Dang tai phien ban $verTag..." -ForegroundColor Cyan
    $wc = New-Object System.Net.WebClient
    $wc.Headers.Add('User-Agent', 'HIS-AutoFill-Updater')
    try {
        $wc.DownloadFile($downloadUrl, $ZipPath)
    } finally {
        $wc.Dispose()
    }

    Write-Host 'Dang giai nen va cap nhat tep...' -ForegroundColor Cyan
    [System.IO.Compression.ZipFile]::ExtractToDirectory($ZipPath, $ExtDir)

    $manifestFile = Get-ChildItem -LiteralPath $ExtDir -Filter 'manifest.json' -Recurse -File |
        Sort-Object { $_.FullName.Length } |
        Select-Object -First 1
    if (-not $manifestFile) {
        throw 'Khong tim thay manifest.json trong goi tai ve.'
    }
    $sourceRoot = $manifestFile.DirectoryName

    $copied = 0
    $files = [System.IO.Directory]::GetFiles($sourceRoot, '*', [System.IO.SearchOption]::AllDirectories)
    foreach ($src in $files) {
        $relPath = $src.Substring($sourceRoot.Length + 1)
        $dst = Join-Path $WorkDir $relPath
        if ($dst -ieq $BatPath) { continue }

        $dstDir = [System.IO.Path]::GetDirectoryName($dst)
        if (-not [System.IO.Directory]::Exists($dstDir)) {
            [void][System.IO.Directory]::CreateDirectory($dstDir)
        }
        [System.IO.File]::Copy($src, $dst, $true)
        $copied++
    }

    Write-Host "`n[OK] Da cap nhat thanh cong phien ban $verTag ($copied tep)." -ForegroundColor Green
    Write-Host 'Hay mo edge://extensions va bam Tai lai (Reload) tien ich HIS Auto-Fill.' -ForegroundColor White
}
catch {
    Write-Host "`n[LOI] $($_.Exception.Message)" -ForegroundColor Red
    Write-Host 'Goi y: Kiem tra ket noi mang, quyen ghi thu muc hien tai va kho GitHub Public.' -ForegroundColor Yellow
    exit 1
}
finally {
    if (Test-Path -LiteralPath $TmpDir) {
        Remove-Item -LiteralPath $TmpDir -Recurse -Force -ErrorAction SilentlyContinue
    }
}