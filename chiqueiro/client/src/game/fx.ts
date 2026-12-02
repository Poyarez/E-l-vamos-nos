// Efeitos visuais: números de dano em estilo quadrinho, projéteis e o efeito especial de cada classe.
import Phaser from 'phaser';
import type { ClassId, SkillKind } from '../../../shared/classes.ts';
import { PX } from '../pixel/textures.ts';

const S = 0.5; // texturas de luz suave (vetoriais, 2x)
/** Escala certa por textura: pixel art (px-*) em 3x, luzes suaves em 0.5. */
const sc = (key: string) => (key.startsWith('px-') ? PX / 1 : S);
type V = Phaser.Math.Vector2;

export function burst(scene: Phaser.Scene, x: number, y: number, key: string, count: number, opts: Partial<Phaser.Types.GameObjects.Particles.ParticleEmitterConfig> = {}) {
  const e = scene.add.particles(x, y, key, {
    speed: { min: 80, max: 260 }, angle: { min: 0, max: 360 }, scale: { start: sc(key), end: 0 }, lifespan: 600,
    gravityY: 300, emitting: false, ...opts,
  });
  e.setDepth(50);
  e.explode(count);
  scene.time.delayedCall(2000, () => e.destroy());
  return e;
}

export function floatText(scene: Phaser.Scene, x: number, y: number, text: string, color: string, size = 34, rise = 70) {
  const t = scene.add.text(x, y, text, {
    fontFamily: 'Pixelify Sans', fontStyle: '700', fontSize: `${size}px`, color, stroke: '#211B2A', strokeThickness: Math.max(6, size / 5),
  }).setOrigin(0.5).setResolution(2).setDepth(60).setScale(0.4);
  scene.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: t, y: y - rise, alpha: 0, delay: 500, duration: 650, ease: 'Sine.easeIn', onComplete: () => t.destroy() });
  t.x += Phaser.Math.Between(-14, 14);
  return t;
}

export function damageNumber(scene: Phaser.Scene, x: number, y: number, dmg: number, crit: boolean, onPlayer: boolean) {
  if (crit) floatText(scene, x, y - 40, 'CRÍTICO!', '#E9B95E', 22, 60);
  floatText(scene, x, y, String(dmg), onPlayer ? '#ff8a7a' : crit ? '#ffe08a' : '#ffffff', crit ? 52 : 38);
}

export function projectile(scene: Phaser.Scene, key: string, from: V, to: V, ms = 260, spin = false) {
  const p = scene.add.image(from.x, from.y, key).setScale(sc(key)).setDepth(40);
  p.rotation = Phaser.Math.Angle.Between(from.x, from.y, to.x, to.y);
  return new Promise<void>((resolve) => scene.tweens.add({
    targets: p, x: to.x, y: to.y, duration: ms, ease: 'Sine.easeIn',
    ...(spin ? { angle: 720 } : {}),
    onComplete: () => { p.destroy(); resolve(); },
  }));
}

export function slash(scene: Phaser.Scene, at: V, tint = 0xffffff, flip = false, scale = 1) {
  const s = scene.add.image(at.x, at.y, 'px-slash').setScale(PX * scale).setDepth(45).setTint(tint).setFlipX(flip).setAlpha(1);
  scene.tweens.add({ targets: s, scale: PX * 1.5 * scale, alpha: 0, duration: 240, ease: 'Quad.easeOut', onComplete: () => s.destroy() });
}

function glow(scene: Phaser.Scene, at: V, key: string, scale: number, ms = 500) {
  const g = scene.add.image(at.x, at.y, key).setScale(0).setDepth(44).setBlendMode(Phaser.BlendModes.ADD);
  scene.tweens.add({ targets: g, scale: S * scale, alpha: { from: 1, to: 0 }, duration: ms, ease: 'Quad.easeOut', onComplete: () => g.destroy() });
}

const ORB: Partial<Record<ClassId, string>> = { mago: 'px-fireball', bruxo: 'px-void', sacerdote: 'px-holy', xama: 'px-holy', druida: 'px-nature', cacador: 'px-arrow' };

/** Ataque básico visual. Resolve no momento do impacto. */
export async function basicFx(scene: Phaser.Scene, classId: ClassId, style: string, from: V, to: V) {
  if (style === 'corpo') { slash(scene, to, 0xffffff, Math.random() < 0.5); return; }
  const key = ORB[classId] ?? 'px-holy';
  await projectile(scene, key, from, to, style === 'distancia' ? 200 : 300);
  glow(scene, to, key === 'px-void' ? 'fx-void' : key === 'px-nature' ? 'fx-heal' : 'fx-glow', 2);
  burst(scene, to.x, to.y, 'px-spark', 6, { lifespan: 350, gravityY: 0 });
}

