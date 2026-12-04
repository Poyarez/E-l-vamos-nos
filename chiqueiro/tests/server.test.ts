import { test } from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { startServer } from '../server/index.ts';
import { seededRng } from '../shared/rules.ts';
import type { ServerMsg } from '../shared/protocol.ts';

function client(port: number) {
  const ws = new WebSocket(`ws://localhost:${port}/ws`);
  const inbox: ServerMsg[] = [];
  ws.on('message', (d) => inbox.push(JSON.parse(String(d))));
  const until = async <T extends ServerMsg['type']>(type: T, pred: (m: Extract<ServerMsg, { type: T }>) => boolean = () => true, ms = 8000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const i = inbox.findIndex((m) => m.type === type && pred(m as Extract<ServerMsg, { type: T }>));
      if (i >= 0) return inbox.splice(i, 1)[0] as Extract<ServerMsg, { type: T }>;
      await new Promise((r) => setTimeout(r, 20));
    }
    throw new Error(`timeout esperando ${type}; recebido: ${inbox.map((m) => m.type).join(',')}`);
  };
  const sendj = (m: object) => ws.send(JSON.stringify(m));
  return { ws, until, send: sendj, open: new Promise((r) => ws.once('open', r)) };
}

test('ciclo completo: criar, caçar com live online, ganhar XP, persistir; offline bloqueia', async () => {
  let live = true;
  const srv = await startServer({ port: 0, dbPath: ':memory:', quiet: true, tickMs: 50, gatePollMs: 100,
    rng: seededRng(7), sources: [{ platform: 'twitch', check: async () => live }] });
  try {
    await srv.gate.poll();
    const a = client(srv.port); await a.open;
    a.send({ type: 'hello', token: 'token-de-teste-1234567890' });
    const w = await a.until('welcome');
    assert.equal(w.character, null);
    assert.equal(w.gate.active, true);

    a.send({ type: 'create', name: 'x', classId: 'monge', appearance: { skin: 0, eyes: 0 } });
    assert.match((await a.until('error')).message, /3 a 16/);
    a.send({ type: 'create', name: 'Torresmo', classId: 'paladino-de-elite', appearance: { skin: 0, eyes: 0 } });
    assert.match((await a.until('error')).message, /Classe/);
    a.send({ type: 'create', name: 'Torresmo', classId: 'monge', appearance: { skin: 1, eyes: 2 } });
    const created = (await a.until('character')).character;
    assert.equal(created.level, 1);
    assert.equal(created.inventory.find((i) => i.itemId === 'pocao_lavagem')?.qty, 3);

    // mesmo nome com outra identidade é recusado
    const b = client(srv.port); await b.open;
    b.send({ type: 'hello', token: 'outra-identidade-0000000000' }); await b.until('welcome');
    b.send({ type: 'create', name: 'torresmo', classId: 'mago', appearance: { skin: 0, eyes: 0 } });
    assert.match((await b.until('error')).message, /já pertence/);
    b.ws.close();

    a.send({ type: 'hunt.start', regionId: 'minas_esquecidas' });
    assert.match((await a.until('error')).message, /construída|nível/);
    a.send({ type: 'hunt.start', regionId: 'bosque_lodos' });
    assert.ok((await a.until('hunt.state')).hunt);
    await a.until('hunt.events', (m) => m.events.some((e) => e.t === 'kill'), 15000);
    const after = (await a.until('character', (m) => m.character.kills > 0)).character;
    assert.ok(after.xp > 0 || after.level > 1);

    // live cai → caçada pausa
    live = false; await srv.gate.poll();
    assert.equal((await a.until('hunt.state', (m) => !!m.hunt?.paused)).hunt?.paused, true);
    a.send({ type: 'hunt.stop' });
    await a.until('hunt.state', (m) => m.hunt === null);
    a.send({ type: 'hunt.start', regionId: 'bosque_lodos' });
    assert.match((await a.until('hunt.state', (m) => !!m.reason)).reason!, /offline/);
    a.ws.close();

    // reconectar com o mesmo token recupera o personagem salvo
    const c = client(srv.port); await c.open;
    c.send({ type: 'hello', token: 'token-de-teste-1234567890' });
    const back = (await c.until('welcome')).character!;
    assert.equal(back.name, 'Torresmo');
    assert.equal(back.kills, after.kills);
    c.ws.close();
  } finally {
    await srv.close();
  }
});

