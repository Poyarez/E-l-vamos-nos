# Integração Kick — plano (Fase 6)

**Estado: não iniciada. Nada aqui está implementado ou testado.**

A Kick tem API pública oficial com OAuth 2.1 (PKCE) e webhooks. Os eventos **não** são idênticos aos da Twitch, por isso tudo passa pelo mesmo adaptador `PlatformEvent`. A disponibilidade de cada evento será conferida na documentação oficial vigente (https://docs.kick.com) no início da Fase 6.

## Pré-requisitos (dependem do Poyarex)
- App de desenvolvedor na Kick (Client ID/Secret) e URL de redirecionamento.
- Autorização da conta POYAREX com os escopos de leitura de canal, chat e eventos.
- URL HTTPS pública para receber os webhooks.

## Componentes
| Recurso | Fonte oficial (a confirmar) | Uso no jogo |
|---|---|---|
| LiveGate | evento de status da live + consulta do canal | fonte `kick` em `server/livegate.ts` |
| Login do espectador | OAuth → `user_id` | `platform='kick'` |
| Chat | webhook de mensagem de chat | comandos |
| Seguidores | webhook de follow | boas-vindas |
| Inscrições/presentes | webhooks de assinatura e presente | eventos comunitários |
| Kicks | evento de Kicks, se a API oferecer | equivalente aos Bits |

## Regras
- Verificação da assinatura dos webhooks com a chave pública da Kick e descarte de duplicatas.
- Se um tipo de evento não existir na Kick, o jogo oferece uma alternativa equivalente (por exemplo, comandos de chat) para que os espectadores das duas plataformas tenham as mesmas oportunidades.
