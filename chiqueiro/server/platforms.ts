// Fontes reais do LiveGate. Tudo roda só no servidor: client_id/secret ficam no .env e nunca vão ao navegador.
// Twitch: Helix GET /streams (token de app via client_credentials). Kick: API pública GET /public/v1/channels.
import type { LiveSource } from './livegate.ts';

type Fetch = typeof fetch;
const TIMEOUT_MS = 8000;

/** Token de app (client_credentials) com cache até expirar; `reset` força renovar após um 401. */
function appToken(url: string, clientId: string, secret: string, f: Fetch) {
  let token: string | null = null;
  let until = 0;
  return {
    async get() {
      if (token && Date.now() < until) return token;
      const r = await f(url, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'client_credentials', client_id: clientId, client_secret: secret }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!r.ok) throw new Error(`token HTTP ${r.status}`);
      const j = (await r.json()) as { access_token?: string; expires_in?: number | string };
      if (!j.access_token) throw new Error('token sem access_token');
      token = j.access_token;
      until = Date.now() + Math.max(60, Number(j.expires_in) || 3600) * 1000 - 60_000;
      return token;
    },
    reset() { token = null; },
  };
}

async function authed(tok: ReturnType<typeof appToken>, url: string, headers: Record<string, string>, f: Fetch) {
  for (let attempt = 0; ; attempt++) {
    const r = await f(url, { headers: { ...headers, authorization: `Bearer ${await tok.get()}` }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (r.status === 401 && attempt === 0) { tok.reset(); continue; }
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  }
}

export function twitchSource(o: { clientId: string; secret: string; login: string }, f: Fetch = fetch): LiveSource {
  const tok = appToken('https://id.twitch.tv/oauth2/token', o.clientId, o.secret, f);
  const url = `https://api.twitch.tv/helix/streams?user_login=${encodeURIComponent(o.login.toLowerCase())}`;
  return {
    platform: 'twitch',
    async check() {
      const j = (await authed(tok, url, { 'client-id': o.clientId }, f)) as { data?: { type?: string }[] };
      if (!Array.isArray(j.data)) throw new Error('resposta inesperada da Twitch');
      return j.data.some((s) => s.type === 'live');
    },
  };
}

export function kickSource(o: { clientId: string; secret: string; slug: string }, f: Fetch = fetch): LiveSource {
  const tok = appToken('https://id.kick.com/oauth/token', o.clientId, o.secret, f);
  const url = `https://api.kick.com/public/v1/channels?slug=${encodeURIComponent(o.slug.toLowerCase())}`;
  return {
    platform: 'kick',
    async check() {
      const j = (await authed(tok, url, {}, f)) as { data?: { stream?: { is_live?: boolean } }[] };
      if (!Array.isArray(j.data) || !j.data.length) throw new Error('canal não encontrado na Kick');
      return j.data[0].stream?.is_live === true;
    },
  };
}

/**
 * Chave manual do streamer (painel /admin, protegido por ADMIN_TOKEN). Serve de reserva quando as APIs
 * não estão configuradas ou caem. Desliga sozinha após `maxMs` para nunca esquecer o mundo ligado.
 */
export function manualSource(store: { get(): number | null; set(v: number | null): void }, maxMs: number, now = Date.now) {
  const source: LiveSource = {
    platform: 'manual',
    async check() {
      const since = store.get();
      if (since !== null && now() - since > maxMs) store.set(null);
      return store.get() !== null;
    },
  };
  return { source, set(on: boolean) { store.set(on ? now() : null); }, since: () => store.get() };
}

/** Monta as fontes a partir do ambiente. Só entra a plataforma com credenciais completas. */
export function sourcesFromEnv(env: NodeJS.ProcessEnv) {
  const sources: LiveSource[] = [];
  const missing: string[] = [];
  if (env.TWITCH_CLIENT_ID && env.TWITCH_CLIENT_SECRET) {
    sources.push(twitchSource({ clientId: env.TWITCH_CLIENT_ID, secret: env.TWITCH_CLIENT_SECRET, login: env.TWITCH_CHANNEL || 'poyarex' }));
  } else missing.push('Twitch (TWITCH_CLIENT_ID/TWITCH_CLIENT_SECRET)');
  if (env.KICK_CLIENT_ID && env.KICK_CLIENT_SECRET) {
    sources.push(kickSource({ clientId: env.KICK_CLIENT_ID, secret: env.KICK_CLIENT_SECRET, slug: env.KICK_CHANNEL || 'poyarex' }));
  } else missing.push('Kick (KICK_CLIENT_ID/KICK_CLIENT_SECRET)');
  return { sources, missing };
}
