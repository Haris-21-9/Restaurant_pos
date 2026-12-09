@echo off
echo Starting Laravel Backend on http://127.0.0.1:8000 ...
cd /d "%~dp0..\backend"
set PHP_CLI_SERVER_WORKERS=4
php -d max_execution_time=0 artisan serve --host=127.0.0.1 --port=8000
pause

