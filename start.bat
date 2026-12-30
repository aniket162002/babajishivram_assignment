@echo off
title Event Management Portal (Babaji Shivram Assignment)
echo ============================================================
echo   Event Management Portal - Starting Full Stack Server
echo ============================================================
echo.

if not exist "backend\.env" (
  echo Creating backend\.env from .env.example...
  copy "backend\.env.example" "backend\.env" >nul
)

if not exist "backend\node_modules" (
  echo Installing backend dependencies...
  call npm install --prefix backend
  if errorlevel 1 goto :error
)

if not exist "frontend\node_modules" (
  echo Installing frontend dependencies...
  call npm install --prefix frontend
  if errorlevel 1 goto :error
)

echo Ensuring Prisma Client is generated and DB is ready...
call npx --prefix backend prisma generate --schema backend/prisma/schema.prisma
if errorlevel 1 goto :error

if not exist "frontend\dist" (
  echo Building React frontend...
  call npm run build --prefix frontend
  if errorlevel 1 goto :error
)

echo.
echo Starting server on http://localhost:5000
echo Demo Admin:  admin / Admin@123
echo Demo User A: usera / User@123
echo Press Ctrl+C to stop.
echo.
start "" http://localhost:5000
call npm start --prefix backend
goto :eof

:error
echo.
echo [ERROR] Setup failed. Please ensure Node.js v18+ is installed and try again.
pause
exit /b 1
