// Assets do pacote Ninja Adventure (CC0) gerados por tools/build_pack.py em client/public/pack/.
import Phaser from 'phaser';
import { CLASSES } from '../../../shared/classes.ts';

export const S = 4;            // escala dos tiles na tela
// Personagens: folhas Cute Fantasy (tools/build_cf_pigs.py → public/cf, fora do git: licença sem redistribuição) quando existem;
// senão as folhas LPC (tools/build_lpc.py → public/lpc). O "rig" descreve a grade da folha, para trocar de arte sem mexer no Pig.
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
// folha própria: 8 colunas; cada animação ocupa 4 linhas (baixo, cima, esquerda, direita)
const CF: Rig = {
  dir: { down: 0, up: 1, left: 2, right: 3 }, cols: 8, frame: 64, scale: 4, foot: 40, tall: 27, hand: [6, 12], shadow: [0, 0],
  anims: {
    // respira 2x e pisca (quadro 5 da vista de frente tem os olhos fechados)
    idle: { row: 0, cols: [0, 1, 2, 3, 4, 0, 1, 2, 3, 4, 5], ms: [260, 260, 260, 260, 260, 260, 260, 260, 260, 260, 130], loop: true },
    walk: { row: 4, cols: range(0, 6), fps: 10, loop: true },
    slash: { row: 8, cols: range(0, 4), ms: [120, 80, 80, 180] }, slash2: { row: 12, cols: range(0, 4), ms: [140, 80, 80, 220] },
    cast: { row: 16, cols: range(0, 5), fps: 12 }, shoot: { row: 20, cols: range(0, 6), fps: 12 },
    victory: { row: 24, cols: range(0, 6), fps: 10 },
  },
  trigger: { slash: 1, slash2: 1, cast: 2, shoot: 3 },
  idle: (d) => d * 8, hurt: (d) => (28 + d) * 8, ko: (d) => (32 + d) * 8,
};
export let rig: Rig = LPC;
let sheetDir = '../lpc';

export const SKIN_NAMES = ['Rosado', 'Dourado', 'Caramelo', 'Malhado', 'Javali', 'Carvão'];
export let SKIN_COLORS = ['#F9D5BA', '#FDD082', '#D38B59', '#BA8454', '#AE6B3F', '#9C663E'];

