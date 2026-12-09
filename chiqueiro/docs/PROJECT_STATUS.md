# Situação do projeto (atualizado em 2026-12-09, versão 0.35.0)

## Pronto e funcionando (testado: 59 testes automáticos, `tsc`, navegador com capturas)
- **Base:** Phaser 3 + TypeScript, servidor Node + WebSocket + SQLite (backups automáticos), identidade por plataforma + id permanente.
- **10 classes** (as 9 do WoW + Monge) com 3 ramos de talento, habilidades principais e **segunda habilidade por ramo** (disparam juntas), 48 armas do arsenal com elemento, característica e habilidade própria.
- **Equipamento:** 13 espaços, 4 estilos de armadura (Bastião, Fúria, Arcano, Ágil) com bônus de conjunto, silhuetas por estilo/material, emblema no peito, tudo visível no porquinho; arma na mão com golpe animado; efeitos de elemento e de estilo.
- **Mundo:** 6 regiões (Vila, Bosque dos Lodos, Minas, Caverna do Rei Javali, Fortaleza, Vulcão/Templo), chefes de 2 fases, Chefe da Live coletivo, grupos, missões, conquistas, rankings, temporadas com prêmios únicos (cosméticos e montarias), mascotes, títulos.
- **Economia:** 8 profissões (2 por porquinho) que dependem umas das outras, ferraria, aprimoramento +1 a +5, Casa de Leilões entre jogadores, guildas com convite/entrada livre, chat da guilda, sigla de 4 letras e perda de bônus para expulsos, duelos.
- **Live:** LiveGate no servidor (Twitch/Kick/chave manual, tolerância a falhas), 25 comandos de chat com antispam, painel `/admin.html` (eventos, chefes, banir, logs), overlay OBS (porquinhos com armadura/arma/efeitos, balões de chat, raid e duelos) com opções por URL.
- Site de instruções para viewers: `como-jogar.html`.

## Depende de você / não testado com serviços reais
- **Twitch:** seguidor e pontos de canal (EventSub) exigem as credenciais. Sub, presente, bits e raid já entram pelo chat (IRC).
- **Kick:** Kicks e eventos oficiais exigem as credenciais. Nada foi testado contra as APIs reais da Twitch e da Kick; tudo isso foi feito com simulação.
- Credenciais só pelo formulário seguro, nunca no chat.

## Pendente / limites conhecidos
- Pacote de arte Cute Fantasy fica fora do repositório (licença); regenerar com `python3 tools/build_cf_gear.py`.
- Celular em retrato funciona, mas o canvas é 16:9 (melhor na horizontal).
- Overlay: arma segue a mão por quadro, mas só o golpe de "slash" é animado.
- Auras de raio/sagrado aumentadas, ainda sem nova captura de conferência.
- Testes de carga reais (centenas de viewers) e migração para PostgreSQL não foram feitos.
- Estrutura de pastas difere da sugerida no briefing (`client/`, `server/`, `shared/`, `tools/`, `docs/`).

## Próxima entrega
1. Você fornecer as credenciais Twitch/Kick e testar seguidor, pontos de canal e Kicks ao vivo.
2. Ajustes de equilíbrio após a primeira live com jogadores reais.
