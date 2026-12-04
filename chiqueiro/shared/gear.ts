// Equipamento por região, no estilo dos MMOs: 8 espaços de armadura em 4 tipos (tecido, couro, malha, placa),
// mão secundária, anel e berloque. Cada região tem um conjunto; cai dos monstros dela e as profissões criam.
// Gerado em código para manter os números coerentes (um lugar só para balancear).
import type { ClassId } from './classes.ts';
import type { ItemDef, Rarity } from './items.ts';
import type { TalentStat } from './talents.ts';

export type ArmorType = 'tecido' | 'couro' | 'malha' | 'placa';
export type GearSlot = 'cabeca' | 'ombros' | 'capa' | 'peito' | 'maos' | 'cintura' | 'pernas' | 'pes' | 'secundaria' | 'anel' | 'berloque';

/** Tipo de armadura mais pesado que a classe veste (ela veste esse e os mais leves). */
export const CLASS_ARMOR: Record<ClassId, ArmorType> = {
  guerreiro: 'placa', paladino: 'placa', cacador: 'malha', xama: 'malha',
  ladino: 'couro', druida: 'couro', monge: 'couro', sacerdote: 'tecido', mago: 'tecido', bruxo: 'tecido',
};
export const ARMOR_ORDER: ArmorType[] = ['tecido', 'couro', 'malha', 'placa'];
export const ARMOR_NAME: Record<ArmorType, string> = { tecido: 'Tecido', couro: 'Couro', malha: 'Malha', placa: 'Placas' };
export const canWear = (cls: ClassId, a?: ArmorType) => !a || ARMOR_ORDER.indexOf(a) <= ARMOR_ORDER.indexOf(CLASS_ARMOR[cls]);

/** Conjunto de cada região: sufixo do nome, materiais (comum, incomum, raro) e raridade das peças. */
export const GEAR_TIERS = [
  { region: 'bosque_lodos', suffix: 'do Brejo', mats: ['gosma_lodo', 'esporo_brilhante', 'coracao_lodo'], rarity: 'comum' },
  { region: 'minas_esquecidas', suffix: 'do Minerador', mats: ['minerio_ferro', 'cristal_azul', 'olho_ciclope'], rarity: 'incomum' },
  { region: 'caverna_rei_javali', suffix: 'das Presas', mats: ['presa_javali', 'pele_urso', 'coroa_javali'], rarity: 'incomum' },
  { region: 'fortaleza_porcos_sombrios', suffix: 'da Sombra', mats: ['essencia_sombria', 'olho_vigia', 'chifre_demonio'], rarity: 'raro' },
  { region: 'vulcao_brasa', suffix: 'de Magma', mats: ['brasa_viva', 'escama_magma', 'nucleo_brasa'], rarity: 'raro' },
  { region: 'templo_espiritos', suffix: 'dos Espíritos', mats: ['pena_sabia', 'escama_serpente', 'essencia_ancestral'], rarity: 'epico' },
] as const satisfies readonly { region: string; suffix: string; mats: readonly string[]; rarity: Rarity }[];

const ARMOR_SLOTS = ['cabeca', 'ombros', 'peito', 'maos', 'cintura', 'pernas', 'pes'] as const;
/** quanto da defesa do conjunto cada espaço carrega (capa à parte) */
const SLOT_W: Record<(typeof ARMOR_SLOTS)[number] | 'capa', number> = { peito: 0.35, pernas: 0.3, cabeca: 0.25, ombros: 0.2, maos: 0.15, pes: 0.15, cintura: 0.1, capa: 0.1 };
const TYPE_MUL: Record<ArmorType, number> = { placa: 1, malha: 0.8, couro: 0.65, tecido: 0.5 };
/** atributos extras de cada tipo, alternando por espaço */
const TYPE_STATS: Record<ArmorType, TalentStat[]> = { placa: ['hp', 'def'], malha: ['crit', 'haste'], couro: ['dodge', 'atk'], tecido: ['skill', 'cd', 'regen'] };
const NOUN: Record<(typeof ARMOR_SLOTS)[number], Record<ArmorType, string>> = {
  cabeca: { placa: 'Elmo', malha: 'Coifa', couro: 'Capuz', tecido: 'Chapéu' },
  ombros: { placa: 'Espaldares', malha: 'Ombreiras', couro: 'Ombreiras', tecido: 'Mantilha' },
  peito: { placa: 'Peitoral', malha: 'Cota', couro: 'Gibão', tecido: 'Túnica' },
  maos: { placa: 'Manoplas', malha: 'Luvas', couro: 'Luvas', tecido: 'Luvas' },
  cintura: { placa: 'Cinturão', malha: 'Cinto', couro: 'Cinto', tecido: 'Faixa' },
  pernas: { placa: 'Grevas', malha: 'Perneiras', couro: 'Calças', tecido: 'Calças' },
  pes: { placa: 'Botas', malha: 'Botas', couro: 'Botas', tecido: 'Sandálias' },
};
const DEF = [8, 16, 26, 36, 46, 56]; // defesa de um conjunto de placas inteiro, por região
const STAT = [1, 2, 2, 3, 3, 4]; // atributo extra de uma peça, por região

