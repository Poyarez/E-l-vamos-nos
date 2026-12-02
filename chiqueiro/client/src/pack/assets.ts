// Assets do pacote Ninja Adventure (CC0) gerados por tools/build_pack.py em client/public/pack/.
import Phaser from 'phaser';
import { CLASSES } from '../../../shared/classes.ts';

export const S = 4;            // escala dos tiles na tela
// Personagens: folhas Mana Seed (tools/build_manaseed.py → public/ms, fora do git por licença) quando
// instaladas; senão as LPC (tools/build_lpc.py → public/lpc). Cada "rig" descreve a grade da folha.
export type Dir = 'up' | 'down' | 'left' | 'right';
type AnimDef = { row: number; cols: number[]; rows?: number[]; fps?: number; ms?: number[]; loop?: boolean };
export interface Rig {
  dir: Record<Dir, number>; cols: number; frame: number; scale: number;
  foot: number; tall: number; hand: [number, number]; shadow: [number, number];
  anims: Record<string, AnimDef>; trigger: Record<string, number>;
  idle: (d: number) => number; ko: (d: number) => number; hurt?: (d: number) => number;
}
const range = (a: number, n: number) => Array.from({ length: n }, (_, i) => a + i);
const LPC: Rig = {
  dir: { up: 0, left: 1, down: 2, right: 3 }, cols: 13, frame: 64, scale: 2, foot: 62, tall: 50, hand: [12, 28], shadow: [22, 7],
  anims: {
    walk: { row: 0, cols: range(1, 8), fps: 12, loop: true }, slash: { row: 4, cols: range(0, 6), fps: 16 },
    slash2: { row: 4, cols: range(0, 6), fps: 16 }, cast: { row: 8, cols: range(0, 7), fps: 14 }, shoot: { row: 12, cols: range(0, 13), fps: 26 },
  },
  trigger: { slash: 3, slash2: 3, cast: 4, shoot: 8 },
  idle: (d) => d * 13, ko: () => 16 * 13 + 5,
};
const MSR: Rig = {
  dir: { down: 0, up: 1, right: 2, left: 3 }, cols: 8, frame: 64, scale: 4, foot: 44, tall: 31, hand: [9, 18], shadow: [15, 5],
  anims: {
    walk: { row: 4, cols: range(0, 6), fps: 9, loop: true }, guard: { row: 12, cols: range(0, 4), fps: 5, loop: true },
    // linhas 24-27: expressões (parado piscando, parado feliz, guarda feliz)
    idle: { row: 0, rows: [0, 24], cols: [0, 0], ms: [3200, 140], loop: true },
    victory: { row: 24, cols: [1, 2, 1, 2], ms: [180, 180, 180, 360] },
    slash: { row: 16, cols: range(0, 4), ms: [160, 65, 65, 200] }, slash2: { row: 16, cols: range(4, 4), ms: [180, 65, 65, 240] },
    cast: { row: 20, cols: range(0, 4), ms: [220, 80, 80, 260] }, shoot: { row: 20, cols: range(0, 4), ms: [160, 65, 65, 220] },
  },
  trigger: { slash: 1, slash2: 1, cast: 1, shoot: 1 },
  idle: (d) => d * 8, ko: (d) => (8 + d) * 8 + 7, hurt: (d) => (8 + d) * 8 + 5,
};
export let MS = false;
export let rig: Rig = LPC;
const MS_SKIN_COLORS = ['#F6A6B2', '#F6CE7E', '#D48D5F', '#FFF3E6', '#996F5D', '#706E76'];

/** Usa as folhas Mana Seed se foram geradas nesta instalação (o servidor de dev devolve HTML para arquivo ausente). */
export async function detectManaSeed() {
  try {
    const r = await fetch('ms/guerreiro_0.png', { method: 'HEAD' });
    MS = r.ok && (r.headers.get('content-type') ?? '').startsWith('image/');
  } catch { MS = false; }
  if (MS) { rig = MSR; SKIN_COLORS = MS_SKIN_COLORS; }
}

export const SKIN_NAMES = ['Rosado', 'Dourado', 'Caramelo', 'Malhado', 'Javali', 'Carvão'];
export let SKIN_COLORS = ['#F9D5BA', '#FDD082', '#D38B59', '#BA8454', '#AE6B3F', '#9C663E'];
export const NPC_IDS = ['npc_guarda', 'npc_ferreira', 'npc_mercador', 'npc_anciao', 'npc_mineiro', 'npc_bardo'];

// efeitos: [arquivo, largura do quadro, altura, quadros]
const FX: Record<string, [number, number, number]> = {
  slash: [26, 32, 5], arc: [38, 34, 6], fireball: [16, 16, 4], energyball: [16, 16, 4], thunder: [40, 28, 4],
  plant: [30, 28, 8], explosion: [40, 40, 9], smoke: [32, 32, 6], aura: [25, 24, 5], spirit: [32, 32, 5],
  leaf: [12, 7, 6], spark: [10, 8, 7],
};

export const charKey = (id: string, skin?: number) => (skin === undefined ? `ch-${id}` : `ch-${id}_${skin}`);

