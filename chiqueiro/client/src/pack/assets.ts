// Assets do pacote Ninja Adventure (CC0) gerados por tools/build_pack.py em client/public/pack/.
import Phaser from 'phaser';
import { CLASSES } from '../../../shared/classes.ts';

export const S = 4;            // escala dos pixels na tela
export const CF = 24;          // quadro dos personagens
export const DIR_ROW = { down: 0, up: 1, left: 2, right: 3 } as const;
export type Dir = keyof typeof DIR_ROW;
export const COL = { idle: 0, walk: 1, attack: 5, jump: 6, cast: 7, victory: 8, ko: 9 } as const;

export const SKIN_NAMES = ['Pêssego', 'Rosado', 'Rosa-choque', 'Caramelo', 'Javali', 'Leitão'];
export const SKIN_COLORS = ['#f2ad7d', '#f6a6b0', '#ea8096', '#d6a06e', '#966a56', '#fad6cd'];
export const NPC_IDS = ['npc_guarda', 'npc_ferreira', 'npc_mercador', 'npc_anciao', 'npc_mineiro', 'npc_bardo'];

export const WEAPON: Record<string, string | null> = {
  guerreiro: 'sword', paladino: 'hammer', cacador: 'bow', ladino: 'sai', sacerdote: 'stick',
  xama: 'club', mago: 'magicwand', bruxo: 'book', druida: 'stick', monge: null,
  npc_guarda: 'lance', npc_ferreira: 'hammer', npc_mineiro: 'pickaxe',
};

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
  for (const c of CLASSES) for (let s = 0; s < SKIN_NAMES.length; s++) L.spritesheet(charKey(c.id, s), `chars/${c.id}_${s}.png`, { frameWidth: CF, frameHeight: CF });
  for (const n of NPC_IDS) L.spritesheet(charKey(n), `chars/${n}.png`, { frameWidth: CF, frameHeight: CF });
  L.image('faceset', 'chars/faceset.png');
  L.spritesheet('floor', 'tiles/floor.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('nature', 'tiles/nature.png', { frameWidth: 16, frameHeight: 16 });
  L.image('house', 'tiles/house.png');
  L.spritesheet('mon-lodinho', 'monsters/slime.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('mon-cogumelo_bravo', 'monsters/mushroom.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('mon-lodo_anciao', 'monsters/giantslime_idle.png', { frameWidth: 62, frameHeight: 52 });
  L.spritesheet('mon-lodo_anciao-hit', 'monsters/giantslime_hit.png', { frameWidth: 62, frameHeight: 52 });
  for (const [k, [w, h]] of Object.entries(FX)) L.spritesheet(`fx-${k}`, `fx/${k}.png`, { frameWidth: w, frameHeight: h });
  L.image('fx-arrow', 'fx/arrow.png');
  for (const w of ['sword', 'hammer', 'sai', 'stick', 'club', 'magicwand', 'book', 'lance', 'pickaxe', 'bow', 'potion', 'coin']) L.image(`it-${w}`, `items/${w}.png`);
  L.audio('music-village', 'audio/village.ogg');
  L.audio('music-forest', 'audio/forest.ogg');
  L.setPath('');
}

/** Animações criadas uma vez para todos (o gerenciador de animações é global). */
export function createPackAnims(scene: Phaser.Scene) {
  const A = scene.anims;
  const keys = [...CLASSES.flatMap((c) => SKIN_NAMES.map((_, s) => charKey(c.id, s))), ...NPC_IDS.map((n) => charKey(n))];
  for (const k of keys) {
    for (const [dir, row] of Object.entries(DIR_ROW)) {
      const f = (col: number) => row * 10 + col;
      A.create({ key: `${k}:walk-${dir}`, frames: A.generateFrameNumbers(k, { frames: [f(1), f(2), f(3), f(4)] }), frameRate: 8, repeat: -1 });
    }
  }
  // monstros: colunas = direção, linhas = quadros; na batalha eles olham para a esquerda (coluna 2)
  for (const m of ['mon-lodinho', 'mon-cogumelo_bravo']) {
    A.create({ key: `${m}:idle`, frames: A.generateFrameNumbers(m, { frames: [2, 6, 10, 14] }), frameRate: 6, repeat: -1 });
  }
  A.create({ key: 'mon-lodo_anciao:idle', frames: A.generateFrameNumbers('mon-lodo_anciao', {}), frameRate: 6, repeat: -1 });
  A.create({ key: 'mon-lodo_anciao:hit', frames: A.generateFrameNumbers('mon-lodo_anciao-hit', {}), frameRate: 12, repeat: 0 });
  for (const k of Object.keys(FX)) A.create({ key: `fx-${k}`, frames: A.generateFrameNumbers(`fx-${k}`, {}), frameRate: 16, repeat: 0 });

  // recortes do tileset de casas (em tiles de 16px): [coluna, linha, largura, altura]
  const house = scene.textures.get('house');
  for (const [name, [x, y, w, h]] of Object.entries(HOUSE_STAMPS)) house.add(name, 0, x * 16, y * 16, w * 16, h * 16);
  for (const t of ['floor', 'nature', 'house', ...keys, 'faceset', 'mon-lodinho', 'mon-cogumelo_bravo', 'mon-lodo_anciao', 'mon-lodo_anciao-hit', ...Object.keys(FX).map((k) => `fx-${k}`), 'fx-arrow']) {
    scene.textures.get(t).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  for (const w of ['sword', 'hammer', 'sai', 'stick', 'club', 'magicwand', 'book', 'lance', 'pickaxe', 'bow', 'potion', 'coin']) scene.textures.get(`it-${w}`).setFilter(Phaser.Textures.FilterMode.NEAREST);
}

export const HOUSE_STAMPS: Record<string, [number, number, number, number]> = {
  casa_laranja: [0, 0, 4, 3], casa_bege: [4, 0, 4, 3], casa_laranja2: [8, 0, 4, 3], forja: [12, 0, 4, 3],
  loja: [16, 0, 3, 3], casa_escura: [19, 0, 4, 3], casa_pedra: [23, 0, 3, 3], casa_madeira: [26, 0, 3, 3], quadro: [29, 0, 4, 3],
  guilda: [25, 14, 4, 5], portal: [29, 20, 3, 2], palco: [1, 5, 2, 2], masmorra: [0, 8, 3, 2], estatua: [1, 15, 2, 3],
};
