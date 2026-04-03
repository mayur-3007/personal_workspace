@echo off
setlocal

echo.
echo  ███████╗███╗   ██╗██╗   ██╗███████╗██╗      ██████╗ ██╗    ██╗
echo  ██╔════╝████╗  ██║██║   ██║██╔════╝██║     ██╔═══██╗██║    ██║
echo  █████╗  ██╔██╗ ██║██║   ██║█████╗  ██║     ██║   ██║██║ █╗ ██║
echo  ██╔══╝  ██║╚██╗██║╚██╗ ██╔╝██╔══╝  ██║     ██║   ██║██║███╗██║
echo  ███████╗██║ ╚████║ ╚████╔╝ ██║     ███████╗╚██████╔╝╚███╔███╔╝
echo  ╚══════╝╚═╝  ╚═══╝  ╚═══╝  ╚═╝     ╚══════╝ ╚═════╝  ╚══╝╚══╝
echo.
echo  AI-Powered Multi-Environment Workspace
echo.

set ROOT=%~dp0

:: Backend setup
echo [1/4] Setting up Python backend...
cd /d "%ROOT%backend"

if not exist "venv" (
    echo   Creating virtual environment...
    python -m venv venv
)

call venv\Scripts\activate.bat

echo   Installing Python dependencies...
pip install -q -r requirements.txt

if not exist ".env" (
    copy .env.example .env >nul
    echo   WARNING: Created backend\.env - please set GROQ_API_KEY in it!
)

:: Frontend setup
echo [2/4] Setting up Node.js frontend...
cd /d "%ROOT%frontend"

if not exist "node_modules" (
    echo   Installing npm packages...
    npm install
)

:: Start backend
echo [3/4] Starting backend server...
cd /d "%ROOT%backend"
call venv\Scripts\activate.bat
start "EnvFlow Backend" cmd /k "uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"

timeout /t 3 /nobreak >nul

:: Start frontend
echo   Starting frontend...
cd /d "%ROOT%frontend"
start "EnvFlow Frontend" cmd /k "npm run dev"

echo.
echo [4/4] EnvFlow is running!
echo.
echo   Frontend  -^>  http://localhost:5173
echo   Backend   -^>  http://localhost:8000
echo   API Docs  -^>  http://localhost:8000/docs
echo.
echo   Two new terminal windows have opened for the servers.
echo   Close them to stop EnvFlow.
echo.
pause
