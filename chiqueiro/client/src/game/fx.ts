// Efeitos com as animações do pacote Ninja Adventure (cortes, fogo, raio, plantas, aura, fumaça).
import Phaser from 'phaser';
import type { ClassId, SkillKind } from '../../../shared/classes.ts';
import { S } from '../pack/assets.ts';

type V = Phaser.Math.Vector2;
const v = (x: number, y: number) => new Phaser.Math.Vector2(x, y);

export const wait = (scene: Phaser.Scene, ms: number) => new Promise<void>((r) => scene.time.delayedCall(ms, r));

/** Toca uma animação de efeito uma vez e some. */
export function play(scene: Phaser.Scene, key: string, at: V, scale = 1, opts: { flip?: boolean; tint?: number; originY?: number } = {}) {
  const s = scene.add.sprite(at.x, at.y, `fx-${key}`).setScale(S * scale).setDepth(2000).setFlipX(!!opts.flip).setOrigin(0.5, opts.originY ?? 0.5);
  if (opts.tint) s.setTint(opts.tint);
  s.play(`fx-${key}`);
  s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => s.destroy());
  return s;
}

/** Partículas simples com o primeiro quadro de uma textura (folha, faísca, moeda). */
export function burst(scene: Phaser.Scene, x: number, y: number, key: string, count: number, opts: Partial<Phaser.Types.GameObjects.Particles.ParticleEmitterConfig> = {}) {
  const e = scene.add.particles(x, y, key, {
    frame: 0, speed: { min: 60, max: 200 }, angle: { min: 0, max: 360 }, scale: { start: S, end: 0 }, lifespan: 600,
    gravityY: 300, emitting: false, ...opts,
  });
  e.setDepth(2000);
  e.explode(count);
  scene.time.delayedCall(2000, () => e.destroy());
}

export function floatText(scene: Phaser.Scene, x: number, y: number, text: string, color: string, size = 34, rise = 70) {
  const t = scene.add.text(x, y, text, {
    fontFamily: 'Pixelify Sans', fontStyle: '700', fontSize: `${size}px`, color, stroke: '#141b1b', strokeThickness: Math.max(6, size / 5),
  }).setOrigin(0.5).setResolution(2).setDepth(3000).setScale(0.4);
  scene.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: t, y: y - rise, alpha: 0, delay: 500, duration: 650, ease: 'Sine.easeIn', onComplete: () => t.destroy() });
  t.x += Phaser.Math.Between(-14, 14);
  return t;
}

export function damageNumber(scene: Phaser.Scene, x: number, y: number, dmg: number, crit: boolean, onPlayer: boolean) {
  if (crit) floatText(scene, x, y - 40, 'CRÍTICO!', '#E9B95E', 22, 60);
  floatText(scene, x, y, String(dmg), onPlayer ? '#ff8a7a' : crit ? '#ffe08a' : '#ffffff', crit ? 48 : 36);
}

export function projectile(scene: Phaser.Scene, key: string, from: V, to: V, ms = 260) {
  const anim = key !== 'fx-arrow';
  const p = scene.add.sprite(from.x, from.y, key).setScale(S).setDepth(1999);
  if (anim) p.play(key.replace(/^fx-/, 'fx-'));
  p.rotation = Phaser.Math.Angle.Between(from.x, from.y, to.x, to.y);
  return new Promise<void>((resolve) => scene.tweens.add({ targets: p, x: to.x, y: to.y, duration: ms, ease: 'Sine.easeIn', onComplete: () => { p.destroy(); resolve(); } }));
}

const BOLT: Partial<Record<ClassId, string>> = { mago: 'fx-fireball', sacerdote: 'fx-energyball', xama: 'fx-energyball', druida: 'fx-energyball', bruxo: 'fx-energyball', cacador: 'fx-arrow' };
const BOLT_TINT: Partial<Record<ClassId, number>> = { sacerdote: 0xfff3c4, druida: 0x9fe36a, bruxo: 0xc58bff };

/** Ataque básico visual. Resolve no momento do impacto. */
export async function basicFx(scene: Phaser.Scene, classId: ClassId, style: string, from: V, to: V) {
  if (style === 'corpo') { play(scene, 'slash', to, 1.2, { flip: Math.random() < 0.5 }); return; }
  const key = BOLT[classId] ?? 'fx-energyball';
  await projectile(scene, key, from, to, style === 'distancia' ? 200 : 300);
  play(scene, key === 'fx-fireball' ? 'explosion' : 'spark', to, key === 'fx-fireball' ? 0.8 : 1.2, { tint: BOLT_TINT[classId] });
}

/** Efeito da habilidade especial de cada classe. */
export async function castFx(scene: Phaser.Scene, classId: ClassId, _kind: SkillKind, from: V, targets: V[], big = false) {
  const cam = scene.cameras.main;
  const t0 = targets[0] ?? from;
  switch (classId) {
    case 'guerreiro':
      cam.shake(180, 0.008);
      play(scene, 'arc', t0, 2);
      play(scene, 'smoke', v(t0.x, t0.y + 30), 1.4);
      break;
    case 'paladino':
      play(scene, 'aura', v(from.x, from.y + 20), 2.4, { tint: 0xffe08a, originY: 0.8 });
      play(scene, 'arc', t0, 1.8, { tint: 0xffe08a });
      break;
    case 'cacador':
      for (const t of targets) for (let i = 0; i < 4; i++) {
        scene.time.delayedCall(i * 70, () => void projectile(scene, 'fx-arrow', v(t.x - 140 + i * 25, t.y - 360), v(t.x + (i - 1.5) * 14, t.y), 240));
      }
      await wait(scene, 520);
      break;
    case 'ladino':
      play(scene, 'slash', t0, 1.5, { tint: 0xc58bff });
      await wait(scene, 90);
      play(scene, 'slash', t0, 1.5, { flip: true, tint: 0xff8a7a });
      break;
    case 'sacerdote':
      play(scene, 'aura', v(from.x, from.y + 20), 2.6, { tint: 0xfff3c4, originY: 0.8 });
      play(scene, 'spirit', v(from.x, from.y - 20), 1.6, { tint: 0xfff3c4 });
      break;
    case 'xama':
      cam.flash(120, 255, 250, 200);
      for (const t of targets) play(scene, 'thunder', v(t.x, t.y + 20), 2.2, { originY: 1 });
      break;
    case 'mago':
      await projectile(scene, 'fx-fireball', from, t0, 360);
      cam.shake(160, 0.006);
      play(scene, 'explosion', t0, 2);
      break;
    case 'bruxo':
      await projectile(scene, 'fx-spirit', from, t0, 380);
      play(scene, 'aura', v(t0.x, t0.y + 30), 2, { tint: 0xc58bff, originY: 0.8 });
      break;
    case 'druida':
      for (const t of targets) play(scene, 'plant', v(t.x, t.y + 30), 2, { originY: 1 });
      await wait(scene, 220);
      break;
    case 'monge':
      for (let i = 0; i < 5; i++) scene.time.delayedCall(i * 80, () => play(scene, 'slash', v(t0.x + Phaser.Math.Between(-30, 30), t0.y + Phaser.Math.Between(-30, 20)), 1, { flip: i % 2 === 0, tint: 0xffe08a }));
      await wait(scene, 420);
      break;
  }
  if (big) cam.shake(80, 0.003);
}
