@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ========================================
echo   Math Edu - Pembuat File Windows (.exe)
echo ========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [!] Node.js belum terpasang di laptop ini.
  echo Silakan unduh dan pasang Node.js versi LTS dari https://nodejs.org
  echo Setelah selesai instal, jalankan ulang file ini.
  pause
  exit /b 1
)

if not exist "app" mkdir "app"
if exist "..\Math-Edu-Offline.html" (
  echo [1/3] Menyalin Math-Edu-Offline.html terbaru...
  copy /Y "..\Math-Edu-Offline.html" "app\index.html" >nul
) else if not exist "app\index.html" (
  echo [!] File Math-Edu-Offline.html tidak ditemukan.
  echo Unduh 1 File HTML dari aplikasi Math Edu, lalu taruh di:
  echo   desktop-app\app\index.html
  pause
  exit /b 1
)

echo [2/3] Mengunduh komponen Electron (hanya butuh internet di awal)...
call npm install
if errorlevel 1 (
  echo [!] Gagal memasang komponen. Pastikan koneksi internet aktif.
  pause
  exit /b 1
)

echo [3/3] Membuat file Math Edu (.exe)...
call npm run build:win
if errorlevel 1 (
  echo [!] Gagal membuat file .exe. Periksa pesan error di atas.
  pause
  exit /b 1
)

echo.
echo ========================================
echo   SELESAI! File .exe ada di dist-desktop
echo ========================================
if exist "dist-desktop" explorer "dist-desktop"
pause
