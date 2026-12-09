# Changelog

## 0.35.0 — 2026-12-09

- Efeitos de raio e sagrado mais visíveis (faíscas maiores e mais frequentes). Conferido em captura: machado (ergue e corta) e totem do Xamã.

## 0.34.0 — 2026-12-08

- **Overlay do OBS:** a arma agora segue a mão medida em cada quadro (`cf/hands.json`), como no jogo, e o rosto fica livre de frente.
- **Adagas gêmeas do Ladino:** o sprite de IA era grande demais e tapava o rosto; agora usa a arte por código, no tamanho certo.
- Conferido em captura: cetro do Sacerdote (sagrado) e adagas do Ladino (estocada).

## 0.33.0 — 2026-12-08

- **Overlay do OBS com golpe animado:** a arma prepara, corta e volta no ataque, e balança de leve parado ou andando.
- Conferido em captura no jogo: cajado do mago (ergue e dispara), espada sombria, martelo de trovão (golpe largo) e adaga de veneno, com armaduras Fúria, Arcano, Bastião e Ágil.

## 0.32.0 — 2026-12-08

- **Peitoral com emblema por estilo:** cruz de escudo (Bastião), presas (Fúria), gema brilhante (Arcano) e X de tiras (Ágil).
- **Armas com halo do elemento:** um brilho translúcido da cor do efeito contorna a arma (fogo, gelo, raio, veneno...), e armas douradas ganham faíscas. Vale também para os PNGs da overlay.

## 0.31.0 — 2026-12-08

- **Arma segue a mão de verdade:** o script das armaduras grava a posição da mão em cada quadro (`cf/hands.json`) e a arma é presa nela, em vez de flutuar. Golpes (arco da espada, machado, estocada, cajado, arco e flecha) partem da mão e voltam a ela.
- **Limites conhecidos:** a overlay do OBS ainda mostra a arma parada na mão (sem o golpe animado); o pacote de arte (Cute Fantasy) continua fora do repositório, gere com `python3 tools/build_cf_gear.py`.

## 0.30.0 — 2026-12-08

- **Silhuetas de armadura diferentes (não só cor):** cada estilo e material muda o formato da peça. Elmos: chifres (Fúria), cume alto (Bastião), capuz pontudo (Arcano), tiara (Ágil), crista, chapéu, gorjal e capuz por material. Ombreiras: espinhos, espaldares enormes, cristais flutuantes. Peito: saia de manto, barra de malha, faldões de placa, tabardo, barra serrilhada, túnica longa.
- **Animação das armas casada com o corpo:** a arma agora prepara, golpeia, firma e volta no mesmo tempo dos quadros do porquinho. Movimentos por tipo: espadas fazem arco, machados e martelos levantam e descem, adagas e cetros estocam, cajados e livros erguem e disparam, arcos puxam e soltam. Parado ou andando, a arma sobe e desce com o passo e balança de leve.

## 0.29.0 — 2026-12-08

- **Overlay do OBS com o visual do jogo:** os porquinhos da overlay agora mostram a armadura do pacote (peito, pernas, botas, cinto, luvas, ombreiras, elmo), a arma na mão e os efeitos de elemento (fogo, gelo, raio...) e de conjunto (Bastião, Fúria, Arcano, Ágil). As armas desenhadas por código vão como PNG em `client/public/weapons/hand/` (gere de novo com `tools/build_code_weapons.mts`). As camadas de armadura continuam vindo do pacote (`python3 tools/build_cf_gear.py`); sem ele a overlay mostra só o porquinho.

## 0.28.0 — 2026-12-08

- **Efeitos de elemento nas armas:** arma de fogo solta brasas e chamas, gelo solta cristais caindo, raio faísca, veneno borbulha, sagrado cintila e sombra solta fumaça roxa (`client/src/game/auras.ts`).
- **Efeitos de estilo nas armaduras:** com 3 ou mais peças do mesmo estilo o porquinho ganha aura (Bastião brilhos dourados, Fúria brasas, Arcano faíscas ciano/roxas, Ágil rastros de vento).
- **Elmos:** todos são calota que deixa olhos e focinho à mostra; o capacete do minerador e o elmo de presas também aparecem no corpo.

## 0.27.0 — 2026-12-08

- **Elmo, ombreiras, luvas e cinto agora aparecem no porquinho** (antes só peito, pernas e botas): camadas novas `h`, `s`, `g`, `t` em `tools/build_cf_gear.py`, a partir das máscaras do pacote (elmo como calota que deixa o focinho à mostra). Valem para os 6 níveis e os 4 estilos.

