import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advance, beastBonus, beastTier, dayKey, newJourney, nextDayAt, refresh, weekKey } from '../shared/journey.ts';

test('jornada: contratos renovam por dia e semana e são estáveis no mesmo dia', () => {
  const t = Date.UTC(2026, 11, 18, 15), j = newJourney();
  assert.equal(refresh(j, t, 7, 20), true);
  assert.equal(j.daily.length, 3); assert.equal(j.weekly.length, 2);
  const same = newJourney(); refresh(same, t + 3_600_000, 7, 20);
  assert.deepEqual(same.daily.map((c) => c.text), j.daily.map((c) => c.text));
  assert.equal(refresh(j, t + 1000, 7, 20), false);
  assert.equal(refresh(j, nextDayAt(t) + 1, 7, 20), true);
  assert.ok(nextDayAt(t) > t && dayKey(nextDayAt(t)) === dayKey(t) + 1);
  assert.ok(weekKey(t + 7 * 86_400_000) === weekKey(t) + 1);
});

test('jornada: abates avançam contratos e bestiário', () => {
  const j = newJourney(); refresh(j, Date.UTC(2026, 11, 18, 15), 1, 1);
  const mon = j.daily.find((c) => c.kind === 'mon')!;
  let ready = 0;
  for (let i = 0; i < mon.goal; i++) ready += advance(j, { kind: 'kill', defId: mon.target!, gold: 3, boss: false }).filter((c) => c.id === mon.id).length;
  assert.equal(ready, 1); assert.equal(mon.prog, mon.goal);
  assert.equal(j.beast[mon.target!], mon.goal);
  assert.equal(beastTier(9), 0); assert.equal(beastTier(10), 1); assert.equal(beastTier(1000), 4);
  assert.ok(beastBonus({ a: 1000, b: 50 }) > beastBonus({ a: 10 }));
});
