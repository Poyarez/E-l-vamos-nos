# Changelog

## 0.3.0 — 2026-12-02
- Nova arte: porquinhos do gerador LPC (cabeça Pig) com contorno preto e cores vivas; vila vista de cima e bosque com o pacote Ninja Adventure (CC0), monstros, efeitos e músicas.
- Movimento em 8 direções na vila, colisão com construções; presença dos jogadores agora tem x e y.
- Ferramentas: `tools/lpc_download.cjs`, `tools/build_lpc.py`, `tools/build_pack.py`.

## 0.2.0 — 2026-12-02
- Arte refeita em pixel art: cenários convertidos para a grade e a paleta fechada; porquinhos, NPCs, monstros, efeitos e adereços desenhados ponto a ponto, com animação quadro a quadro.
- Personagens em resolução dupla, com detalhes finos (olhos, brilhos, pregas, costuras, luz de contorno).
- Interface com a fonte Pixelify Sans e cantos retos.
- Removida a arte vetorial antiga.

## 0.1.0 — 2026-12-02
- Novo projeto `chiqueiro/` (Phaser 3 + TypeScript + Node.js + SQLite), separado dos protótipos anteriores.
- Regras compartilhadas: 10 classes, progressão, combate, saque e simulação de caçada.
- Servidor WebSocket com autoridade, persistência, limite de mensagens e LiveGate com tolerância a falhas.
- Vila do Chiqueiro com parallax, 8 pontos de interesse, 6 moradores e presença de jogadores reais.
- Criação de personagem com prévia animada.
- Caçada no Bosque dos Lodos com 3 monstros, efeitos por classe, habilidade, poção, pausa quando a live cai e subida de nível.
- 13 testes automatizados.
