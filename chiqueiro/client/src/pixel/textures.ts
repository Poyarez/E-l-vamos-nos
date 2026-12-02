// Ponte entre o motor de pixel art e o Phaser: rasters viram texturas com filtro "nearest" (pixels nítidos).
import Phaser from 'phaser';
import type { Raster } from './raster.ts';
import { ANIMS, ANIM_ORDER, FH, FW, HI, SKINS, classOutfit, drawKo, drawPig, type NpcKit } from './pig.ts';
import type { ClassId } from '../../../shared/classes.ts';
import type { Appearance } from '../../../shared/protocol.ts';
import { sheet } from './raster.ts';

export const PX = 3; // escala de exibição: 1 pixel da arte = 3x3 na tela

export function addRaster(scene: Phaser.Scene, key: string, r: Raster, fw?: number, fh?: number) {
  if (scene.textures.exists(key)) return;
  const canvas = document.createElement('canvas');
  canvas.width = r.w; canvas.height = r.h;
  canvas.getContext('2d')!.putImageData(new ImageData(r.toRGBA(), r.w, r.h), 0, 0);
  const tex = scene.textures.addCanvas(key, canvas)!;
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  if (fw && fh) for (let i = 0; i < r.w / fw; i++) tex.add(i, 0, i * fw, 0, fw, fh);
}

export function nearest(scene: Phaser.Scene, keys: string[]) {
  for (const k of keys) scene.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST);
}

/** Gera (uma vez) a folha de sprites e as animações de um visual de porco. Devolve o prefixo das chaves. */
export function ensurePig(scene: Phaser.Scene, look: { classId: ClassId; appearance: Appearance; npc?: NpcKit }) {
  const key = look.npc ? `pig-${look.npc.id}-${look.appearance.skin}-${look.appearance.eyes}` : `pig-${look.classId}-${look.appearance.skin}-${look.appearance.eyes}`;
  if (scene.textures.exists(key)) return key;
  const outfit = look.npc ? look.npc.outfit : classOutfit(look.classId);
  const skin = SKINS[look.appearance.skin] ?? SKINS[0];
  const frames: Raster[] = [];
  const ranges: Record<string, [number, number]> = {};
  for (const a of ANIM_ORDER) {
    const start = frames.length;
    for (const p of ANIMS[a]) frames.push(drawPig(outfit, skin, look.appearance.eyes, p));
    ranges[a] = [start, frames.length - 1];
  }
  addRaster(scene, key, sheet(frames), FW * HI, FH * HI);
  addRaster(scene, `${key}-ko`, drawKo(outfit, skin, look.appearance.eyes));
  const rate: Record<string, number> = { idle: 6, walk: 12, melee: 16, shoot: 10, cast: 10, hurt: 10, victory: 8 };
  for (const [a, [s, e]] of Object.entries(ranges)) {
    scene.anims.create({ key: `${key}:${a}`, frames: scene.anims.generateFrameNumbers(key, { start: s, end: e }), frameRate: rate[a], repeat: a === 'idle' || a === 'walk' ? -1 : 0 });
  }
  return key;
}
