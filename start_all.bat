@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo Vui long chay setup_env.bat truoc.
  pause
  exit /b 1
)
if exist "rag_chatbot\venv\Scripts\python.exe" (
  echo Khoi dong AI Chatbot Server tai http://127.0.0.1:8000 ...
  start "Vy Food AI Chatbot" cmd /c "cd /d "%~dp0rag_chatbot" && venv\Scripts\python.exe server.py"
)
echo Mo http://127.0.0.1:8088 sau khi may chu khoi dong.
echo Nhan Ctrl+C de dung he thong.
.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8088
pause
