@echo off
title OFFERTRUST - Verify Every Offer, Protect Every Career
echo ============================================================
echo   OFFERTRUST - Starting Full-Stack Application
echo   Verify Every Offer, Protect Every Career.
echo ============================================================
echo.

set ROOT_DIR=%~dp0
cd /d "%ROOT_DIR%"

set PYTHON_EXE=C:\Users\rudha\AppData\Local\Python\bin\python3.12.exe
if exist "backend\.venv\Scripts\python.exe" (
    "backend\.venv\Scripts\python.exe" -c "import uvicorn, fastapi" >nul 2>&1
    if not errorlevel 1 (
        set PYTHON_EXE=%ROOT_DIR%backend\.venv\Scripts\python.exe
    )
)

echo [INFO] Using Python: %PYTHON_EXE%
echo [1/2] Starting FastAPI Backend on http://localhost:8000 ...
start "OFFERTRUST Backend" cmd /k "cd /d "%ROOT_DIR%backend" && "%PYTHON_EXE%" -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload"

timeout /t 3 /nobreak >nul

echo [2/2] Starting React + Vite Frontend on http://localhost:5173 ...
start "OFFERTRUST Frontend" cmd /k "cd /d "%ROOT_DIR%frontend" && npm run dev"

echo.
echo ============================================================
echo   OFFERTRUST is launching!
echo   Frontend UI : http://localhost:5173
echo   Backend API : http://localhost:8000
echo   API Docs    : http://localhost:8000/docs
echo ============================================================
pause
