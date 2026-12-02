# Arquitetura técnica

```
chiqueiro/
  shared/        regras puras (sem I/O), usadas pelo servidor e pelo cliente
    classes.ts   as 10 classes
    items.ts     itens e raridades
    world.ts     regiões e monstros
    rules.ts     XP, atributos, dano, saque, RNG determinístico, validação de nome
    hunt.ts      simulação da caçada (função do tempo → eventos)
    protocol.ts  formato das mensagens WebSocket
  server/
    index.ts     HTTP (arquivos do cliente, /health) + WebSocket /ws + laços
    game.ts      sessões, personagens em memória, caçadas, recompensas
    livegate.ts  estado das lives e regra de pausa
    db.ts        SQLite com migrações (PRAGMA user_version)
  client/src/
    pixel/       motor de pixel art (raster.ts), porquinhos (pig.ts), monstros/efeitos/adereços (world.ts), ponte com o Phaser (textures.ts)
    art/         luzes suaves (SVG) e paleta
  client/public/art/  cenários em pixel art (PNG gerados por tools/pixelize.py)
  art-src/       originais dos cenários gerados por IA (fonte do pixelize)
  tools/pixelize.py   converte art-src/ em pixel art de verdade
    game/        Pig (rig animado), fx (efeitos), net (WebSocket + estado)
    scenes/      Boot, Create, Village, Hunt
    ui/          interface HTML/CSS
  tests/         node:test (regras, LiveGate, ciclo completo)
```

## Princípios
- **Servidor com autoridade.** O cliente só envia intenções (`hunt.start`, `hunt.skill`…) e anima os eventos recebidos. XP, saque, dano e LiveGate são decididos no servidor.
- **Simulação pura.** `stepHunt(state, now, rng)` não faz I/O. Isso permite testar com RNG fixo e retomar após pausas (`shiftHunt`).
- **Persistência:** tabelas `characters` (UNIQUE `platform` + `platform_user_id`, nome único sem diferenciar maiúsculas), `inventory` e `livegate_log`. O SQL é portável e a troca para PostgreSQL fica restrita a `db.ts`.
- **Identidade:** a coluna `platform` e o ID permanente da plataforma (nunca o nome de usuário). Hoje só existe `platform='local'`, com o SHA-256 de um token aleatório do navegador. Na Fase 6 entram `twitch` e `kick` com os IDs oficiais.

## Protocolo (WebSocket `/ws`, JSON)
Cliente → servidor: `hello`, `create`, `move`, `hunt.start`, `hunt.stop`, `hunt.skill`, `hunt.potion`, `equip`, `unequip`.
Servidor → cliente: `welcome`, `character`, `gate`, `presence`, `hunt.state`, `hunt.events`, `levelup`, `error`.
Os detalhes estão em `shared/protocol.ts`.

## Laços do servidor
- Tick do jogo a cada 200 ms: avança as caçadas (se o LiveGate estiver ativo) e transmite a presença.
- LiveGate verificado a cada 30 s.
- Salvamento automático a cada 30 s, além de salvar a cada abate e ao encerrar (SIGINT/SIGTERM).

## Segurança
- Toda entrada é validada (tipos, limites, listas fechadas). Payload de no máximo 4 KB e 20 mensagens por segundo por conexão.
- O cliente nunca recebe nem guarda segredos. Os tokens Twitch/Kick ficarão só no servidor (variáveis de ambiente / `.env`, já no `.gitignore`).
- Arquivos estáticos protegidos contra *path traversal*.
- Pendente: backups agendados do SQLite (Fase 8), papéis de moderador e admin (Fase 7).

## Decisões registradas
| Data | Decisão | Motivo |
|---|---|---|
| 2026-12-02 | Projeto novo em `chiqueiro/`, sem tocar no RPG de terminal nem no Godot | regra "não apagar projetos existentes" |
| 2026-12-02 | `node:sqlite` + TS direto no Node 22 | zero dependências nativas e nenhum passo de build no servidor |
| 2026-12-02 | ~~Arte SVG procedural~~ → pixel art (cenários por IA + pixelize; personagens ponto a ponto em código) | aprovado pelo Poyarex; sem orçamento para artista ou pacotes |
| 2026-12-02 | UI em DOM sobre o canvas | texto sempre legível, acessível e responsivo |
| 2026-12-02 | Habilidade automática após 6 s ociosa | idle sem punir, mas recompensa interação |
| 2026-12-02 | LiveGate sem fontes = pausado | "na dúvida, não progride" |
