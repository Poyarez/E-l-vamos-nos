import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { openDb } from '../server/db.ts';
import { createGame, REST_MS } from '../server/game.ts';
import { upgradeCost } from '../shared/upgrade.ts';
import { ITEMS } from '../shared/items.ts';
import { LiveGate } from '../server/livegate.ts';
import { seededRng } from '../shared/rules.ts';
import type { CharacterView, ServerMsg } from '../shared/protocol.ts';
import type { WebSocket } from 'ws';

/** WebSocket falso: guarda o que o servidor envia e permite simular mensagens. */
function fakeWs() {
  const inbox: ServerMsg[] = [];
  const on: Record<string, (d?: unknown) => void> = {};
  const ws = { readyState: 1, send: (s: string) => inbox.push(JSON.parse(s)), on: (ev: string, fn: (d?: unknown) => void) => { on[ev] = fn; } };
  return { ws: ws as unknown as WebSocket, inbox, msg: (m: object) => on.message(JSON.stringify(m)), close: () => on.close() };
}

test('nocaute: descansa e volta sozinho à mesma região, mesmo com a aba fechada; "ficar na vila" cancela', async () => {
  let t = 1_000_000;
  const db = openDb(':memory:');
  const gate = new LiveGate([{ platform: 'twitch', check: async () => true }]);
  await gate.poll();
  const game = createGame({ db, gate, rng: seededRng(11), now: () => t, log: () => {} });
  const a = fakeWs();
  game.connect(a.ws);
  // caçador nível 5 recém-chegado às Minas: cai em poucos minutos
  db.createCharacter('local', createHash('sha256').update('token-do-teste-de-nocaute-123').digest('hex'), 'Frágil', 'cacador', { skin: 0, eyes: 0 });
  db.raw.exec('UPDATE characters SET level = 5');
  a.msg({ type: 'hello', token: 'token-do-teste-de-nocaute-123' });
  a.msg({ type: 'hunt.start', regionId: 'minas_esquecidas' });
  const restOf = () => a.inbox.find((m) => m.type === 'hunt.state' && !m.hunt && m.restUntil) as Extract<ServerMsg, { type: 'hunt.state' }> | undefined;
  for (let i = 0; i < 30_000 && !restOf(); i++) { t += 200; game.tick(); }
  const ko = restOf();
  assert.ok(ko, 'deveria ser nocauteado em algum momento');
  assert.equal(ko.restUntil, t + REST_MS);
  const before = a.inbox.length;
  for (let i = 0; i < REST_MS / 200 - 1; i++) { t += 200; game.tick(); }
  assert.ok(!a.inbox.slice(before).some((m) => m.type === 'hunt.state' && m.hunt), 'ainda descansando');
  t += 400; game.tick();
  const back = a.inbox.slice(before).find((m) => m.type === 'hunt.state' && m.hunt) as Extract<ServerMsg, { type: 'hunt.state' }>;
  assert.equal(back?.hunt?.regionId, 'minas_esquecidas');
  assert.equal(back.hunt!.hp, back.hunt!.maxHp, 'volta com a vida cheia');

  // aba fechada: o próximo nocaute também volta sozinho (o abate continua contando)
  a.close();
  const kos = () => game.overlay().feed.filter((f) => f.kind === 'ko').length;
  const k0 = kos();
  for (let i = 0; i < 30_000 && kos() === k0; i++) { t += 200; game.tick(); }
  assert.equal(kos(), k0 + 1);
  game.saveAll();
  const kills0 = db.top(1)[0].kills;
  for (let i = 0; i < (REST_MS + 60_000) / 200; i++) { t += 200; game.tick(); }
  game.saveAll();
  assert.ok(db.top(1)[0].kills > kills0, 'voltou a caçar sozinho');

  // reconecta e pede para ficar na vila
  const b = fakeWs();
  game.connect(b.ws);
  b.msg({ type: 'hello', token: 'token-do-teste-de-nocaute-123' });
  b.msg({ type: 'hunt.stop' });
  assert.ok(b.inbox.some((m) => m.type === 'hunt.state' && !m.hunt && !m.restUntil));
  const n = b.inbox.length;
  for (let i = 0; i < 1000; i++) { t += 200; game.tick(); }
  assert.ok(!b.inbox.slice(n).some((m) => m.type === 'hunt.state' && m.hunt), 'não volta sozinho depois de parar');
  db.close();
});

test('evento do Palco: XP e ouro em dobro só durante o tempo marcado', async () => {
  let t = 5_000_000;
  const db = openDb(':memory:');
  const gate = new LiveGate([{ platform: 'kick', check: async () => true }]);
  await gate.poll();
  // rng fixo: o mesmo combate com e sem evento
  const run = (boost: boolean) => {
    const g = createGame({ db, gate, rng: seededRng(5), now: () => t, log: () => {} });
    const a = fakeWs();
    g.connect(a.ws);
    a.msg({ type: 'hello', token: `token-evento-${boost}-1234567890` });
    a.msg({ type: 'create', name: boost ? 'ComEvento' : 'SemEvento', classId: 'guerreiro', appearance: { skin: 0, eyes: 0 } });
    if (boost) g.setBoost(30);
    a.msg({ type: 'hunt.start', regionId: 'bosque_lodos' });
    const kills = () => a.inbox.flatMap((m) => (m.type === 'hunt.events' ? m.events : [])).filter((e) => e.t === 'kill');
    for (let i = 0; i < 2000 && !kills().length; i++) { t += 200; g.tick(); }
    return { g, a, kill: kills()[0] as Extract<import('../shared/hunt.ts').HuntEvent, { t: 'kill' }> };
  };
  const base = run(false).kill;
  const t0 = t;
  const { g, a, kill } = run(true);
  assert.equal(kill.xp, base.xp * 2);
  assert.ok(a.inbox.some((m) => m.type === 'gate' && m.gate.boostUntil));
  t = t0 + 31 * 60_000; g.tick();
  const last = a.inbox.filter((m) => m.type === 'gate').at(-1) as Extract<ServerMsg, { type: 'gate' }>;
  assert.equal(last.gate.boostUntil, null, 'evento expira sozinho');
  db.close();
});