export const GEAR_ITEMS: ItemDef[] = [];
export const GEAR_RECIPES: { itemId: string; gold: number; mats: Record<string, number> }[] = [];
/** peças de cada região (para o saque das caçadas) */
export const GEAR_BY_TIER: string[][] = GEAR_TIERS.map(() => []);
export const GEAR_SLOT: Record<string, GearSlot> = {};

const v = (x: number) => Math.max(1, Math.round(x));
GEAR_TIERS.forEach((tier, t) => {
  const [m0, m1, m2] = tier.mats;
  const add = (it: ItemDef, slot: GearSlot, w: number) => {
    GEAR_ITEMS.push(it);
    GEAR_SLOT[it.id] = slot;
    GEAR_BY_TIER[t].push(it.id);
    GEAR_RECIPES.push({ itemId: it.id, gold: v(8 * (t + 1) ** 2 * (0.5 + w * 2)), mats: { [m0]: v(4 + w * 20), [m1]: v(1 + w * 8), ...(t >= 3 && w >= 0.3 ? { [m2]: 1 } : {}) } });
  };
  const value = v(3 * (t + 1) ** 2);
  for (const a of ARMOR_ORDER) ARMOR_SLOTS.forEach((slot, i) => {
    const w = SLOT_W[slot], stats = TYPE_STATS[a], st = stats[i % stats.length];
    add({ id: `eq_${t}_${a}_${slot}`, name: `${NOUN[slot][a]} de ${ARMOR_NAME[a]} ${tier.suffix}`, kind: 'armadura', slot, armor: a, rarity: tier.rarity, value,
      def: v(DEF[t] * w * TYPE_MUL[a]), bonus: { [st]: v(STAT[t] * (w >= 0.3 ? 1.5 : 1)) },
      description: `${ARMOR_NAME[a]}: ${a === 'placa' ? 'guerreiro e paladino' : a === 'malha' ? 'caçador e xamã (e quem veste placa)' : a === 'couro' ? 'ladino, druida e monge (e quem veste malha ou placa)' : 'qualquer classe'}.` }, slot, w);
  });
  add({ id: `eq_${t}_capa`, name: `Capa ${tier.suffix}`, kind: 'armadura', slot: 'capa', rarity: tier.rarity, value,
    def: v(DEF[t] * SLOT_W.capa), bonus: { dodge: v(STAT[t] / 2) }, description: 'Qualquer classe veste uma capa.' }, 'capa', SLOT_W.capa);
  const sec: [string, string, ClassId[], Partial<Record<TalentStat, number>>, number, number][] = [
    ['escudo', 'Escudo', ['guerreiro', 'paladino', 'xama'], { hp: STAT[t] * 2 }, DEF[t] * 0.3, 0],
    ['grimorio', 'Grimório', ['mago', 'bruxo', 'sacerdote', 'druida'], { skill: STAT[t] * 3, cd: STAT[t] }, 0, 0],
    ['punhal', 'Punhal de Mão Esquerda', ['ladino', 'cacador', 'monge'], { crit: STAT[t], haste: STAT[t] }, 0, 2 + t * 2],
  ];
  for (const [k, n, classes, bonus, def, atk] of sec)
    add({ id: `eq_${t}_${k}`, name: `${n} ${tier.suffix}`, kind: 'armadura', slot: 'secundaria', rarity: tier.rarity, value, classes, bonus,
      ...(def ? { def: v(def) } : {}), ...(atk ? { atk } : {}), description: 'Vai na mão secundária.' }, 'secundaria', 0.25);
  const jewels: [string, string, GearSlot, Partial<Record<TalentStat, number>>][] = [
    ['anel_forca', 'Anel de Força', 'anel', { atk: STAT[t] * 2 }],
    ['anel_guarda', 'Anel de Guarda', 'anel', { def: STAT[t] * 2, hp: STAT[t] }],
    ['idolo', 'Ídolo da Fortuna', 'berloque', { gold: STAT[t] * 3, xp: STAT[t] * 2 }],
    ['talisma', 'Talismã de Batalha', 'berloque', { crit: STAT[t], leech: STAT[t] }],
  ];
  for (const [k, n, slot, bonus] of jewels)
    add({ id: `eq_${t}_${k}`, name: `${n} ${tier.suffix}`, kind: 'amuleto', slot, rarity: tier.rarity, value, bonus, description: slot === 'anel' ? 'Um anel.' : 'Um berloque.' }, slot, 0.25);
});
