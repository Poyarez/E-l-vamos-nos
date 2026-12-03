# Chiqueiro RPG Idle

O MMORPG idle das lives do **Poyarex** ([Twitch](https://twitch.tv/POYAREX) · [Kick](https://kick.com/POYAREX)).
Os espectadores viram pequenos aventureiros suínos que caçam, sobem de nível e juntam saque **enquanto a live está no ar**.

Feito com **Phaser 3 + TypeScript** no cliente e **Node.js + WebSocket + SQLite** no servidor.

**Arte:** corpo, roupas e animações dos porquinhos do [Cute Fantasy RPG](https://kenmi-art.itch.io/cute-fantasy-rpg) (Kenmi, licença paga: os arquivos não vão para o repositório; gere com `python3 tools/build_cf_pigs.py` a partir de `vendor/cute_fantasy/`), com cabeças próprias; sem o pacote, o jogo usa os porquinhos do [Universal LPC Spritesheet Generator](https://liberatedpixelcup.github.io/Universal-LPC-Spritesheet-Character-Generator/) (créditos em `client/public/lpc/CREDITS.csv`) e cenários, monstros, efeitos e músicas do [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) (CC0).

![Vila do Chiqueiro](docs/screenshots/vila.png)

## Rodar na live

Veja **[docs/LIVE.md](docs/LIVE.md)**: dois cliques em `iniciar-live.bat`, painel do streamer em `/admin.html` e overlay do OBS em `/overlay.html`.

## Rodar (desenvolvimento)

Requer **Node.js 22.18 ou mais recente**: o servidor roda TypeScript direto e usa o `node:sqlite` embutido.

```bash
npm install
npm run build                        # gera o cliente em client/dist
LIVEGATE_DEV=online npm start        # http://localhost:8787
```

- O LiveGate liga o mundo pela **Twitch** e pela **Kick** (credenciais no `.env`, veja `.env.example`) ou pela **chave manual** do painel `/admin.html` (`ADMIN_TOKEN`). Sem nenhuma fonte, o jogo fica **pausado**.
- `LIVEGATE_DEV=online|offline` é uma fonte **de desenvolvimento**, controlada no servidor.
- `node tools/loadtest.ts 150 60` simula 150 espectadores contra o servidor local.
- Para desenvolver com recarga automática, rode `npm run dev:server` e `npm run dev:client` em dois terminais e abra o endereço do Vite (5173). Ele repassa `/ws` ao servidor.
- `npm test` roda os testes automatizados (regras, LiveGate e o ciclo completo pelo servidor). `npm run typecheck` checa os tipos.

## Documentação

| Documento | Conteúdo |
|---|---|
| [PROJECT_STATUS](docs/PROJECT_STATUS.md) | o que está pronto, testado e pendente |
| [GAME_DESIGN_DOCUMENT](docs/GAME_DESIGN_DOCUMENT.md) | classes, combate, progressão, regiões e economia |
| [ART_DIRECTION](docs/ART_DIRECTION.md) | linguagem visual, paleta e regras de arte |
| [TECHNICAL_ARCHITECTURE](docs/TECHNICAL_ARCHITECTURE.md) | módulos, protocolo, persistência e segurança |
| [TWITCH_INTEGRATION](docs/TWITCH_INTEGRATION.md) / [KICK_INTEGRATION](docs/KICK_INTEGRATION.md) | planos de integração |
| [ROADMAP](docs/ROADMAP.md) · [CHANGELOG](docs/CHANGELOG.md) | fases e histórico |