## 0.26.0 — 2026-12-08

- **Visual das armas novas:** conceitos por IA (`tools/art/conceito_armas_C-F.png`) e desenho por código para as 48 armas do arsenal (forma, metal, gema e efeito próprios de cada uma).
- **Visual dos 4 estilos de armadura:** conceito por IA (`tools/art/conceito_armaduras.png`) e pintura por código em `tools/build_cf_gear.py` (Bastião azul-aço com faixas e rebites, Fúria carmim com listras e espinhos nos ombros, Arcano roxo com runas ciano, Ágil verde com tiras de couro) para peito, pernas e botas. Rode `python3 tools/build_cf_gear.py` para gerar as camadas (o pacote Cute Fantasy não vai no repositório).

## 0.25.0 — 2026-12-08

- **Mais 28 armas (48 no arsenal)** com perfis opostos: lentas e esmagadoras (Espada Titã), rápidas e críticas (Adaga do Assassino), defensivas, curandeiras, de dano contínuo, de controle (gelo/atordoar). Algumas trocam defesa por ataque.
- **Armaduras com 4 estilos** (Bastião, Fúria, Arcano, Ágil) em todas as regiões, tipos e espaços (672 peças novas, forjáveis e com saque): cada peça troca defesa por um foco e **3 ou 5 peças do mesmo estilo dão bônus de conjunto**. Estilos se misturam com os talentos e a arma.

## 0.24.0 — 2026-12-08

- **Builds variadas:** 20 armas novas (`shared/arsenal.ts`), 1-2 por classe, que caem de monstros. Cada uma tem **elemento** (fogo, gelo, raio, veneno, sagrado, sombra; +40% em monstro fraco, -30% em resistente), **traço** (sangrar, envenenar, queimar, atordoar, perfurar, corrente, execução, ceifar), atributos próprios e **habilidade da arma**.
- **Segunda habilidade em cada ramo** (30 novas, `.s2`, andar 3) e três tipos novos: dano ao longo do tempo, escudo e atordoamento. Todas as habilidades aprendidas + a da arma **disparam juntas**, cada uma na sua recarga; a ativa continua sendo a que se usa à mão.
- Conceitos de arte por IA das armas novas em `tools/art` (ainda não aplicados no jogo: as armas novas usam o desenho por código).

## 0.23.0 — 2026-12-08

- **Armas com arte gerada por IA:** 11 armas (Lâmina de Magma, Lâmina Espiritual, Presa Dourada, Machado do Demônio, Martelo Consagrado, Arco de Chifre, Cajado Defumado, Cajado do Templo, Cetro do Rei, Grimório, Adagas Gêmeas) têm ícone grande no inventário e uma versão limpa de 24 px (8 cores, contorno) na mão do porquinho. As outras 14 seguem com o desenho feito por código. Fonte: `tools/art/ia_armas.png`; gerar de novo com `python3 tools/build_ai_weapons.py`.

## 0.22.0 — 2026-12-08

- **Armas redesenhadas à mão (pixel art por código):** 25 armas com formas próprias (espadas curtas e longas com serrilha e guardas diferentes, adagas, adagas gêmeas, machados simples e duplos, picareta, martelo, arco, cajados com orbe/lua/folha/cristal/totem, cetros, grimório, bastão com faixas), sombreado em 3 tons, contorno e efeitos (chamas, gelo, sombra, raio, runas, veneno, folhas).
- **Armaduras refeitas:** o pacote dá a silhueta e o jogo pinta por cima com contorno, luz e sombra, ombreiras e cinto: placas com rebites, malha, couro com costura e tecido com dobras. Tier muda a paleta (bronze, ferro, aço azul, carmim, ouro, místico) e as armaduras especiais têm paleta própria (sapo, cristal, sombria, demônio, escamas, templo, espiritual).

## 0.21.0 — 2026-12-08

- **Cada arma com forma e detalhe próprios:** as 25 armas usam uma forma do pacote (espada, machado, picareta, martelo, arco, lança, vara, tocha), metal recolorido e um detalhe desenhado em código: gema, chamas, espinhos, raio, folhas, runas, debrum dourado, veneno, gelo ou sombra; o tamanho cresce com a raridade. A arma gira no golpe e no feitiço.
- **Armaduras com emblema próprio:** cada peça ganha um emblema (ponto, cruz, losango, listra ou V) numa cor de destaque e, às vezes, debrum, desenhados em código por cima do pacote.
- A espada embutida nas folhas dos porquinhos saiu (`build_cf_pigs.py`): quem aparece com espada é quem tem arma equipada. Rode de novo `build_cf_pigs.py` e `build_cf_gear.py`.