/** Usa as folhas Cute Fantasy se foram geradas (o servidor de dev devolve index.html para arquivo ausente, daí o JSON). */
export async function detectCuteFantasy() {
  try {
    const r = await fetch('cf/manifest.json');
    if (!r.ok || !(await r.json()).sheets) return;
  } catch { return; }
  rig = CF; sheetDir = '../cf';
  SKIN_COLORS = ['#FAB8C4', '#F8CC70', '#DC965C', '#FAF0E2', '#966442', '#6E6678'];
}
/** Retrato do porquinho (quadro parado, de frente) como imagem, para os painéis em HTML. */
export function portrait(game: Phaser.Game, classId: string, skin: number) {
  const key = charKey(classId, skin);
  // foot: onde ficam os pés no quadro (0..1), para alinhar o retrato ao chão
  return game.textures.exists(key) ? { src: game.textures.getBase64(key, rig.idle(rig.dir.down)), foot: rig.foot / rig.frame, tall: rig.tall / rig.frame } : null;
}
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
  const dir = sheetDir, fr = { frameWidth: rig.frame, frameHeight: rig.frame };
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
  for (const [id, file] of Object.entries(SMALL_MONSTERS)) L.spritesheet(`mon-${id}`, `monsters/${file}.png`, { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('relief', 'tiles/relief.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('dungeon', 'tiles/dungeon.png', { frameWidth: 16, frameHeight: 16 });
  L.spritesheet('mon-javali', 'monsters/boar.png', { frameWidth: 17, frameHeight: 16 });
  L.spritesheet('mon-rei_javali', 'monsters/boar_gray.png', { frameWidth: 17, frameHeight: 16 });
  for (const [id, [file, w, h]] of Object.entries(BIG_MONSTERS)) {
    L.spritesheet(`mon-${id}`, `monsters/${file}_idle.png`, { frameWidth: w, frameHeight: h });
    L.spritesheet(`mon-${id}-hit`, `monsters/${file}_hit.png`, { frameWidth: w, frameHeight: h });
  }
  for (const [k, [w, h]] of Object.entries(FX)) L.spritesheet(`fx-${k}`, `fx/${k}.png`, { frameWidth: w, frameHeight: h });
  L.image('fx-arrow', 'fx/arrow.png');
  for (const w of ['potion', 'coin']) L.image(`it-${w}`, `items/${w}.png`);
  L.audio('music-village', 'audio/village.ogg');
  L.audio('music-forest', 'audio/forest.ogg');
  L.audio('music-cave', 'audio/cave.ogg');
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
  for (const m of Object.keys(SMALL_MONSTERS).map((id) => `mon-${id}`)) {
    A.create({ key: `${m}:idle`, frames: A.generateFrameNumbers(m, { frames: [2, 6, 10, 14] }), frameRate: 6, repeat: -1 });
  }
  // javalis: folha de lado com 2 quadros, olhando para a direita (a cena espelha)
  for (const m of ['mon-javali', 'mon-rei_javali']) A.create({ key: `${m}:idle`, frames: A.generateFrameNumbers(m, {}), frameRate: 4, repeat: -1 });
  for (const id of Object.keys(BIG_MONSTERS)) {
    A.create({ key: `mon-${id}:idle`, frames: A.generateFrameNumbers(`mon-${id}`, {}), frameRate: 6, repeat: -1 });
    A.create({ key: `mon-${id}:hit`, frames: A.generateFrameNumbers(`mon-${id}-hit`, {}), frameRate: 12, repeat: 0 });
  }
  for (const a of ['pig', 'pig_black', 'chicken', 'chicken_brown', 'cat', 'cow']) A.create({ key: `an-${a}`, frames: A.generateFrameNumbers(`an-${a}`, {}), frameRate: 4, repeat: -1 });
  for (const k of ['ripples', 'flag', 'flag_blue']) A.create({ key: k, frames: A.generateFrameNumbers(k, {}), frameRate: 6, repeat: -1 });
  for (const k of Object.keys(FX)) A.create({ key: `fx-${k}`, frames: A.generateFrameNumbers(`fx-${k}`, {}), frameRate: 16, repeat: 0 });

  // recortes do tileset de casas (em tiles de 16px): [coluna, linha, largura, altura]
  const house = scene.textures.get('house');
  for (const [name, [x, y, w, h]] of Object.entries(HOUSE_STAMPS)) house.add(name, 0, x * 16, y * 16, w * 16, h * 16);
  for (const t of ['floor', 'nature', 'house', 'water', 'element', 'field', 'ripples', 'flag', 'flag_blue', 'an-pig', 'an-pig_black', 'an-chicken', 'an-chicken_brown', 'an-cat', 'an-cow', ...keys, ...Object.keys(SMALL_MONSTERS).map((id) => `mon-${id}`), 'relief', 'dungeon', 'mon-javali', 'mon-rei_javali', ...Object.keys(BIG_MONSTERS).flatMap((id) => [`mon-${id}`, `mon-${id}-hit`]), ...Object.keys(FX).map((k) => `fx-${k}`), 'fx-arrow']) {
    scene.textures.get(t).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  for (const w of ['potion', 'coin']) scene.textures.get(`it-${w}`).setFilter(Phaser.Textures.FilterMode.NEAREST);
}

/** Monstros 16x16 do pacote (4 colunas = direções, 4 linhas = quadros). */
const SMALL_MONSTERS: Record<string, string> = {
  lodinho: 'slime', cogumelo_bravo: 'mushroom', toupeira: 'mole', morcego: 'bat', caveira: 'skull', ciclope: 'cyclope', urso: 'bear', fera: 'beast',
  caveira_sombria: 'skull_blue', olho_vigia: 'eye', alma_penada: 'spirit', chama_viva: 'flam', dragaozinho: 'dragon', lagarto_brasa: 'reptile',
  serpente: 'snake', coruja: 'owl', fogo_fatuo: 'spirit2',
};

/** Chefes grandes do pacote: [arquivo (sem _idle/_hit), largura do quadro, altura]. */
const BIG_MONSTERS: Record<string, [string, number, number]> = {
  lodo_anciao: ['giantslime', 62, 52], ciclope_demonio: ['democyclop', 50, 50], brasa_ancestral: ['giantflam', 50, 50], espirito_ancestral: ['giantspirit', 50, 50],
};

export const HOUSE_STAMPS: Record<string, [number, number, number, number]> = {
  casa_laranja: [0, 0, 4, 3], casa_bege: [4, 0, 4, 3], casa_laranja2: [8, 0, 4, 3], forja: [12, 0, 4, 3],
  loja: [16, 0, 3, 3], casa_escura: [19, 0, 4, 3], casa_pedra: [23, 0, 3, 3], casa_madeira: [26, 0, 3, 3], quadro: [29, 0, 4, 3],
  guilda: [25, 14, 4, 5], portal: [29, 20, 3, 2], palco: [1, 5, 2, 2], masmorra: [0, 8, 3, 2], estatua: [1, 15, 2, 3],
};
