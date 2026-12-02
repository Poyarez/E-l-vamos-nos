import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRACE_MS, LiveGate, type LiveSource } from '../server/livegate.ts';

const src = (platform: 'twitch' | 'kick', fn: () => boolean): LiveSource => ({ platform, check: async () => fn() });

test('ativo se Twitch OU Kick online; pausado se ambas offline', async () => {
  let tw = false, kk = false;
  const g = new LiveGate([src('twitch', () => tw), src('kick', () => kk)]);
  await g.poll(); assert.equal(g.isActive(), false);
  tw = true; await g.poll(); assert.equal(g.isActive(), true);
  tw = false; kk = true; await g.poll(); assert.equal(g.isActive(), true);
  tw = true; await g.poll(); assert.equal(g.isActive(), true);
  tw = false; kk = false; await g.poll(); assert.equal(g.isActive(), false);
});

test('sem fontes ou sem confirmação, o jogo fica pausado', async () => {
  const g = new LiveGate([]);
  await g.poll(); assert.equal(g.isActive(), false);
  const g2 = new LiveGate([{ platform: 'twitch', check: async () => { throw new Error('timeout'); } }]);
  await g2.poll(); assert.equal(g2.isActive(), false);
  assert.equal(g2.view().platforms[0].status, 'unknown');
});

test('falha passageira mantém ativo só dentro da tolerância', async () => {
  let t = 0, fail = false;
  const g = new LiveGate([{ platform: 'twitch', check: async () => { if (fail) throw new Error('503'); return true; } }], () => {}, () => t);
  await g.poll(); assert.equal(g.isActive(), true);
  fail = true; t = 10_000; await g.poll(); assert.equal(g.isActive(), true);
  t = GRACE_MS + 1; assert.equal(g.isActive(), false);
});

test('notifica mudança e registra transições', async () => {
  let on = false; const logs: string[] = []; let changes = 0;
  const g = new LiveGate([src('kick', () => on)], (p, s) => logs.push(`${p}:${s}`));
  g.onChange(() => changes++);
  await g.poll(); on = true; await g.poll(); await g.poll(); on = false; await g.poll();
  assert.equal(changes, 2);
  assert.deepEqual(logs, ['kick:offline', 'kick:online', 'kick:offline']);
});
