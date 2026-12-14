@echo off
title Dong goi HIS Auto-Fill
cd /d "%~dp0"

powershell -NoProfile -ExecutionPolicy Bypass -Command "$files='manifest.json','background.js','content.js','firebase-sync.js','sidepanel.html','sidepanel.js'; $m=$files|Where-Object{-not(Test-Path $_)}; if($m){Write-Host ('[LOI] Thieu tep: '+($m -join ', ')) -ForegroundColor Red; exit 1}; $v=(Get-Content 'manifest.json' -Raw|ConvertFrom-Json).version; Remove-Item 'HIS-AutoFill.zip' -ErrorAction SilentlyContinue; Compress-Archive -Path $files -DestinationPath 'HIS-AutoFill.zip' -Force; Write-Host ('[OK] Da tao HIS-AutoFill.zip (phien ban v'+$v+')') -ForegroundColor Green"

echo.
pause