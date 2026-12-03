@echo off
rem Chiqueiro RPG Idle: liga o servidor, abre o painel do streamer e cria o link publico.
chcp 65001 >nul
cd /d %~dp0

where node >nul 2>nul || (echo [!] Instale o Node.js 22 LTS ou mais novo: https://nodejs.org & pause & exit /b 1)
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=18)?0:1)" || (echo [!] Seu Node.js e antigo. Instale o 22 LTS ou mais novo: https://nodejs.org & pause & exit /b 1)

if not exist .env (
  copy .env.example .env >nul
  echo [!] Criei o arquivo .env. Coloque uma senha em ADMIN_TOKEN, salve e rode este arquivo de novo.
  notepad .env
  pause
  exit /b 1
)

if not exist node_modules (echo Instalando dependencias... & call npm install || (pause & exit /b 1))
echo Preparando o jogo...
call npm run build || (pause & exit /b 1)

start "Chiqueiro - servidor (nao feche)" cmd /k npm start
timeout /t 3 >nul
start "" http://localhost:8787/admin.html

where cloudflared >nul 2>nul && (
  start "Chiqueiro - link publico (nao feche)" cmd /k cloudflared tunnel --url http://localhost:8787
  echo O link publico aparece na janela "link publico" ^(termina em .trycloudflare.com^).
) || (
  echo [!] cloudflared nao instalado: o jogo so funciona nesta rede.
  echo     Para criar o link publico, rode:  winget install --id Cloudflare.cloudflared
)
pause
