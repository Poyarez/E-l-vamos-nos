# Colocar o Chiqueiro no ar na live

Guia para rodar o jogo **no seu PC** durante a live, com um link público para os espectadores.

## Uma vez só (instalação, ~10 min)

1. **Node.js 22 LTS ou mais novo:** baixe em <https://nodejs.org> e instale.
2. **Baixe o jogo:**
   - Com o Git: `git clone https://github.com/Poyarez/E-l-vamos-nos.git` e depois `git checkout claude/chiqueiro-rpg-idle-rebuild-vx6hwk`.
   - Sem o Git: no GitHub, abra esse branch e use **Code → Download ZIP**.
3. **Link público (cloudflared):** no Windows, abra o PowerShell e rode `winget install --id Cloudflare.cloudflared`. No Mac, `brew install cloudflared`.
4. **Porquinhos do Cute Fantasy:** coloque o `cf-porquinhos.zip` (enviado separado, não vai para o GitHub por causa da licença) na pasta Downloads ou na pasta do jogo; o `iniciar-live.bat` extrai sozinho para `client/public/cf/`. Sem ele o jogo abre com a arte antiga (LPC).
   - Sem esse zip, o jogo funciona com os porquinhos LPC.
   - Para gerar você mesmo: extraia o bundle em `chiqueiro/vendor/cute_fantasy/`, instale o Python e rode `pip install pillow numpy` e `python tools/build_cf_pigs.py`.

## Atalho: Twitch, Kick e OBS de uma vez (`configurar-pc.bat`)

Se você já tem o **POY LIVE** no PC (`Desktop\POY LIVE\sistema\config.json` com o bloco `login` preenchido):
1. Abra o **OBS** e ligue **Ferramentas → Configurações do servidor WebSocket → Ativar servidor WebSocket**.
2. Dê dois cliques em **`configurar-pc.bat`**. Ele:
   - copia o Client ID e o Client Secret da Twitch e da Kick do POY LIVE para o `.env` do jogo (sem mostrar na tela);
   - cria na cena atual do OBS a fonte de navegador **🐷 Chiqueiro RPG (overlay)** (`http://localhost:8787/overlay.html`, 1920×1080).
3. Se o POY LIVE estiver em outra pasta, arraste o `config.json` dele em cima do `configurar-pc.bat`.
4. Rodar de novo não duplica a fonte.

## Antes de cada live

1. Abra a pasta `chiqueiro` e dê dois cliques em **`iniciar-live.bat`** (no Mac/Linux: `./iniciar-live.sh`).
   - Na primeira vez ele cria o arquivo `.env` e abre no Bloco de Notas: escreva uma senha em `ADMIN_TOKEN=` (pelo menos 12 caracteres), salve e rode de novo.
2. Abrem duas janelas pretas. **Não feche nenhuma** durante a live:
   - **servidor:** o jogo em si;
   - **link público:** procure a linha com `https://….trycloudflare.com`. Esse é o link dos espectadores. Ele muda a cada vez que você liga.
3. O navegador abre o **Painel do Streamer** (`http://localhost:8787/admin.html`). Entre com a senha do `.env`.
4. Quando começar a live, clique em **▶ Estou ao vivo**. O mundo acorda e as caçadas começam.
   - A chave desliga sozinha depois de 8 h (mude em `MANUAL_LIVE_MAX_HOURS`).
   - Com Twitch/Kick configuradas (abaixo), o mundo liga e desliga sozinho com a live.
5. Mande o link `trycloudflare.com` no chat (dica: um comando `!jogo` no bot do chat).

## Para os espectadores

- Eles jogam no **link do jogo** (o `https://….trycloudflare.com` da janela "link público"), no navegador do PC ou do celular. Sem download e sem cadastro.
- Guia de como jogar: o mesmo link com `/como-jogar.html` no fim (ex.: `https://exemplo.trycloudflare.com/como-jogar.html`). Mande os dois no chat.

## Overlay no OBS

- Fonte → **Navegador** → URL `http://localhost:8787/overlay.html`, largura **1920**, altura **1080**.
- Mostra o ranking (canto superior direito) e o mural de acontecimentos: quem chegou, quem subiu de nível, itens raros e seus avisos.
- Só o mural: `overlay.html?w=feed`. Só o ranking: `overlay.html?w=rank`.
- Posição: por padrão o ranking fica no **topo ao centro** e o mural no **meio à esquerda** (longe de minimapa, QR code e webcam). Para mudar: `overlay.html?rank=bc&feed=mr` (`tl tc tr ml mr bl bc br` = topo/meio/baixo + esquerda/centro/direita). Menor: `&zoom=0.8`.
- Pelo painel você manda **avisos** que aparecem no jogo de todo mundo e no overlay.
- **🔎 Jogadores:** busque um porquinho por parte do nome para ver nível, ouro, abates, onde ele está e as contas de chat ligadas. Dali você dá **ouro e/ou um item** de presente (chega na hora, ou na próxima vez que ele entrar) e pode **banir**: o porquinho sai do jogo na hora e não consegue voltar até você desbanir. O progresso dele fica guardado.
- **📋 Registro do painel:** lista o que você fez no painel nesta sessão (presentes, banimentos, eventos, avisos). Some ao reiniciar o servidor; o terminal guarda tudo também.

## Twitch e Kick (opcional: liga o mundo sozinho)

