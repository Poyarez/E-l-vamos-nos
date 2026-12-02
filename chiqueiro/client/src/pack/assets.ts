// Assets do pacote Ninja Adventure (CC0) gerados por tools/build_pack.py em client/public/pack/.
import Phaser from 'phaser';
import { CLASSES } from '../../../shared/classes.ts';

export const S = 4;            // escala dos tiles na tela
export const CS = 2;           // escala dos personagens LPC (quadros de 64px)
export const CF = 64;          // quadro dos personagens
// folhas geradas por tools/build_lpc.py: linhas por direção (cima, esquerda, baixo, direita)
export const DIR_ROW = { up: 0, left: 1, down: 2, right: 3 } as const;
export type Dir = keyof typeof DIR_ROW;
export const ANIM = { walk: [0, 9], slash: [4, 6], cast: [8, 7], shoot: [12, 13] } as const; // [linha inicial, quadros]
export const HURT_ROW = 16;
const COLS = 13;

export const SKIN_NAMES = ['Rosado', 'Dourado', 'Caramelo', 'Malhado', 'Javali', 'Carvão'];
export const SKIN_COLORS = ['#F9D5BA', '#FDD082', '#D38B59', '#BA8454', '#AE6B3F', '#9C663E'];
export const NPC_IDS = ['npc_guarda', 'npc_ferreira', 'npc_mercador', 'npc_anciao', 'npc_mineiro', 'npc_bardo'];

// efeitos: [arquivo, largura do quadro, altura, quadros]
const FX: Record<string, [number, number, number]> = {
  slash: [26, 32, 5], arc: [38, 34, 6], fireball: [16, 16, 4], energyball: [16, 16, 4], thunder: [40, 28, 4],
  plant: [30, 28, 8], explosion: [40, 40, 9], smoke: [32, 32, 6], aura: [25, 24, 5], spirit: [32, 32, 5],
  leaf: [12, 7, 6], spark: [10, 8, 7],
};

export const charKey = (id: string, skin?: number) => (skin === undefined ? `ch-${id}` : `ch-${id}_${skin}`);
/** quadro parado de uma direção (1º quadro da caminhada) */
export const idleFrame = (d: Dir) => (ANIM.walk[0] + DIR_ROW[d]) * COLS;
export const KO_FRAME = HURT_ROW * COLS + 5;

export function preloadPack(scene: Phaser.Scene) {
  const L = scene.load;
  L.setPath('pack/');
  for (const c of CLASSES) for (let s = 0; s < SKIN_NAMES.length; s++) L.spritesheet(charKey(c.id, s), `../lpc/${c.id}_${s}.png`, { frameWidth: CF, frameHeight: CF });
  for (const n of NPC_IDS) L.spritesheet(charKey(n), `../lpc/${n}.png`, { frameWidth: CF, frameHeight: CF });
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
    for (const [dir, d] of Object.entries(DIR_ROW)) {
      const frames = (row: number, from: number, n: number) => Array.from({ length: n }, (_, i) => row * COLS + from + i);
      A.create({ key: `${k}:walk-${dir}`, frames: A.generateFrameNumbers(k, { frames: frames(ANIM.walk[0] + d, 1, 8) }), frameRate: 12, repeat: -1 });
      A.create({ key: `${k}:slash-${dir}`, frames: A.generateFrameNumbers(k, { frames: frames(ANIM.slash[0] + d, 0, 6) }), frameRate: 16 });
      A.create({ key: `${k}:cast-${dir}`, frames: A.generateFrameNumbers(k, { frames: frames(ANIM.cast[0] + d, 0, 7) }), frameRate: 14 });
      A.create({ key: `${k}:shoot-${dir}`, frames: A.generateFrameNumbers(k, { frames: frames(ANIM.shoot[0] + d, 0, 13) }), frameRate: 26 });
    }
    A.create({ key: `${k}:hurt`, frames: A.generateFrameNumbers(k, { frames: Array.from({ length: 6 }, (_, i) => HURT_ROW * COLS + i) }), frameRate: 12 });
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