/** Efeito da habilidade especial. `targets` = posições dos monstros (ou do próprio herói para cura). */
export async function castFx(scene: Phaser.Scene, classId: ClassId, kind: SkillKind, from: V, targets: V[], big = false) {
  const cam = scene.cameras.main;
  const t0 = targets[0] ?? from;
  switch (classId) {
    case 'guerreiro':
      cam.shake(180, 0.008);
      slash(scene, t0, 0xffffff, false, 1.6);
      burst(scene, t0.x, t0.y + 30, 'px-smoke', 6, { speed: { min: 60, max: 160 }, gravityY: -40 });
      break;
    case 'paladino':
      glow(scene, t0, 'fx-glow', 4, 600);
      {
        const ring = scene.add.image(t0.x, t0.y, 'fx-ring').setScale(S * 0.2).setDepth(46);
        scene.tweens.add({ targets: ring, scale: S * 2.2, alpha: 0, duration: 450, onComplete: () => ring.destroy() });
      }
      burst(scene, t0.x, t0.y, 'px-star', 10);
      glow(scene, from, 'fx-heal', 3);
      break;
    case 'cacador':
      for (const t of targets) for (let i = 0; i < 4; i++) {
        const a = new Phaser.Math.Vector2(t.x - 160 + i * 25, t.y - 360);
        scene.time.delayedCall(i * 70, () => void projectile(scene, 'px-arrow', a, new Phaser.Math.Vector2(t.x + (i - 1.5) * 14, t.y), 240).then(() => burst(scene, t.x, t.y, 'px-spark', 3, { gravityY: 0, lifespan: 250 })));
      }
      await wait(scene, 520);
      break;
    case 'ladino':
      slash(scene, t0, 0xc58bff, false, 1.2);
      await wait(scene, 90);
      slash(scene, t0, 0xff8a7a, true, 1.2);
      burst(scene, t0.x, t0.y, 'px-spark', 10, { gravityY: 0 });
      break;
    case 'sacerdote':
      glow(scene, from, 'fx-heal', 5, 800);
      glow(scene, from, 'fx-glow', 3, 600);
      burst(scene, from.x, from.y, 'px-plus', 12, { gravityY: -260, speed: { min: 40, max: 140 }, lifespan: 900 });
      break;
    case 'xama':
      cam.flash(120, 255, 250, 200);
      for (const t of targets) {
        const b = scene.add.image(t.x, t.y, 'px-bolt').setOrigin(0.5, 1).setScale(PX * 1.3).setDepth(46);
        scene.tweens.add({ targets: b, alpha: 0, duration: 320, delay: 120, onComplete: () => b.destroy() });
        burst(scene, t.x, t.y, 'px-spark', 8, { gravityY: 0 });
      }
      break;
    case 'mago':
      await projectile(scene, 'px-fireball', from, t0, 360, true);
      cam.shake(160, 0.006);
      glow(scene, t0, 'fx-glow', 5, 500);
      burst(scene, t0.x, t0.y, 'px-smoke', 8, { gravityY: -60 });
      burst(scene, t0.x, t0.y, 'px-spark', 12);
      break;
    case 'bruxo':
      await projectile(scene, 'px-void', from, t0, 380);
      glow(scene, t0, 'fx-void', 4, 600);
      for (let i = 0; i < 6; i++) scene.time.delayedCall(i * 60, () => void projectile(scene, 'px-nature', t0, from, 420));
      break;
    case 'druida':
      for (const t of targets) {
        const r = scene.add.image(t.x, t.y + 30, 'px-root').setOrigin(0.5, 1).setScale(PX, 0).setDepth(46);
        scene.tweens.add({ targets: r, scaleY: PX * 1.2, duration: 220, ease: 'Back.easeOut', yoyo: true, hold: 260, onComplete: () => r.destroy() });
        burst(scene, t.x, t.y, 'px-leaf', 8, { gravityY: 120 });
      }
      await wait(scene, 220);
      break;
    case 'monge':
      for (let i = 0; i < 5; i++) {
        scene.time.delayedCall(i * 80, () => {
          slash(scene, new Phaser.Math.Vector2(t0.x + Phaser.Math.Between(-30, 30), t0.y + Phaser.Math.Between(-40, 30)), 0xffe08a, i % 2 === 0, 0.8);
          burst(scene, t0.x, t0.y, 'px-star', 2, { lifespan: 300 });
        });
      }
      await wait(scene, 420);
      break;
  }
  void kind;
  if (big) cam.shake(80, 0.003);
}

export const wait = (scene: Phaser.Scene, ms: number) => new Promise<void>((r) => scene.time.delayedCall(ms, r));