test('ferraria: forja com materiais e ouro; recusa sem material', () => {
  const db = openDb(':memory:');
  const gate = new LiveGate([]);
  const game = createGame({ db, gate, rng: seededRng(1), log: () => {} });
  const a = fakeWs();
  game.connect(a.ws);
  a.msg({ type: 'hello', token: 'token-da-ferraria-1234567890' });
  a.msg({ type: 'create', name: 'Ferreirinho', classId: 'monge', appearance: { skin: 0, eyes: 0 } });
  const last = () => a.inbox.at(-1)!;
  a.msg({ type: 'forge', itemId: 'adaga_gosmenta' });
  assert.match((last() as { message: string }).message, /Aprenda Ferraria/);
  a.msg({ type: 'prof.learn', prof: 'ferraria' });
  a.msg({ type: 'prof.learn', prof: 'alquimia' });
  a.msg({ type: 'prof.learn', prof: 'mineracao' }); // limite de 2
  assert.match((last() as { message: string }).message, /Só dá para ter 2/);
  a.msg({ type: 'prof.drop', prof: 'alquimia' });
  a.msg({ type: 'prof.learn', prof: 'mineracao' });
  assert.deepEqual((last() as Extract<ServerMsg, { type: 'character' }>).character.professions, { ferraria: 0, mineracao: 0 });
  a.msg({ type: 'forge', itemId: 'adaga_gosmenta' }); // incomum: pede Ferraria nível 2
  assert.match((last() as { message: string }).message, /Precisa de Ferraria nível 2/);
  a.msg({ type: 'forge', itemId: 'cinto_couro_x' }); // receita desconhecida
  a.msg({ type: 'forge', itemId: 'eq_0_couro_peito' }); // couraria não aprendida
  assert.match((last() as { message: string }).message, /Aprenda Couraria/);
  a.msg({ type: 'prof.drop', prof: 'mineracao' });
  a.msg({ type: 'prof.learn', prof: 'alquimia' });
  a.msg({ type: 'forge', itemId: 'pocao_lavagem' }); // comum: nível 1 basta, mas falta ouro
  assert.match((last() as { message: string }).message, /Ouro insuficiente/);
  a.close(); // sai da memória salvando; depois o banco ganha ouro e experiência de Ferraria
  db.raw.exec(`UPDATE characters SET gold = 50, professions = '{"ferraria":12,"alquimia":0}'`);
  const b = fakeWs(); // recarrega do banco com o ouro novo
  game.connect(b.ws);
  b.msg({ type: 'hello', token: 'token-da-ferraria-1234567890' });
  b.msg({ type: 'forge', itemId: 'adaga_gosmenta' });
  assert.match((b.inbox.at(-1) as { message: string }).message, /Falta Gosma de Lodo \(0\/10\)/);
  db.addItem(1, 'gosma_lodo', 12); db.addItem(1, 'esporo_brilhante', 2);
  b.msg({ type: 'forge', itemId: 'adaga_gosmenta' });
  const ch = (b.inbox.at(-1) as Extract<ServerMsg, { type: 'character' }>).character;
  assert.equal(ch.gold, 30);
  assert.ok(ch.inventory.some((i) => i.itemId === 'adaga_gosmenta'));
  assert.equal(ch.professions.ferraria, 12 + 25); // incomum dá 25 XP de Ferraria
  assert.equal(ch.inventory.find((i) => i.itemId === 'gosma_lodo')?.qty, 2);
  assert.ok(!ch.inventory.some((i) => i.itemId === 'esporo_brilhante'));
  b.msg({ type: 'forge', itemId: 'nada' });
  assert.match((b.inbox.at(-1) as { message: string }).message, /receita/);
  db.close();
});

test('missões: aceitar, contar abates do monstro certo, receber recompensa uma vez', async () => {
  let t = 9_000_000;
  const db = openDb(':memory:');
  const gate = new LiveGate([{ platform: 'twitch', check: async () => true }]);
  await gate.poll();
  const game = createGame({ db, gate, rng: seededRng(2), now: () => t, log: () => {} });
  const a = fakeWs();
  game.connect(a.ws);
  a.msg({ type: 'hello', token: 'token-das-missoes-1234567890' });
  a.msg({ type: 'create', name: 'Caçadora', classId: 'guerreiro', appearance: { skin: 0, eyes: 0 } });
  const err = () => (a.inbox.filter((m) => m.type === 'error').at(-1) as { message: string }).message;
  const char = () => (a.inbox.filter((m) => m.type === 'character').at(-1) as Extract<ServerMsg, { type: 'character' }>).character;
  a.msg({ type: 'quest.take', questId: 'ciclope_1' });
  assert.match(err(), /nível 7/);
  a.msg({ type: 'quest.take', questId: 'cogumelos_10' });
  assert.deepEqual(char().quest, { id: 'cogumelos_10', progress: 0 });
  a.msg({ type: 'quest.take', questId: 'lodos_15' });
  assert.match(err(), /contrato atual/);
  a.msg({ type: 'quest.claim' });
  assert.match(err(), /faltam 10/);
  a.msg({ type: 'hunt.start', regionId: 'bosque_lodos' });
  for (let i = 0; i < 50_000 && (db.getQuest(1)?.progress ?? 0) < 10; i++) { t += 200; game.tick(); }
  assert.equal(db.getQuest(1)?.progress, 10);
  const shrooms = a.inbox.flatMap((m) => (m.type === 'hunt.events' ? m.events : [])).filter((e) => e.t === 'kill' && e.defId === 'cogumelo_bravo').length;
  assert.equal(shrooms, 10, 'só cogumelos contam');
  a.msg({ type: 'quest.claim' });
  assert.match(err(), /vila/);
  a.msg({ type: 'hunt.stop' });
  const before = char();
  a.msg({ type: 'quest.claim' });
  const after = char();
  assert.equal(after.gold, before.gold + 40);
  assert.equal(after.quest, null);
  assert.equal(after.inventory.find((i) => i.itemId === 'pocao_lavagem')!.qty, before.inventory.find((i) => i.itemId === 'pocao_lavagem')!.qty + 2);
  a.msg({ type: 'quest.claim' });
  assert.match(err(), /Nenhum contrato/);
  db.close();
});

