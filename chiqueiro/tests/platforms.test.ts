import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { kickSource, manualSource, sourcesFromEnv, twitchSource } from '../server/platforms.ts';
import { openDb } from '../server/db.ts';
import { backupNow } from '../server/backup.ts';
import { startServer } from '../server/index.ts';

/** fetch falso: responde por URL e registra as chamadas. */
function fakeFetch(routes: Record<string, (init?: RequestInit) => { status?: number; body: unknown }>) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const f = (async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const key = Object.keys(routes).find((k) => url.startsWith(k));
    if (!key) throw new Error('rota inesperada ' + url);
    const { status = 200, body } = routes[key](init);
    return new Response(JSON.stringify(body), { status });
  }) as typeof fetch;
  return { f, calls };
}

test('Twitch: token de app, Client-Id e live só com stream do tipo live', async () => {
  let live = false;
  const { f, calls } = fakeFetch({
    'https://id.twitch.tv/oauth2/token': () => ({ body: { access_token: 'tw-token', expires_in: 3600 } }),
    'https://api.twitch.tv/helix/streams': () => ({ body: { data: live ? [{ type: 'live' }] : [] } }),
  });
  const s = twitchSource({ clientId: 'cid', secret: 'sec', login: 'POYAREX' }, f);
  assert.equal(await s.check(), false);
  live = true;
  assert.equal(await s.check(), true);
  const helix = calls.filter((c) => c.url.includes('helix'));
  assert.match(helix[0].url, /user_login=poyarex$/);
  const h = helix[0].init!.headers as Record<string, string>;
  assert.equal(h['client-id'], 'cid');
  assert.equal(h.authorization, 'Bearer tw-token');
  assert.equal(calls.filter((c) => c.url.includes('oauth2')).length, 1, 'token reaproveitado');
});

test('Kick: lê stream.is_live e renova o token após 401', async () => {
  let n = 0, tokens = 0;
  const { f } = fakeFetch({
    'https://id.kick.com/oauth/token': () => ({ body: { access_token: 'k' + ++tokens, expires_in: 3600 } }),
    'https://api.kick.com/public/v1/channels': (init) => {
      n++;
      const auth = (init!.headers as Record<string, string>).authorization;
      if (auth === 'Bearer k1' && n === 2) return { status: 401, body: {} };
      return { body: { data: [{ slug: 'poyarex', stream: { is_live: n > 1 } }] } };
    },
  });
  const s = kickSource({ clientId: 'c', secret: 's', slug: 'poyarex' }, f);
  assert.equal(await s.check(), false);
  assert.equal(await s.check(), true);
  assert.equal(tokens, 2);
});

test('erro da API vira exceção (o LiveGate marca "sem resposta")', async () => {
  const { f } = fakeFetch({
    'https://id.kick.com/oauth/token': () => ({ body: { access_token: 'k', expires_in: 3600 } }),
    'https://api.kick.com/public/v1/channels': () => ({ status: 500, body: {} }),
  });
  await assert.rejects(kickSource({ clientId: 'c', secret: 's', slug: 'x' }, f).check(), /500/);
});

test('chave manual desliga sozinha após o limite', async () => {
  let v: number | null = null, t = 1000;
  const m = manualSource({ get: () => v, set: (x) => { v = x; } }, 60_000, () => t);
  assert.equal(await m.source.check(), false);
  m.set(true);
  t += 59_000; assert.equal(await m.source.check(), true);
  t += 2_000; assert.equal(await m.source.check(), false);
  assert.equal(v, null);
});

test('só entra a plataforma com credenciais completas', () => {
  assert.equal(sourcesFromEnv({}).sources.length, 0);
  const r = sourcesFromEnv({ TWITCH_CLIENT_ID: 'a', TWITCH_CLIENT_SECRET: 'b', KICK_CLIENT_ID: 'c' });
  assert.deepEqual(r.sources.map((s) => s.platform), ['twitch']);
  assert.equal(r.missing.length, 1);
});

test('backup copia o banco e guarda só os mais recentes', () => {
  const dir = mkdtempSync(join(tmpdir(), 'chq-'));
  const db = openDb(join(dir, 'x.db'));
  db.createCharacter('local', 'p', 'Backup', 'mago', { skin: 0, eyes: 0 });
  for (let i = 0; i < 4; i++) backupNow(db, join(dir, 'b'), 2);
  const files = readdirSync(join(dir, 'b'));
  assert.equal(files.length, 2);
  const copy = openDb(join(dir, 'b', files[1]));
  assert.ok(copy.nameTaken('backup'));
  copy.close(); db.close();
});

