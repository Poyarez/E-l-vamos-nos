# Direção de arte

**Linguagem:** livro de fantasia ilustrado com personagens de desenho dos anos 30.
Referências de *linguagem* (nada copiado): a luz quente e os cenários em camadas de RPGs como Sea of Stars e Final Fantasy, e os olhos "fatia de torta", as luvas brancas e os membros de mangueira de borracha do Cuphead.

## Paleta
| Nome | Hex | Uso |
|---|---|---|
| Azul-marinho | `#283653` | céu, Mago, títulos |
| Dourado | `#E9B95E` | botões, molduras, ouro, luz |
| Vermelho-terroso | `#B94F3D` | telhados, Guerreiro, vida |
| Verde | `#547F75` | colinas, Caçador, bosque |
| Violeta | `#77618E` | montanhas, Bruxo, magia |
| Tinta escura | `#211B2A` | **todo contorno** e fundo da interface |
| Papel claro | `#F4E5BD` | painéis de pergaminho, texto claro |

## Regras
1. **Contorno de tinta** `#211B2A` de 2,5 a 3,5 px em tudo; cores chapadas com uma sombra e um brilho.
2. **Silhueta por classe:** cada classe tem um acessório de cabeça e uma arma inconfundíveis (elmo com chifres, elmo alado, chapéu de pena, capuz, auréola, máscara de osso, chapéu pontudo, capuz com chifres, coroa de galhos, faixa).
3. **Personagens em partes** (pernas, corpo, braços, cabeça, orelhas, olhos e acessório). A cor de pele é aplicada por *tint*, o que permite qualquer cor sem redesenhar.
4. **Animação viva:** respirar, piscar, orelhas balançando, andar com balanço e esticar e encolher nos golpes. Nada fica parado.
5. **Texto nunca sobre a arte:** toda a interface é HTML/CSS por cima do canvas, com contorno ou fundo próprio. As fontes são Grenze Gotisch (títulos), Alegreya Sans (texto) e Luckiest Guy (números de combate).
6. **Moradores ≠ jogadores:** os NPCs usam roupas de ofício (avental, boina, xale), nunca túnicas de classe.
7. As texturas são SVG rasterizadas em 2× e fatiadas em blocos de no máximo 800 px de largura, para funcionar em qualquer GPU.

## Onde está
`client/src/art/`: `pig.ts` (herói e NPCs), `monsters.ts` (monstros e efeitos), `village.ts` (vila) e `forest.ts` (Bosque dos Lodos).
