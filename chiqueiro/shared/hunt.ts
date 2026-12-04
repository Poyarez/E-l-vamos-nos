// Simulação da caçada idle. Função pura do tempo: o servidor chama `stepHunt` periodicamente
// e repassa os eventos ao cliente, que só os anima. Nada aqui confia no cliente.
import { CLASS_BY_ID, type ClassId, type Skill } from './classes.ts';
import { MONSTERS, REGION_BY_ID } from './world.ts';
import { CLASS_ARMOR, GEAR_BY_TIER, GEAR_TIERS } from './gear.ts';
import { ITEMS } from './items.ts';
import { pickWeighted, rollDamage, rollInt, rollLoot, type Rng, type Stats } from './rules.ts';

export const WAVE_DELAY_MS = 1800;
export const AUTO_SKILL_DELAY_MS = 6000; // sem interação, a habilidade dispara sozinha após esse atraso
export const WAVE_REGEN = 0.3;

export interface HuntMonster { uid: number; defId: string; hp: number; maxHp: number; nextAt: number; enraged?: boolean; elite?: EliteId; atk: number; def: number; attackMs: number }

/** Monstros elite: aparecem a partir da 3ª onda, mais fortes e com saque melhor. */
export type EliteId = 'blindado' | 'furioso' | 'gigante' | 'vampirico' | 'veloz';
export const ELITES: Record<EliteId, { name: string; hp: number; atk: number; def: number; speed: number; color: number; text: string }> = {
  blindado: { name: 'Blindado', hp: 1.6, atk: 1, def: 2, speed: 1, color: 0x9fb4c8, text: 'Couraça grossa: aguenta muito.' },
  furioso: { name: 'Furioso', hp: 1.3, atk: 1.35, def: 1, speed: 0.8, color: 0xff6a4a, text: 'Bate mais forte e mais rápido.' },
  gigante: { name: 'Gigante', hp: 2.2, atk: 1.15, def: 1.2, speed: 1.15, color: 0xffc04a, text: 'Enorme e cheio de vida.' },
  vampirico: { name: 'Vampírico', hp: 1.4, atk: 1.1, def: 1, speed: 1, color: 0xc86aff, text: 'Cura a si mesmo quando acerta.' },
  veloz: { name: 'Veloz', hp: 1.2, atk: 0.9, def: 1, speed: 0.55, color: 0x6affd2, text: 'Ataca quase sem parar.' },
};
export const ELITE_CHANCE = 0.08;
export const ELITE_REWARD = 2.5;
const ELITE_IDS = Object.keys(ELITES) as EliteId[];

/** Chefe furioso (metade da vida): ataca mais rápido e mais forte. */
export const ENRAGE = { at: 0.5, speed: 0.65, atk: 1.25 };

export interface HuntState {
  regionId: string;
  classId: ClassId;
  stats: Stats;
  /** habilidade ativa (a da classe ou uma dos ramos de talento) */
  skill: Skill;
  hp: number;
  wave: number;
  monsters: HuntMonster[];
  nextPlayerAt: number;
  nextWaveAt: number | null;
  skillReadyAt: number;
  uidSeq: number;
  kills: number;
  ended: null | 'derrota';
}

export type HuntEvent =
  | { t: 'wave'; wave: number; boss?: boolean; monsters: { uid: number; defId: string; hp: number; maxHp: number; elite?: EliteId }[] }
  | { t: 'mheal'; uid: number; amount: number; hp: number }
  | { t: 'enrage'; uid: number }
  | { t: 'hit'; from: 'player' | number; to: 'player' | number; dmg: number; crit: boolean; skill?: boolean; dodge?: boolean; hp: number }
  | { t: 'skill'; name: string; kind: string; auto: boolean }
  | { t: 'heal'; amount: number; hp: number; source: 'skill' | 'potion' | 'regen' }
  | { t: 'kill'; uid: number; defId: string; xp: number; gold: number; loot: string[] }
  | { t: 'defeat' };

export function newHunt(regionId: string, classId: ClassId, stats: Stats, hp: number, now: number, skill: Skill = CLASS_BY_ID[classId].skill): HuntState {
  return {
    regionId, classId, stats, skill, hp: Math.min(hp, stats.maxHp), wave: 0, monsters: [],
    nextPlayerAt: now + 600, nextWaveAt: now, skillReadyAt: now + 2000, uidSeq: 0, kills: 0, ended: null,
  };
}

