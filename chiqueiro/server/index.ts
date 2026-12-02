// Ponto de entrada: HTTP (arquivos do cliente) + WebSocket (/ws) + LiveGate + loop do jogo.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { openDb } from './db.ts';
import { createGame } from './game.ts';
import { LiveGate, devSource, type LiveSource } from './livegate.ts';
import type { Rng } from '../shared/rules.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'client', 'dist');
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.ico': 'image/x-icon',
};

export interface ServerOptions {
  port?: number;
  dbPath?: string;
  sources?: LiveSource[];
  tickMs?: number;
  gatePollMs?: number;
  rng?: Rng;
  quiet?: boolean;
}

export async function startServer(o: ServerOptions = {}) {
  const log = o.quiet ? () => {} : console.log;
  const db = openDb(o.dbPath ?? join(ROOT, 'data', 'chiqueiro.db'));
  const devMode = process.env.LIVEGATE_DEV !== undefined;
  // Fase 6 acrescenta as fontes oficiais Twitch e Kick aqui. Sem fontes, o jogo fica pausado.
  const sources = o.sources ?? (devMode ? [devSource(() => process.env.LIVEGATE_DEV)] : []);
  const gate = new LiveGate(sources, (p, s, e) => { db.logGate(p, s, e); log(`[livegate] ${p}: ${s}${e ? ` (${e})` : ''}`); });
  const game = createGame({ db, gate, rng: o.rng, devGate: sources.some((s) => s.platform === 'dev'), log });
  gate.onChange(() => game.onGateChange());

  const http = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://x');
    if (url.pathname === '/health') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ ok: true, gate: gate.view() })); }
    const path = normalize(join(DIST, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)));
    if (!path.startsWith(DIST)) { res.writeHead(403); return res.end(); }
    try {
      const body = await readFile(path);
      res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Não encontrado. Rode "npm run build" para gerar o cliente.');
    }
  });

  const wss = new WebSocketServer({ server: http, path: '/ws', maxPayload: 4096 });
  wss.on('connection', (ws) => game.connect(ws));

  gate.start(o.gatePollMs ?? 30_000);
  const loop = setInterval(game.tick, o.tickMs ?? 200);
  const autosave = setInterval(game.saveAll, 30_000);

  await new Promise<void>((r) => http.listen(o.port ?? 8787, r));
  const port = (http.address() as { port: number }).port;
  log(`[servidor] Chiqueiro RPG Idle em http://localhost:${port}  (LiveGate: ${sources.map((s) => s.platform).join(', ') || 'sem fontes — jogo pausado'})`);

  return {
    port, gate, db,
    async close() {
      clearInterval(loop); clearInterval(autosave); gate.stop();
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
