# Integração Twitch — plano (Fase 6)

**Estado: não iniciada. Nada aqui está implementado ou testado.**

## Pré-requisitos (dependem do Poyarex)
- App em https://dev.twitch.tv/console (Client ID + Client Secret), com URL de redirecionamento do servidor.
- Autorização OAuth da conta POYAREX com os escopos `channel:read:subscriptions`, `bits:read`, `channel:read:redemptions`, `moderator:read:followers` e `user:read:chat`.
- Um domínio HTTPS público para os webhooks do EventSub (ou o transporte WebSocket do EventSub, que dispensa domínio).

## Componentes
| Recurso | API oficial | Uso no jogo |
|---|---|---|
| LiveGate | EventSub `stream.online`/`stream.offline` + checagem periódica `GET /helix/streams` | fonte `twitch` em `server/livegate.ts` |
| Login do espectador | OAuth (Authorization Code) → `user_id` | `platform='twitch'`, `platform_user_id = user_id` |
| Chat | EventSub `channel.chat.message` | comandos `!entrar`, `!status`… |
| Seguidores | `channel.follow` (v2) | evento de boas-vindas na vila |
| Inscrições/presentes | `channel.subscribe`, `channel.subscription.gift` | contribuição para evento comunitário + cosmético |
| Bits | `channel.cheer` | eventos especiais configuráveis |
| Channel Points | `channel.channel_points_custom_reward_redemption.add` | ações leves (emote, buff curto) |

## Regras
- Os tokens ficam só no servidor. As assinaturas dos webhooks são verificadas (HMAC `Twitch-Eventsub-Message-Signature`) e mensagens repetidas são descartadas por `Message-Id`.
- Um adaptador converte cada evento para o formato interno `PlatformEvent`, igual para Twitch e Kick.
- Cada evento só será marcado como integrado depois de testado com a live real.
