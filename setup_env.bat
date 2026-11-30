@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  python -m venv .venv
  if errorlevel 1 goto fail
)
.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
if errorlevel 1 goto fail
echo.
echo Cai dat hoan tat. Chay start_all.bat de mo he thong.
pause
exit /b 0
:fail
echo Cai dat that bai. Kiem tra Python va ket noi mang.
pause
exit /b 1
