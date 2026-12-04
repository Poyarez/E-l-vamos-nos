// Login "Conectar com a Twitch/Kick" (OAuth). Usa os mesmos apps e endereços de retorno do POY LIVE:
// https://DOMINIO/auth/twitch/retorno e https://DOMINIO/auth/kick/retorno. O token da plataforma é usado
// uma vez (para saber quem é) e jogado fora; o jogo só guarda o nome da conta.
import { createHash, randomBytes } from 'node:crypto';

export type Plat = 'twitch' | 'kick';
export interface AuthConfig { domain: string; twitch?: { id: string; secret: string }; kick?: { id: string; secret: string } }

const P = {
  twitch: { authorize: 'https://id.twitch.tv/oauth2/authorize', token: 'https://id.twitch.tv/oauth2/token', scope: '' },
  kick: { authorize: 'https://id.kick.com/oauth/authorize', token: 'https://id.kick.com/oauth/token', scope: 'user:read' },
} as const;
const STATE_MS = 10 * 60_000;

export const cleanDomain = (d = '') => d.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');

export function authFromEnv(env: NodeJS.ProcessEnv): AuthConfig | null {
  const domain = cleanDomain(env.LOGIN_DOMINIO);
  if (!domain) return null;
  return {
    domain,
    twitch: env.TWITCH_CLIENT_ID && env.TWITCH_CLIENT_SECRET ? { id: env.TWITCH_CLIENT_ID, secret: env.TWITCH_CLIENT_SECRET } : undefined,
    kick: env.KICK_CLIENT_ID && env.KICK_CLIENT_SECRET ? { id: env.KICK_CLIENT_ID, secret: env.KICK_CLIENT_SECRET } : undefined,
  };
}

export function createAuth(cfg: AuthConfig, f: typeof fetch = fetch, now = Date.now) {
  const states = new Map<string, { plat: Plat; verifier: string; at: number }>();
  const redirect = (plat: Plat) => `https://${cfg.domain}/auth/${plat}/retorno`;
  const sweep = () => { for (const [k, v] of states) if (now() - v.at > STATE_MS) states.delete(k); };

  return {
    enabled: { twitch: !!cfg.twitch, kick: !!cfg.kick },
    /** Endereço da tela de autorização da plataforma. */
    start(plat: Plat) {
      const c = cfg[plat];
      if (!c) return null;
      sweep();
      const state = randomBytes(24).toString('base64url'), verifier = randomBytes(48).toString('base64url');
      states.set(state, { plat, verifier, at: now() });
      const q = new URLSearchParams({ response_type: 'code', client_id: c.id, redirect_uri: redirect(plat), scope: P[plat].scope, state });
      if (plat === 'kick') { q.set('code_challenge', createHash('sha256').update(verifier).digest('base64url')); q.set('code_challenge_method', 'S256'); }
      return `${P[plat].authorize}?${q}`;
    },
    /** O retorno é deste jogo? (senão é do POY LIVE, que usa os mesmos endereços) */
    owns: (state: string | null) => !!state && states.has(state),
    /** Troca o código pelo nome da conta. Lança erro com mensagem para o viewer. */
    async finish(plat: Plat, code: string, state: string): Promise<{ platform: Plat; user: string }> {
      const st = states.get(state);
      states.delete(state);
      const c = cfg[plat];
      if (!st || st.plat !== plat || now() - st.at > STATE_MS || !c) throw new Error('Login expirou. Tente de novo.');
      const body = new URLSearchParams({ grant_type: 'authorization_code', code, client_id: c.id, client_secret: c.secret, redirect_uri: redirect(plat) });
      if (plat === 'kick') body.set('code_verifier', st.verifier);
      const name = plat === 'twitch' ? 'Twitch' : 'Kick';
      const rt = await f(P[plat].token, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body });
      const tok = rt.ok ? (await rt.json())?.access_token : null;
      if (!tok) throw new Error(`A ${name} recusou o login (${rt.status}).`);
      const ru = plat === 'twitch'
        ? await f('https://api.twitch.tv/helix/users', { headers: { authorization: `Bearer ${tok}`, 'client-id': c.id } })
        : await f('https://api.kick.com/public/v1/users', { headers: { authorization: `Bearer ${tok}` } });
      const u = ru.ok ? (await ru.json())?.data?.[0] : null;
      const user = plat === 'twitch' ? u?.login : u?.name;
      if (typeof user !== 'string' || !user) throw new Error(`A ${name} não disse quem é você.`);
      return { platform: plat, user: user.toLowerCase() };
    },
  };
}
