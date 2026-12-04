// Vida de ambiente compartilhada pela vila e pelas regiões de caça: borboletas, bandos de pássaros,
// fumaça de chaminé e ondinhas na água. Tudo decorativo: nada aqui mexe no estado do jogo.
import Phaser from 'phaser';

type Zone = { x: number; y: number; w: number; h: number };
const COLORS = [0xffd36e, 0xf59ac0, 0x9fd8ff, 0xffffff, 0xc9a2ff, 0xff9f6b];

/** Borboletas batendo asas e passeando de flor em flor dentro da zona (em pixels de tela). */
export function butterflies(scene: Phaser.Scene, zone: Zone, n: number, scale: number, depth?: number) {
  const pos = () => new Phaser.Math.Vector2(zone.x + Math.random() * zone.w, zone.y + Math.random() * zone.h);
  for (let i = 0; i < n; i++) {
    const p = pos();
    const b = scene.add.image(p.x, p.y, 'fx-butterfly').setScale(scale).setTint(Phaser.Utils.Array.GetRandom(COLORS));
    b.setDepth(depth ?? b.y + 40);
    scene.tweens.add({ targets: b, scaleX: scale * 0.25, duration: 110 + Math.random() * 60, yoyo: true, repeat: -1 });
    const fly = () => {
      const q = pos();
      b.setFlipX(q.x < b.x);
      scene.tweens.add({
        targets: b, x: q.x, y: q.y, duration: (q.distance(b) / 45) * 1000 + 400, ease: 'Sine.easeInOut',
        onUpdate: () => { if (depth === undefined) b.setDepth(b.y + 40); },
        onComplete: () => scene.time.delayedCall(300 + Math.random() * 2500, fly),
      });
    };
    scene.time.delayedCall(Math.random() * 3000, fly);
  }
}

/** De vez em quando um bando de pássaros cruza o céu, com a sombra correndo pelo chão. */
export function birds(scene: Phaser.Scene, width: number, skyY: [number, number], scale: number, depth: number, shadowY?: number) {
  const flock = () => {
    const ltr = Math.random() < 0.5, y0 = Phaser.Math.Between(skyY[0], skyY[1]), n = Phaser.Math.Between(3, 6), dur = 9000 + Math.random() * 5000;
    for (let i = 0; i < n; i++) {
      const dx = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 26 * scale, dy = Math.ceil(i / 2) * 14 * scale;
      const x0 = ltr ? -80 - Math.abs(dx) : width + 80 + Math.abs(dx), x1 = ltr ? width + 120 : -120;
      const b = scene.add.image(x0, y0 + dy, 'fx-bird').setScale(scale).setDepth(depth).setAlpha(0.85);
      scene.tweens.add({ targets: b, scaleY: scale * 0.35, duration: 180 + i * 7, yoyo: true, repeat: -1 });
      scene.tweens.add({ targets: b, x: x1 - (ltr ? dx : -dx), y: b.y - 30, duration: dur, onComplete: () => b.destroy() });
      if (shadowY !== undefined) {
        const s = scene.add.ellipse(x0, shadowY + dy * 3, 14 * scale, 5 * scale, 0x0c1a10, 0.12).setDepth(depth - 1);
        scene.tweens.add({ targets: s, x: x1 - (ltr ? dx : -dx), duration: dur, onComplete: () => s.destroy() });
      }
    }
    scene.time.delayedCall(14000 + Math.random() * 16000, flock);
  };
  scene.time.delayedCall(2000 + Math.random() * 5000, flock);
}

/** Fumaça subindo de uma chaminé ou fogueira. */
export function smoke(scene: Phaser.Scene, x: number, y: number, depth: number, tint = 0xffffff, embers = false) {
  scene.add.particles(x, y, 'amb-smoke', {
    lifespan: 4200, frequency: 420, speedY: { min: -38, max: -24 }, speedX: { min: 4, max: 16 }, accelerationX: 6,
    scale: { start: 0.35, end: 1.4 }, alpha: { start: 0.55, end: 0 }, rotate: { min: 0, max: 360 }, tint,
  }).setDepth(depth);
  if (embers) scene.add.particles(x, y + 6, 'fx-glow', {
    lifespan: 1600, frequency: 260, speedY: { min: -70, max: -30 }, speedX: { min: -14, max: 14 },
    scale: { start: 0.09, end: 0.01 }, alpha: { start: 1, end: 0 }, tint: [0xffb14a, 0xff6a2a], blendMode: 'ADD',
  }).setDepth(depth + 1);
}

/** Ondinhas que nascem e se abrem na água. */
export function ripples(scene: Phaser.Scene, zone: Zone, depth: number) {
  scene.time.addEvent({
    delay: 900, loop: true, callback: () => {
      const r = scene.add.image(zone.x + Math.random() * zone.w, zone.y + Math.random() * zone.h, 'fx-ring')
        .setScale(0.08, 0.04).setAlpha(0.6).setTint(0xdff6ff).setDepth(depth);
      scene.tweens.add({ targets: r, scaleX: 0.42, scaleY: 0.2, alpha: 0, duration: 2200, ease: 'Sine.easeOut', onComplete: () => r.destroy() });
    },
  });
}