## 0.20.0 — 2026-12-08

- **Armaduras e armas com visual do pacote Cute Fantasy (Kenmi):** peito, pernas e pés equipados agora aparecem no corpo do porquinho, como camadas desenhadas pelo pacote que você comprou (Farmer, Lumberjack, Royal e Plate, cada um em várias cores). Material x tier dá uma peça diferente (24 peitos e 24 calças diferentes, 6 sapatos), e as armaduras especiais (Colete de Sapo, Cota de Cristal, Couraça do Demônio…) têm a sua. A arma na mão usa os desenhos do pacote: espada, machado, picareta, martelo, arco, lança, bastão e tocha, escolhidos pelo nome da arma. Todo mundo vê na vila.
- Como gerar (as imagens do pacote não vão para o GitHub, é licença sem redistribuição): `python3 tools/build_cf_pigs.py && python3 tools/build_cf_gear.py` e depois `npm run build`. Sem as folhas, o jogo cai no desenho simples de antes.
- Limites: o pacote só tem 8 formas de arma e não tem camadas para capacete, ombros, luvas, cinto nem capa, então esses espaços ainda não aparecem no corpo; as 25 armas dividem as 8 formas (mais de uma arma por forma).

## 0.19.0 — 2026-12-08

- **Arma visível no porquinho:** a arma equipada aparece na mão dele na vila (todo mundo vê) e na caçada. O desenho vem do nome da arma (espada, cajado, machado ou arco) e a gema tem a cor da raridade. Some quando o porquinho está de costas. Ainda não: armadura de peito/elmo/botas desenhados no corpo (os desenhos atuais não têm camadas de roupa de combate).

## 0.18.0 — 2026-12-08

- **Eventos da Twitch (sem chaves):** o jogo lê pelo chat anônimo os subs, resubs, subs de presente, bits e raids. Sub dá 2.000 de ouro ao porquinho ligado (!porco) da pessoa, presente 1.000, bits 10 de ouro por bit (máx. 20.000). Tudo aparece no mural e na overlay (💜). Quem não está no jogo recebe o ouro ao voltar. Ainda não: follow, Kicks (Kick) e pontos do canal, que exigem login/chaves (EventSub).

## 0.17.0 — 2026-12-08

- **Overlay:** quem tem traje, montaria ou pelagem aparece com um ícone (👑🎩🎉👘🐎) antes do nome e brilho na cor do cosmético.
- **Roupas novas desenhadas:** os trajes agora têm estilos desenhados em pixel art por cima da roupa do porquinho: listras, xadrez, armadura de placas (aço com rebites) e debrum dourado, e alguns trazem capa que aparece de costas e de lado. Na loja: Traje de Circo (3.000), Manto Xadrez (3.500), Armadura de Placas Polida (6.000) e Traje da Realeza (9.000). Nas temporadas: 1º debrum dourado + coroa + capa, 2º placas + cartola + capa, 3º xadrez + capa, 4º ao 10º listras. Limite: o desenho é feito sobre a silhueta atual do porquinho, não são sprites novos quadro a quadro.

## 0.16.0 — 2026-12-04

