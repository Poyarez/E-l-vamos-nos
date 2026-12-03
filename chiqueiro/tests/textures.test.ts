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

test('porquinhos LPC: 10 classes x 6 cores de pelo + 6 moradores, com créditos dos autores', () => {
  // 13 colunas x 17 linhas de quadros 64x64 (andar, golpe, magia, tiro em 4 direções + dano)
  for (const c of CLASSES) for (let s = 0; s < 6; s++) assert.deepEqual(size(`../lpc/${c.id}_${s}.png`), [832, 1088], `${c.id}_${s}`);
  for (const n of ['npc_guarda', 'npc_ferreira', 'npc_mercador', 'npc_anciao', 'npc_mineiro', 'npc_bardo']) assert.deepEqual(size(`../lpc/${n}.png`), [832, 1088]);
  const credits = readFileSync(new URL('../lpc/CREDITS.csv', PACK), 'utf8');
  assert.match(credits, /authors/);
  assert.ok(credits.split('\n').length > 10);
});

test('monstros, tiles, efeitos e músicas usados pelo jogo existem', () => {
  assert.deepEqual(size('monsters/slime.png'), [64, 64]);
  assert.deepEqual(size('monsters/giantslime_idle.png'), [310, 52]);
  for (const f of ['tiles/floor.png', 'tiles/nature.png', 'tiles/house.png', 'fx/slash.png', 'fx/fireball.png', 'fx/thunder.png', 'items/potion.png', 'items/coin.png']) size(f);
  for (const f of ['monsters/mole.png', 'monsters/bat.png', 'monsters/skull.png', 'monsters/cyclope.png']) assert.deepEqual(size(f), [64, 64], f);
  for (const f of ['tiles/relief.png', 'tiles/dungeon.png']) size(f);
  for (const f of ['audio/village.ogg', 'audio/forest.ogg', 'audio/cave.ogg']) assert.ok(existsSync(new URL(f, PACK)), f);
});
