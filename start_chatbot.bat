@echo off
chcp 65001 >nul
cd /d "%~dp0rag_chatbot"
if exist "venv\Scripts\python.exe" (
  echo Khoi dong Vy Food AI Chatbot tai http://127.0.0.1:8000 ...
  venv\Scripts\python.exe server.py
) else if exist "..\.venv\Scripts\python.exe" (
  echo Khoi dong Vy Food AI Chatbot tai http://127.0.0.1:8000 ...
  ..\.venv\Scripts\python.exe server.py
) else (
  echo Khong tim thay moi truong Python. Vui long cai dat venv cho rag_chatbot hoac chay setup_env.bat.
  pause
  exit /b 1
)
pause
