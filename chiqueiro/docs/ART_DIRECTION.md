# Direção de arte

**Estilo aprovado:** pixel art de RPG 16 bits moderno, com luz quente e cenários ricos (referência de linguagem: Sea of Stars), personagens carismáticos de olhos grandes. Nada é copiado de outros jogos. Os conceitos aprovados estão em `docs/concepts/`.

## Paleta-base
Azul-marinho `#283653` · Dourado `#E9B95E` · Vermelho-terroso `#B94F3D` · Verde `#547F75` · Violeta `#77618E` · Tinta `#211B2A` · Papel `#F4E5BD`.
Os cenários usam uma paleta fechada (cerca de 60 cores) extraída dos conceitos (`client/src/art/palette.json`).

## Como a arte é feita (sem custo)
| Camada | Origem | Resolução |
|---|---|---|
| Céu, vila ao fundo, construções, bosque | geradas por IA (Figma) a partir dos conceitos e **convertidas em pixel art de verdade** por `tools/pixelize.py`: recorte do fundo, redução para a grade, paleta fechada | 1 pixel = 3×3 na tela |
| Porquinhos (10 classes + moradores) | **desenhados ponto a ponto em código** (`client/src/pixel/pig.ts`), cada quadro gerado a partir de uma pose | resolução dupla (1 pixel = 1,5×1,5), para caber olhos, brilhos, pregas e costuras |
| Monstros, efeitos, rua, postes, adereços | desenhados ponto a ponto (`client/src/pixel/world.ts`) | 1 pixel = 3×3 |
| Luzes (lampiões, fogo, portal, vaga-lumes) | brilho suave por cima dos pixels, como nos RPGs em pixel art modernos | — |

## Regras
1. Toda forma tem contorno de tinta de 1 pixel e sombreamento em 3 tons (luz quente vinda de cima e da esquerda, sombra fria), além de luz de contorno na borda iluminada.
2. Cada classe tem uma silhueta inconfundível: acessório de cabeça e arma próprios.
3. Cajados e armas nunca cobrem o rosto.
4. Os moradores usam roupas de ofício, nunca túnicas de classe.
5. Os textos ficam na interface HTML (fonte Pixelify Sans nos títulos), nunca dentro da arte.
6. Todo personagem é animado: parado, andar, golpe, tiro, magia, dano, vitória e nocaute.

## Regenerar
- Cenários: `python3 tools/pixelize.py` (originais em `art-src/`).
- Personagens e monstros: gerados no próprio jogo a partir do código; `npm test` confere todos os quadros.
