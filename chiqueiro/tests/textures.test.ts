import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { CLASSES } from '../shared/classes.ts';

const PACK = new URL('../client/public/pack/', import.meta.url);
const size = (rel: string) => {
  const b = readFileSync(new URL(rel, PACK));
  assert.equal(b.toString('ascii', 1, 4), 'PNG', `${rel} não é PNG`);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};

test('pacote Ninja Adventure (CC0) presente com licença e créditos', () => {
  assert.ok(existsSync(new URL('LICENSE-CC0.txt', PACK)));
  assert.match(readFileSync(new URL('LICENSE-CC0.txt', PACK), 'utf8'), /CC0/);
  assert.ok(existsSync(new URL('CREDITS.md', PACK)));
});

test('as 10 classes têm folha para as 6 cores de pelo, e os 6 moradores também', () => {
  for (const c of CLASSES) for (let s = 0; s < 6; s++) assert.deepEqual(size(`chars/${c.id}_${s}.png`), [240, 96], `${c.id}_${s}`);
  for (const n of ['npc_guarda', 'npc_ferreira', 'npc_mercador', 'npc_anciao', 'npc_mineiro', 'npc_bardo']) assert.deepEqual(size(`chars/${n}.png`), [240, 96]);
});

test('monstros, tiles, efeitos e músicas usados pelo jogo existem', () => {
  assert.deepEqual(size('monsters/slime.png'), [64, 64]);
  assert.deepEqual(size('monsters/giantslime_idle.png'), [310, 52]);
  for (const f of ['tiles/floor.png', 'tiles/nature.png', 'tiles/house.png', 'fx/slash.png', 'fx/fireball.png', 'fx/thunder.png', 'items/sword.png', 'items/coin.png']) size(f);
  for (const f of ['audio/village.ogg', 'audio/forest.ogg']) assert.ok(existsSync(new URL(f, PACK)), f);
});
