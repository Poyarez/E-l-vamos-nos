import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES, CLASS_BY_ID } from '../shared/classes.ts';
import { MONSTERS } from '../shared/world.ts';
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
  const st = statsFor('guerreiro', 13, { arma: 'machado_presas', cabeca: 'elmo_presas' });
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

test('talentos: 3 ramos de 7 andares, escolha exclusiva, maestria com preço e pontos que não fecham dois ramos', async () => {
  const { TALENTS, NODE_BY_ID, canLearn, talentPoints, activeSkill, TIER_REQ } = await import('../shared/talents.ts');
  assert.equal(talentPoints(9), 0);
  assert.equal(talentPoints(60), 51);
  for (const c of CLASSES) {
    const bs = TALENTS[c.id];
    assert.equal(bs.length, 3, c.id);
    for (const b of bs) {
      assert.equal(b.nodes.length, 9);
      assert.equal(b.nodes.filter((n) => n.skill).length, 2, `${b.id} tem duas habilidades`);
      const m = b.nodes.find((n) => n.tier === 6)!;
      assert.ok(Object.values(m.bonus!).some((v) => v! < 0), `${b.id}: maestria tem preço`);
      // um ramo inteiro (só uma das escolhas) + o fundo de outro passa de 51: só uma maestria por build
      const full = b.nodes.filter((n) => !n.id.endsWith('.b')).reduce((a, n) => a + n.maxRank, 0);
      assert.ok(full + TIER_REQ[5] > talentPoints(60), `${b.id}: ${full}`);
    }
  }
  assert.equal(Object.keys(NODE_BY_ID).length, 270);

  const [g0, g1, gs] = TALENTS.guerreiro[1].nodes;
  assert.equal(canLearn('guerreiro', 9, {}, g0.id), 'Sem pontos de talento: suba de nível.');
  assert.equal(canLearn('guerreiro', 15, {}, g0.id), null);
  assert.match(canLearn('guerreiro', 15, {}, g1.id)!, /5 pontos/);
  assert.equal(canLearn('guerreiro', 15, { [g0.id]: 5 }, g1.id), null);
  assert.equal(canLearn('mago', 30, {}, g0.id), 'Talento desconhecido.');
  assert.equal(canLearn('guerreiro', 30, { [g0.id]: 5 }, g0.id), 'Esse talento já está no máximo.');
  assert.equal(TIER_REQ[gs.tier], 10);
  // escolha exclusiva no andar 5
  const n = TALENTS.guerreiro[1].nodes, deep = { [n[0].id]: 5, [n[1].id]: 5, [n[2].id]: 3, [n[3].id]: 5, [n[4].id]: 5, [n[6].id]: 2 };
  assert.match(canLearn('guerreiro', 60, deep, n[5].id)!, /um ou outro/);
  assert.equal(canLearn('guerreiro', 60, { ...deep, [n[6].id]: 5 }, n[7].id), null, 'maestria com 28 no ramo');

  const base = statsFor('guerreiro', 15), up = statsFor('guerreiro', 15, {}, { [g0.id]: 5 });
  assert.equal(up.atk, Math.round(base.atk * 1.15));
  const berserk = statsFor('guerreiro', 60, {}, { [n[7].id]: 1 }), plain = statsFor('guerreiro', 60);
  assert.ok(berserk.atk > plain.atk && berserk.def < plain.def, 'Berserker: mais ataque, menos defesa');
  const t = { [g0.id]: 5, [g1.id]: 5, [gs.id]: 2 };
  const sk = activeSkill(CLASS_BY_ID.guerreiro.skill, t, gs.id);
  assert.equal(sk.name, 'Redemoinho de Aço');
  assert.equal(sk.power, Math.round(1.5 * 1.15 * 100) / 100);
  assert.equal(activeSkill(CLASS_BY_ID.guerreiro.skill, {}, gs.id).name, CLASS_BY_ID.guerreiro.skill.name, 'sem aprender, fica a da classe');
});

test('talentos na caçada: esquiva, roubo de vida e bônus de XP/ouro', () => {
  const st = { ...statsFor('ladino', 10), dodge: 0.4, leech: 0.5, xpMul: 2, goldMul: 2 };
  const s = newHunt('bosque_lodos', 'ladino', st, 50, 0);
  const ev: import('../shared/hunt.ts').HuntEvent[] = [];
  const rng = seededRng(9);
  for (let t = 0; t < 120_000 && !s.ended; t += 200) ev.push(...stepHunt(s, t, rng));
  assert.ok(ev.some((e) => e.t === 'hit' && e.dodge), 'esquivou');
  assert.ok(ev.some((e) => e.t === 'heal' && e.source === 'regen'), 'roubo de vida cura');
  const k = ev.find((e) => e.t === 'kill') as Extract<import('../shared/hunt.ts').HuntEvent, { t: 'kill' }>;
  assert.equal(k.xp, MONSTERS[k.defId].xp * 2);
});

