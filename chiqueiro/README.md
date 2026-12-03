# Chiqueiro RPG Idle

O MMORPG idle das lives do **Poyarex** ([Twitch](https://twitch.tv/POYAREX) · [Kick](https://kick.com/POYAREX)).
Os espectadores viram pequenos aventureiros suínos que caçam, sobem de nível e juntam saque **enquanto a live está no ar**.

Feito com **Phaser 3 + TypeScript** no cliente e **Node.js + WebSocket + SQLite** no servidor.

**Arte:** corpo, roupas e animações dos porquinhos do [Cute Fantasy RPG](https://kenmi-art.itch.io/cute-fantasy-rpg) (Kenmi, licença paga: os arquivos não vão para o repositório; gere com `python3 tools/build_cf_pigs.py` a partir de `vendor/cute_fantasy/`), com cabeças próprias; sem o pacote, o jogo usa os porquinhos do [Universal LPC Spritesheet Generator](https://liberatedpixelcup.github.io/Universal-LPC-Spritesheet-Character-Generator/) (créditos em `client/public/lpc/CREDITS.csv`) e cenários, monstros, efeitos e músicas do [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) (CC0).

![Vila do Chiqueiro](docs/screenshots/vila.png)

## Rodar

Requer **Node.js 22.18 ou mais recente**: o servidor roda TypeScript direto e usa o `node:sqlite` embutido.

```bash
npm install
npm run build                        # gera o cliente em client/dist
LIVEGATE_DEV=online npm start        # http://localhost:8787
```

- `LIVEGATE_DEV=online|offline` é uma fonte de live **de desenvolvimento, controlada no servidor**. Sem essa variável, e enquanto as integrações Twitch e Kick (Fase 6) não existirem, o jogo fica **pausado**, como manda a regra do LiveGate.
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
