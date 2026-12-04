@echo off
rem Chiqueiro RPG Idle: copia as chaves da Twitch/Kick do POY LIVE para o .env e cria a fonte do overlay no OBS (deixe o OBS aberto).
chcp 65001 >nul
cd /d %~dp0
where node >nul 2>nul || (echo [!] Instale o Node.js 22 LTS ou mais novo: https://nodejs.org & pause & exit /b 1)
node tools\configurar-pc.mjs %1
echo.
echo Pronto. Agora rode o iniciar-live.bat (ou feche e abra de novo, se ja estava aberto).
pause
