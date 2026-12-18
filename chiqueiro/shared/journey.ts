// Jornada: o que mantém o porquinho voltando por dias e semanas.
// Contratos diários e semanais (sorteados por dia/semana e por personagem), Bestiário com marcos por monstro,
// Renascimento (volta ao nível 1 com bônus permanente) e Fichas do Chiqueiro para a Loja da Jornada.
// Tudo é regra pura: o servidor guarda o estado dentro das conquistas do personagem (sem tabela nova).
import { ITEMS, type ItemDef } from './items.ts';
import { MONSTERS, REGIONS } from './world.ts';
import type { ClassId } from './classes.ts';

export type ContractKind = 'mon' | 'kills' | 'gold' | 'boss' | 'craft';
export interface Contract { id: string; kind: ContractKind; target?: string; goal: number; prog: number; claimed: boolean; text: string; reward: { gold: number; xp: number; tokens: number } }
export interface Journey { day: number; daily: Contract[]; week: number; weekly: Contract[]; beast: Record<string, number>; rebirths: number; tokens: number; elixirUntil: number }

const DAY = 86_400_000, BRT = 3 * 3_600_000; // o dia vira à meia-noite de Brasília
export const dayKey = (t: number) => Math.floor((t - BRT) / DAY);
/** semana começa na segunda (o dia 0 da era Unix foi uma quinta) */
export const weekKey = (t: number) => Math.floor((dayKey(t) + 3) / 7);
export const nextDayAt = (t: number) => (dayKey(t) + 1) * DAY + BRT;
export const nextWeekAt = (t: number) => ((weekKey(t) + 1) * 7 - 3) * DAY + BRT;

export const newJourney = (): Journey => ({ day: -1, daily: [], week: -1, weekly: [], beast: {}, rebirths: 0, tokens: 0, elixirUntil: 0 });

/** sorteio determinístico: o mesmo personagem vê os mesmos contratos o dia inteiro */
function seeded(seed: number) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }

function regionsFor(level: number) { return REGIONS.filter((r) => r.playable && r.minLevel <= level); }

function make(kind: ContractKind, level: number, r: () => number, big: boolean, i: number): Contract {
  const regs = regionsFor(level), reg = regs[Math.floor(r() * regs.length)] ?? REGIONS[0];
  const k = big ? 6 : 1, lv = Math.max(1, level);
  const reward = (base: number) => ({ gold: Math.round(base * (8 + lv * 3) * k), xp: Math.round(base * (20 + lv * 14) * k), tokens: big ? 8 : 2 });
  const id = `${big ? 'w' : 'd'}${i}`;
  switch (kind) {
    case 'mon': {
      const pool = reg.monsters.filter((m) => m.weight >= 15 && !MONSTERS[m.id].boss).map((m) => m.id), mon = pool[Math.floor(r() * pool.length)] ?? reg.monsters[0].id;
      const goal = (big ? 120 : 25) + Math.floor(r() * (big ? 60 : 15));
      return { id, kind, target: mon, goal, prog: 0, claimed: false, text: `Derrote ${goal} ${MONSTERS[mon].name} (${reg.name})`, reward: reward(1.2) };
    }
    case 'kills': { const goal = big ? 600 : 80; return { id, kind, goal, prog: 0, claimed: false, text: `Derrote ${goal} monstros em qualquer região`, reward: reward(1) }; }
    case 'gold': { const goal = Math.round((big ? 40 : 6) * (10 + lv * 6)); return { id, kind, goal, prog: 0, claimed: false, text: `Junte ${goal} de ouro caçando`, reward: reward(0.9) }; }
    case 'boss': { const goal = big ? 10 : 2; return { id, kind, goal, prog: 0, claimed: false, text: `Derrube ${goal} chefes de região`, reward: reward(1.6) }; }
    case 'craft': { const goal = big ? 15 : 3; return { id, kind, goal, prog: 0, claimed: false, text: `Crie ${goal} itens com uma profissão`, reward: reward(1.3) }; }
  }
}