- **Guildas** (botão 🏰 Guilda): comunidades de até 20 porquinhos. Fundar custa 500 de ouro; cada membro dá +1% de XP e ouro para todos, em qualquer região (soma com o grupo). Lista de membros com online/fora, entrar, sair (a liderança passa ao de maior nível, guilda vazia some) e `!guilda` no chat. Ficam no banco, não somem ao reiniciar.
- **Trajes cosméticos** (17º espaço, 👘 Traje): trocam a cor das roupas do porquinho (a pele e o contorno ficam) e alguns trazem chapéu (coroa, cartola, chapéu de festa). Na loja: Traje Carmesim e Traje Esmeralda (2.500) e Traje de Gala com Cartola (4.000). Nas temporadas, o top 10 também leva um traje da cor daquela temporada: 1º com coroa, 2º com cartola, 3º com chapéu de festa, 4º ao 10º sem chapéu. Todo mundo vê.
- **Prêmios exclusivos de temporada:** ao encerrar a temporada N, o top 10 leva ouro e itens que só existem naquela temporada e nunca mais são distribuídos: 1º = montaria exclusiva (+6% XP e ouro, uma bicho diferente por temporada) e Pelagem de Ouro; 2º = Pelagem de Prata; 3º = Pelagem de Bronze; 4º ao 10º = Pelagem de Participante. Cosméticos ficam no novo 16º espaço (✨ Cosmético) e tingem o porquinho para todo mundo ver. A loja não compra esses itens; dá para vender no Leilão. Há prêmios prontos para 40 temporadas, depois só ouro.
- **Temporadas:** cada abate também conta para a temporada. O ranking da temporada aparece na Praça (Mural), no painel do personagem, na overlay e no `!temporada`. O streamer encerra pelo painel (🏅 Temporada): top 10 ganha ouro (5.000 / 3.000 / 1.500 / 500), os abates da temporada zeram e o nível e o resto ficam. Não vira sozinha: quem decide quando é você.
- **Guilda: sigla, chat, entrada e expulsão:** a guilda tem uma sigla de 2 a 4 letras que aparece embaixo do nome do porquinho (vila, caçada e overlay). O líder escolhe entre entrada livre ou só com pedido aprovado por ele, aceita ou recusa pedidos e pode expulsar membros. Expulso (ou banido) deixa de contar e de receber o bônus. Chat da guilda dentro do painel, com as últimas 30 mensagens. Os pedidos de entrada e o chat ficam só na memória do servidor.
- **Montarias** (15º espaço do Inventário, 🐎): o porquinho anda montado, na vila (todo mundo vê) e na caçada. Vaca Mansa (+4% ouro, 1.500 na Lavagem & Cia.) e Javali de Guerra (+5% XP e +1% crítico, raro dos Javalis da Guarda e do Rei Javali).
- **Chefe e duelos na overlay:** quando o Chefe da Live aparece, ele surge no palco com barra de vida e quem está lutando contra ele corre até lá e ataca. Duelos pelo chat: `!duelo nome` desafia e o outro digita `!aceitar` (vale por 60 s, 60 s de descanso entre duelos); os dois se encontram no palco, trocam golpes com números de dano e um cai.
- **Overlay estilo StreamAvatars:** os porquinhos de quem está no jogo (inclusive quem entrou só pelo chat com !entrar) andam numa faixa no rodapé da tela, com nome e mascote, e o que a pessoa digita no chat aparece num balão em cima dela. O ranking e o mural ficaram menores e foram para os cantos da direita, para não cobrir o jogo que o streamer está jogando. Opções: `ava`, `altura`, `palco=0`, `w=palco`.
- **Overlay mais personalizável:** `&sem=raid,online,top` esconde partes, `&top=10` mostra até 10 no ranking, `&cor=ff66aa` troca a cor de destaque (além de `?w=`, posições e `zoom`, que já existiam).
- **!entrar no chat:** entra sem abrir o jogo; quem não tem porquinho ganha um com o nome do chat e classe sorteada, e já sai caçando se a live estiver no ar. **!pet** (ou !mascote): o mascote faz graça num balão.
- **Painel do streamer, moderação:** busca de jogador por nome (nível, ouro, abates, onde está, contas ligadas), presentes de ouro e item, banir e desbanir (o banido sai na hora e não entra nem pelo aparelho, nem pela Twitch/Kick, nem pelo !porco), e um registro das ações do painel.

## 0.15.0 — 2026-12-04

- **Mascotes** (14º espaço do Inventário, 🐾): o bichinho fica ao lado do porquinho na vila (todo mundo vê) e na caçada, com bônus pequeno. Franguinha Caipira (+2% XP, 250 de ouro) e Galinha Pintadinha (+3% ouro, 600) na Lavagem & Cia.; Lodinho de Estimação (+3 de vida entre ondas, raro nos lodos do Bosque); Leitão Negro (+3% XP e ouro, cai do Rei Javali); Gato do Celeiro (+2% crítico, 30% de chance para quem deu mais dano no Chefe da Live).
- **Grupos** (botão 👥 Grupo): até 5 porquinhos. Convide quem está na vila; o convidado recebe um aviso com Entrar/Agora não. Caçando na mesma região, cada companheiro dá +15% de XP e ouro. Os grupos ficam só na memória do servidor (somem ao reiniciar).
- **Chefe da Live (coletivo):** aparece sozinho depois de 20 minutos de live e a cada 40 minutos, ou pelo botão "Chamar o chefe agora" no painel do streamer. A vida é compartilhada e cresce com a força de quem está caçando; todo dano das caçadas, em qualquer região, acerta ele. Dura 10 minutos (o tempo para se a live cair).
  - Faixa no topo da tela (vila e caçada) com vida, tempo, quantos estão lutando e o seu dano; tocar abre o ranking de dano e o histórico das últimas batalhas.
  - Na caçada, o chefe aparece gigante ao fundo e pisca a cada golpe; a câmera treme quando ele chega.
  - Vitória: todo mundo que lutou ganha XP e ouro pelo nível, os 3 maiores danos ganham uma peça de equipamento da sua faixa de nível e quem lutou junto com o grupo ganha +25%. Quem já saiu do jogo recebe o ouro.
  - Histórico salvo no banco (chefe, data, vitória ou fuga, participantes e dano).
  - Overlay do OBS mostra o chefe com a barra de vida; o painel mostra o estado.
