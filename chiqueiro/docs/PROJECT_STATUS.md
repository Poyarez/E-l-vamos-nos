# Situação do projeto

## Atualização 0.15.0 (dez/2026)
- **Pronto e testado (49 testes automáticos + navegador):** 10 classes com 3 ramos de talento cada (escolhas exclusivas e maestrias), 13 espaços de equipamento com tipos de armadura, conjunto por região, 8 profissões (só 2 por porquinho) que dependem umas das outras, Casa de Leilões entre jogadores, grupos de até 5, Chefe da Live coletivo, conquistas, aprimoramento de itens (+1 a +5), comandos de chat de consulta com ranking, recompensa e histórico, live e chat da Twitch/Kick dentro do jogo, login Twitch/Kick, overlay do OBS e painel do streamer.
- **Defesa em porcentagem:** o dano é `ataque × (0,85 a 1,15) × (1,75 se crítico) × 60 / (60 + defesa)`.
- **Pendente:** eventos da live (seguidor, inscrição, presente, Bits, Kicks, Channel Points), guildas, temporadas, mascotes, montarias, equipamento visível no porquinho, moderação e logs no painel, overlay personalizável.
- **Não testado com as APIs reais da Twitch e da Kick** (faltam credenciais) nem com jogadores de verdade (o equilíbrio veio de simulação).

## Atualização 0.8.0 — pronto para a primeira live (dez/2026)
- Como rodar na live: [LIVE.md](LIVE.md).
- Funcionando de verdade: LiveGate por Twitch/Kick (quando houver credenciais) ou chave manual do streamer; painel `/admin.html`; overlay do OBS; loja; Ferraria; Quadro de Missões; evento de XP em dobro no Palco; Minas Esquecidas; Caverna do Rei Javali, Fortaleza, Vulcão e Templo, cada um com chefe de 2 fases; Guilda com títulos; retorno automático após nocaute; código de recuperação; backups.
- Testado: 30 testes automáticos (inclui APIs Twitch/Kick simuladas, painel, loja, nocaute, evento, ferraria, missões, chefes e consistência dos dados), navegador 1280×720 e iPhone na horizontal, carga de 150 e 300 jogadores simulados sem erros.
- **Não testado com as APIs reais da Twitch e da Kick** (faltam as credenciais). Até lá, use a chave manual.
- Ainda em construção: eventos automáticos do Palco (seguidores/subs), login Twitch/Kick e comandos de chat.

_Atualizado em 2026-12-02. Fases 1, 2 e 3, com a arte refeita em pixel art._

## Atualização: arte final da demonstração (dez/2026)
- Personagens: **porquinhos do LPC** (10 classes, 6 cores de pelo, 6 moradores) com contorno preto e cores vivas; animações de andar, golpe, magia, tiro e dano em 4 direções.
- Vila vista de cima e Bosque dos Lodos com o pacote **Ninja Adventure (CC0)**: tiles, monstros, efeitos e músicas. Vila com lago, jardim, curral com porcos, galinhas e vaca andando, bandeiras, adereços e sombras de nuvens.
- Créditos do LPC em `client/public/lpc/CREDITS.csv`, exibidos na tela de Créditos do jogo.
- Testado no navegador (criação, vila, portal, caçada, habilidade) e com 15 testes automáticos.

## O que foi desenvolvido

**Fase 1 (fundação)**
- Projeto Phaser 3 + TypeScript (Vite) e servidor Node.js com WebSocket (`ws`) e SQLite (`node:sqlite`), com migrações versionadas.
- Regras puras e compartilhadas em `shared/`: as 10 classes, a curva de XP, os atributos, o dano, o saque e a simulação de caçada.
- **LiveGate** no servidor: online/offline/sem resposta por plataforma, tolerância de 90 s para falhas passageiras e registro das transições na tabela `livegate_log`.
- Proteções: validação de toda mensagem, limite de 20 mensagens por segundo por conexão, mensagens de no máximo 4 KB, nome único, identidade guardada como hash.

