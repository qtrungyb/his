@echo off
title Cai dat / Cap nhat HIS Auto-Fill
setlocal

:: ================= CAU HINH =================
set "REPO=qtrungyb/his"
set "TARGET=C:\HIS-AutoFill"
:: ============================================

set "BAT_FILE=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$p=(Get-Content -LiteralPath $env:BAT_FILE -Raw) -split '(?m)^::PS_START::\r?$', 2; Invoke-Expression $p[1]"
echo.
pause
exit /b

::PS_START::
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

try {
    Write-Host "========================================================" -ForegroundColor Cyan
    Write-Host "  TAI VA CAP NHAT TIEN ICH HIS AUTO-FILL" -ForegroundColor Cyan
    Write-Host "========================================================" -ForegroundColor Cyan
    Write-Host ""

    $repo = $env:REPO.Trim()
    $target = $env:TARGET.Trim()

    $isNew = -not (Test-Path (Join-Path $target 'manifest.json'))
    Write-Host "Dang kiem tra phien ban moi nhat tu GitHub ($repo)..." -ForegroundColor Cyan

    $headers = @{ 'User-Agent' = 'HIS-AutoFill-Updater' }
    $rel = Invoke-RestMethod -Uri "https://api.github.com/repos/$repo/releases/latest" -Headers $headers
    $ver = if ($rel.tag_name) { $rel.tag_name } else { 'latest' }
    $asset = $rel.assets | Where-Object { $_.name -like '*.zip' } | Select-Object -First 1

    if ($asset) {
        $url = $asset.browser_download_url
    } elseif ($rel.zipball_url) {
        $url = $rel.zipball_url
    } else {
        throw "Ban phat hanh $ver khong co goi tai ve."
    }

    $zip = Join-Path $env:TEMP 'his_autofill_latest.zip'
    $ext = Join-Path $env:TEMP 'his_autofill_extract'

    Write-Host "Dang tai phien ban $ver..." -ForegroundColor Cyan
    Invoke-WebRequest -Uri $url -Headers $headers -OutFile $zip -UseBasicParsing

    if (Test-Path $ext) { Remove-Item $ext -Recurse -Force }
    Expand-Archive -Path $zip -DestinationPath $ext -Force

    $mf = Get-ChildItem -Path $ext -Filter 'manifest.json' -Recurse | Select-Object -First 1
    if (-not $mf) {
        throw "Khong tim thay manifest.json trong goi tai ve. Hay kiem tra lai cac tep tren GitHub."
    }

    New-Item -ItemType Directory -Path $target -Force | Out-Null
    Copy-Item -Path (Join-Path $mf.DirectoryName '*') -Destination $target -Recurse -Force
    Remove-Item $zip, $ext -Recurse -Force -ErrorAction SilentlyContinue

    Write-Host ""
    Write-Host "[THANH CONG] Da cap nhat HIS Auto-Fill ($ver) vao: $target" -ForegroundColor Green
    if ($isNew) {
        Write-Host "-> CAI LAN DAU: Bat [Che do danh cho nha phat trien] -> [Tai tien ich da giai nen] -> Chon $target" -ForegroundColor Yellow
    } else {
        Write-Host "-> CAP NHAT: Bam nut xoay [Tai lai / Reload] tren the HIS Auto-Fill trong Chrome." -ForegroundColor Yellow
    }

    Write-Host ""
    Write-Host "Dang mo trang quan ly tien ich..." -ForegroundColor Cyan
    try {
        Start-Process "chrome.exe" "chrome://extensions/"
    } catch {
        try { Start-Process "msedge.exe" "edge://extensions/" } catch {}
    }
} catch {
    Write-Host ""
    Write-Host "[LOI] $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Goi y: Kiem tra lai mang, kho GitHub phai o che do Public va da Publish Release." -ForegroundColor Yellow
}