- **Aprimorar itens (+1 a +5):** no Inventário, escolha uma peça da mochila e toque em 🔨 Aprimorar (só na vila). Cada nível soma 10% do ataque/defesa da peça (no mínimo +1). Custa ouro, que sai da economia, e a chance cai a cada nível (100%, 90%, 75%, 60%, 45%); falhar perde só o ouro, nunca o item. O +N aparece no item, na mochila e no Leilão (a peça vai com o aprimoramento).
- **Conquistas:** 15 metas de longo prazo (abates, nível, chefes de região, Chefes da Live, itens criados, lotes vendidos no Leilão e abates em grupo), cada uma com ouro de recompensa, paga uma vez só. Lista com barra de progresso no painel Personagem; ao completar, aviso para você e no mural/overlay.
- **Comandos de chat de consulta:** `!status` (ou `!nivel`, `!personagem`), `!classe`, `!inventario`, `!missao`, `!ranking`, `!chefe`, `!grupo` e `!forjar`/`!minerar`. A resposta aparece num balão em cima do porquinho, para todo mundo ver. Proteção contra spam: o mesmo comando, por pessoa, só a cada 10 s. O streamer desliga os que quiser com `CHAT_COMMANDS_OFF` no `.env`.

## 0.14.0 — 2026-12-04

- **Casa de Leilões** (botão ⚖️ Leilão): os jogadores vendem itens entre si. O preço é pelo lote inteiro, quem vende paga 5% de taxa (o ouro sai da economia), até 10 anúncios por porquinho e dá para cancelar e receber o item de volta. Quem vende recebe o ouro mesmo offline. A busca mostra quando um item serve para a sua classe.
- **Profissões que se completam.** Cada profissão de criação faz um componente: Lingote Temperado (Ferraria), Couro Curtido (Couraria), Linha Encantada (Alfaiataria), Gema Lapidada (Joalheria) e Óleo Arcano (Alquimia), um por região a partir da Caverna.
- A partir da Caverna, as peças pedem o componente de **outra** profissão: Ferraria precisa de Couro Curtido, Couraria de Linha Encantada, Alfaiataria de Gema Lapidada e Joalheria de Lingote Temperado. A partir do Vulcão, todas pedem também Óleo Arcano, e o Elixir Ancestral pede Gema Lapidada. Com só 2 profissões ninguém fecha o ciclo sozinho: o resto vem do Leilão.
- Na Oficina, o componente que vem de outra profissão aparece marcado com ⚖️ e o nome dela.

## 0.13.0 — 2026-12-04

