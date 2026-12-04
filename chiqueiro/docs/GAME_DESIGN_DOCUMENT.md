# Game Design Document

## Pilares
1. **O mundo vive com a live.** Só há progresso quando o Poyarex está ao vivo (LiveGate). Fora da live, o espectador consulta o personagem.
2. **Idle de verdade.** O combate é automático e a atenção é opcional: a habilidade e a poção recompensam quem interage, mas ninguém é punido por estar só assistindo.
3. **Comunidade, não bot.** Os espectadores aparecem no mundo, se encontram na vila e (em breve) caçam e enfrentam chefes juntos.
4. **Sem pagar para vencer.** Eventos com dinheiro (inscrições, bits, Kicks, presentes) geram festa e cosméticos/contribuições coletivas, nunca poder excessivo.

## Classes (exatamente 10)
| Classe | Papel | Estilo | Habilidade (original do Chiqueiro) |
|---|---|---|---|
| Guerreiro | Tanque | corpo a corpo | Investida do Javali: golpe esmagador ×2,6 |
| Paladino | Híbrido | corpo a corpo | Martelo da Aurora: dano ×2,0 + cura |
| Caçador | Dano | distância | Chuva de Flechas: atinge todos ×1,4 |
| Ladino | Dano | corpo a corpo (crítico 20%) | Golpe Traiçoeiro: crítico garantido ×3,4 |
| Sacerdote | Suporte | magia | Prece da Lavagem Bendita: cura 55% |
| Xamã | Híbrido | magia | Totem do Trovão: raios em todos ×1,5 |
| Mago | Dano | magia | Bola de Fogo Defumada ×3,2 |
| Bruxo | Dano | magia | Maldição da Lavagem Podre: dreno ×2,4 |
| Druida | Híbrido | magia | Raízes do Bosque: todos ×1,3 |
| Monge | Híbrido | artes marciais, o mais rápido | Palma dos Mil Focinhos: 5 golpes ×0,8 |

O **Monge** é original do Chiqueiro: treinou no Mosteiro do Focinho Sereno e luta de punhos enfaixados, sem arma, com o ataque mais rápido do jogo (0,9 s) e combos.
Os números estão em `shared/classes.ts`. As especializações (2 por classe) ficam para a Fase 4.

## Progressão
- XP para o próximo nível: `60 × nível^1,55` (nível 1→2 = 60 XP ≈ 5 lodos). Nível máximo: 60.
- Os atributos crescem por nível conforme a classe. Os equipamentos somam ataque e defesa.
- A vida regenera 12% a cada onda vencida e enche ao voltar à vila. Ao ser nocauteado, o personagem volta à vila **sem perder nada**, porque o jogo é idle.

## Combate idle
- Ondas de 1 a 3 monstros. O herói ataca o primeiro da fila no seu intervalo; cada monstro ataca no seu próprio ritmo.
- Dano: `ataque × (0,85 a 1,15) × (1,75 se crítico) × 60 / (60 + defesa)`, com mínimo de 1 (60 de defesa = metade do dano; ninguém fica imune).
- Grupos de até 5: +15% de XP e ouro por companheiro caçando na mesma região.
- Chefe da Live: chefe coletivo durante a live, vida compartilhada pela força de quem caça, 10 minutos; recompensa para todos, peça para os 3 maiores danos.
- A habilidade é manual. Se ficar pronta e ninguém usar, dispara sozinha 6 s depois.
- A poção de lavagem cura 40% da vida. Todo personagem começa com 3.

## Regiões
| Região | Nível | Estado |
|---|---|---|
| Vila do Chiqueiro | — | pronta (hub social) |
| Bosque dos Lodos | 1 | **jogável**: Lodinho, Cogumelo Rabugento, Lodo Ancião (raro, 6%) |
| Minas Esquecidas | 5 | planejada (mineração) |
| Caverna do Rei Javali | 10 | planejada (primeira masmorra e chefe com fases) |
| Fortaleza dos Porcos Sombrios | 15 | planejada (desafio coletivo) |

## Itens e economia
- Raridades: comum, incomum, raro, épico e lendário.
- Fontes de ouro: monstros. **Escoadouro previsto** (Fase 5): loja de poções, custo de forja e aprimoramento. Por enquanto o ouro só se acumula, o que é intencional até o ciclo coleta → produção → uso ser validado.
- Materiais (Gosma, Esporo e Coração de Lodo) já caem e servirão à Ferraria.

## Integração com a live (Fase 6)
Veja TWITCH_INTEGRATION.md e KICK_INTEGRATION.md. Os comandos de chat planejados são: `!entrar`, `!personagem`, `!classe`, `!status`, `!nivel`, `!caçar`, `!grupo`, `!chefe`, `!inventario`, `!missao`, `!minerar`, `!forjar`, `!ranking` e `!pet`. Todos serão configuráveis e terão limite de uso e proteção contra duplicação.