Preencha no `.env` e reinicie o servidor:
- **Twitch:** crie um app em <https://dev.twitch.tv/console/apps> (categoria "Game Integration", OAuth Redirect `http://localhost`). Copie o Client ID e gere um Client Secret para `TWITCH_CLIENT_ID` e `TWITCH_CLIENT_SECRET`.
- **Kick:** crie um app em <https://kick.com/settings/developer> e copie para `KICK_CLIENT_ID` e `KICK_CLIENT_SECRET`.
- O painel mostra o estado de cada plataforma. As chaves ficam só no servidor, nunca no navegador.

## Limites e cuidados

- O link gratuito da Cloudflare aguenta **até ~150 espectadores jogando ao mesmo tempo** (limite de 200 conexões). Para mais que isso, o próximo passo é um túnel com conta Cloudflare ou um servidor na nuvem.
- Medido com 150 jogadores simulados: ~0,2 MB/s de upload e 4% de CPU. Com 300, ~0,8 MB/s.
- Os personagens ficam em `chiqueiro/data/chiqueiro.db`. Cópias automáticas em `chiqueiro/data/backups/` (ao ligar e a cada 6 h; as 12 últimas).
- Os espectadores jogam sem login: o porquinho fica salvo no navegador. Para trocar de aparelho, use **Personagem → Jogar em outro aparelho** (o código não deve aparecer na live).
- Para desligar: feche as duas janelas pretas. O progresso é salvo a cada 30 s e ao fechar com Ctrl+C.

## Se algo der errado

| Sintoma | O que fazer |
|---|---|
| "Live offline · progresso pausado" no jogo | Clique em **▶ Estou ao vivo** no painel |
| Espectador vê "Não encontrado" | A janela do servidor fechou ou o build falhou: rode o `iniciar-live.bat` de novo |
| Link `trycloudflare` parou | Feche a janela "link público" e rode `cloudflared tunnel --url http://localhost:8787`; mande o link novo no chat |
| Painel diz "Senha incorreta" | Confira o `ADMIN_TOKEN` no `.env` e reinicie o servidor |
| Porquinhos com cara de humano/LPC | O `client/public/cf/` não está lá (passo 4 da instalação) |


## Chat da live dentro do jogo

O servidor lê o chat da Twitch e da Kick sozinho (canais `TWITCH_CHANNEL` e `KICK_CHANNEL` do `.env`, sem chave). Na janela do servidor aparece `[chat] lendo o chat da Twitch #...` e `[chat] lendo o chat da Kick ...`.

- Em outro aparelho, o viewer toca em **Já joguei: entrar pela conta da Twitch ou Kick** e digita no chat o `!porco` que aparece: o porquinho dele abre ali.
- O viewer digita no chat `!porco` + o código de 6 letras do cartão do porquinho dele. Daí em diante as mensagens dele viram balão em cima do porquinho.
- Comandos: `!cacar`, `!vila`, `!pocao`. Comandos de outros bots (qualquer coisa começando com `!`) não viram balão.
- Se a Kick não achar a sala do chat, coloque `KICK_CHATROOM_ID=` no `.env`. Para desligar a leitura do chat: `CHAT_OFF=1`.
- **🏅 Temporada** (no painel): o ranking de abates da temporada só vira quando você clica em encerrar. Premia o top 10 com ouro e zera os abates da temporada; nada mais é apagado.
- `!duelo nome` / `!aceitar`: duelo entre dois porquinhos que estão no jogo. É simulado na hora com os atributos de cada um (sem perder nada) e a overlay anima o combate. O Chefe da Live também aparece no palco da overlay com quem está lutando.
- `!entrar`: qualquer pessoa do chat entra sem abrir o jogo. Quem já ligou o porquinho volta a caçar; quem não tem ganha um com o nome do usuário (se for de 3 a 16 letras, números ou _ e estiver livre) e classe sorteada. Depois dá para abrir o jogo pelo botão da Twitch/Kick e continuar com ele.
- Comandos do chat (quem ligou o porquinho com `!porco`): `!cacar`, `!vila`, `!pocao` agem; `!status`/`!nivel`/`!personagem`, `!classe`, `!inventario`, `!missao`, `!ranking`, `!chefe`, `!grupo`, `!forjar`/`!minerar` e `!pet`/`!mascote` respondem num balão em cima do porquinho (o jogo só lê o chat, não escreve nele). Cada pessoa pode repetir o mesmo comando a cada 10 s. Para desligar algum: `CHAT_COMMANDS_OFF=!ranking,!chefe` no `.env`.
- O Chefe da Live aparece sozinho depois de 20 min de live e a cada 40 min. Para chamar na hora: botão **Chamar o chefe agora** no painel.

### Entrar com a Twitch/Kick (sem código)

- Usa o domínio fixo do ngrok e os apps da Twitch/Kick do POY LIVE (`login` do `config.json`). O `iniciar-live.bat` copia tudo para o `.env` sozinho (`LOGIN_DOMINIO`, chaves).
- O link do jogo passa a ser `https://SEU-DOMINIO`. Se o ngrok do POY LIVE estiver aberto, o jogo fecha ele e assume o domínio. O site do POY (`/conta/`, login dele) continua funcionando por dentro do jogo, porque o jogo repassa o que não é dele para a porta 8091.
- Se o POY LIVE for aberto depois, ele vê o ngrok rodando e não abre outro.