- **Equipamento como nos MMOs: 13 espaços.** Cabeça, pescoço, ombros, capa, peito, mãos, cintura, pernas, pés, anel, berloque, arma e mão secundária, em volta do porquinho na ficha do Inventário.
- **Tipos de armadura:** tecido (Mago, Bruxo, Sacerdote), couro (Ladino, Druida, Monge), malha (Caçador, Xamã) e placas (Guerreiro, Paladino). Cada classe veste o seu tipo e os mais leves. Mão secundária: escudo (Guerreiro, Paladino, Xamã), grimório (Mago, Bruxo, Sacerdote, Druida) ou punhal (Ladino, Caçador, Monge).
- **Um conjunto por região** (6 regiões, 216 peças novas), da raridade comum à épica. Caem dos monstros da região (3%, elites 12%, chefes 50%, quase sempre do seu tipo de armadura) e as profissões criam.
- **8 profissões, só 2 por porquinho.** Criação: Ferraria (placas, malha, armas, escudos, punhais), Couraria (couro), Alfaiataria (tecido, capas, grimórios), Joalheria (anéis, berloques, amuletos, relíquias) e Alquimia (poções). Coleta: Mineração, Esfolamento e Herbalismo dão uma unidade a mais do material que cai (25% a 75% conforme o nível) e sobem sozinhas enquanto você caça. Aprenda e abandone na **Oficina de Profissões** (Ferreira Brasa); abandonar perde a prática.
- **Dificuldade maior.** A defesa agora reduz o dano em porcentagem (60 de defesa = metade do dano) em vez de subtrair, então ninguém fica imune. Pela simulação, sem equipamento as regiões a partir das Minas derrubam quase todo mundo; com o conjunto da região anterior dá para avançar; com o da região atual e talentos, fica estável. O Bosque dos Lodos ficou um pouco mais fácil para quem está começando.
- **Talentos mais profundos:** 51 pontos no nível 60 (não dá para completar 2 ramos), um nó de **escolha exclusiva** por ramo (é um ou outro) e uma **maestria** final com um preço (um atributo negativo). Pontos de quem já tinha talentos voltam de graça para redistribuir.
- Inventário em ficha, no estilo dos MMOs: atributos completos ao lado, mochila em grade e comparação com o item equipado.
- Quem já tinha um porquinho: a armadura antiga vai para o peito; capacete e elmo para a cabeça; mantos e capa para a capa.

## 0.12.0 — 2026-12-04

- Live e chat dentro do jogo: janela ao lado do jogo (embaixo no celular) com o vídeo e o chat oficiais da Twitch ou da Kick, trocando por abas. O jogo encolhe para caber ao lado. Não recarrega ao ir da vila para a caçada; fechar tira o vídeo (sem som de fundo). Aberta por padrão no computador, fechada no celular; o jogo lembra a escolha.
- Botão ↗ abre o chat numa janela própria da Twitch/Kick, para quando o navegador não deixa entrar na conta pelo chat dentro do jogo.
- Os canais vêm de `TWITCH_CHANNEL` e `KICK_CHANNEL` no `.env` (padrão: poyarex).

## 0.11.1 — 2026-12-04

- Login pela Twitch/Kick de quem ainda não tem porquinho: a tela de criação agora mostra "Conectado pela Twitch/Kick como fulano", some com os botões de login e já preenche o nome. Antes parecia que o login tinha falhado e voltado para o começo.

## 0.11.0 — 2026-12-04

- Builds: novo espaço de **amuleto**. 30 Relíquias (uma por ramo de talento, só da classe, com os atributos do ramo e +8% de poder da habilidade), 10 armas de classe e 7 amuletos para qualquer classe (caem dos monstros; a Ferradura é vendida na loja). Os bônus de itens somam com os de talentos (vida, ataque, defesa, crítico, velocidade, roubo de vida, esquiva, regeneração, ouro, XP, poder e recarga).
- A Ferraria mostra primeiro os itens da sua classe e esconde os das outras; o equipamento recusa item de outra classe.
- Monstros elite a partir da 3ª onda (8%): Blindado, Furioso, Gigante, Vampírico (se cura ao acertar) e Veloz, com brilho, aura e nome colorido; dão 2,5x XP e ouro e uma segunda rolagem de saque.
- Monstros mais vivos: sombra no chão, respiração, voadores flutuando, preparação antes do ataque e explosão ao morrer.
- Cenário mais vivo: borboletas, bandos de pássaros com sombra, fumaça nas chaminés e na forja (com fagulhas), ondinhas no lago. Nas caçadas: neblina no chão, gotas pingando nas minas, brasas e cinzas no vulcão, cinzas na fortaleza e espíritos subindo no templo.
- Balanceamento conferido por simulação (10 classes x 3 ramos x 6 regiões): talentos e relíquia aumentam a sobrevivência e 10–20% dos abates por minuto, sem deixar as regiões triviais. Monstros não mudaram.

## 0.10.0 — 2026-12-04

- Árvores de talento e de habilidades: 3 ramos por classe (30 ramos, 150 nós), 1 ponto por nível a partir do 2 (59 no nível 60, menos que o total: tem que escolher).
- Cada ramo: 4 talentos passivos (vida, ataque, defesa, crítico, velocidade, roubo de vida, esquiva, regeneração, ouro, XP, poder e recarga da habilidade) e 1 habilidade nova; nós mais fundos pedem 3, 6, 10 e 15 pontos no ramo.
- A habilidade ativa pode ser a da classe ou qualquer habilidade de ramo aprendida; pontos extras nela dão +15% de poder cada.
- Refazer talentos custa 25 de ouro por nível. Tudo validado no servidor; a caçada em andamento já usa os talentos novos.
- Música mais calma: faixas "Chill", "Clearing" e "Mystical" do Ninja Adventure (CC0), com tom mais grave, mais lentas e sem os agudos (de ~20% para 2–4% de energia acima de 3 kHz); volume menor.