export function preloadPack(scene: Phaser.Scene) {
  const L = scene.load;
  L.setPath('pack/');
  const dir = MS ? '../ms' : '../lpc', fr = { frameWidth: rig.frame, frameHeight: rig.frame };
  for (const c of CLASSES) for (let s = 0; s < SKIN_NAMES.length; s++) L.spritesheet(charKey(c.id, s), `${dir}/${c.id}_${s}.png`, fr);
  for (const n of NPC_IDS) L.spritesheet(charKey(n), `${dir}/${n}.png`, fr);
  L.spritesheet('floor', 'tiles/floor.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('nature', 'tiles/nature.png', { frameWidth: 16, frameHeight: 16 });
  L.image('house', 'tiles/house.png');
  L.spritesheet('water', 'tiles/water.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('element', 'tiles/element.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('field', 'tiles/field.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('ripples', 'tiles/ripples.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('flag', 'tiles/flag.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('flag_blue', 'tiles/flag_blue.png', { frameWidth: 16, frameHeight: 16 });
  for (const a of ['pig', 'pig_black', 'chicken', 'chicken_brown', 'cat']) L.spritesheet(`an-${a}`, `animals/${a}.png`, { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('an-cow', 'animals/cow.png', { frameWidth: 24, frameHeight: 16 });
  L.spritesheet('mon-lodinho', 'monsters/slime.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('mon-cogumelo_bravo', 'monsters/mushroom.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('mon-lodo_anciao', 'monsters/giantslime_idle.png', { frameWidth: 62, frameHeight: 52 });
  L.spritesheet('mon-lodo_anciao-hit', 'monsters/giantslime_hit.png', { frameWidth: 62, frameHeight: 52 });
  for (const [k, [w, h]] of Object.entries(FX)) L.spritesheet(`fx-${k}`, `fx/${k}.png`, { frameWidth: w, frameHeight: h });
  L.image('fx-arrow', 'fx/arrow.png');
  for (const w of ['potion', 'coin']) L.image(`it-${w}`, `items/${w}.png`);
  L.audio('music-village', 'audio/village.ogg');
  L.audio('music-forest', 'audio/forest.ogg');
  L.setPath('');
}

/** Animações criadas uma vez para todos (o gerenciador de animações é global). */
export function createPackAnims(scene: Phaser.Scene) {
  const A = scene.anims;
  const keys = [...CLASSES.flatMap((c) => SKIN_NAMES.map((_, s) => charKey(c.id, s))), ...NPC_IDS.map((n) => charKey(n))];
  for (const k of keys) {
    for (const [dir, d] of Object.entries(rig.dir)) {
      for (const [name, a] of Object.entries(rig.anims)) {
        const frames = a.cols.map((c, i) => ({ key: k, frame: ((a.rows?.[i] ?? a.row) + d) * rig.cols + c, duration: a.ms?.[i] ?? 0 }));
        A.create({ key: `${k}:${name}-${dir}`, frames, frameRate: a.fps ?? 10, repeat: a.loop ? -1 : 0 });
      }
    }
  }
  // monstros: colunas = direção, linhas = quadros; na batalha eles olham para a esquerda (coluna 2)
  for (const m of ['mon-lodinho', 'mon-cogumelo_bravo']) {
    A.create({ key: `${m}:idle`, frames: A.generateFrameNumbers(m, { frames: [2, 6, 10, 14] }), frameRate: 6, repeat: -1 });
  }
  A.create({ key: 'mon-lodo_anciao:idle', frames: A.generateFrameNumbers('mon-lodo_anciao', {}), frameRate: 6, repeat: -1 });
  A.create({ key: 'mon-lodo_anciao:hit', frames: A.generateFrameNumbers('mon-lodo_anciao-hit', {}), frameRate: 12, repeat: 0 });
  for (const a of ['pig', 'pig_black', 'chicken', 'chicken_brown', 'cat', 'cow']) A.create({ key: `an-${a}`, frames: A.generateFrameNumbers(`an-${a}`, {}), frameRate: 4, repeat: -1 });
  for (const k of ['ripples', 'flag', 'flag_blue']) A.create({ key: k, frames: A.generateFrameNumbers(k, {}), frameRate: 6, repeat: -1 });
  for (const k of Object.keys(FX)) A.create({ key: `fx-${k}`, frames: A.generateFrameNumbers(`fx-${k}`, {}), frameRate: 16, repeat: 0 });

  // recortes do tileset de casas (em tiles de 16px): [coluna, linha, largura, altura]
  const house = scene.textures.get('house');
  for (const [name, [x, y, w, h]] of Object.entries(HOUSE_STAMPS)) house.add(name, 0, x * 16, y * 16, w * 16, h * 16);
  for (const t of ['floor', 'nature', 'house', 'water', 'element', 'field', 'ripples', 'flag', 'flag_blue', 'an-pig', 'an-pig_black', 'an-chicken', 'an-chicken_brown', 'an-cat', 'an-cow', ...keys, 'mon-lodinho', 'mon-cogumelo_bravo', 'mon-lodo_anciao', 'mon-lodo_anciao-hit', ...Object.keys(FX).map((k) => `fx-${k}`), 'fx-arrow']) {
    scene.textures.get(t).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  for (const w of ['potion', 'coin']) scene.textures.get(`it-${w}`).setFilter(Phaser.Textures.FilterMode.NEAREST);
}

export const HOUSE_STAMPS: Record<string, [number, number, number, number]> = {
  casa_laranja: [0, 0, 4, 3], casa_bege: [4, 0, 4, 3], casa_laranja2: [8, 0, 4, 3], forja: [12, 0, 4, 3],
  loja: [16, 0, 3, 3], casa_escura: [19, 0, 4, 3], casa_pedra: [23, 0, 3, 3], casa_madeira: [26, 0, 3, 3], quadro: [29, 0, 4, 3],
  guilda: [25, 14, 4, 5], portal: [29, 20, 3, 2], palco: [1, 5, 2, 2], masmorra: [0, 8, 3, 2], estatua: [1, 15, 2, 3],
};