function spawnWave(s: HuntState, now: number, rng: Rng): HuntEvent {
  const region = REGION_BY_ID[s.regionId];
  s.wave++;
  const boss = !!region.boss && s.wave % region.boss.every === 0;
  const n = boss ? 1 : rollInt(region.waveSize[0], region.waveSize[1], rng);
  s.monsters = [];
  for (let i = 0; i < n; i++) {
    const def = MONSTERS[boss ? region.boss!.id : pickWeighted(region.monsters, rng).id];
    const elite = !boss && s.wave >= 3 && rng() < ELITE_CHANCE ? ELITE_IDS[Math.floor(rng() * ELITE_IDS.length)] : undefined;
    const e = elite ? ELITES[elite] : { hp: 1, atk: 1, def: 1, speed: 1 };
    const hp = Math.round(def.hp * e.hp);
    s.monsters.push({ uid: ++s.uidSeq, defId: def.id, hp, maxHp: hp, nextAt: now + 900 + rng() * def.attackMs,
      atk: def.atk * e.atk, def: Math.round(def.def * e.def), attackMs: Math.round(def.attackMs * e.speed), ...(elite ? { elite } : {}) });
  }
  s.nextWaveAt = null;
  s.nextPlayerAt = Math.max(s.nextPlayerAt, now + 500);
  return { t: 'wave', wave: s.wave, ...(boss ? { boss } : {}), monsters: s.monsters.map(({ uid, defId, hp, maxHp, elite }) => ({ uid, defId, hp, maxHp, ...(elite ? { elite } : {}) })) };
}

function damageMonster(s: HuntState, m: HuntMonster, dmg: number, crit: boolean, skill: boolean, rng: Rng, out: HuntEvent[], now: number) {
  m.hp = Math.max(0, m.hp - dmg);
  out.push({ t: 'hit', from: 'player', to: m.uid, dmg, crit, skill, hp: m.hp });
  if (m.hp > 0) {
    if (MONSTERS[m.defId].boss && !m.enraged && m.hp <= m.maxHp * ENRAGE.at) { m.enraged = true; out.push({ t: 'enrage', uid: m.uid }); }
    return;
  }
  const def = MONSTERS[m.defId];
  s.kills++;
  const mul = m.elite ? ELITE_REWARD : 1;
  const loot = rollLoot(def.loot, rng);
  if (m.elite) loot.push(...rollLoot(def.loot, rng)); // elite: segunda rolagem de saque
  const gear = gearDrop(s, def.boss ? 0.5 : m.elite ? 0.12 : 0.03, rng);
  if (gear) loot.push(gear);
  out.push({ t: 'kill', uid: m.uid, defId: m.defId, xp: Math.round(def.xp * s.stats.xpMul * mul), gold: Math.round(rollInt(def.gold[0], def.gold[1], rng) * s.stats.goldMul * mul), loot });
  s.monsters = s.monsters.filter((x) => x.hp > 0);
  if (s.monsters.length === 0) {
    s.nextWaveAt = now + WAVE_DELAY_MS;
    heal(s, WAVE_REGEN + s.stats.regen, 'regen', out);
  }
}

export function heal(s: HuntState, frac: number, source: 'skill' | 'potion' | 'regen', out: HuntEvent[]) {
  const before = s.hp;
  s.hp = Math.min(s.stats.maxHp, s.hp + Math.round(s.stats.maxHp * frac));
  if (s.hp > before) out.push({ t: 'heal', amount: s.hp - before, hp: s.hp, source });
}

export function castSkill(s: HuntState, now: number, rng: Rng, auto = false): HuntEvent[] {
  const out: HuntEvent[] = [];
  if (s.ended || now < s.skillReadyAt) return out;
  const sk = s.skill;
  if (sk.kind !== 'cura' && s.monsters.length === 0) return out;
  if (sk.kind === 'cura' && s.hp >= s.stats.maxHp) return out;
  s.skillReadyAt = now + sk.cooldownMs;
  out.push({ t: 'skill', name: sk.name, kind: sk.kind, auto });
  const atk = s.stats.atk;
  const forceCrit = s.classId === 'ladino' && sk === CLASS_BY_ID.ladino.skill;
  switch (sk.kind) {
    case 'cura':
      heal(s, sk.power, 'skill', out);
      break;
    case 'area':
      for (const m of [...s.monsters]) {
        const { dmg, crit } = rollDamage(atk * sk.power, m.def, rng, s.stats.critChance);
        damageMonster(s, m, dmg, crit, true, rng, out, now);
      }
      break;
    case 'combo':
      for (let i = 0; i < (sk.hits ?? 1) && s.monsters.length; i++) {
        const m = s.monsters[0];
        const { dmg, crit } = rollDamage(atk * sk.power, m.def, rng, s.stats.critChance);
        damageMonster(s, m, dmg, crit, true, rng, out, now);
      }
      break;
    case 'golpe':
    case 'dreno': {
      const m = s.monsters[0];
      const { dmg, crit } = rollDamage(atk * sk.power, m.def, rng, s.stats.critChance, forceCrit);
      damageMonster(s, m, dmg, crit, true, rng, out, now);
      if (sk.kind === 'dreno') heal(s, Math.min(0.3, dmg / s.stats.maxHp / 2), 'skill', out);
      break;
    }
  }
  s.nextPlayerAt = Math.max(s.nextPlayerAt, now + 700);
  return out;
}

