import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pigTextures } from '../client/src/art/pig.ts';
import { monsterTextures, fxTextures } from '../client/src/art/monsters.ts';
import { villageTextures } from '../client/src/art/village.ts';
import { forestTextures } from '../client/src/art/forest.ts';

test('todas as texturas SVG são válidas (sem atributo repetido, NaN ou textura > 4096px)', () => {
  const all = { ...pigTextures(), ...monsterTextures(), ...fxTextures(), ...villageTextures(), ...forestTextures() };
  for (const [k, s] of Object.entries(all)) {
    for (const tag of s.match(/<[a-zA-Z][^>]*>/g) ?? []) {
      const names = [...tag.matchAll(/\s([a-zA-Z:-]+)=/g)].map((m) => m[1]);
      assert.equal(new Set(names).size, names.length, `${k}: atributo repetido em ${tag.slice(0, 80)}`);
    }
    assert.ok(!/NaN|undefined/.test(s), `${k}: NaN/undefined`);
    const [, w, h] = s.match(/width="(\d+)" height="(\d+)"/)!.map(Number);
    assert.ok(w <= 4096 && h <= 4096, `${k}: ${w}x${h}`);
  }
  assert.ok(Object.keys(all).length > 100);
});