test('elites: só a partir da onda 3, atributos multiplicados e recompensa maior', async () => {
  const { ELITES } = await import('../shared/hunt.ts');
  const st = statsFor('guerreiro', 60);
  // rng baixo força elite em todo monstro comum
  const s = newHunt('bosque_lodos', 'guerreiro', st, st.maxHp, 0);
  const lowRng = () => 0.01;
  const waves: Extract<HuntEvent, { t: 'wave' }>[] = [];
  const kills: Extract<HuntEvent, { t: 'kill' }>[] = [];
  for (let now = 0; waves.length < 4 && now < 600000; now += 100) {
    for (const e of stepHunt(s, now, lowRng)) if (e.t === 'wave') waves.push(e); else if (e.t === 'kill') kills.push(e);
  }
  assert.ok(waves[0].monsters.every((m) => !m.elite) && waves[1].monsters.every((m) => !m.elite), 'ondas 1 e 2 sem elite');
  const w3 = waves[2].monsters[0];
  assert.ok(w3.elite, 'onda 3 tem elite');
  const def = MONSTERS[w3.defId];
  assert.equal(w3.maxHp, Math.round(def.hp * ELITES[w3.elite!].hp));
  // elite morto rende 2,5x o XP de um comum
  const k = kills.find((e) => e.uid === w3.uid)!;
  assert.ok(k, 'elite derrotado');
  assert.equal(k.xp, Math.round(def.xp * st.xpMul * 2.5));
});

test('profissões: curva de nível e toda receita tem profissão', async () => {
  const { profLevel, profXpFor, profOf, PROF_MAX } = await import('../shared/professions.ts');
  const { RECIPES, ITEMS } = await import('../shared/items.ts');
  assert.equal(profLevel(0), 1);
  assert.equal(profLevel(11), 1);
  assert.equal(profLevel(12), 2);
  for (let l = 1; l <= PROF_MAX; l++) assert.equal(profLevel(profXpFor(l)), l);
  assert.equal(profLevel(1e9), PROF_MAX);
  const per: Record<string, number> = {};
  for (const r of RECIPES) per[profOf(ITEMS[r.itemId])] = (per[profOf(ITEMS[r.itemId])] ?? 0) + 1;
  assert.ok(per.ferraria > 10 && per.joalheria > 10 && per.alquimia >= 3 && per.couraria > 10 && per.alfaiataria > 10, JSON.stringify(per));
});

test('equipamento: 16 espaços (com mascote, montaria, cosmético e traje), tipos de armadura por classe e saque da região', async () => {
  const { GEAR_BY_TIER, canWear, CLASS_ARMOR } = await import('../shared/gear.ts');
  const { gearDrop } = await import('../shared/hunt.ts');
  const { ITEMS, SLOTS, slotOf, RECIPES } = await import('../shared/items.ts');
  assert.equal(SLOTS.length, 17);
  assert.equal(slotOf(ITEMS.elmo_presas), 'cabeca');
  for (const i of Object.values(ITEMS).filter((x) => slotOf(x) === 'mascote' || slotOf(x) === 'montaria')) assert.ok((i.pet ?? i.mount)?.match(/^(an|mon)-/), `${i.id} sem sprite`);
  for (const i of Object.values(ITEMS).filter((x) => slotOf(x) === 'cosmetico')) assert.ok(i.tint, `${i.id} sem cor`);
  for (const i of Object.values(ITEMS).filter((x) => slotOf(x) === 'traje')) assert.ok(i.outfit && i.outfit.hue >= 0, `${i.id} sem traje`);
  assert.equal(slotOf(ITEMS.armadura_sombria), 'peito');
  for (const s of SLOTS) assert.ok(Object.values(ITEMS).some((i) => slotOf(i) === s), `ninguém vai em ${s}`);
  assert.ok(canWear('guerreiro', 'tecido') && canWear('guerreiro', 'placa'));
  assert.ok(!canWear('mago', 'couro') && !canWear('ladino', 'malha') && canWear('cacador', 'malha'));
  for (const ids of GEAR_BY_TIER) for (const id of ids) assert.ok(RECIPES.some((r) => r.itemId === id), `${id} sem receita`);
  const rng = seededRng(7);
  const got: string[] = [];
  for (let i = 0; i < 400; i++) { const g = gearDrop({ regionId: 'vulcao_brasa', classId: 'mago' }, 1, rng); if (g) got.push(g); }
  assert.ok(got.every((id) => GEAR_BY_TIER[4].includes(id)));
  const mine = got.filter((id) => ITEMS[id].armor === CLASS_ARMOR.mago).length, plate = got.filter((id) => ITEMS[id].armor === 'placa').length;
  assert.ok(mine > plate * 2, `${mine} tecido x ${plate} placa`);
  assert.equal(gearDrop({ regionId: 'vulcao_brasa', classId: 'mago' }, 0, rng), null);
});

test('cada armadura de peito tem peça própria no corpo (material x tier não se repetem)', async () => {
  const { gearLayers } = await import('../shared/gearlook.ts');
  const seen = new Set<string>();
  for (const mat of ['tecido', 'couro', 'malha', 'placa']) for (let t = 0; t < 6; t++) seen.add(gearLayers({ peito: `eq_${t}_${mat}_peito` })[0]);
  assert.equal(seen.size, 24);
  assert.equal(gearLayers({ peito: 'cota_cristal' })[0], 'c_malha_7');
  assert.deepEqual(gearLayers({ arma: 'x' }), []);
});