test('painel admin: senha, chave manual liga o mundo, aviso vai ao mural; overlay é público', async () => {
  const srv = await startServer({ port: 0, dbPath: ':memory:', quiet: true, gatePollMs: 60_000, sources: [], adminToken: 'senha-super-secreta' });
  const base = `http://localhost:${srv.port}`;
  const call = (path: string, token: string, body?: object) => fetch(base + path, {
    method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: body && JSON.stringify(body),
  });
  try {
    assert.equal((await call('/api/admin/status', 'errada')).status, 401);
    assert.equal((await (await call('/api/admin/status', 'senha-super-secreta')).json()).gate.active, false);
    assert.equal((await call('/api/admin/live', 'senha-super-secreta', { on: 'sim' })).status, 400);
    const on = await (await call('/api/admin/live', 'senha-super-secreta', { on: true })).json();
    assert.equal(on.gate.active, true);
    assert.ok(on.manualSince);
    assert.equal((await call('/api/admin/announce', 'senha-super-secreta', { text: 'x'.repeat(141) })).status, 400);
    await call('/api/admin/announce', 'senha-super-secreta', { text: 'Evento já já!' });
    const ov = await (await fetch(base + '/api/overlay')).json();
    assert.equal(ov.gate.active, true);
    assert.ok(ov.feed.some((f: { text: string }) => f.text === 'Evento já já!'));
    assert.ok(!JSON.stringify(ov).includes('platform_user_id'));
    const off = await (await call('/api/admin/live', 'senha-super-secreta', { on: false })).json();
    assert.equal(off.gate.active, false);
    assert.equal((await fetch(base + '/%E0%A4%A')).status, 404, 'URL malformada não derruba o servidor');
  } finally { await srv.close(); }
});

test('configurar-pc: mergeEnv troca e acrescenta chaves sem apagar o resto', async () => {
  // @ts-ignore: script .mjs sem tipos
  const { mergeEnv } = await import('../tools/configurar-pc.mjs');
  const out = mergeEnv('# senha\nADMIN_TOKEN=abc123456789\nTWITCH_CLIENT_ID=\nPORT=8787', { TWITCH_CLIENT_ID: 'id1', KICK_CLIENT_ID: 'k1', KICK_CHANNEL: undefined });
  assert.equal(out, '# senha\nADMIN_TOKEN=abc123456789\nTWITCH_CLIENT_ID=id1\nPORT=8787\nKICK_CLIENT_ID=k1');
});

test('tunel: acha o link do trycloudflare no log do cloudflared', async () => {
  // @ts-ignore: script .mjs sem tipos
  const { findLink } = await import('../tools/tunel.mjs');
  assert.equal(findLink('2026-12-04T15:00:01Z INF |  https://lucky-pig-blue-cat.trycloudflare.com                    |'), 'https://lucky-pig-blue-cat.trycloudflare.com');
  assert.equal(findLink('INF Requesting new quick Tunnel on trycloudflare.com...'), null);
});

test('chat: lê linha IRC da Twitch e evento da Kick', async () => {
  const { parseTwitchLine, parseKickEvent } = await import('../server/chat.ts');
  assert.deepEqual(parseTwitchLine('@badge-info=;display-name=Fulano;mod=0 :fulano!fulano@fulano.tmi.twitch.tv PRIVMSG #poyarex :!porco AB12'),
    { platform: 'twitch', user: 'fulano', text: '!porco AB12' });
  assert.equal(parseTwitchLine(':tmi.twitch.tv 001 justinfan123 :Welcome'), null);
  const ev = JSON.stringify({ event: 'App\\Events\\ChatMessageEvent', data: JSON.stringify({ content: 'salve', sender: { username: 'Beltrano' } }) });
  assert.deepEqual(parseKickEvent(ev), { platform: 'kick', user: 'beltrano', text: 'salve' });
  assert.equal(parseKickEvent('{"event":"pusher:pong"}'), null);
});

test('login OAuth: Kick com PKCE, troca o código pelo nome e esquece o estado', async () => {
  const { createAuth } = await import('../server/auth.ts');
  const calls: { url: string; body?: string }[] = [];
  const f = (async (url: string, init?: RequestInit) => {
    calls.push({ url: String(url), body: init?.body ? String(init.body) : undefined });
    if (String(url).includes('/oauth/token')) return new Response(JSON.stringify({ access_token: 'tok' }));
    return new Response(JSON.stringify({ data: [{ user_id: 7, name: 'Beltrano' }] }));
  }) as typeof fetch;
  const a = createAuth({ domain: 'chiqueiro.ngrok-free.dev', kick: { id: 'cid', secret: 'sec' } }, f);
  assert.equal(a.start('twitch'), null);
  const url = new URL(a.start('kick')!);
  assert.equal(url.searchParams.get('redirect_uri'), 'https://chiqueiro.ngrok-free.dev/auth/kick/retorno');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  const state = url.searchParams.get('state')!;
  assert.ok(a.owns(state));
  assert.deepEqual(await a.finish('kick', 'abc', state), { platform: 'kick', user: 'beltrano' });
  assert.match(calls[0].body!, /code_verifier=/);
  assert.ok(!a.owns(state));
  await assert.rejects(a.finish('kick', 'abc', state), /expirou/);
});

test('Twitch: sub, presente, raid e bits viram eventos', async () => {
  const { parseTwitchLine } = await import('../server/chat.ts');
  assert.deepEqual(parseTwitchLine('@display-name=Ana;msg-id=resub :tmi.twitch.tv USERNOTICE #poyarex :oi')?.event, { kind: 'sub', amount: 1 });
  assert.deepEqual(parseTwitchLine('@display-name=Bia;msg-id=raid;msg-param-viewerCount=42 :tmi.twitch.tv USERNOTICE #poyarex')?.event, { kind: 'raid', amount: 42 });
  assert.deepEqual(parseTwitchLine('@bits=100;display-name=Cadu :cadu!cadu@cadu.tmi.twitch.tv PRIVMSG #poyarex :cheer100')?.event, { kind: 'bits', amount: 100 });
  assert.equal(parseTwitchLine('@msg-id=ritual;display-name=X :tmi.twitch.tv USERNOTICE #poyarex'), null);
});