## 0.9.1 — 2026-12-04

- "Entrar com a Twitch/Kick" (OAuth) sem código: usa os mesmos apps e endereços de retorno do POY LIVE (`https://DOMINIO/auth/{twitch,kick}/retorno`). O token da plataforma é usado uma vez e descartado; o jogo guarda só o nome da conta.
- A conta entra direto no porquinho dela em qualquer aparelho, liga ao porquinho deste aparelho ou fica esperando a criação. O balão do chat funciona sem `!porco`.
- Com `LOGIN_DOMINIO` no `.env` (copiado do `login.dominio` do POY LIVE pelo `iniciar-live.bat`), o link público é o ngrok nesse domínio fixo. O jogo repassa para o site do POY LIVE (porta 8091) tudo que não é dele, inclusive o retorno de login do POY, então `/conta/` continua funcionando.
- Sem domínio ou sem ngrok: link do Cloudflare e o `!porco CODIGO` como antes.

## 0.9.0 — 2026-12-04

- Chat da live dentro do jogo: o servidor lê o chat da Twitch (IRC anônimo) e da Kick (WebSocket público do site, chave consultada antes de cada conexão), sem nenhuma chave.
- `!porco CODIGO` liga a conta do chat ao porquinho (código de 6 letras no cartão do personagem, troca depois de cada uso); depois, cada mensagem vira um balão em cima dele, na vila e na caçada.
- Login pela conta da Twitch/Kick em outro aparelho: a tela de criação pede um código, o viewer digita `!porco CODIGO` no chat com a conta ligada e o porquinho abre; o aparelho fica lembrado. Login com botão OAuth fica para quando houver domínio fixo.
- Comandos no chat: `!cacar` (melhor região liberada), `!vila`, `!pocao`.
- `iniciar-live.bat` extrai sozinho o `cf-porquinhos.zip` (pasta do jogo, pasta de cima ou Downloads) e avisa quando os porquinhos novos faltam.

## 0.8.1 — 2026-12-04
- Guia para os espectadores em `/como-jogar.html` (servido pelo próprio jogo).
- Overlay: ranking no topo ao centro e mural no meio à esquerda por padrão (não cobre mais minimapa/QR code); posição e tamanho por `?rank=`, `?feed=` e `?zoom=`.
- `configurar-pc.bat`: copia as chaves da Twitch e da Kick do POY LIVE para o `.env` e cria a fonte do overlay no OBS pela WebSocket do OBS. 31 testes.

## 0.8.0 — 2026-12-03 (conteúdo para o mês)
- **Progressão mais longa:** a curva de XP passou de `60·N^1,55` para `100·N^2,3`. Pela simulação: nível 5 na 1ª hora, nível 10 em ~2–4 h de live, nível 30 em ~20–30 h e nível 60 em ~100 h. As recompensas de XP das missões acompanham a curva. Ninguém perde nível.
- **Fortaleza dos Porcos Sombrios** (nível 15+): Caveira Sombria, Olho Vigia, Alma Penada e o chefe **Ciclope Demônio**.
- **Vulcão da Brasa Eterna** (nível 22+): Chama Viva, Dragãozinho, Lagarto Brasa e o chefe **Brasa Ancestral**.
- **Templo dos Espíritos** (nível 30+): Serpente do Templo, Coruja Sábia, Fogo-Fátuo e o chefe **Espírito Ancestral**.
- 23 itens novos, incluindo os primeiros **lendários** (Presa Dourada e Manto do Fundador), que exigem materiais de todos os chefes. 14 receitas e 9 contratos novos. Novo título: Mito Imortal do Chiqueiro (10 000 abates). 30 testes.

## 0.7.0 — 2026-12-03
- **Caverna do Rei Javali** (nível 10+): Javali da Guarda, Urso Capanga e Fera das Presas. A cada 6 ondas o **Rei Javali** aparece sozinho; com metade da vida ele fica **furioso** (ataca 35% mais rápido e 25% mais forte). Derrubá-lo vai para o mural e o overlay.
- 7 itens novos (Presa de Javali, Pele de Urso, Coroa Amassada, Elmo e Machado de Presas, Manto e Cetro do Rei) e 4 receitas na Ferraria.
- 3 contratos novos no Quadro de Missões, incluindo "Abaixo o Rei!".
- **Guilda dos Ofícios:** 7 títulos por total de abates (só honra, sem poder), anunciados no mural e no overlay, e ranking por abates. 29 testes.

