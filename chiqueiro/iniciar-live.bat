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

rem porquinhos novos (Cute Fantasy): o zip nao vai para o GitHub pela licenca; extrai sozinho se achar
if not exist client\public\cf\manifest.json (
  for %%Z in ("%~dp0cf-porquinhos.zip" "%~dp0..\cf-porquinhos.zip" "%USERPROFILE%\Downloads\cf-porquinhos.zip") do (
    if exist %%Z if not exist client\public\cf\manifest.json (
      echo Instalando os porquinhos novos de %%Z...
      powershell -NoProfile -Command "Expand-Archive -Force -LiteralPath '%%~fZ' -DestinationPath 'client\public'"
    )
  )
)
if not exist client\public\cf\manifest.json (
  echo.
  echo [!] PORQUINHOS NOVOS NAO INSTALADOS: o jogo vai abrir com a arte antiga.
  echo     Baixe o cf-porquinhos.zip e coloque na pasta Downloads ou nesta pasta, depois rode de novo.
  echo.
  pause
)

if not exist node_modules (echo Instalando dependencias... & call npm install || (pause & exit /b 1))
rem chaves da Twitch/Kick e dominio fixo do ngrok copiados do POY LIVE (login "Entrar com a Twitch/Kick")
node tools\configurar-pc.mjs --so-chaves
echo Preparando o jogo...
call npm run build || (pause & exit /b 1)

start "Chiqueiro - servidor (nao feche)" cmd /k npm start
timeout /t 3 >nul
start "" http://localhost:8787/admin.html

start "Chiqueiro - link publico (nao feche)" cmd /k node tools\tunel.mjs
echo O LINK DO JOGO aparece em destaque na janela "link publico" e no Painel do Streamer.
echo Atualizando o overlay no OBS (se o OBS estiver aberto com o WebSocket ligado)...
node tools\configurar-pc.mjs --so-obs
pause
