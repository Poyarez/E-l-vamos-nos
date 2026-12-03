# Direção de arte

**Estilo aprovado (dez/2026):** pixel art fofa e colorida de RPG visto de cima, na linha de Tiny RPG / Mystic Woods, com **personagens porquinhos** detalhados e animados.

## Cute Fantasy RPG (Kenmi) — em uso (dez/2026)
- Bundle comprado pelo Poyarex. Licença: uso comercial e modificação liberados; **proibido redistribuir**, mesmo modificado. Não há cláusula contra IA.
- Os zips ficam em `vendor/cute_fantasy/` e as folhas geradas em `client/public/cf/`; os dois estão no `.gitignore` (o repositório é público). Para gerar: `python3 tools/build_cf_pigs.py`.
- Crédito obrigatório: "Kenmi" (https://kenmi-art.itch.io/) — gravado em `client/public/cf/CREDITS.md`; falta a tela de créditos no jogo.

## Mana Seed: descartado (dez/2026)
A licença do Mana Seed tem cláusula "No AI" e a autora declarou que não permite seu uso em jogos com código gerado por IA (inclusive Claude). Como o Chiqueiro é programado com IA, o pacote foi removido do projeto. Não usar arte com cláusula anti-IA.
As cabeças de porquinho com 6 expressões são arte própria do projeto e ficaram em `tools/pig_heads.py`.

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
