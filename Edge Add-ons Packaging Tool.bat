@echo off
chcp 65001 >nul
setlocal
title Dong goi HIS Auto-Fill cho Microsoft Edge Add-ons

set "BAT_FILE=%~f0"
set "WORK_DIR=%~dp0"

powershell -NoProfile -ExecutionPolicy Bypass -Command "$c = [System.IO.File]::ReadAllText($env:BAT_FILE, [System.Text.Encoding]::UTF8); $m = '#===PS' + '_START==='; $i = $c.IndexOf($m); & ([scriptblock]::Create($c.Substring($i + $m.Length)))"

echo.
pause
exit /b

#===PS_START===
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::InputEncoding  = [System.Text.Encoding]::UTF8

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$RootDir = $env:WORK_DIR.TrimEnd('\')
$ManifestPath = Join-Path $RootDir 'manifest.json'

Write-Host '========================================================' -ForegroundColor Cyan
Write-Host '   DONG GOI TIEN ICH CHO MICROSOFT EDGE ADD-ONS' -ForegroundColor Cyan
Write-Host '========================================================' -ForegroundColor Cyan
Write-Host "Thu muc nguon: $RootDir`n" -ForegroundColor DarkGray

# 1. KIEM TRA MANIFEST.JSON
if (-not (Test-Path -LiteralPath $ManifestPath)) {
    Write-Host '[LOI] Khong tim thay manifest.json trong thu muc hien tai!' -ForegroundColor Red
    exit 1
}

$manifestRaw = [System.IO.File]::ReadAllText($ManifestPath, [System.Text.Encoding]::UTF8)
try {
    $manifest = $manifestRaw | ConvertFrom-Json
} catch {
    Write-Host "[LOI] manifest.json sai cu phap JSON: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

if (-not $manifest.version) {
    Write-Host '[LOI] manifest.json thieu truong "version".' -ForegroundColor Red
    exit 1
}

if ($manifest.manifest_version -ne 3) {
    Write-Host "[CANH BAO] manifest_version hien la $($manifest.manifest_version) (Edge Store yeu cau MV3)." -ForegroundColor Yellow
}

# Thu thap danh sach tep duoc khai bao trong manifest.json de kiem tra ton tai
$manifestRefs = New-Object System.Collections.Generic.HashSet[string]([System.StringComparer]::OrdinalIgnoreCase)

function Add-ManifestRef([string]$p) {
    if ([string]::IsNullOrWhiteSpace($p)) { return }
    if ($p.Contains('*') -or $p -match '^https?://') { return }
    $norm = $p.TrimStart('/', '\').Replace('\', '/')
    [void]$manifestRefs.Add($norm)
}

if ($manifest.background.service_worker) { Add-ManifestRef $manifest.background.service_worker }
if ($manifest.side_panel.default_path)   { Add-ManifestRef $manifest.side_panel.default_path }
if ($manifest.action.default_popup)      { Add-ManifestRef $manifest.action.default_popup }
if ($manifest.options_page)              { Add-ManifestRef $manifest.options_page }
if ($manifest.options_ui.page)           { Add-ManifestRef $manifest.options_ui.page }

if ($manifest.icons) {
    $manifest.icons.PSObject.Properties | ForEach-Object { Add-ManifestRef $_.Value }
}
if ($manifest.action.default_icon) {
    if ($manifest.action.default_icon -is [string]) {
        Add-ManifestRef $manifest.action.default_icon
    } else {
        $manifest.action.default_icon.PSObject.Properties | ForEach-Object { Add-ManifestRef $_.Value }
    }
}
if ($manifest.content_scripts) {
    foreach ($cs in $manifest.content_scripts) {
        if ($cs.js)  { foreach ($f in $cs.js)  { Add-ManifestRef $f } }
        if ($cs.css) { foreach ($f in $cs.css) { Add-ManifestRef $f } }
    }
}

$missingRefs = @()
foreach ($ref in $manifestRefs) {
    $fullRef = Join-Path $RootDir ($ref.Replace('/', '\'))
    if (-not (Test-Path -LiteralPath $fullRef)) {
        $missingRefs += $ref
    }
}

if ($missingRefs.Count -gt 0) {
    Write-Host '[LOI] Cac tep khai bao trong manifest.json bi thieu:' -ForegroundColor Red
    $missingRefs | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
    exit 1
}

Write-Host "[OK] manifest.json hop le (MV$($manifest.manifest_version)) - Du $($manifestRefs.Count) tep khai bao." -ForegroundColor Green

# 2. KIEM TRA & GOI Y NANG SO PHIEN BAN
$curVer = [string]$manifest.version
$parts = @($curVer.Split('.') | ForEach-Object { [int]$_ })
while ($parts.Count -lt 3) { $parts += 0 }

if ($parts.Count -eq 3) {
    $patchVer = "$($parts[0]).$($parts[1]).$($parts[2] + 1)"
    $minorVer = "$($parts[0]).$($parts[1] + 1).0"
    $majorVer = "$($parts[0] + 1).0.0"
} else {
    $patchVer = "$($parts[0]).$($parts[1]).$($parts[2]).$($parts[3] + 1)"
    $minorVer = "$($parts[0]).$($parts[1]).$($parts[2] + 1).0"
    $majorVer = "$($parts[0]).$($parts[1] + 1).0.0"
}

$ReleaseDir = Join-Path $RootDir 'releases'
$slugName = ($manifest.name -replace '[^a-zA-Z0-9]+', '-').Trim('-').ToLower()
if ([string]::IsNullOrWhiteSpace($slugName)) { $slugName = 'edge-extension' }

$existingCurrentZip = Join-Path $ReleaseDir "$slugName-v$curVer.zip"

Write-Host "`nTen tien ich       : $($manifest.name)" -ForegroundColor White
Write-Host "Phien ban hien tai : $curVer" -ForegroundColor Yellow
if (Test-Path -LiteralPath $existingCurrentZip) {
    Write-Host "[!] Da ton tai goi $slugName-v$curVer.zip -> nen nang so phien ban!" -ForegroundColor Yellow
}

Write-Host "`nChon phien ban dong goi:" -ForegroundColor Cyan
Write-Host "  [Enter / 1] Tang ban va nho (Patch) : $patchVer  (Khuyen dung)" -ForegroundColor Green
Write-Host "  [2]         Tang tinh nang (Minor)  : $minorVer"
Write-Host "  [3]         Ban lon (Major)         : $majorVer"
Write-Host "  [4]         Giu nguyen              : $curVer"
Write-Host "  [Hoac go truc tiep so phien ban, VD: 2.3.5]" -ForegroundColor DarkGray

$newVer = $null
while (-not $newVer) {
    $choice = (Read-Host "`nNhap lua chon").Trim()
    switch ($choice) {
        ''  { $newVer = $patchVer }
        '1' { $newVer = $patchVer }
        '2' { $newVer = $minorVer }
        '3' { $newVer = $majorVer }
        '4' { $newVer = $curVer }
        default {
            if ($choice -match '^\d+(\.\d+){0,3}$') {
                $okSeg = $true
                foreach ($seg in $choice.Split('.')) {
                    if ([int]$seg -lt 0 -or [int]$seg -gt 65535) { $okSeg = $false }
                }
                if ($okSeg) { $newVer = $choice }
                else { Write-Host '[!] Moi so phien ban phai nam trong 0..65535.' -ForegroundColor Red }
            } else {
                Write-Host '[!] Dinh dang khong hop le (chi gom so va dau cham, toi da 4 nhom, VD: 2.3.1).' -ForegroundColor Red
            }
        }
    }
}

if ($newVer -ne $curVer) {
    $updatedRaw = [regex]::Replace(
        $manifestRaw,
        '("version"\s*:\s*")([^"]*)(")',
        ('${1}' + $newVer + '${3}'),
        1
    )
    try {
        $null = $updatedRaw | ConvertFrom-Json
    } catch {
        Write-Host '[LOI] Khong cap nhat duoc manifest.json, da huy de bao toan tep goc.' -ForegroundColor Red
        exit 1
    }
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($ManifestPath, $updatedRaw, $utf8NoBom)
    Write-Host "[OK] Da nang manifest.json: $curVer -> $newVer" -ForegroundColor Green
} else {
    Write-Host "[i] Giu nguyen phien ban: $curVer" -ForegroundColor DarkGray
}

# 3. LOC TEP SACH & DONG GOI ZIP
$excludedDirs = @(
    '.git', '.github', '.vscode', 'node_modules', 'releases',
    'dist', 'build', 'backup', 'screenshots', 'store_assets', '__pycache__'
)
$excludedExts = @(
    '.bat', '.cmd', '.ps1', '.zip', '.rar', '.7z',
    '.mp4', '.mkv', '.avi', '.mov', '.webm',
    '.md', '.txt', '.log', '.bak', '.tmp', '.orig',
    '.docx', '.xlsx', '.pdf', '.psd', '.ai'
)
$excludedExact = @('thumbs.db', '.ds_store', 'desktop.ini', '.gitignore')

$allFiles = Get-ChildItem -LiteralPath $RootDir -Recurse -File
$includeList = @()
$excludeList = @()

foreach ($f in $allFiles) {
    $relPath = $f.FullName.Substring($RootDir.Length + 1).Replace('\', '/')
    $lowerName = $f.Name.ToLower()
    $lowerExt  = $f.Extension.ToLower()
    $segs = $relPath.Split('/')

    # Luon giu lai tep duoc manifest.json khai bao truc tiep
    if ($manifestRefs.Contains($relPath) -or $relPath -ieq 'manifest.json') {
        $includeList += [PSCustomObject]@{ File = $f; Rel = $relPath }
        continue
    }

    $skipReason = $null
    for ($k = 0; $k -lt ($segs.Length - 1); $k++) {
        if ($excludedDirs -contains $segs[$k].ToLower()) {
            $skipReason = "thu muc loai tru ($($segs[$k]))"
            break
        }
    }

    if (-not $skipReason -and ($excludedExact -contains $lowerName)) {
        $skipReason = 'tep he thong'
    }
    if (-not $skipReason -and ($excludedExts -contains $lowerExt)) {
        $skipReason = "dinh dang $lowerExt"
    }
    if (-not $skipReason -and ($lowerName -match '_\d+\.(html|js|css|json)$')) {
        $skipReason = 'tep nhap / sao luu'
    }
    if (-not $skipReason -and ($segs.Length -eq 1) -and ($lowerName -match '^(screen|promo|marquee|tile|banner).*\.(png|jpg|jpeg|webp)$')) {
        $skipReason = 'anh quang ba / chup man hinh'
    }

    if ($skipReason) {
        $excludeList += [PSCustomObject]@{ Rel = $relPath; Reason = $skipReason }
    } else {
        $includeList += [PSCustomObject]@{ File = $f; Rel = $relPath }
    }
}

if (-not (Test-Path -LiteralPath $ReleaseDir)) {
    New-Item -ItemType Directory -Path $ReleaseDir | Out-Null
}

$zipName = "$slugName-v$newVer.zip"
$zipPath = Join-Path $ReleaseDir $zipName
if (Test-Path -LiteralPath $zipPath) {
    Remove-Item -LiteralPath $zipPath -Force
}

$zip = $null
try {
    $zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)
    foreach ($item in $includeList) {
        [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $zip,
            $item.File.FullName,
            $item.Rel,
            [System.IO.Compression.CompressionLevel]::Optimal
        )
    }
} finally {
    if ($zip) { $zip.Dispose() }
}

# 4. BAO CAO KET QUA & KIEM TRA CHUNG CHI ZIP
$zipSizeKB = [math]::Round((Get-Item -LiteralPath $zipPath).Length / 1KB, 1)

Write-Host "`n--------------------------------------------------------" -ForegroundColor DarkGray
Write-Host "Cac tep da dong goi ($($includeList.Count) tep):" -ForegroundColor Green
$includeList | Sort-Object Rel | ForEach-Object { Write-Host "  + $($_.Rel)" -ForegroundColor Gray }

if ($excludeList.Count -gt 0) {
    Write-Host "`nDa tu dong loai tru ($($excludeList.Count) tep rac/nhap):" -ForegroundColor Yellow
    $excludeList | Sort-Object Rel | ForEach-Object { Write-Host "  - $($_.Rel) [$($_.Reason)]" -ForegroundColor DarkYellow }
}

Write-Host "`n========================================================" -ForegroundColor Green
Write-Host " HOAN TAT DONG GOI: releases\$zipName ($zipSizeKB KB)" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Green
Write-Host "Nop ban cap nhat tai:" -ForegroundColor Cyan
Write-Host "https://partner.microsoft.com/dashboard/microsoftedge" -ForegroundColor White

Start-Process explorer.exe -ArgumentList "/select,`"$zipPath`""