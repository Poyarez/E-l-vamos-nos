// Ponto de entrada: HTTP (arquivos do cliente) + WebSocket (/ws) + LiveGate + loop do jogo.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { timingSafeEqual, createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { openDb } from './db.ts';
import { createGame } from './game.ts';
import { kickChat, twitchChat } from './chat.ts';
import { authFromEnv, createAuth, type Plat } from './auth.ts';
import { request as httpRequest } from 'node:http';
import { LiveGate, devSource, type LiveSource } from './livegate.ts';
import { manualSource, sourcesFromEnv } from './platforms.ts';
import { startBackups } from './backup.ts';
import type { Rng } from '../shared/rules.ts';
import { ITEMS } from '../shared/items.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'client', 'dist');
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ogg': 'audio/ogg', '.md': 'text/markdown; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.ico': 'image/x-icon',
};

export interface ServerOptions {
  port?: number;
  dbPath?: string;
  sources?: LiveSource[];
  tickMs?: number;
  gatePollMs?: number;
  rng?: Rng;
  quiet?: boolean;
  /** Senha do painel /admin (chave manual da live). Sem ela, o painel fica desligado. */
  adminToken?: string;
  backupDir?: string;
}

const MANUAL_MAX_MS = (Number(process.env.MANUAL_LIVE_MAX_HOURS) || 8) * 3600_000;

const GZIP = new Set(['.html', '.js', '.css', '.json', '.svg', '.md', '.csv']);
const gzCache = new Map<string, Buffer>();

const json = (res: ServerResponse, code: number, body: unknown) => {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
};

async function readBody(req: IncomingMessage, max = 1024) {
  let size = 0; const parts: Buffer[] = [];
  for await (const chunk of req) { size += (chunk as Buffer).length; if (size > max) throw new Error('grande demais'); parts.push(chunk as Buffer); }
  return Buffer.concat(parts).toString('utf8');
}

/** Compara em tempo constante (hash dos dois lados para igualar o tamanho). */
function sameSecret(a: string, b: string) {
  const h = (x: string) => createHash('sha256').update(x).digest();
  return timingSafeEqual(h(a), h(b));
}