**Fase 2 (Vila do Chiqueiro)**
- Rua de 3200 px com parallax em 6 camadas: céu, nuvens, montanhas com castelo e moinho, colinas, casas ao fundo, rua e primeiro plano.
- Oito pontos de interesse: Portal das Regiões, Ferraria, Loja, Praça com fonte, Quadro de Missões, Guilda dos Ofícios, Palco de Eventos e Caverna do Rei Javali.
- Seis moradores (NPCs) com roupas próprias e falas em balões. Ambiente vivo com fumaça, água, vaga-lumes, tochas, portal girando, lampiões e bandeiras.
- Personagem montado por partes e animado (respirar, piscar, andar com balanço, orelhas). Movimento por teclado (A/D ou setas) ou por toque/clique.
- **Jogadores reais** conectados aparecem andando na vila (presença pelo servidor). Nenhum jogador é simulado.
- Interface em HTML/CSS: cartão do herói, indicador do LiveGate, painéis de pergaminho, Personagem, Inventário (equipar e desequipar funcionam de verdade) e layout para celular.

**Fase 3 (vertical slice)**
- Criação de personagem: nome, uma das 10 classes, 6 cores e 3 estilos de olhos, com prévia animada que demonstra a habilidade de cada classe.
- Ciclo completo: vila → portal → Bosque dos Lodos → ondas de monstros → XP, ouro e saque → subir de nível → voltar à vila. Tudo é calculado e salvo no servidor.
- Combate automático com a habilidade especial manual (se ninguém apertar, ela dispara sozinha 6 s depois de ficar pronta) e poção manual.
- Efeitos especiais próprios para as 10 classes, números de dano em estilo quadrinho, críticos, moedas, saque colorido por raridade e histórico do combate.
- A caçada continua com a aba fechada (idle) e **pausa** se a live cair.

## O que foi testado

- `npm test`, com **15 testes passando** (os de arte agora conferem todos os quadros dos porquinhos, dos monstros e dos efeitos):
  - as 10 classes exatas;
  - curva de XP e subida de vários níveis de uma vez;
  - limites de dano e bônus de equipamento;
  - validação de nome;
  - simulação: toda classe derrota monstros;
  - recarga da habilidade e deslocamento do relógio na pausa;
  - LiveGate: Twitch ou Kick online, ambas offline, falha temporária dentro e fora da tolerância, sem fontes = pausado, registro de transições;
  - validação das 143 texturas SVG;
  - **ciclo completo via WebSocket**: criar, rejeitar dados inválidos e nomes repetidos, caçar, ganhar XP, pausar quando a live cai, recusar caçada offline, reconectar e recuperar o personagem salvo.
- `tsc --noEmit` sem erros.
- Navegador real (Chromium via Playwright), em 1280×720 e em iPhone na horizontal: criação, vila, portal, caçada e habilidade, sem erros de JavaScript no console. As capturas estão em `docs/screenshots/`.

## Pendente / incompleto

- **Twitch e Kick: nada integrado ainda (Fase 6).** Hoje a identidade é **local** (um token no navegador) e o LiveGate só tem a fonte de desenvolvimento `LIVEGATE_DEV`. Para integrar é preciso criar os aplicativos e obter credenciais nas duas plataformas.
- Todos os prédios da vila funcionam. No Palco, só os eventos automáticos (seguidores/subs) avisam que estão "em construção".
- As 6 regiões estão abertas (1+, 5+, 10+, 15+, 22+, 30+).
- Ainda não existem: especializações das classes, equipamento restrito por classe, equipamento visível no personagem, chefes, grupos, missões, profissões, títulos, mascotes, montarias, overlay do OBS, painel administrativo e backups automáticos.
- Música e sons ainda não existem.
- Celular em modo retrato funciona, mas o canvas fica pequeno (o formato é 16:9). O ideal é usar o celular na horizontal.

## Problemas encontrados

- O `node:sqlite` ainda é experimental no Node 22 e imprime um aviso ao iniciar. Ele não afeta o funcionamento.
- Um SVG com atributo repetido não carregava. Agora o teste `tests/textures.test.ts` valida todas as 143 texturas.

## Próxima entrega

1. Sua validação visual da vila e da caçada (ajustes de arte e ritmo).
2. Fase 4: especializações e equilíbrio das 10 classes, além de equipamento visível no personagem.
3. Em paralelo, se você aprovar: criar os apps de desenvolvedor na Twitch e na Kick para começar a Fase 6 (LiveGate real e login).