test('chat da live: !porco CODIGO liga a conta, mensagens viram balão, !cacar e !vila comandam o porquinho', async () => {
  const db = openDb(':memory:');
  const gate = new LiveGate([{ platform: 'twitch', check: async () => true }]);
  await gate.poll();
  const game = createGame({ db, gate, rng: seededRng(3), log: () => {} });
  const a = fakeWs();
  game.connect(a.ws);
  a.msg({ type: 'hello', token: 'token-do-teste-de-chat-0001' });
  a.msg({ type: 'create', name: 'Linguiça', classId: 'guerreiro', appearance: { skin: 0, eyes: 0 } });
  const me = ([...a.inbox].reverse().find((m) => m.type === 'character') as Extract<ServerMsg, { type: 'character' }>).character;
  assert.match(me.chatCode, /^[0-9A-F]{6}$/);
  const balloons = () => a.inbox.filter((m) => m.type === 'chat');

  game.chat({ platform: 'twitch', user: 'fulano', text: 'oi antes de ligar' });
  assert.equal(balloons().length, 0, 'sem ligar, nada aparece');
  game.chat({ platform: 'twitch', user: 'fulano', text: `!porco ${me.chatCode.toLowerCase()}` });
  game.chat({ platform: 'twitch', user: 'fulano', text: 'salve chiqueiro' });
  assert.deepEqual(balloons().at(-1), { type: 'chat', id: me.id, text: 'salve chiqueiro' });
  game.chat({ platform: 'twitch', user: 'espertinho', text: `!porco ${me.chatCode}` });
  game.chat({ platform: 'twitch', user: 'espertinho', text: 'peguei seu porco' });
  assert.equal(balloons().length, 1, 'código usado no chat não serve para outra conta');
  game.chat({ platform: 'kick', user: 'fulano', text: 'outra plataforma, outra conta' });
  assert.equal(balloons().length, 1);

  game.chat({ platform: 'twitch', user: 'fulano', text: '!cacar' });
  assert.equal(([...a.inbox].reverse().find((m) => m.type === 'hunt.state') as Extract<ServerMsg, { type: 'hunt.state' }>).hunt?.regionId, 'bosque_lodos');
  game.chat({ platform: 'twitch', user: 'fulano', text: '!vila' });
  assert.equal(([...a.inbox].reverse().find((m) => m.type === 'hunt.state') as Extract<ServerMsg, { type: 'hunt.state' }>).hunt, null);
  assert.equal(balloons().length, 1, 'comandos não viram balão');
  game.chat({ platform: 'twitch', user: 'fulano', text: '!status' });
  assert.match(balloons().at(-1)!.text, /^Nv 1 Guerreiro · 0\/\d+ XP/);
  game.chat({ platform: 'twitch', user: 'fulano', text: '!status' });
  assert.equal(balloons().length, 2, 'mesmo comando em menos de 10 s é ignorado');
  for (const [cmd, re] of [['!chefe', /Nenhum chefe/], ['!missao', /Sem contrato/], ['!ranking', /^#1 /], ['!grupo', /Sem grupo/], ['!forjar', /Sem profissões/], ['!classe', /^Guerreiro/], ['!inventario', /^Mochila: 1 itens/]] as const) {
    game.chat({ platform: 'twitch', user: 'fulano', text: cmd });
    assert.match(balloons().at(-1)!.text, re, cmd);
  }
  game.chat({ platform: 'twitch', user: 'fulano', text: '!pet' });
  assert.match(balloons().at(-1)!.text, /Sem mascote/);
  // !entrar: o porquinho ligado volta a caçar; quem não tem ganha um com o nome do usuário
  game.chat({ platform: 'twitch', user: 'fulano', text: '!entrar' });
  assert.match(balloons().at(-1)!.text, /^Partiu /);
  game.chat({ platform: 'kick', user: 'so_no_chat', text: '!entrar' });
  const novo = db.findByIdentity('kick', 'so_no_chat')!;
  assert.equal(novo.name, 'so_no_chat');
  assert.deepEqual(balloons().at(-1), { type: 'chat', id: novo.id, text: 'Partiu Bosque dos Lodos!' });
  game.chat({ platform: 'kick', user: 'so_no_chat', text: 'oi' });
  assert.equal(balloons().at(-1)!.text, 'oi', 'o chat dele já aparece em cima do porquinho novo');
  game.chat({ platform: 'twitch', user: 'x', text: '!entrar' });
  assert.ok(!db.findByIdentity('twitch', 'x'), 'nome fora da regra não cria');
  const ov = game.overlay(0, 0);
  assert.ok(ov.avatars.some((p) => p.name === 'so_no_chat'), 'quem entrou pelo chat aparece no palco da overlay');
  assert.deepEqual(ov.chat.at(-1), { seq: ov.chatLast, id: novo.id, text: 'oi' });
  assert.equal(game.overlay(0, ov.chatLast).chat.length, 0);
  // duelo: !duelo desafia, só !aceitar do desafiado vale; a overlay recebe os golpes e o vencedor
  game.chat({ platform: 'twitch', user: 'fulano', text: '!aceitar' });
  assert.equal(game.overlay(0, 0, 0).duels.length, 0, 'sem desafio, !aceitar não faz nada');
  game.chat({ platform: 'twitch', user: 'fulano', text: '!duelo so_no_chat' });
  game.chat({ platform: 'kick', user: 'so_no_chat', text: '!aceitar' });
  const du = game.overlay(0, 0, 0).duels;
  assert.equal(du.length, 1);
  assert.ok(du[0].hits.length >= 1 && [du[0].a.id, du[0].b.id].includes(du[0].winner));
  assert.equal(game.overlay(0, 0, du[0].seq).duels.length, 0);
});

test('login pelo chat: outro aparelho pede código, !porco CODIGO na conta ligada abre o mesmo porquinho e fica lembrado', async () => {
  const db = openDb(':memory:');
  const gate = new LiveGate([{ platform: 'twitch', check: async () => true }]);
  await gate.poll();
  const game = createGame({ db, gate, rng: seededRng(4), log: () => {} });
  const pc = fakeWs();
  game.connect(pc.ws);
  pc.msg({ type: 'hello', token: 'token-do-pc-do-viewer-0001' });
  pc.msg({ type: 'create', name: 'Pernil', classId: 'mago', appearance: { skin: 1, eyes: 0 } });
  const mine = ([...pc.inbox].reverse().find((m) => m.type === 'character') as Extract<ServerMsg, { type: 'character' }>).character;
  game.chat({ platform: 'kick', user: 'ciclano', text: `!porco ${mine.chatCode}` });

  const cel = fakeWs();
  game.connect(cel.ws);
  cel.msg({ type: 'hello', token: 'token-do-celular-viewer-01' });
  cel.msg({ type: 'login.code' });
  const code = (cel.inbox.find((m) => m.type === 'login.code') as Extract<ServerMsg, { type: 'login.code' }>).code;
  assert.match(code, /^[0-9A-F]{6}$/);
  game.chat({ platform: 'twitch', user: 'ciclano', text: `!porco ${code}` });
  assert.ok(cel.inbox.some((m) => m.type === 'error'), 'conta da Twitch não ligada: recusa');
  assert.ok(!cel.inbox.some((m) => m.type === 'character'));
  game.chat({ platform: 'kick', user: 'ciclano', text: `!porco ${code}` });
  const got = ([...cel.inbox].reverse().find((m) => m.type === 'character') as Extract<ServerMsg, { type: 'character' }>).character;
  assert.equal(got.id, mine.id);

  // reabrindo o celular, entra direto
  cel.close();
  const cel2 = fakeWs();
  game.connect(cel2.ws);
  cel2.msg({ type: 'hello', token: 'token-do-celular-viewer-01' });
  assert.equal((cel2.inbox[0] as Extract<ServerMsg, { type: 'welcome' }>).character?.id, mine.id);
  // código já usado não serve de novo
  const intruso = fakeWs();
  game.connect(intruso.ws);
  intruso.msg({ type: 'hello', token: 'token-de-um-intruso-qualquer' });
  game.chat({ platform: 'kick', user: 'ciclano', text: `!porco ${code}` });
  assert.ok(!intruso.inbox.some((m) => m.type === 'character'));
});

test('Conectar com a Twitch/Kick: bilhete do OAuth liga a conta, abre o porquinho em outro aparelho e liga na criação', async () => {
  const db = openDb(':memory:');
  const gate = new LiveGate([{ platform: 'twitch', check: async () => true }]);
  await gate.poll();
  const game = createGame({ db, gate, rng: seededRng(6), log: () => {}, login: { twitch: true, kick: true } });
  const pc = fakeWs();
  game.connect(pc.ws);
  pc.msg({ type: 'hello', token: 'token-pc-oauth-viewer-0001' });
  assert.deepEqual((pc.inbox[0] as Extract<ServerMsg, { type: 'welcome' }>).login, { twitch: true, kick: true });
  pc.msg({ type: 'create', name: 'Bacon', classId: 'monge', appearance: { skin: 2, eyes: 0 } });
  const last = (w: ReturnType<typeof fakeWs>) => ([...w.inbox].reverse().find((m) => m.type === 'character') as Extract<ServerMsg, { type: 'character' }> | undefined)?.character;
  const t1 = game.ticket('twitch', 'fulano');
  pc.msg({ type: 'login.ticket', ticket: t1 });
  assert.deepEqual(last(pc)?.accounts, ['twitch/fulano']);
  pc.msg({ type: 'login.ticket', ticket: t1 });
  assert.equal(pc.inbox.at(-1)?.type, 'error', 'bilhete é de uso único');

  game.chat({ platform: 'twitch', user: 'fulano', text: 'oi do chat' });
  assert.ok(pc.inbox.some((m) => m.type === 'chat'), 'sem código: o balão já funciona');

  const cel = fakeWs();
  game.connect(cel.ws);
  cel.msg({ type: 'hello', token: 'token-cel-oauth-viewer-0001' });
  cel.msg({ type: 'login.ticket', ticket: game.ticket('twitch', 'fulano') });
  assert.equal(last(cel)?.name, 'Bacon');

  // conta nova, aparelho sem porquinho: liga na criação
  const novo = fakeWs();
  game.connect(novo.ws);
  novo.msg({ type: 'hello', token: 'token-novo-oauth-viewer-01' });
  novo.msg({ type: 'login.ticket', ticket: game.ticket('kick', 'beltrano') });
  assert.deepEqual(novo.inbox.at(-1), { type: 'login.account', platform: 'kick', user: 'beltrano' });
  novo.msg({ type: 'create', name: 'Lombo', classId: 'xama', appearance: { skin: 0, eyes: 0 } });
  assert.deepEqual(last(novo)?.accounts, ['kick/beltrano']);
});

test('talentos no servidor: aprende com pontos do nível, habilidade de ramo vira a ativa, troca e refaz com ouro', async () => {
  const db = openDb(':memory:');
  const gate = new LiveGate([{ platform: 'twitch', check: async () => true }]);
  await gate.poll();
  const game = createGame({ db, gate, rng: seededRng(8), log: () => {} });
  const a = fakeWs();
  game.connect(a.ws);
  db.createCharacter('local', createHash('sha256').update('token-do-teste-de-talento-1').digest('hex'), 'Toucinho', 'mago', { skin: 0, eyes: 0 });
  db.raw.exec('UPDATE characters SET level = 20, gold = 1000');
  a.msg({ type: 'hello', token: 'token-do-teste-de-talento-1' });
  const me = () => ([...a.inbox].reverse().find((m) => m.type === 'character' || m.type === 'welcome') as { character: import('../shared/protocol.ts').CharacterView }).character;
  assert.equal(me().talentPoints, 11);
  const fire = 'mago.fogo';
  for (let i = 0; i < 5; i++) a.msg({ type: 'talent.learn', nodeId: `${fire}.0` });
  for (let i = 0; i < 5; i++) a.msg({ type: 'talent.learn', nodeId: `${fire}.1` });
  a.msg({ type: 'talent.learn', nodeId: `${fire}.s` });
  assert.equal(me().activeSkill.name, 'Chuva de Meteoros');
  assert.equal(me().talentPoints, 0);
  a.msg({ type: 'talent.learn', nodeId: 'guerreiro.furia.0' });
  assert.equal(a.inbox.at(-1)?.type, 'error');
  a.msg({ type: 'skill.select', nodeId: null });
  assert.equal(me().activeSkill.name, 'Bola de Fogo Defumada');
  a.msg({ type: 'hunt.start', regionId: 'minas_esquecidas' });
  a.msg({ type: 'skill.select', nodeId: `${fire}.s` });
  const st = [...a.inbox].reverse().find((m) => m.type === 'hunt.state' && m.hunt);
  assert.ok(st, 'caçada recebe o estado novo');
  a.msg({ type: 'talent.reset' });
  assert.equal(me().talentPoints, 11);
  assert.equal(me().gold, 1000 - 500);
  assert.equal(me().activeSkill.name, 'Bola de Fogo Defumada');
  assert.deepEqual(JSON.parse(db.findById(me().id)!.talents), {});
});

test('itens de build: relíquia só da própria classe, bônus entram nos atributos e na habilidade', async () => {
  const { ITEMS } = await import('../shared/items.ts');
  const db = openDb(':memory:');
  const gate = new LiveGate([{ platform: 'twitch', check: async () => true }]);
  await gate.poll();
  const game = createGame({ db, gate, rng: seededRng(8), log: () => {} });
  const a = fakeWs();
  game.connect(a.ws);
  const id = db.createCharacter('local', createHash('sha256').update('token-do-teste-de-item-001').digest('hex'), 'Salame', 'mago', { skin: 0, eyes: 0 });
  db.addItem(id, 'reliquia_mago_fogo');
  db.addItem(id, 'reliquia_guerreiro_furia');
  a.msg({ type: 'hello', token: 'token-do-teste-de-item-001' });
  const me = () => ([...a.inbox].reverse().find((m) => m.type === 'character' || m.type === 'welcome') as { character: import('../shared/protocol.ts').CharacterView }).character;
  const before = me();
  const inv = (itemId: string) => before.inventory.find((i) => i.itemId === itemId)!.id;
  a.msg({ type: 'equip', invId: inv('reliquia_guerreiro_furia') });
  assert.match((a.inbox.at(-1) as { message: string }).message, /Só Guerreiro/);
  a.msg({ type: 'equip', invId: inv('reliquia_mago_fogo') });
  const after = me();
  assert.ok(after.stats.atk > before.stats.atk, 'relíquia de Fogo dá ataque');
  assert.ok(after.activeSkill.power > before.activeSkill.power, 'e poder de habilidade');
  assert.equal(ITEMS.reliquia_mago_fogo.kind, 'amuleto');
});

test('leilão: anunciar, comprar com taxa (vendedor online e offline) e cancelar', () => {
  const db = openDb(':memory:');
  const game = createGame({ db, gate: new LiveGate([]), rng: seededRng(1), log: () => {} });
  const join = (token: string, name: string) => {
    const w = fakeWs(); game.connect(w.ws);
    w.msg({ type: 'hello', token }); w.msg({ type: 'create', name, classId: 'guerreiro', appearance: { skin: 0, eyes: 0 } });
    return w;
  };
  const err = (w: ReturnType<typeof fakeWs>) => (w.inbox.filter((m) => m.type === 'error').at(-1) as { message: string }).message;
  const chr = (w: ReturnType<typeof fakeWs>) => (w.inbox.filter((m) => m.type === 'character' || m.type === 'welcome').at(-1) as Extract<ServerMsg, { type: 'character' }>).character;
  const list = (w: ReturnType<typeof fakeWs>) => (w.inbox.filter((m) => m.type === 'auctions').at(-1) as Extract<ServerMsg, { type: 'auctions' }>).list;
  const s = join('token-do-vendedor-1234567890', 'Vendedor');
  const b = join('token-do-comprador-123456789', 'Comprador');
  s.close(); b.close();
  db.raw.exec(`UPDATE characters SET gold = 100`);
  db.addItem(1, 'comp_couraria_2', 3);
  const s2 = fakeWs(); game.connect(s2.ws); s2.msg({ type: 'hello', token: 'token-do-vendedor-1234567890' });
  const b2 = fakeWs(); game.connect(b2.ws); b2.msg({ type: 'hello', token: 'token-do-comprador-123456789' });
  const stack = chr(s2).inventory.find((i) => i.itemId === 'comp_couraria_2')!;
  s2.msg({ type: 'auction.sell', invId: stack.id, qty: 5, price: 40 });
  assert.match(err(s2), /só tem 3/);
  s2.msg({ type: 'auction.sell', invId: stack.id, qty: 2, price: 0 });
  assert.match(err(s2), /inválido/);
  s2.msg({ type: 'auction.sell', invId: stack.id, qty: 2, price: 40 });
  assert.equal(chr(s2).inventory.find((i) => i.itemId === 'comp_couraria_2')?.qty, 1);
  const [ad] = list(s2);
  assert.deepEqual({ ...ad, id: 0 }, { id: 0, itemId: 'comp_couraria_2', qty: 2, price: 40, seller: 'Vendedor', mine: true, plus: 0 });
  s2.msg({ type: 'auction.buy', id: ad.id });
  assert.match(err(s2), /é seu/);
  b2.msg({ type: 'auction.buy', id: ad.id });
  assert.equal(chr(b2).gold, 60);
  assert.equal(chr(b2).inventory.find((i) => i.itemId === 'comp_couraria_2')?.qty, 2);
  assert.equal(chr(s2).gold, 100 + 40 - 2, 'vendedor online recebe menos 5% de taxa');
  b2.msg({ type: 'auction.buy', id: ad.id });
  assert.match(err(b2), /já saiu/);
  // vendedor offline recebe no banco
  const left = chr(s2).inventory.find((i) => i.itemId === 'comp_couraria_2')!;
  s2.msg({ type: 'auction.sell', invId: left.id, qty: 1, price: 20 });
  const ad2 = list(s2)[0];
  s2.close();
  b2.msg({ type: 'auction.buy', id: ad2.id });
  assert.equal(db.findById(1)!.gold, 138 + 19);
  // cancelar devolve o item
  const mine = chr(b2).inventory.find((i) => i.itemId === 'comp_couraria_2')!;
  b2.msg({ type: 'auction.sell', invId: mine.id, qty: 3, price: 99 });
  const ad3 = list(b2)[0];
  b2.msg({ type: 'auction.cancel', id: ad3.id });
  assert.equal(chr(b2).inventory.find((i) => i.itemId === 'comp_couraria_2')?.qty, 3);
  assert.equal(list(b2).length, 0);
  db.close();
});

test('profissões se completam: peças altas pedem componente de outra profissão', async () => {
  const { RECIPES, ITEMS } = await import('../shared/items.ts');
  const { profOf } = await import('../shared/professions.ts');
  const { GEAR_BY_TIER } = await import('../shared/gear.ts');
  for (const id of [...GEAR_BY_TIER[2], ...GEAR_BY_TIER[5]]) {
    const r = RECIPES.find((x) => x.itemId === id)!, me = profOf(ITEMS[id]);
    const comps = Object.keys(r.mats).filter((m) => m.startsWith('comp_'));
    assert.ok(comps.length >= 1, `${id} sem componente`);
    for (const m of comps) assert.notEqual(profOf(ITEMS[m]), me, `${id} pede componente da própria profissão`);
  }
  assert.ok(Object.keys(RECIPES.find((x) => x.itemId === GEAR_BY_TIER[5][0])!.mats).includes('comp_alquimia_5'));
  assert.ok(!Object.keys(RECIPES.find((x) => x.itemId === GEAR_BY_TIER[1][0])!.mats).some((m) => m.startsWith('comp_')), 'começo continua sozinho');
});

test('grupo e Chefe da Live: convite, bônus caçando juntos, dano coletivo, recompensa e histórico', async () => {
  let t = 5_000_000;
  const db = openDb(':memory:');
  const gate = new LiveGate([{ platform: 'twitch', check: async () => true }]);
  await gate.poll();
  const game = createGame({ db, gate, rng: seededRng(5), now: () => t, log: () => {} });
  const join = (token: string, name: string) => {
    const w = fakeWs(); game.connect(w.ws);
    w.msg({ type: 'hello', token }); w.msg({ type: 'create', name, classId: 'guerreiro', appearance: { skin: 0, eyes: 0 } });
    return w;
  };
  const chr = (w: ReturnType<typeof fakeWs>) => (w.inbox.filter((m) => m.type === 'character' || m.type === 'welcome').at(-1) as Extract<ServerMsg, { type: 'character' }>).character;
  const a = join('token-do-grupo-a-1234567890', 'Lider'), b = join('token-do-grupo-b-1234567890', 'Amigo');
  a.close(); b.close();
  db.raw.exec('UPDATE characters SET level = 40');
  const a2 = fakeWs(); game.connect(a2.ws); a2.msg({ type: 'hello', token: 'token-do-grupo-a-1234567890' });
  const b2 = fakeWs(); game.connect(b2.ws); b2.msg({ type: 'hello', token: 'token-do-grupo-b-1234567890' });
  b2.msg({ type: 'party.accept' });
  assert.match((b2.inbox.at(-1) as { message: string }).message, /expirou/);
  a2.msg({ type: 'party.invite', id: chr(b2).id });
  assert.ok(b2.inbox.some((m) => m.type === 'party.invited' && m.from === 'Lider'));
  b2.msg({ type: 'party.accept' });
  assert.deepEqual(chr(a2).party?.map((p) => p.name), ['Lider', 'Amigo']);
  // caçando juntos na mesma região: +15% no abate
  for (const w of [a2, b2]) w.msg({ type: 'hunt.start', regionId: 'bosque_lodos' });
  for (let i = 0; i < 40; i++) { t += 250; game.tick(); }
  const kill = a2.inbox.flatMap((m) => (m.type === 'hunt.events' ? m.events : [])).find((e) => e.t === 'kill');
  assert.ok(kill && kill.t === 'kill');
  assert.ok(game.startRaid());
  assert.ok(!game.startRaid(), 'só um chefe por vez');
  const first = game.raidView()!;
  assert.equal(first.maxHp, 80 * 700);
  for (let i = 0; i < 4 * 60 * 10 && game.raidView(); i++) { t += 250; game.tick(); }
  assert.equal(game.raidView(), null, 'chefe caiu antes do tempo');
  const hist = db.raidHistory(5);
  assert.equal(hist.length, 1);
  assert.ok(hist[0].won);
  assert.deepEqual(hist[0].participants.map((p) => p.name).sort(), ['Amigo', 'Lider']);
  const reward = a2.inbox.find((m) => m.type === 'notice' && m.text.startsWith('👑 Recompensa')) as { text: string };
  assert.match(reward.text, /bônus de grupo \+25%/);
  assert.match(reward.text, /top \d de dano/);
  b2.msg({ type: 'party.leave' });
  assert.equal(chr(a2).party, null, 'grupo de 1 se desfaz');
  db.close();
});

test('conquistas: contadores, pagamento uma vez só e vendedor offline', () => {
  const db = openDb(':memory:');
  const game = createGame({ db, gate: new LiveGate([]), rng: seededRng(2), log: () => {} });
  const a = fakeWs(); game.connect(a.ws);
  a.msg({ type: 'hello', token: 'token-das-conquistas-123456' }); a.msg({ type: 'create', name: 'Medalhista', classId: 'mago', appearance: { skin: 0, eyes: 0 } });
  a.close();
  db.raw.exec(`UPDATE characters SET gold = 100, professions = '{"alquimia":0}', feats = '{"stats":{"crafted":9},"done":[]}'`);
  db.addItem(1, 'gosma_lodo', 8); db.addItem(1, 'esporo_brilhante', 2);
  const b = fakeWs(); game.connect(b.ws); b.msg({ type: 'hello', token: 'token-das-conquistas-123456' });
  b.msg({ type: 'forge', itemId: 'pocao_lavagem' });
  const ch = (b.inbox.at(-1) as Extract<ServerMsg, { type: 'character' }>).character;
  assert.deepEqual(ch.feats.done, ['oficio_10']);
  assert.equal(ch.feats.stats.crafted, 10);
  assert.ok(b.inbox.some((m) => m.type === 'notice' && /Conquista: Mão na Massa! \+120/.test(m.text)));
  const goldAfter = ch.gold;
  b.msg({ type: 'forge', itemId: 'pocao_lavagem' });
  const ch2 = (b.inbox.at(-1) as Extract<ServerMsg, { type: 'character' }>).character;
  assert.equal(ch2.feats.done.length, 1, 'paga uma vez só');
  assert.equal(ch2.gold, goldAfter - 2);
  db.close();
});

test('aprimorar: custa ouro, sobe +1, soma no atributo e vai junto no Leilão', () => {
  const db = openDb(':memory:');
  const game = createGame({ db, gate: new LiveGate([]), rng: () => 0, log: () => {} }); // rng 0: sempre dá certo
  const a = fakeWs(); game.connect(a.ws);
  a.msg({ type: 'hello', token: 'token-do-aprimoramento-1234' }); a.msg({ type: 'create', name: 'Bigorna', classId: 'guerreiro', appearance: { skin: 0, eyes: 0 } });
  a.close();
  db.raw.exec('UPDATE characters SET gold = 1000');
  db.addItem(1, 'espada_sombria');
  const b = fakeWs(); game.connect(b.ws); b.msg({ type: 'hello', token: 'token-do-aprimoramento-1234' });
  const chr = () => (b.inbox.filter((m) => m.type === 'character' || m.type === 'welcome').at(-1) as Extract<ServerMsg, { type: 'character' }>).character;
  const sword = chr().inventory.find((i) => i.itemId === 'espada_sombria')!;
  b.msg({ type: 'equip', invId: sword.id });
  const atk0 = chr().stats.atk;
  b.msg({ type: 'upgrade', invId: sword.id });
  assert.equal(chr().inventory.find((i) => i.id === sword.id)?.plus, 1);
  assert.equal(chr().gold, 1000 - upgradeCost(ITEMS.espada_sombria, 0));
  assert.ok(chr().stats.atk > atk0, 'equipado: ataque sobe');
  b.msg({ type: 'unequip', slot: 'arma' });
  b.msg({ type: 'auction.sell', invId: sword.id, qty: 1, price: 10 });
  const ad = (b.inbox.filter((m) => m.type === 'auctions').at(-1) as Extract<ServerMsg, { type: 'auctions' }>).list[0];
  assert.equal(ad.plus, 1);
  b.msg({ type: 'auction.cancel', id: ad.id });
  assert.equal(chr().inventory.find((i) => i.itemId === 'espada_sombria')?.plus, 1, 'volta com o +1');
  db.close();
});

test('guilda: fundar custa ouro, entrar, bônus por membro, liderança passa ao sair e a vazia some', async () => {
  const db = openDb(':memory:');
  const gate = new LiveGate([{ platform: 'twitch', check: async () => true }]);
  await gate.poll();
  const game = createGame({ db, gate, rng: seededRng(8), log: () => {} });
  const mk = (name: string, tok: string) => {
    const w = fakeWs(); game.connect(w.ws);
    w.msg({ type: 'hello', token: tok }); w.msg({ type: 'create', name, classId: 'guerreiro', appearance: { skin: 0, eyes: 0 } });
    const me = () => { const m = [...w.inbox].reverse().find((x) => x.type === 'character' || x.type === 'welcome') as { character: CharacterView }; return m.character; };
    const err = () => (w.inbox.filter((m) => m.type === 'error').at(-1) as Extract<ServerMsg, { type: 'error' }>).message;
    return { w, me, err };
  };
  const a = mk('Lider', 'token-guilda-a-123456789'), b = mk('Membro', 'token-guilda-b-123456789');
  a.w.msg({ type: 'guild.create', name: 'Torresmos', tag: 'PORC' });
  assert.match(a.err(), /custa 500/);
  // o ouro vive em memória: sai (grava), muda no banco e entra de novo
  a.w.close(); b.w.close();
  db.raw.exec('UPDATE characters SET gold = 600');
  const a2 = mk('Lider', 'token-guilda-a-123456789'), b2 = mk('Membro', 'token-guilda-b-123456789');
  a2.w.msg({ type: 'guild.create', name: 'Torresmos', tag: 'PORQUINHO' });
  assert.match(a2.err(), /sigla/);
  a2.w.msg({ type: 'guild.create', name: 'Torresmos', tag: 'porc' });
  assert.equal(a2.me().guild?.name, 'Torresmos');
  assert.equal(a2.me().guild?.tag, 'PORC', 'sigla vira maiúscula');
  assert.equal(a2.me().gold, 100);
  a2.w.msg({ type: 'guild.create', name: 'Outra', tag: 'OUTR' });
  assert.match(a2.err(), /já está numa guilda/);
  b2.w.msg({ type: 'guild.join', id: a2.me().guild!.id });
  assert.equal(b2.me().guild?.members.length, 2);
  assert.equal(b2.me().guild?.bonus, 0.02);
  assert.equal(a2.me().guild?.leader, true);
  // chat da guilda chega para os dois e fica no histórico
  b2.w.msg({ type: 'guild.chat', text: 'salve, guilda!' });
  for (const x of [a2, b2]) assert.deepEqual(x.w.inbox.filter((m) => m.type === 'guild.msg').map((m) => (m as { text: string }).text), ['salve, guilda!']);
  b2.w.msg({ type: 'guild.set', open: false });
  assert.match(b2.err(), /Só o líder/);
  // fechar a entrada: o novato manda pedido, o líder aceita; expulso perde o bônus
  a2.w.msg({ type: 'guild.set', open: false });
  const c3 = mk('Novato', 'token-guilda-c-123456789');
  c3.w.msg({ type: 'guild.join', id: a2.me().guild!.id });
  assert.equal(c3.me().guild, null, 'entrada fechada: ainda não entrou');
  assert.equal(a2.me().guild?.requests.length, 1);
  a2.w.msg({ type: 'guild.accept', id: a2.me().guild!.requests[0].id });
  assert.equal(c3.me().guild?.members.length, 3);
  assert.equal(c3.me().guild?.bonus, 0.03);
  a2.w.msg({ type: 'guild.kick', id: c3.me().id });
  assert.equal(c3.me().guild, null, 'expulso sai e perde o bônus');
  assert.equal(a2.me().guild?.bonus, 0.02);
  b2.w.msg({ type: 'guild.kick', id: a2.me().id });
  assert.match(b2.err(), /Só o líder/);
  a2.w.msg({ type: 'guild.leave' });
  assert.equal(a2.me().guild, null);
  assert.equal(b2.me().guild?.leader, true, 'liderança passou para quem ficou');
  b2.w.msg({ type: 'guild.leave' });
  assert.equal(db.guilds().length, 0, 'guilda vazia some');
});

test('temporada: abates contam, a virada premia o top e zera só a temporada', async () => {
  const db = openDb(':memory:');
  const gate = new LiveGate([{ platform: 'twitch', check: async () => true }]);
  await gate.poll();
  const game = createGame({ db, gate, rng: seededRng(9), log: () => {} });
  const w = fakeWs(); game.connect(w.ws);
  w.msg({ type: 'hello', token: 'token-temporada-1234567890' });
  w.msg({ type: 'create', name: 'Campeao', classId: 'guerreiro', appearance: { skin: 0, eyes: 0 } });
  db.raw.exec('UPDATE characters SET season_kills = 7, kills = 7');
  assert.equal(db.seasonNumber(), 1);
  assert.deepEqual(db.seasonTop(5).map((t) => [t.name, t.season_kills]), [['Campeao', 7]]);
  w.close(); // grava e sai da memória
  db.raw.exec('UPDATE characters SET season_kills = 7, kills = 7, gold = 0');
  const w2 = fakeWs(); game.connect(w2.ws);
  w2.msg({ type: 'hello', token: 'token-temporada-1234567890' });
  const top = game.endSeason();
  assert.equal(top[0].name, 'Campeao');
  assert.equal(db.seasonNumber(), 2);
  const row = db.findById(top[0].id)!;
  assert.equal(row.season_kills, 0);
  assert.equal(row.kills, 7, 'abates totais ficam');
  assert.equal(row.gold, 5000, 'campeão leva 5.000');
  const inv = db.listInventory(top[0].id).map((i) => i.itemId);
  assert.deepEqual(inv.filter((x) => x.startsWith('s1_')).sort(), ['s1_cos0', 's1_mont', 's1_tr0'], 'campeão leva a montaria e a pelagem de ouro da T1');
  assert.ok(ITEMS.s1_mont.unique && ITEMS.s1_mont.mount && ITEMS.s2_mont.name !== ITEMS.s1_mont.name, 'cada temporada tem a sua');
});
