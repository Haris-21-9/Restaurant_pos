@echo off
echo ================================================================
echo      RESTAURANT MULTI-TERMINAL SYSTEM LAUNCHER (1 BACKEND + 6 TERMINALS)
echo ================================================================

echo [1/7] Launching Laravel Backend API on http://127.0.0.1:8000 ...
start "Backend API (Port 8000)" cmd /k "cd /d "%~dp0backend" && php -d max_execution_time=0 -d memory_limit=512M artisan serve --host=127.0.0.1 --port=8000"

timeout /t 2 /nobreak >nul

echo [2/7] Launching Admin Dashboard on http://localhost:8080 ...
start "Admin Dashboard (Port 8080)" cmd /k "cd /d "%~dp0admin" && npm run dev:frontend"

timeout /t 2 /nobreak >nul

echo [3/7] Launching Delivery Terminal on http://localhost:3002 ...
start "Delivery Terminal (Port 3002)" cmd /k "cd /d "%~dp0delivery" && npm run dev"

timeout /t 2 /nobreak >nul

echo [4/7] Launching Kitchen Display System (KDS) on http://localhost:3001 ...
start "Kitchen Terminal (Port 3001)" cmd /k "cd /d "%~dp0Kitchen" && npm run dev"

timeout /t 2 /nobreak >nul

echo [5/7] Launching Login Gateway Terminal on http://localhost:3005 ...
start "Login Terminal (Port 3005)" cmd /k "cd /d "%~dp0login" && npm run dev"

timeout /t 2 /nobreak >nul

echo [6/7] Launching Manager Terminal Console on http://localhost:3010 ...
start "Manager Terminal (Port 3010)" cmd /k "cd /d "%~dp0manager" && npm run dev"

timeout /t 2 /nobreak >nul

echo [7/7] Launching POS Cashier Terminal on http://localhost:3000 ...
start "POS Terminal (Port 3000)" cmd /k "cd /d "%~dp0pos" && npm run dev"

echo.
echo ================================================================
echo   All 6 Restaurant Terminals and Central Backend Initialized!
echo   - Backend API:       http://127.0.0.1:8000
echo   - 1. Admin:          http://localhost:8080
echo   - 2. Delivery:       http://localhost:3002
echo   - 3. Kitchen (KDS):  http://localhost:3001
echo   - 4. Login Gateway:  http://localhost:3005
echo   - 5. Manager:        http://localhost:3010
echo   - 6. POS Terminal:   http://localhost:3000
echo ================================================================
echo.
pause