/** Avança a caçada até `now`. Limitado para não explodir após longas pausas. */
export function stepHunt(s: HuntState, now: number, rng: Rng): HuntEvent[] {
  const out: HuntEvent[] = [];
  for (let guard = 0; guard < 40 && !s.ended; guard++) {
    if (s.nextWaveAt !== null) {
      if (now < s.nextWaveAt) break;
      out.push(spawnWave(s, s.nextWaveAt, rng));
      continue;
    }
    if (now >= s.skillReadyAt + AUTO_SKILL_DELAY_MS) {
      const ev = castSkill(s, now, rng, true);
      if (ev.length) { out.push(...ev); continue; }
      s.skillReadyAt = now; // nada a fazer agora (ex.: vida cheia); tenta de novo depois
    }
    // próxima ação: jogador ou o monstro mais apressado
    const m = s.monsters.reduce<HuntMonster | null>((a, b) => (!a || b.nextAt < a.nextAt ? b : a), null);
    const tPlayer = s.nextPlayerAt;
    const tMon = m ? m.nextAt : Infinity;
    const t = Math.min(tPlayer, tMon);
    if (t > now) break;
    if (tPlayer <= tMon && s.monsters.length) {
      const target = s.monsters[0];
      const { dmg, crit } = rollDamage(s.stats.atk, target.def, rng, s.stats.critChance);
      s.nextPlayerAt = t + s.stats.attackMs;
      damageMonster(s, target, dmg, crit, false, rng, out, t);
      if (s.stats.leech > 0 && s.hp < s.stats.maxHp) {
        const before = s.hp;
        s.hp = Math.min(s.stats.maxHp, s.hp + Math.max(1, Math.round(dmg * s.stats.leech)));
        out.push({ t: 'heal', amount: s.hp - before, hp: s.hp, source: 'regen' });
      }
    } else if (m) {
      m.nextAt = t + m.attackMs * (m.enraged ? ENRAGE.speed : 1);
      if (s.stats.dodge > 0 && rng() < s.stats.dodge) { out.push({ t: 'hit', from: m.uid, to: 'player', dmg: 0, crit: false, dodge: true, hp: s.hp }); continue; }
      const { dmg, crit } = rollDamage(m.atk * (m.enraged ? ENRAGE.atk : 1), s.stats.def, rng, 0.05);
      s.hp = Math.max(0, s.hp - dmg);
      out.push({ t: 'hit', from: m.uid, to: 'player', dmg, crit, hp: s.hp });
      if (m.elite === 'vampirico' && m.hp < m.maxHp) {
        const amount = Math.min(m.maxHp - m.hp, Math.round(dmg * 0.6));
        m.hp += amount;
        out.push({ t: 'mheal', uid: m.uid, amount, hp: m.hp });
      }
      if (s.hp === 0) {
        s.ended = 'derrota';
        out.push({ t: 'defeat' });
      }
    } else {
      s.nextPlayerAt = t + s.stats.attackMs;
    }
  }
  return out;
}

/** Empurra todos os relógios da caçada (usado quando a live volta após uma pausa). */
export function shiftHunt(s: HuntState, delta: number) {
  s.nextPlayerAt += delta;
  s.skillReadyAt += delta;
  if (s.nextWaveAt !== null) s.nextWaveAt += delta;
  for (const m of s.monsters) m.nextAt += delta;
}

/** Peça do conjunto da região; 70% das vezes uma que a classe usa (seu tipo de armadura ou joias). */
export function gearDrop(s: Pick<HuntState, 'regionId' | 'classId'>, chance: number, rng: Rng): string | null {
  const t = GEAR_TIERS.findIndex((g) => g.region === s.regionId);
  if (t < 0 || rng() >= chance) return null;
  const all = GEAR_BY_TIER[t];
  const mine = all.filter((id) => { const d = ITEMS[id]; return (!d.armor || d.armor === CLASS_ARMOR[s.classId]) && (!d.classes || d.classes.includes(s.classId)); });
  const pool = rng() < 0.7 ? mine : all;
  return pool[Math.floor(rng() * pool.length)];
}
