// Efeitos vivos de elementos (armas) e estilos (armaduras): partículas pequenas que nascem perto da arma/corpo.
import type Phaser from 'phaser';

type Mode = 'sobe' | 'cai' | 'pisca' | 'orbita';
export interface Aura { colors: number[]; mode: Mode; every: number; life: number; size: number; spread: number }

/** Arma: elemento. */
export const ELEM_AURA: Record<string, Aura> = {
  fogo: { colors: [0xffd24a, 0xff8a2a, 0xff4a1a], mode: 'sobe', every: 90, life: 700, size: 0.1, spread: 7 },
  gelo: { colors: [0xe8f8ff, 0xaee6ff, 0x7ad7ff], mode: 'cai', every: 140, life: 900, size: 0.07, spread: 8 },
  raio: { colors: [0xfff2a0, 0xffe14a, 0xffffff], mode: 'pisca', every: 110, life: 260, size: 0.09, spread: 10 },
  veneno: { colors: [0xb8ff7a, 0x7cd44a, 0x4aa03a], mode: 'sobe', every: 170, life: 1100, size: 0.08, spread: 6 },
  sagrado: { colors: [0xffffff, 0xfff2a8, 0xffd96a], mode: 'sobe', every: 150, life: 1000, size: 0.07, spread: 8 },
  sombra: { colors: [0xb07cff, 0x7a4ac0, 0x3a2060], mode: 'sobe', every: 160, life: 1200, size: 0.1, spread: 7 },
};
/** Armadura: estilo do conjunto (3 ou mais peças). */
export const STYLE_AURA: Record<string, Aura> = {
  bastiao: { colors: [0xffe9a0, 0xffffff], mode: 'pisca', every: 260, life: 500, size: 0.06, spread: 14 },
  furia: { colors: [0xff6a4a, 0xff3a2a, 0xffb04a], mode: 'sobe', every: 130, life: 900, size: 0.08, spread: 12 },
  arcano: { colors: [0x5af0ff, 0xb07cff, 0xffffff], mode: 'orbita', every: 150, life: 1100, size: 0.07, spread: 14 },
  agil: { colors: [0xe8fff0, 0x9be05a, 0xffffff], mode: 'cai', every: 170, life: 600, size: 0.06, spread: 14 },
};

/** Liga um emissor leve dentro do container; `at()` dá o ponto de origem a cada partícula. Devolve quem desliga. */
export function startAura(scene: Phaser.Scene, box: Phaser.GameObjects.Container, a: Aura, at: () => { x: number; y: number; visible: boolean }, unit: number): () => void {
  const ev = scene.time.addEvent({
    delay: a.every, loop: true, callback: () => {
      const p = at();
      if (!p.visible || !scene.textures.exists('fx-glow')) return;
      const r = Math.random;
      const x = p.x + (r() - 0.5) * a.spread * unit, y = p.y + (r() - 0.5) * a.spread * unit;
      const s = scene.add.image(x, y, 'fx-glow').setTintFill(a.colors[Math.floor(r() * a.colors.length)]).setBlendMode(1).setScale(a.size * unit * 0.32).setAlpha(0.95);
      box.add(s);
      const dy = a.mode === 'sobe' ? -(10 + r() * 14) * unit : a.mode === 'cai' ? (8 + r() * 10) * unit : a.mode === 'orbita' ? (r() - 0.5) * 10 * unit : (r() - 0.5) * 4 * unit;
      const dx = a.mode === 'pisca' ? (r() - 0.5) * 14 * unit : a.mode === 'orbita' ? (r() - 0.5) * 18 * unit : (r() - 0.5) * 6 * unit;
      scene.tweens.add({ targets: s, x: x + dx, y: y + dy, alpha: 0, scale: a.size * unit * 0.05, duration: a.life, onComplete: () => s.destroy() });
    },
  });
  return () => ev.remove();
}
