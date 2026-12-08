import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARSENAL, ARSENAL_DROPS, elemMul, MON_ELEM, TRAITS } from '../shared/arsenal.ts';
import { ITEMS } from '../shared/items.ts';
import { MONSTERS } from '../shared/world.ts';
import { CLASS_BY_ID } from '../shared/classes.ts';
import { castSkill, newHunt, stepHunt } from '../shared/hunt.ts';
import { statsFor } from '../shared/rules.ts';
import { laneSkills, NODE_BY_ID, TALENTS } from '../shared/talents.ts';

const rngOf = (v: number) => () => v;

test('arsenal: armas registradas, com dono, queda e fraquezas válidas', () => {
  assert.equal(ARSENAL.length, 48);
  for (const w of ARSENAL) {
    assert.ok(ITEMS[w.id] && w.classes?.length === 1 && w.wskill, w.id);
    if (w.trait) assert.ok(TRAITS[w.trait]);
  }
  for (const d of ARSENAL_DROPS) assert.ok(MONSTERS[d.monster].loot.some((l) => l.itemId === d.itemId), d.itemId);
  for (const id of Object.keys(MON_ELEM)) assert.ok(MONSTERS[id], id);
  assert.equal(elemMul('fogo', 'lodinho'), 1.4);
  assert.equal(elemMul('veneno', 'lodinho'), 0.7);
});

test('todo ramo tem segunda habilidade (s2) e ela coexiste com a primeira', () => {
  for (const bs of Object.values(TALENTS)) for (const b of bs) assert.ok(b.nodes.some((n) => n.id.endsWith('.s2') && n.skill), b.id);
  const t = { 'mago.fogo.s': 2, 'mago.fogo.s2': 1 };
  const lanes = laneSkills(CLASS_BY_ID.mago.skill, t, 'mago.fogo.s');
  assert.deepEqual(lanes.map((l) => l.name).sort(), [CLASS_BY_ID.mago.skill.name, NODE_BY_ID['mago.fogo.s2'].name].sort());
});

test('arma com elemento: fraqueza dá mais dano; habilidades extras disparam sozinhas; dot e escudo funcionam', () => {
  const st = statsFor('mago', 10, { arma: 'cajado_chama' });
  assert.equal(st.elem, 'fogo');
  assert.equal(st.trait, 'queimar');
  const mk = (stats = st, sk?: ReturnType<typeof laneSkills>) => newHunt('bosque_lodos', 'mago', stats, stats.maxHp, 0, CLASS_BY_ID.mago.skill, sk ?? [], ITEMS.cajado_chama.wskill);
  const h = mk();
  const ev = stepHunt(h, 30000, rngOf(0.5));
  assert.ok(ev.some((e) => e.t === 'skill' && e.name === 'Bola de Fogo'), 'habilidade da arma dispara');
  const plain = statsFor('mago', 10, {});
  const hp = (s: typeof st) => { const x = mk(s); x.lanes = []; return stepHunt(x, 1500, rngOf(0.5)).find((e) => e.t === 'hit' && e.from === 'player' && !e.skill) as { dmg: number }; };
  assert.ok(hp(st).dmg > hp(plain).dmg, 'fogo contra lodo (fraco a fogo) bate mais');
  // dot e escudo
  const d = newHunt('bosque_lodos', 'mago', plain, plain.maxHp, 0, { name: 'x', description: '', kind: 'dot', power: 1, cooldownMs: 100, hits: 3 });
  stepHunt(d, 1000, rngOf(0.5));
  castSkill(d, 100000, rngOf(0.5));
  assert.ok(d.monsters.every((m) => m.dot));
  const e = newHunt('bosque_lodos', 'mago', plain, plain.maxHp, 0, { name: 'x', description: '', kind: 'escudo', power: 0.3, cooldownMs: 100 });
  stepHunt(e, 1000, rngOf(0.5));
  castSkill(e, 100000, rngOf(0.5));
  assert.equal(e.shield, Math.round(plain.maxHp * 0.3));
});

test('estilos de armadura: peças com defesa trocada por foco e bônus de conjunto', async () => {
  const { GEAR_ITEMS, setBonuses, STYLES } = await import('../shared/gear.ts');
  const { gearLayers } = await import('../shared/gearlook.ts');
  for (const k of Object.keys(STYLES)) assert.equal(GEAR_ITEMS.filter((i) => i.id.endsWith(`_${k}`)).length, 6 * 4 * 7);
  const furia = ['cabeca', 'ombros', 'peito', 'maos', 'cintura'].map((s) => `eq_1_placa_${s}_furia`);
  assert.equal(setBonuses(furia.slice(0, 2)).length, 0);
  assert.equal(setBonuses(furia.slice(0, 3)).length, 1);
  assert.equal(setBonuses(furia).length, 2);
  assert.deepEqual(gearLayers({ peito: 'eq_2_malha_peito_agil' }), ['c_malha_16']);
});

test('armadura aparece no corpo: elmo, ombreiras, luvas e cinto também têm camada', async () => {
  const { gearLayers } = await import('../shared/gearlook.ts');
  const eq = Object.fromEntries(['cabeca', 'ombros', 'peito', 'maos', 'cintura', 'pernas', 'pes'].map((s) => [s, `eq_1_placa_${s}_furia`]));
  assert.deepEqual(gearLayers(eq), ['b_couro_14', 'l_placa_14', 'c_placa_14', 't_placa_14', 'g_placa_14', 's_placa_14', 'h_placa_14']);
});