## 0.6.1 — 2026-12-03
- **Evento do Palco:** o streamer liga XP e ouro em dobro por 15/30/60 min no painel; aparece no jogo, no Palco e no overlay.
- **Ferraria da Brasa:** 8 receitas que transformam materiais das caçadas + ouro em equipamento.
- **Quadro de Missões:** 7 contratos repetíveis (um por vez), progresso salvo e recompensa de XP, ouro e itens. 27 testes.

## 0.6.0 — 2026-12-03 (pronto para a live)
- **LiveGate real:** Twitch (Helix) e Kick (API pública) pelo servidor, com credenciais no `.env`; **chave manual** do streamer no painel `/admin.html` (senha `ADMIN_TOKEN`, desliga sozinha após 8 h).
- **Painel do streamer:** ligar/pausar o mundo, avisos para todos os jogadores, quem está online e mural de acontecimentos.
- **Overlay do OBS** (`/overlay.html`): ranking com medalhas e mural (chegadas, níveis, itens raros, avisos).
- **Loja Lavagem & Cia.:** comprar poções e equipamentos básicos, vender saque. **Mural dos Heróis** na praça.
- **Minas Esquecidas** (nível 5+): Toupeira, Morcego, Caveira e o raro Ciclope, 8 itens novos, cenário e música próprios.
- **Nocaute:** descansa 15 s e volta sozinho à caçada (também com a aba fechada); opção "Ficar na vila".
- **Equilíbrio:** regeneração entre ondas 12% → 30%, mago mais resistente.
- **Correção:** a primeira onda de monstros ficava invisível (eventos chegavam antes da cena abrir).
- **Desempenho:** presença só com mudanças (150 jogadores: 12,7 MB/s → 0,22 MB/s), gzip e cache dos arquivos.
- **Código de recuperação** para jogar o mesmo porquinho em outro aparelho.
- Backups automáticos do banco, `iniciar-live.bat`/`.sh` e guia `docs/LIVE.md`. 24 testes.

## 0.5.2 — 2026-12-03
- Tela de **Créditos** no menu da vila: Kenmi (Cute Fantasy, quando presente), Ninja Adventure (CC0) e os artistas do LPC.
- Vitória dos porquinhos CF: parado com cara feliz (o pulo do pacote quebrava ao esticar o corpo).

## 0.5.1 — 2026-12-03
- Porquinhos do Cute Fantasy mais altos (tronco e pernas alongados, pancinha) com cabeça maior (olhos com brilho, focinho com narinas).
- Iluminação: volume redondo com luz de cima-esquerda na cabeça, focinho e chapéus; luz e sombra nas bordas das roupas; sombra da cabeça no tronco.

## 0.5.0 — 2026-12-03
- Porquinhos sobre o **Cute Fantasy RPG** (Kenmi, licença comprada): corpo, roupas, espada, arco e animações do pacote, com cabeça de porquinho e chapéus próprios (estilo Ninja Adventure), 6 pelagens, piscar, feliz, dor e nocaute.
- `tools/build_cf_pigs.py` gera as folhas em `client/public/cf/` a partir de `vendor/cute_fantasy/` (ambos fora do git: a licença proíbe redistribuir). O jogo detecta `cf/manifest.json`; sem ele, volta ao LPC.

## 0.4.1 — 2026-12-03
- Removido o Mana Seed (licença proíbe uso em jogos feitos com IA). O jogo volta aos porquinhos LPC.
- Cabeças de porquinho próprias (6 pelagens × 6 expressões) separadas em `tools/pig_heads.py`.

## 0.4.0 — 2026-12-02
- Porquinhos sobre o Mana Seed Character Base (demo): cabeça de porco própria, pancinha, 6 pelagens, roupa/chapéu/arma/escudo por classe, guarda de combate, 2 golpes, estocada e quadro caído.
- `tools/build_manaseed.py` gera as folhas em `client/public/ms/` (fora do git por licença); o jogo detecta e usa, senão volta ao LPC.
- Personagens agora na mesma escala de pixel dos cenários (4x).
- Rosto redesenhado (olhos com brilho, focinho marcado) e expressões: piscar, determinado, dor, feliz e nocaute.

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