export async function startServer(o: ServerOptions = {}) {
  const log = o.quiet ? () => {} : console.log;
  /** Registro do que o streamer fez no painel (só memória; o console guarda o resto). */
  const adminLog: { at: number; text: string }[] = [];
  const adminDid = (text: string) => { adminLog.push({ at: Date.now(), text }); if (adminLog.length > 50) adminLog.shift(); log(`[admin] ${text}`); };
  const db = openDb(o.dbPath ?? join(ROOT, 'data', 'chiqueiro.db'));
  // link público gravado pelo tools/tunel.mjs (janela "link público" do iniciar-live.bat)
  const readLink = () => { try { return readFileSync(join(ROOT, 'data', 'link-publico.txt'), 'utf8').trim() || null; } catch { return null; } };
  const devMode = process.env.LIVEGATE_DEV !== undefined;
  const adminToken = o.adminToken ?? process.env.ADMIN_TOKEN ?? '';
  if (adminToken && adminToken.length < 12) throw new Error('ADMIN_TOKEN precisa ter pelo menos 12 caracteres.');
  const manual = adminToken ? manualSource({
    get: () => { const v = db.getSetting('manual_live_since'); return v === null ? null : Number(v); },
    set: (v) => db.setSetting('manual_live_since', v === null ? null : String(v)),
  }, MANUAL_MAX_MS) : null;
  // Sem nenhuma fonte, o jogo fica pausado (regra do LiveGate).
  const fromEnv = o.sources ? { sources: o.sources, missing: [] } : sourcesFromEnv(process.env);
  const sources = [...fromEnv.sources, ...(manual ? [manual.source] : []), ...(devMode && !o.sources ? [devSource(() => process.env.LIVEGATE_DEV)] : [])];
  for (const m of fromEnv.missing) log(`[livegate] ${m} não configurada.`);
  const gate = new LiveGate(sources, (p, s, e) => { db.logGate(p, s, e); log(`[livegate] ${p}: ${s}${e ? ` (${e})` : ''}`); });
  const authCfg = o.sources ? null : authFromEnv(process.env);
  const auth = authCfg ? createAuth(authCfg) : null;
  // O POY LIVE usa o mesmo domínio do ngrok: o que não é do jogo segue para o site dele (porta 8091).
  const poy = authCfg ? (process.env.POY_SITE || 'http://127.0.0.1:8091') : null;
  const game = createGame({ db, gate, rng: o.rng, devGate: sources.some((s) => s.platform === 'dev'), log, login: auth?.enabled,
    channels: { twitch: process.env.TWITCH_CHANNEL || 'poyarex', kick: process.env.KICK_CHANNEL || 'poyarex' },
    // comandos de chat desligados pelo streamer, ex.: CHAT_COMMANDS_OFF=!ranking,!chefe
    disabledCommands: (process.env.CHAT_COMMANDS_OFF ?? '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean) });
  gate.onChange(() => game.onGateChange());
  // Chat da live (só leitura, não precisa de chave). Testes passam `sources` e não abrem conexão.
  if (!o.sources && process.env.CHAT_OFF === undefined) {
    twitchChat(process.env.TWITCH_CHANNEL || 'poyarex', game.chat, log);
    kickChat(process.env.KICK_CHANNEL || 'poyarex', game.chat, log, Number(process.env.KICK_CHATROOM_ID) || undefined);
  }

  const http = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://x');
    if (url.pathname === '/health') return json(res, 200, { ok: true, gate: gate.view() });
    if (url.pathname === '/api/overlay') {
      res.setHeader('access-control-allow-origin', '*');
      return json(res, 200, game.overlay(Number(url.searchParams.get('since')) || 0, Number(url.searchParams.get('chat')) || 0, Number(url.searchParams.get('duel')) || 0));
    }
    const authM = /^\/auth\/(twitch|kick)(\/retorno)?$/.exec(url.pathname);
    if (authM && !(authM[2] && !auth?.owns(url.searchParams.get('state')) && poy)) {
      const plat = authM[1] as Plat;
      const go = (to: string) => { res.writeHead(302, { location: to, 'cache-control': 'no-store' }); res.end(); };
      if (!auth) return go('/?erro=' + encodeURIComponent('Login pela Twitch/Kick não está ligado neste servidor.'));
      if (!authM[2]) { const to = auth.start(plat); return go(to ?? '/?erro=' + encodeURIComponent('Login por essa plataforma não está configurado.')); }
      const code = url.searchParams.get('code'), state = url.searchParams.get('state');
      if (!code || !state) return go('/?erro=' + encodeURIComponent('Login cancelado.'));
      try {
        const who = await auth.finish(plat, code, state);
        log(`[login] ${who.platform}/${who.user} entrou`);
        return go('/?entrar=' + game.ticket(who.platform, who.user));
      } catch (e) { return go('/?erro=' + encodeURIComponent((e as Error).message)); }
    }
    if (url.pathname.startsWith('/api/admin/')) {
      const auth = req.headers.authorization ?? '';
      if (!manual) return json(res, 404, { error: 'Painel desligado: defina ADMIN_TOKEN no servidor.' });
      if (!auth.startsWith('Bearer ') || !sameSecret(auth.slice(7), adminToken)) return json(res, 401, { error: 'Senha incorreta.' });
      const status = () => ({ ...game.overlay(), adminLog, manualSince: manual.since(), manualMaxHours: MANUAL_MAX_MS / 3600_000, missing: fromEnv.missing, publicLink: readLink() });
      if (url.pathname === '/api/admin/status' && req.method === 'GET') return json(res, 200, status());
      if (url.pathname === '/api/admin/live' && req.method === 'POST') {
        let on: unknown;
        try { on = JSON.parse(await readBody(req)).on; } catch { return json(res, 400, { error: 'Corpo inválido.' }); }
        if (typeof on !== 'boolean') return json(res, 400, { error: 'Envie {"on": true|false}.' });
        manual.set(on);
        adminDid(`Chave manual da live ${on ? 'ligada' : 'desligada'}`);
        await gate.poll();
        return json(res, 200, status());
      }
      if (url.pathname === '/api/admin/boost' && req.method === 'POST') {
        let minutes: unknown;
        try { minutes = JSON.parse(await readBody(req)).minutes; } catch { return json(res, 400, { error: 'Corpo inválido.' }); }
        if (!Number.isInteger(minutes) || (minutes as number) < 0 || (minutes as number) > 180) return json(res, 400, { error: 'Minutos de 0 a 180.' });
        game.setBoost(minutes as number);
        adminDid(minutes ? `XP e ouro em dobro por ${minutes} min` : 'Encerrou o evento de XP em dobro');
        return json(res, 200, status());
      }
      if (url.pathname === '/api/admin/raid' && req.method === 'POST') {
        if (!game.startRaid()) return json(res, 400, { error: 'Já tem um chefe ativo.' });
        adminDid('Chamou o Chefe da Live');
        return json(res, 200, status());
      }
      const body = async () => { try { return JSON.parse(await readBody(req)) as Record<string, unknown>; } catch { return null; } };
      if (url.pathname === '/api/admin/players' && req.method === 'GET') {
        const q = (url.searchParams.get('q') ?? '').trim();
        if (!q || q.length > 20) return json(res, 400, { error: 'Digite de 1 a 20 letras do nome.' });
        return json(res, 200, { players: game.findPlayers(q) });
      }
      if (url.pathname === '/api/admin/items' && req.method === 'GET') {
        return json(res, 200, { items: Object.values(ITEMS).map((i) => ({ id: i.id, name: i.name })).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')) });
      }
      if (url.pathname === '/api/admin/reward' && req.method === 'POST') {
        const b = await body();
        const gold = b?.gold ?? 0, itemId = b?.itemId || null;
        if (!b || !Number.isInteger(b.id) || !Number.isInteger(gold) || (gold as number) < 0 || (gold as number) > 1_000_000) return json(res, 400, { error: 'Ouro de 0 a 1.000.000.' });
        if (itemId !== null && (typeof itemId !== 'string' || !ITEMS[itemId])) return json(res, 400, { error: 'Item desconhecido.' });
        if (!gold && !itemId) return json(res, 400, { error: 'Escolha ouro ou um item.' });
        const name = game.reward(b.id as number, gold as number, itemId as string | null);
        if (!name) return json(res, 404, { error: 'Porquinho não encontrado.' });
        adminDid(`Presente para ${name}: ${[gold ? `${gold} de ouro` : '', itemId ? ITEMS[itemId as string].name : ''].filter(Boolean).join(' e ')}`);
        return json(res, 200, status());
      }
      if (url.pathname === '/api/admin/ban' && req.method === 'POST') {
        const b = await body();
        if (!b || !Number.isInteger(b.id) || typeof b.on !== 'boolean') return json(res, 400, { error: 'Envie {"id", "on"}.' });
        const name = game.ban(b.id as number, b.on);
        if (!name) return json(res, 404, { error: 'Porquinho não encontrado.' });
        adminDid(`${b.on ? 'Baniu' : 'Desbaniu'} ${name}`);
        return json(res, 200, status());
      }
      if (url.pathname === '/api/admin/season' && req.method === 'POST') {
        const top = game.endSeason();
        adminDid(`Encerrou a temporada (${top.length} no ranking)`);
        return json(res, 200, status());
      }
      if (url.pathname === '/api/admin/announce' && req.method === 'POST') {
        let text: unknown;
        try { text = JSON.parse(await readBody(req)).text; } catch { return json(res, 400, { error: 'Corpo inválido.' }); }
        if (typeof text !== 'string' || !text.trim() || text.length > 140) return json(res, 400, { error: 'Aviso de 1 a 140 caracteres.' });
        game.announce('info', text.trim());
        game.broadcastNotice(text.trim());
        adminDid(`Aviso: ${text.trim()}`);
        return json(res, 200, status());
      }
      return json(res, 404, { error: 'Rota desconhecida.' });
    }
    try {
      const path = normalize(join(DIST, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)));
      if (!path.startsWith(DIST)) { res.writeHead(403); return res.end(); }
      const ext = extname(path);
      const headers: Record<string, string> = {
        'content-type': TYPES[ext] ?? 'application/octet-stream',
        // arquivos com hash do Vite nunca mudam; o resto (artes, páginas) revalida a cada hora
        'cache-control': url.pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : ext === '.html' ? 'no-cache' : 'public, max-age=3600',
      };
      let body: Buffer = await readFile(path);
      if (GZIP.has(ext) && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''))) {
        let gz = gzCache.get(path);
        if (!gz) { gz = gzipSync(body); if (url.pathname.startsWith('/assets/')) gzCache.set(path, gz); }
        body = gz;
        headers['content-encoding'] = 'gzip';
        headers.vary = 'accept-encoding';
      }
      res.writeHead(200, headers);
      res.end(body);
    } catch {
      if (poy) return proxy(req, res, poy);
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Não encontrado. Rode "npm run build" para gerar o cliente.');
    }
  });

  /** Repassa o pedido ao site do POY LIVE (página /conta/ e o retorno do login dele). */
  function proxy(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse, base: string) {
    const up = httpRequest(new URL(req.url ?? '/', base), { method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode ?? 502, r.headers); r.pipe(res); });
    up.on('error', () => { if (!res.headersSent) res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' }); res.end('O site do POY LIVE não está ligado.'); });
    req.pipe(up);
  }

  const wss = new WebSocketServer({ server: http, path: '/ws', maxPayload: 4096 });
  wss.on('connection', (ws) => game.connect(ws));

  gate.start(o.gatePollMs ?? 30_000);
  const loop = setInterval(game.tick, o.tickMs ?? 200);
  const autosave = setInterval(game.saveAll, 30_000);
  const backups = o.dbPath === ':memory:' ? null : startBackups(db, o.backupDir ?? join(ROOT, 'data', 'backups'), log);

  await new Promise<void>((r) => http.listen(o.port ?? 8787, r));
  const port = (http.address() as { port: number }).port;
  log(`[servidor] Chiqueiro RPG Idle em http://localhost:${port}  (LiveGate: ${sources.map((s) => s.platform).join(', ') || 'sem fontes — jogo pausado'})`);
  if (manual) log(`[servidor] painel do streamer: http://localhost:${port}/admin.html · overlay do OBS: http://localhost:${port}/overlay.html`);

  return {
    /** injeta uma mensagem de chat (testes e verificação manual) */
    chat: game.chat,
    /** chama o Chefe da Live (testes e verificação manual) */
    startRaid: game.startRaid,
    port, gate, db,
    async close() {
      clearInterval(loop); clearInterval(autosave); gate.stop(); backups?.stop();
      game.saveAll();
      for (const c of wss.clients) c.terminate();
      await new Promise((r) => wss.close(r));
      await new Promise((r) => http.close(r));
      db.close();
    },
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const srv = await startServer({ port: Number(process.env.PORT) || 8787 });
  const shutdown = async () => { await srv.close(); process.exit(0); };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