test('loja: vende saque, compra poção, recusa sem ouro e durante a caçada', async () => {
  const srv = await startServer({ port: 0, dbPath: ':memory:', quiet: true, tickMs: 50, gatePollMs: 60_000,
    rng: seededRng(3), sources: [{ platform: 'twitch', check: async () => true }] });
  try {
    await srv.gate.poll();
    const a = client(srv.port); await a.open;
    a.send({ type: 'hello', token: 'loja-teste-1234567890abc' }); await a.until('welcome');
    a.send({ type: 'create', name: 'Pancetta', classId: 'guerreiro', appearance: { skin: 0, eyes: 0 } });
    const c0 = (await a.until('character')).character;
    const pot = c0.inventory.find((i) => i.itemId === 'pocao_lavagem')!;
    a.send({ type: 'shop.buy', itemId: 'pocao_lavagem', qty: 1 });
    assert.match((await a.until('error')).message, /Ouro insuficiente/);
    a.send({ type: 'shop.sell', invId: pot.id, qty: 9 });
    assert.match((await a.until('error')).message, /não tem/);
    a.send({ type: 'shop.sell', invId: pot.id, qty: 3 });
    const c1 = (await a.until('character')).character;
    assert.equal(c1.gold, 12);
    assert.equal(c1.inventory.length, 0);
    a.send({ type: 'shop.buy', itemId: 'pocao_lavagem', qty: 1 });
    const c2 = (await a.until('character')).character;
    assert.equal(c2.gold, 0);
    assert.equal(c2.inventory[0].qty, 1);
    a.send({ type: 'shop.buy', itemId: 'cajado_brejo', qty: 1 });
    assert.match((await a.until('error')).message, /não vende/);
    a.send({ type: 'shop.buy', itemId: 'pocao_lavagem', qty: 1.5 });
    assert.match((await a.until('error')).message, /Quantidade/);
    a.send({ type: 'hunt.start', regionId: 'bosque_lodos' }); await a.until('hunt.state');
    a.send({ type: 'shop.sell', invId: c2.inventory[0].id, qty: 1 });
    assert.match((await a.until('error')).message, /vila/);
    a.ws.close();
  } finally { await srv.close(); }
});

test('painel: busca jogador, dá presente, bane (tira do jogo e barra a volta) e desbane', async () => {
  const srv = await startServer({ port: 0, dbPath: ':memory:', quiet: true, gatePollMs: 60_000, sources: [], adminToken: 'senha-super-secreta' });
  const base = `http://localhost:${srv.port}`;
  const call = async (path: string, body?: object) => fetch(base + '/api/admin/' + path, {
    method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer senha-super-secreta', 'content-type': 'application/json' }, body: body && JSON.stringify(body),
  });
  const a = client(srv.port);
  try {
    await a.open;
    a.send({ type: 'hello', token: 'token-do-painel-1234567890' });
    await a.until('welcome');
    a.send({ type: 'create', name: 'Banido', classId: 'monge', appearance: { skin: 0, eyes: 0 } });
    await a.until('character');
    const [p] = (await (await call('players?q=bani')).json()).players;
    assert.equal(p.name, 'Banido'); assert.equal(p.online, true); assert.equal(p.className, 'Monge');
    assert.equal((await call('reward', { id: p.id, gold: -5 })).status, 400);
    assert.equal((await call('reward', { id: p.id, itemId: 'nao_existe' })).status, 400);
    const st = await (await call('reward', { id: p.id, gold: 500, itemId: 'pet_gato' })).json();
    assert.match(st.adminLog.at(-1).text, /Banido: 500 de ouro e Gato do Celeiro/);
    const ch = await a.until('character', (m) => m.character.gold === 500);
    assert.ok(ch.character.inventory.some((i) => i.itemId === 'pet_gato'));
    await call('ban', { id: p.id, on: true });
    await a.until('error', (m) => /banido/.test(m.message));
    await new Promise((r) => a.ws.once('close', r));
    const b = client(srv.port); await b.open;
    b.send({ type: 'hello', token: 'token-do-painel-1234567890' });
    await b.until('error', (m) => /banido/.test(m.message));
    await call('ban', { id: p.id, on: false });
    const c = client(srv.port); await c.open;
    c.send({ type: 'hello', token: 'token-do-painel-1234567890' });
    assert.equal((await c.until('welcome')).character?.gold, 500);
    b.ws.close(); c.ws.close();
  } finally { a.ws.close(); await srv.close(); }
});
