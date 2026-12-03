import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../shared/classes.ts';
import { addXp, rollDamage, seededRng, statsFor, validateName, xpToNext } from '../shared/rules.ts';
import { castSkill, newHunt, stepHunt, shiftHunt, type HuntEvent } from '../shared/hunt.ts';

test('exatamente as 10 classes definidas', () => {
  assert.deepEqual(CLASSES.map((c) => c.id),
    ['guerreiro', 'paladino', 'cacador', 'ladino', 'sacerdote', 'xama', 'mago', 'bruxo', 'druida', 'monge']);
});

test('curva de XP cresce e addXp sobe vários níveis de uma vez', () => {
  assert.equal(xpToNext(1), 100);
  for (let l = 1; l < 59; l++) assert.ok(xpToNext(l + 1) > xpToNext(l));
  const r = addXp(1, 0, xpToNext(1) + xpToNext(2) + 5);
  assert.deepEqual(r, { level: 3, xp: 5, levelsGained: 2 });
});

test('dano nunca é menor que 1 e crítico multiplica', () => {
  const rng = seededRng(1);
  for (let i = 0; i < 200; i++) assert.ok(rollDamage(1, 100, rng).dmg >= 1);
  assert.equal(rollDamage(10, 0, () => 0.5, 0, true).crit, true);
});

test('equipamento soma atributos', () => {
  const a = statsFor('guerreiro', 1), b = statsFor('guerreiro', 1, { arma: 'adaga_gosmenta' });
  assert.equal(b.atk - a.atk, 5);
});

test('validação de nome', () => {
  assert.equal(validateName('Porquinho_7'), null);
  assert.ok(validateName('ab'));
  assert.ok(validateName('<script>'));
});

test('caçada: toda classe derrota monstros e ganha XP (simulação determinística)', () => {
  for (const c of CLASSES) {
    const rng = seededRng(42);
    const s = newHunt('bosque_lodos', c.id, statsFor(c.id, 1), 999, 0);
    let kills = 0;
    for (let t = 0; t <= 60_000 && !s.ended; t += 200) kills += stepHunt(s, t, rng).filter((e) => e.t === 'kill').length;
    assert.ok(kills >= 3, `${c.id} matou só ${kills} em 60s`);
  }
});

test('habilidade respeita recarga e pausa empurra relógios', () => {
  const rng = seededRng(3);
  const s = newHunt('bosque_lodos', 'mago', statsFor('mago', 1), 999, 0);
  stepHunt(s, 2500, rng);
  assert.ok(castSkill(s, 2500, rng).some((e) => e.t === 'skill'));
  assert.equal(castSkill(s, 2600, rng).length, 0);
  const ready = s.skillReadyAt;
  shiftHunt(s, 10_000);
  assert.equal(s.skillReadyAt, ready + 10_000);
});

test('Caverna do Rei Javali: chefe sozinho a cada 6 ondas e fúria com metade da vida', () => {
  const st = statsFor('guerreiro', 13, { arma: 'machado_presas', armadura: 'elmo_presas' });
  const h = newHunt('caverna_rei_javali', 'guerreiro', st, st.maxHp, 0);
  const rng = seededRng(3);
  const ev: HuntEvent[] = [];
  for (let t = 0; t < 20 * 60000 && !ev.some((e) => e.t === 'kill' && e.defId === 'rei_javali'); t += 500) ev.push(...stepHunt(h, t, rng));
  const waves = ev.filter((e) => e.t === 'wave');
  const boss = waves.find((e) => e.t === 'wave' && e.boss);
  assert.ok(boss && boss.t === 'wave' && boss.wave === 6 && boss.monsters.length === 1 && boss.monsters[0].defId === 'rei_javali');
  assert.ok(waves.filter((e) => e.t === 'wave' && e.wave < 6).every((e) => e.t === 'wave' && !e.boss));
  assert.equal(ev.filter((e) => e.t === 'enrage').length, 1);
  const kill = ev.find((e) => e.t === 'kill' && e.defId === 'rei_javali');
  assert.ok(kill && kill.t === 'kill' && kill.loot.includes('coroa_javali'));
});

test('títulos da Guilda seguem o total de abates', async () => {
  const { titleFor } = await import('../shared/titles.ts');
  assert.equal(titleFor(0).name, 'Leitão Aprendiz');
  assert.equal(titleFor(49).name, 'Leitão Aprendiz');
  assert.equal(titleFor(50).name, 'Focinho Valente');
  assert.equal(titleFor(5000).name, 'Lenda do Chiqueiro');
  assert.equal(titleFor(99999).name, 'Mito Imortal do Chiqueiro');
});

test('dados do mundo consistentes: saques, receitas, missões e regiões apontam para coisas que existem', async () => {
  const { MONSTERS, REGIONS } = await import('../shared/world.ts');
  const { ITEMS, RECIPES } = await import('../shared/items.ts');
  const { QUESTS } = await import('../shared/quests.ts');
  for (const m of Object.values(MONSTERS)) for (const l of m.loot) assert.ok(ITEMS[l.itemId], `${m.id} → ${l.itemId}`);
  for (const r of RECIPES) for (const id of [r.itemId, ...Object.keys(r.mats)]) assert.ok(ITEMS[id], `receita → ${id}`);
  for (const q of QUESTS) { assert.ok(MONSTERS[q.monster], q.id); assert.ok(q.xp > 0); for (const id of Object.keys(q.items ?? {})) assert.ok(ITEMS[id], `${q.id} → ${id}`); }
  for (const r of REGIONS.filter((x) => x.playable)) {
    for (const m of r.monsters) assert.ok(MONSTERS[m.id], `${r.id} → ${m.id}`);
    if (r.boss) assert.ok(MONSTERS[r.boss.id]?.boss, `${r.id} chefe`);
  }
});
