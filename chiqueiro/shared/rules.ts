// Regras puras do jogo: progressão, atributos, dano e saque. Sem I/O, para rodar no servidor e nos testes.
import { plusStat } from './upgrade.ts';
import { CLASS_BY_ID, type ClassId } from './classes.ts';
import { ITEMS, type Slot } from './items.ts';
import type { LootEntry } from './world.ts';
import type { Element, Trait } from './arsenal.ts';
import { setBonuses } from './gear.ts';
import { talentBonus, type Talents } from './talents.ts';

export const MAX_LEVEL = 60;

export type Rng = () => number;

/** RNG determinístico (mulberry32) para testes e simulações reproduzíveis. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** XP necessária para sair do nível `level` para o seguinte. Nível 1→2 = 60 XP (~5 monstros). */
export function xpToNext(level: number): number {
  // calibrado por simulação para ~1 mês de lives até o nível 30 (nível 5 na 1ª live, 10 na 2ª); veja docs/CHANGELOG 0.8.0
  return Math.round(100 * Math.pow(level, 2.3));
}

/** Aplica XP e devolve o novo nível/xp e quantos níveis subiram. */
export function addXp(level: number, xp: number, gained: number) {
  let lv = level;
  let cur = xp + gained;
  let ups = 0;
  while (lv < MAX_LEVEL && cur >= xpToNext(lv)) {
    cur -= xpToNext(lv);
    lv++;
    ups++;
  }
  if (lv >= MAX_LEVEL) cur = 0;
  return { level: lv, xp: cur, levelsGained: ups };
}

export interface Stats {
  maxHp: number; atk: number; def: number; attackMs: number; critChance: number;
  /** dos talentos: fração do dano automático que vira vida, chance de esquivar, vida extra entre ondas, multiplicadores de ouro e XP */
  leech: number; dodge: number; regen: number; goldMul: number; xpMul: number;
  /** elemento e traço da arma equipada */
  elem?: Element; trait?: Trait;
}

export function statsFor(classId: ClassId, level: number, equipped: Partial<Record<Slot, string>> = {}, talents: Talents = {}, plus: Partial<Record<Slot, number>> = {}): Stats {
  const c = CLASS_BY_ID[classId];
  const l = level - 1;
  const t = talentBonus(talents, [...Object.values(equipped).map((id) => (id ? ITEMS[id]?.bonus ?? {} : {})), ...setBonuses(Object.values(equipped))]);
  let atk = c.base.atk + c.perLevel.atk * l;
  let def = c.base.def + c.perLevel.def * l;
  for (const [slot, itemId] of Object.entries(equipped) as [Slot, string | undefined][]) {
    const it = itemId ? ITEMS[itemId] : undefined;
    atk += (it?.atk ?? 0) + plusStat(it?.atk, plus[slot]);
    def += (it?.def ?? 0) + plusStat(it?.def, plus[slot]);
  }
  const w = equipped.arma ? ITEMS[equipped.arma] : undefined;
  return {
    ...(w?.element ? { elem: w.element } : {}), ...(w?.trait ? { trait: w.trait } : {}),
    maxHp: Math.round((c.base.hp + c.perLevel.hp * l) * (1 + t.hp / 100)),
    atk: Math.round(atk * (1 + t.atk / 100)),
    def: Math.round(def * (1 + t.def / 100)),
    attackMs: Math.round(c.attackMs / Math.max(0.5, 1 + t.haste / 100)),
    critChance: Math.max(0, c.critChance + t.crit / 100),
    leech: Math.max(0, t.leech / 100),
    dodge: Math.max(0, Math.min(0.4, t.dodge / 100)),
    regen: Math.max(-0.3, t.regen / 100),
    goldMul: 1 + t.gold / 100,
    xpMul: 1 + t.xp / 100,
  };
}

export const DEF_K = 60;
export function rollDamage(atk: number, def: number, rng: Rng, critChance = 0, forceCrit = false) {
  const crit = forceCrit || rng() < critChance;
  // defesa reduz em porcentagem (60 de defesa = metade do dano): nunca deixa ninguém imune
  const raw = atk * (0.85 + rng() * 0.3) * (crit ? 1.75 : 1) * (DEF_K / (DEF_K + Math.max(0, def)));
  return { dmg: Math.max(1, Math.round(raw)), crit };
}

export function rollLoot(table: LootEntry[], rng: Rng): string[] {
  return table.filter((e) => rng() < e.chance).map((e) => e.itemId);
}

export function rollInt(min: number, max: number, rng: Rng) {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pickWeighted<T extends { weight: number }>(list: T[], rng: Rng): T {
  const total = list.reduce((s, e) => s + e.weight, 0);
  let r = rng() * total;
  for (const e of list) {
    r -= e.weight;
    if (r < 0) return e;
  }
  return list[list.length - 1];
}

const NAME_RE = /^[A-Za-zÀ-ÿ0-9_]{3,16}$/;
export function validateName(name: unknown): string | null {
  if (typeof name !== 'string') return 'Nome inválido.';
  const n = name.trim();
  if (!NAME_RE.test(n)) return 'O nome precisa ter de 3 a 16 letras, números ou _.';
  return null;
}