export function genContracts(seed: number, charId: number, level: number, big: boolean): Contract[] {
  const r = seeded(seed * 7919 + charId * 104729 + (big ? 17 : 0));
  const kinds: ContractKind[] = ['mon', 'kills', 'gold', ...(level >= 10 ? ['boss' as const] : []), 'craft'];
  const out: Contract[] = [];
  const n = big ? 2 : 3;
  out.push(make('mon', level, r, big, 0)); // sempre um de monstro específico
  while (out.length < n) {
    const k = kinds[1 + Math.floor(r() * (kinds.length - 1))];
    if (!out.some((c) => c.kind === k)) out.push(make(k, level, r, big, out.length));
  }
  return out;
}

/** Renova os contratos se o dia/semana virou. Devolve true se mudou. */
export function refresh(j: Journey, t: number, charId: number, level: number) {
  let changed = false;
  const d = dayKey(t), w = weekKey(t);
  if (j.day !== d) { j.day = d; j.daily = genContracts(d, charId, level, false); changed = true; }
  if (j.week !== w) { j.week = w; j.weekly = genContracts(w + 100_000, charId, level, true); changed = true; }
  return changed;
}

export type Progress = { kind: 'kill'; defId: string; gold: number; boss: boolean } | { kind: 'craft' };
/** Avança contratos e Bestiário. Devolve os contratos que acabaram de ficar prontos. */
export function advance(j: Journey, p: Progress): Contract[] {
  const done: Contract[] = [];
  if (p.kind === 'kill') j.beast[p.defId] = (j.beast[p.defId] ?? 0) + 1;
  for (const c of [...j.daily, ...j.weekly]) {
    if (c.claimed || c.prog >= c.goal) continue;
    const before = c.prog;
    if (p.kind === 'craft') { if (c.kind === 'craft') c.prog++; }
    else if (c.kind === 'kills') c.prog++;
    else if (c.kind === 'mon' && c.target === p.defId) c.prog++;
    else if (c.kind === 'gold') c.prog = Math.min(c.goal, c.prog + p.gold);
    else if (c.kind === 'boss' && p.boss) c.prog++;
    if (before < c.goal && c.prog >= c.goal) done.push(c);
  }
  return done;
}

// ---------- Bestiário ----------
export const BEAST_TIERS = [10, 50, 250, 1000] as const;
export const BEAST_TIER_NAME = ['Avistado', 'Conhecido', 'Estudado', 'Mestre'] as const;
export const beastTier = (n: number) => BEAST_TIERS.filter((g) => n >= g).length;
/** cada marco de cada monstro vale +0,4% de XP e ouro para sempre */
export const BEAST_STEP = 0.004;
export const beastBonus = (beast: Record<string, number>) => Object.values(beast).reduce((s, n) => s + beastTier(n), 0) * BEAST_STEP;

// ---------- Renascimento ----------
export const REBIRTH_LEVEL = 60, REBIRTH_MAX = 10;
/** cada renascimento: +12% XP, +12% ouro, +4% ataque e defesa, para sempre */
export const rebirthMul = (n: number) => ({ xp: 1 + 0.12 * n, gold: 1 + 0.12 * n, power: 1 + 0.04 * n });
export const REBIRTH_TOKENS = 25;

// ---------- Loja da Jornada (Fichas do Chiqueiro) ----------
export interface TokenOffer { id: string; name: string; icon: string; cost: number; text: string }
export const TOKEN_SHOP: TokenOffer[] = [
  { id: 'elixir', name: 'Elixir do Saber', icon: '🧪', cost: 6, text: '+50% de XP por 1 hora de caçada ao vivo' },
  { id: 'bau_raro', name: 'Baú Selado', icon: '🎁', cost: 12, text: 'Um equipamento raro aleatório da sua classe' },
  { id: 'bau_epico', name: 'Baú Real', icon: '👑', cost: 40, text: 'Um equipamento épico aleatório da sua classe' },
  { id: 'pocoes', name: 'Caixa de Poções', icon: '🍶', cost: 4, text: '5 Poções de Lavagem Fermentada' },
];
export const ELIXIR_MS = 3_600_000;

/** Itens que um baú pode dar: equipamento da raridade, sem itens únicos de temporada, vestível pela classe. */
export function chestPool(rarity: 'raro' | 'epico', cls: ClassId): ItemDef[] {
  return Object.values(ITEMS).filter((it) => it.rarity === rarity && (it.kind === 'arma' || it.kind === 'armadura' || it.kind === 'amuleto') && !it.unique && (!it.classes || it.classes.includes(cls)));
}
