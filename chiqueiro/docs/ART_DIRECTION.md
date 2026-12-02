# Direção de arte

**Estilo aprovado (dez/2026):** pixel art fofa e colorida de RPG visto de cima, na linha de Tiny RPG / Mystic Woods, com **personagens porquinhos** detalhados e animados.

## Porquinhos Mana Seed (preferidos, dez/2026)
Quando a pasta `client/public/ms/` existe, o jogo usa os porquinhos feitos sobre o **Mana Seed Character Base** (Seliel the Shaper): corpo recolorido, **cabeça de porco desenhada à mão** nas 4 direções (também no quadro "caído"), **pancinha** de 1px nas vistas de lado, 6 pelagens (Rosado, Dourado, Caramelo, Malhado com mancha no olho, Javali, Carvão) e roupa/chapéu/arma/escudo empilhados na ordem dos guias do pacote — dá para trocar o visual conforme o equipamento.
- Rosto: olhos 2x3 com brilho, focinho com contorno e narinas, bochechas e orelhas rosadas. **Expressões**: normal (andar), piscando (parado, a cada ~3 s), determinado (combate), dor (ao apanhar), feliz (fim de onda) e nocaute (olhos em X).
- Licença: uso comercial permitido, **redistribuição proibida** → as folhas não vão para o git (repositório público). Gere localmente com `python3 tools/build_manaseed.py "/caminho/do/mana seed"`.
- Hoje usa a **demo grátis** (espada, machado, maça, 3 escudos, 2 roupas, chapéu de mago). O pacote completo (US$ 19,98) traz arco, lança, mais roupas e animações. O capuz "pfht" da demo tapa a cara do porquinho e não é usado; chapéus sobem 4px.
- Sem a pasta, o jogo cai automaticamente nos porquinhos LPC abaixo.

## De onde vem a arte (tudo grátis e liberado para uso comercial)
| Parte | Origem | Licença | Como é gerada |
|---|---|---|---|
| Porquinhos das 10 classes e moradores | **Universal LPC Spritesheet Generator** (cabeça "Pig") | CC-BY / CC-BY-SA / OGA-BY / GPL — **exige créditos** (ver `client/public/lpc/CREDITS.csv`) | `tools/lpc_download.cjs` monta cada personagem no gerador (`tools/lpc_chars.json`) e `tools/build_lpc.py` recorta as animações, aplica **contorno preto** e **cores vivas** e cria as **6 cores de pelo** |
| Vila, bosque, monstros, efeitos, poção, moeda, músicas | **Ninja Adventure Asset Pack** (pixel-boy e AAA) | CC0 | `tools/build_pack.py` copia só o que o jogo usa e realça as cores |

## Regras
1. Personagens sempre com o rosto de porco visível: só chapéus abertos (bandana, capuz, chapéu de mago, boné, faixa), nada de elmo fechado.
2. Cada classe tem silhueta e cores próprias (roupa + chapéu + arma) — ver `tools/lpc_chars.json`.
3. Contorno preto e cores saturadas nos personagens e monstros; cenário com cores realçadas sem exagero.
4. Animações: andar, golpe, magia, tiro e dano em 4 direções.
5. Textos sempre na interface HTML (fonte Pixelify Sans), nunca dentro da arte.

## Alternativas avaliadas
- Tiny RPG (Zerie): versão grátis só tem 2 personagens; a completa custa US$ 5 e não pode ser republicada (repositório é público).
- Mystic Woods: versão grátis é só para uso não comercial; a paga custa US$ 3,99.
