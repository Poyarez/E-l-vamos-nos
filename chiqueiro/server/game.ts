// Núcleo do servidor: sessões WebSocket, personagens em memória, caçadas e LiveGate.
import { advance, beastBonus, chestPool, ELIXIR_MS, newJourney, nextDayAt, nextWeekAt, REBIRTH_LEVEL, REBIRTH_MAX, REBIRTH_TOKENS, rebirthMul, refresh as jRefresh, TOKEN_SHOP, type Contract, type Journey } from '../shared/journey.ts';
import { createHash, randomBytes } from 'node:crypto';
import type { WebSocket } from 'ws';
import { isClassId } from '../shared/classes.ts';
import { castSkill, heal, makeLanes, newHunt, shiftHunt, stepHunt, type HuntEvent, type HuntState } from '../shared/hunt.ts';
import { ITEMS, RARITY, RECIPES, SHOP, SLOTS, slotOf, type Slot } from '../shared/items.ts';
import { seasonPrize } from '../shared/seasons.ts';
import { addXp, rollDamage, statsFor, validateName, xpToNext, type Rng } from '../shared/rules.ts';
import { MONSTERS, REGIONS, REGION_BY_ID } from '../shared/world.ts';
import { QUEST_BY_ID } from '../shared/quests.ts';
import { TITLES } from '../shared/titles.ts';
import { activeSkill, laneSkills, canLearn, NODE_BY_ID, respecCost, spentPoints, talentPoints, type Talents } from '../shared/talents.ts';
import { CLASS_BY_ID, CLASSES } from '../shared/classes.ts';
import { GATHER, GATHER_XP, gatherChance, PROF_LIMIT, PROF_REQ, PROF_XP, PROFESSIONS, profLevel, profOf, type ProfId } from '../shared/professions.ts';
import { ARMOR_NAME, canWear, GEAR_TIERS, setBonuses } from '../shared/gear.ts';
import { newlyDone, type FeatStat, type Feats } from '../shared/achievements.ts';
import { UPGRADE_CHANCE, UPGRADE_MAX, upgradeCost } from '../shared/upgrade.ts';
import { gearDrop } from '../shared/hunt.ts';
import type { Appearance, AuctionView, CharacterView, ClientMsg, GuildView, HuntView, PartyMember, PresenceView, RaidView, ServerMsg } from '../shared/protocol.ts';
import type { Db, CharacterRow } from './db.ts';

export const AUCTION_MAX_LISTINGS = 10, AUCTION_MAX_PRICE = 1_000_000;
/** taxa de 5% sobre a venda: tira ouro da economia */
export const auctionFee = (price: number) => Math.floor(price * 0.05);
import type { LiveGate } from './livegate.ts';
import type { ChatMsg } from './chat.ts';
import { gearLayers } from '../shared/gearlook.ts';

export const VILLAGE_WIDTH = 48 * 64; // tiles x tamanho do tile na tela
export const VILLAGE_HEIGHT = 30 * 64;
const RATE_WINDOW_MS = 1000;
const PRESENCE_MS = 400; // presença em lotes: só as mudanças, no máximo 2,5x por segundo
const RATE_MAX = 20;

interface LiveChar {
  row: CharacterRow;
  appearance: Appearance;
  sockets: Set<WebSocket>;
  x: number;
  y: number;
  hunt: HuntState | null;
  pausedAt: number | null;
  /** Depois de um nocaute: volta sozinho à mesma região quando `at` passar (jogo idle). */
  rest: { regionId: string; at: number } | null;
  talents: Talents;
  professions: Record<string, number>;
  feats: Feats;
}

export const REST_MS = 15_000;
const CMD_COOLDOWN_MS = 10_000;
export const PARTY_MAX = 5, PARTY_BONUS = 0.15; // +15% de XP e ouro por companheiro caçando na mesma região
/** Chefe da Live: aparece sozinho depois de 20 min de live e a cada 40 min; dura 10 min */
export const RAID_FIRST_MS = 20 * 60_000, RAID_EVERY_MS = 40 * 60_000, RAID_MS = 10 * 60_000, RAID_HP_PER_LEVEL = 700;
const RAID_BOSSES = ['rei_javali', 'ciclope_demonio', 'brasa_ancestral', 'espirito_ancestral'];

interface Session { ws: WebSocket; platform: string | null; pid: string | null; char: LiveChar | null; recent: number[]; account?: { platform: string; user: string } }

const LOGIN_CODE_MS = 10 * 60_000;

export interface FeedEntry { id: number; at: number; kind: 'join' | 'level' | 'loot' | 'ko' | 'live' | 'info'; text: string }

export interface GameOptions { db: Db; gate: LiveGate; rng?: Rng; now?: () => number; devGate?: boolean; log?: (...a: unknown[]) => void; login?: { twitch: boolean; kick: boolean }; channels?: { twitch: string; kick: string }; raidEveryMs?: number; disabledCommands?: string[] }

export function createGame({ db, gate, rng = Math.random, now = Date.now, devGate = false, log = console.log, login = { twitch: false, kick: false }, channels, raidEveryMs = RAID_EVERY_MS, disabledCommands = [] }: GameOptions) {
  const sessions = new Map<WebSocket, Session>();
  const chars = new Map<number, LiveChar>();
  // Última presença enviada por personagem (posição + o resto como chave) para mandar só as diferenças.
  // Evento do Palco: XP e ouro em dobro até `boostUntil` (ligado pelo streamer no painel).
  let boostUntil = 0;
  const boostOn = () => now() < boostUntil;
  const gateView = () => ({ ...gate.view(), boostUntil: boostOn() ? boostUntil : null });
  const sentPresence = new Map<number, { x: number; y: number; key: string }>();
  let lastPresenceAt = 0;
  // Mural de acontecimentos (overlay do OBS e painel admin). Só memória: some ao reiniciar.
  const feed: FeedEntry[] = [];
  let feedSeq = 0;
  const announce = (kind: FeedEntry['kind'], text: string) => {
    feed.push({ id: ++feedSeq, at: now(), kind, text });
    if (feed.length > 50) feed.shift();
  };

  // ---------- grupos (só memória: somem quando o servidor reinicia) ----------
  const parties = new Map<number, Set<number>>();
  const partyOf = new Map<number, number>();
  const invites = new Map<number, number>(); // convidado → grupo
  let partySeq = 0;
  const partyIds = (charId: number) => { const p = partyOf.get(charId); return p ? [...parties.get(p)!] : []; };
  const refresh = (ids: number[]) => { for (const id of ids) { const c = chars.get(id); if (c) toChar(c, { type: 'character', character: view(c) }); } };
  function leaveParty(id: number) {
    const p = partyOf.get(id);
    if (!p) return;
    const set = parties.get(p)!;
    set.delete(id); partyOf.delete(id);
    if (set.size <= 1) { for (const m of set) partyOf.delete(m); parties.delete(p); }
    refresh([...set, id]);
  }

  // ---------- Chefe da Live (coletivo) ----------
  interface Raid { bossId: string; name: string; hp: number; maxHp: number; endsAt: number; dmg: Map<number, { name: string; dmg: number }> }
  let raid: Raid | null = null, liveMs = 0, lastTick = now(), nextRaidLive = RAID_FIRST_MS, raidSentAt = 0;
  const raidView = (me?: number): RaidView | null => raid && {
    bossId: raid.bossId, name: raid.name, hp: Math.max(0, Math.round(raid.hp)), maxHp: raid.maxHp, endsAt: raid.endsAt, serverNow: now(),
    top: [...raid.dmg.values()].sort((a, b) => b.dmg - a.dmg).slice(0, 5).map((d) => ({ name: d.name, dmg: Math.round(d.dmg) })), participants: raid.dmg.size,
    ...(me !== undefined ? { myDmg: Math.round(raid.dmg.get(me)?.dmg ?? 0) } : {}),
  };
  const sendRaid = () => { raidSentAt = now(); for (const s of sessions.values()) send(s.ws, { type: 'raid', raid: raidView(s.char?.row.id) }); };
  function startRaid() {
    if (raid) return false;
    const levels = [...chars.values()].filter((c) => c.hunt).map((c) => c.row.level);
    const bossId = RAID_BOSSES[Math.floor(rng() * RAID_BOSSES.length)];
    // vida pela força de quem está caçando agora (no mínimo como se fossem 2 de nível 10)
    const maxHp = Math.max(levels.reduce((a, b) => a + b, 0), 20) * RAID_HP_PER_LEVEL;
    raid = { bossId, name: `${MONSTERS[bossId].name} Colossal`, hp: maxHp, maxHp, endsAt: now() + RAID_MS, dmg: new Map() };
    const text = `👑 CHEFE DA LIVE: ${raid.name} apareceu! Todo dano das caçadas acerta ele. ${RAID_MS / 60_000} minutos!`;
    announce('info', text); broadcast({ type: 'notice', text }); sendRaid();
    return true;
  }
  const featValue = (c: LiveChar, s: FeatStat) => (s === 'kills' ? c.row.kills : s === 'level' ? c.row.level : c.feats.stats[s] ?? 0);
  /** Soma no contador (personagem na memória ou direto no banco) e paga as conquistas completadas. */
  function bump(id: number, stat: FeatStat | null, n = 1) {
    const c = chars.get(id);
    if (!c) {
      const row = db.findById(id);
      if (!row || !stat) return;
      const f: Feats = { stats: {}, done: [], ...JSON.parse(row.feats || '{}') };
      f.stats[stat] = (f.stats[stat] ?? 0) + n;
      return db.saveFeats(id, f); // offline: a conquista é paga quando ele voltar (o check roda no próximo bump)
    }
    if (stat) c.feats.stats[stat] = (c.feats.stats[stat] ?? 0) + n;
    const got = newlyDone(c.feats, (s) => featValue(c, s));
    for (const a of got) {
      c.feats.done.push(a.id);
      c.row.gold += a.gold;
      toChar(c, { type: 'notice', text: `🏅 Conquista: ${a.name}! +${a.gold} de ouro.` });
      announce('level', `${c.row.name} conquistou “${a.name}”!`);
    }
    if (got.length) persist(c);
    if (stat || got.length) db.saveFeats(id, c.feats);
  }
  function giveXp(c: LiveChar, xp: number) {
    const r = c.row, res = addXp(r.level, r.xp, xp);
    r.xp = res.xp;
    if (!res.levelsGained) return;
    r.level = res.level;
    if (c.hunt) { const s = statsOf(c); c.hunt.hp += s.maxHp - c.hunt.stats.maxHp; c.hunt.stats = s; }
    toChar(c, { type: 'levelup', level: r.level });
    announce('level', `${r.name} chegou ao nível ${r.level}!`);
  }
  function finishRaid(won: boolean) {
    const R = raid!;
    raid = null;
    const ranking = [...R.dmg.entries()].sort((a, b) => b[1].dmg - a[1].dmg);
    db.addRaid(R.bossId, won, ranking.map(([, v]) => ({ name: v.name, dmg: Math.round(v.dmg) })));
    const text = won ? `👑 ${R.name} caiu! ${ranking.length} aventureiros dividem a vitória. Maior dano: ${ranking[0]?.[1].name ?? '—'}.` : `👑 ${R.name} escapou. Fica para o próximo!`;
    announce('level', text); broadcast({ type: 'notice', text });
    if (won) ranking.forEach(([id], i) => {
      const c = chars.get(id), lvl = c?.row.level ?? 1;
      // grupo que lutou junto ganha 25% a mais
      const mates = partyIds(id).filter((m) => m !== id && R.dmg.has(m)).length;
      const mul = mates ? 1.25 : 1, gold = Math.round(25 * lvl * mul), xp = Math.round(xpToNext(lvl) * 0.2 * mul);
      bump(id, 'raids');
      if (!c) { db.addGoldOffline(id, gold); return; }
      const tier = GEAR_TIERS.reduce((best, g, t) => (REGION_BY_ID[g.region].minLevel <= lvl ? t : best), 0);
      const item = i < 3 ? gearDrop({ regionId: GEAR_TIERS[tier].region, classId: c.row.class_id }, 1, rng) : null;
      c.row.gold += gold;
      giveXp(c, xp);
      if (item) db.addItem(id, item);
      if (i === 0 && rng() < 0.3) { db.addItem(id, 'pet_gato'); announce('loot', `${c.row.name} ganhou o mascote Gato do Celeiro!`); }
      persist(c);
      toChar(c, { type: 'notice', text: `👑 Recompensa do chefe: +${xp} XP, +${gold} de ouro${item ? ` e ${ITEMS[item].name} (top ${i + 1} de dano)` : ''}${mates ? ' · bônus de grupo +25%' : ''}.` });
      toChar(c, { type: 'character', character: view(c) });
    });
    sendRaid();
  }

  // Código que o viewer digita no chat da live (!porco CODIGO) para ligar a conta do chat ao porquinho. Muda a cada reinício.
  const chatSalt = randomBytes(8).toString('hex');
  /** Login pelo chat: código de 6 letras mostrado num aparelho sem porquinho → sessão que espera. */
  const loginCodes = new Map<string, { s: Session; at: number }>();
  /** Login "Conectar com a Twitch/Kick": o retorno do OAuth vira um bilhete de uso único que a aba manda pelo WebSocket. */
  const tickets = new Map<string, { platform: string; user: string; at: number }>();
  // troca depois de cada uso: o código fica visível no chat, ninguém pode reaproveitar
  const codeTurn = new Map<number, number>();
  const chatCode = (id: number) => createHash('sha256').update(`${chatSalt}:${id}:${codeTurn.get(id) ?? 0}`).digest('hex').slice(0, 6).toUpperCase();

  const send = (ws: WebSocket, msg: ServerMsg) => { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); };
  const toChar = (c: LiveChar, msg: ServerMsg) => { for (const ws of c.sockets) send(ws, msg); };
  const broadcast = (msg: ServerMsg) => { for (const s of sessions.values()) send(s.ws, msg); };

  function equippedOf(charId: number) {
    const eq: Partial<Record<Slot, string>> = {};
    for (const it of db.listInventory(charId)) if (it.equipped) eq[slotOf(ITEMS[it.itemId])!] = it.itemId;
    return eq;
  }

  const tintOf = (charId: number) => { const id = equippedOf(charId).cosmetico; const t = id && ITEMS[id]?.tint; return t ? { tint: t } : {}; };
  const gearOf = (charId: number) => { const g = gearLayers(equippedOf(charId)); return g.length ? { gear: g } : {}; };
  const elemOf = (charId: number) => { const e = ITEMS[equippedOf(charId).arma ?? '']?.element; return e ? { welem: e } : {}; };
  const weaponOf = (charId: number) => { const w = equippedOf(charId).arma; return w ? { weapon: w } : {}; };
  const outfitOf = (charId: number) => { const id = equippedOf(charId).traje; const o = id && ITEMS[id]?.outfit; return o ? { outfit: o } : {}; };
  const mountOf = (charId: number) => { const id = equippedOf(charId).montaria; return id && ITEMS[id]?.mount ? { mount: ITEMS[id].mount } : {}; };
  const petOf = (charId: number) => { const id = equippedOf(charId).mascote; return id && ITEMS[id]?.pet ? { pet: ITEMS[id].pet } : {}; };
  function plusOf(charId: number) {
    const p: Partial<Record<Slot, number>> = {};
    for (const it of db.listInventory(charId)) if (it.equipped && it.plus) p[slotOf(ITEMS[it.itemId])!] = it.plus;
    return p;
  }
  const jr = (c: LiveChar): Journey => (c.feats.journey ??= newJourney());
  const statsOf = (c: LiveChar) => {
    const st = statsFor(c.row.class_id, c.row.level, equippedOf(c.row.id), c.talents, plusOf(c.row.id)), m = rebirthMul(jr(c).rebirths).power;
    return { ...st, atk: Math.round(st.atk * m), def: Math.round(st.def * m), maxHp: Math.round(st.maxHp * m) };
  };
  /** multiplicadores da Jornada sobre XP e ouro de cada abate */
  const journeyMul = (c: LiveChar) => { const j = jr(c), m = rebirthMul(j.rebirths), b = beastBonus(j.beast); return { xp: (m.xp + b) * (j.elixirUntil > now() ? 1.5 : 1), gold: m.gold + b }; };
  function contractsDone(c: LiveChar, done: Contract[]) {
    for (const k of done) toChar(c, { type: 'notice', text: `📜 Contrato pronto: ${k.text}. Receba na aba Jornada!` });
  }
  const bonusesOf = (c: LiveChar) => { const e = Object.values(equippedOf(c.row.id)); return [...e.map((id) => (id ? ITEMS[id]?.bonus ?? {} : {})), ...setBonuses(e)]; };
  const lanesOf = (c: LiveChar) => laneSkills(CLASS_BY_ID[c.row.class_id].skill, c.talents, c.row.skill, bonusesOf(c));
  const weaponSkillOf = (c: LiveChar) => { const w = equippedOf(c.row.id).arma; return w ? ITEMS[w]?.wskill : undefined; };
  const skillOf = (c: LiveChar) => activeSkill(CLASS_BY_ID[c.row.class_id].skill, c.talents, c.row.skill, bonusesOf(c));

  /** Talentos mudaram: grava e, se estiver caçando, a caçada já usa os novos atributos e a nova habilidade. */
  function talentsChanged(c: LiveChar) {
    db.saveTalents(c.row.id, c.talents, c.row.skill);
    if (c.hunt) {
      const st = statsOf(c);
      c.hunt.hp = Math.max(1, Math.min(st.maxHp, c.hunt.hp + st.maxHp - c.hunt.stats.maxHp));
      c.hunt.stats = st;
      c.hunt.skill = skillOf(c);
      c.hunt.lanes = makeLanes(lanesOf(c), weaponSkillOf(c), now() + 3000, c.hunt.lanes);
      toChar(c, { type: 'hunt.state', hunt: huntView(c) });
    }
    toChar(c, { type: 'character', character: view(c) });
  }

  function view(c: LiveChar): CharacterView {
    const r = c.row;
    const equipped = equippedOf(r.id);
    const s = statsOf(c), j = jr(c);
    if (jRefresh(j, now(), r.id, r.level)) db.saveFeats(r.id, c.feats);
    const m = rebirthMul(j.rebirths), beast = beastBonus(j.beast);
    return {
      journey: { ...j, nextDay: nextDayAt(now()), nextWeek: nextWeekAt(now()), bonus: { xp: m.xp - 1 + beast, gold: m.gold - 1 + beast, power: m.power - 1, beast } },
      id: r.id, name: r.name, classId: r.class_id, appearance: c.appearance, platform: r.platform,
      level: r.level, xp: r.xp, xpToNext: xpToNext(r.level), gold: r.gold, kills: r.kills,
      stats: s,
      talents: c.talents, professions: c.professions, talentPoints: talentPoints(r.level) - spentPoints(c.talents), skill: c.row.skill, activeSkill: skillOf(c), equipped, inventory: db.listInventory(r.id), quest: db.getQuest(r.id), chatCode: chatCode(r.id), accounts: db.accountsOf(r.id),
      feats: { stats: { ...c.feats.stats, kills: r.kills, level: r.level }, done: c.feats.done },
      season: { number: db.seasonNumber(), kills: r.season_kills, rank: r.season_kills ? db.seasonTop(100).findIndex((x) => x.id === r.id) + 1 || null : null },
      guild: guildView(c),
      party: partyOf.has(r.id) ? partyIds(r.id).map((id): PartyMember => { const m = chars.get(id)!; return { id, name: m.row.name, classId: m.row.class_id, level: m.row.level, region: m.hunt?.regionId ?? null }; }) : null,
    };
  }

  function huntView(c: LiveChar): HuntView | null {
    const h = c.hunt;
    if (!h) return null;
    return {
      regionId: h.regionId, hp: h.hp, maxHp: h.stats.maxHp, wave: h.wave,
      monsters: h.monsters.map(({ uid, defId, hp, maxHp, elite }) => ({ uid, defId, hp, maxHp, ...(elite ? { elite } : {}) })),
      skillReadyAt: h.skillReadyAt, serverNow: now(), paused: c.pausedAt !== null,
    };
  }

  /** Balão em cima do porquinho: vai para o jogo e fica guardado para a overlay do OBS buscar. */
  const chatLog: { seq: number; who: number; text: string }[] = [];
  let chatSeq = 0;
  function say(who: number, text: string) {
    chatLog.push({ seq: ++chatSeq, who, text });
    if (chatLog.length > 40) chatLog.shift();
    broadcast({ type: 'chat', id: who, text });
  }

  // Duelos pelo chat (!duelo nome, o outro responde !aceitar): luta simulada na hora, a overlay anima os golpes.
  const DUEL_ASK_MS = 60_000, DUEL_COOLDOWN_MS = 60_000;
  const duelAsk = new Map<number, { from: number; at: number }>();
  const duelAt = new Map<number, number>();
  const duelLog: { seq: number; a: { id: number; name: string }; b: { id: number; name: string }; winner: number; hits: [0 | 1, number, 0 | 1][] }[] = [];
  let duelSeq = 0;
  function duel(a: LiveChar, b: LiveChar) {
    const sa = statsOf(a), sb = statsOf(b);
    const hp = [sa.maxHp, sb.maxHp], t = [0, 0], st = [sa, sb];
    const hits: [0 | 1, number, 0 | 1][] = [];
    while (hp[0] > 0 && hp[1] > 0 && hits.length < 80) {
      const i = t[0] <= t[1] ? 0 : 1, o = 1 - i;
      const r = rollDamage(st[i].atk, st[o].def, rng, st[i].critChance);
      hp[o] -= r.dmg; t[i] += st[i].attackMs;
      hits.push([i as 0 | 1, r.dmg, r.crit ? 1 : 0]);
    }
    // limite de golpes: vence quem tem mais vida proporcional
    const aWins = hp[1] <= 0 || (hp[0] > 0 && hp[0] / sa.maxHp >= hp[1] / sb.maxHp);
    const [w, l] = aWins ? [a, b] : [b, a];
    duelLog.push({ seq: ++duelSeq, a: { id: a.row.id, name: a.row.name }, b: { id: b.row.id, name: b.row.name }, winner: w.row.id, hits });
    if (duelLog.length > 10) duelLog.shift();
    duelAt.set(a.row.id, now()); duelAt.set(b.row.id, now());
    announce('level', `⚔️ ${w.row.name} venceu ${l.row.name} num duelo!`);
    return w;
  }

  // Guildas: comunidade de até 20, bônus de +1% de XP e ouro por membro (todos, mesmo fora do grupo).
  const GUILD_MAX = 20, GUILD_COST = 500;
  const guildReq = new Map<number, Map<number, { name: string; level: number }>>(); // pedidos de entrada (só memória: somem ao reiniciar)
  const guildChatLog = new Map<number, { from: string; text: string; at: number }[]>();
  const tagOf = (charId: number) => { const g = chars.get(charId)?.row.guild_id; const t = g ? db.guild(g)?.tag : ''; return t ? { tag: t } : {}; };
  const guildBonus = (c: LiveChar) => (c.row.guild_id ? Math.min(GUILD_MAX, db.guildMembers(c.row.guild_id).length) * 0.01 : 0);
  function guildView(c: LiveChar): GuildView | null {
    const g = c.row.guild_id ? db.guild(c.row.guild_id) : undefined;
    if (!g) return null;
    const ms = db.guildMembers(g.id);
    const lead = g.leader_id === c.row.id;
    return { id: g.id, name: g.name, tag: g.tag, open: !!g.open, leader: lead, requests: lead ? [...(guildReq.get(g.id) ?? [])].map(([id, r]) => ({ id, ...r })) : [], bonus: Math.min(GUILD_MAX, ms.length) * 0.01,
      members: ms.map((m) => ({ id: m.id, name: m.name, classId: m.class_id, level: m.level, online: !!chars.get(m.id)?.sockets.size })) };
  }
  const guildRefresh = (gid: number) => { for (const m of db.guildMembers(gid)) { const x = chars.get(m.id); if (x) toChar(x, { type: 'character', character: view(x) }); } };
  function leaveGuild(c: LiveChar) {
    const gid = c.row.guild_id;
    if (!gid) return;
    db.setGuild(c.row.id, null); c.row.guild_id = null;
    const rest = db.guildMembers(gid), g = db.guild(gid);
    if (!rest.length) { db.deleteGuild(gid); guildReq.delete(gid); guildChatLog.delete(gid); }
    else if (g?.leader_id === c.row.id) db.setGuildLeader(gid, rest[0].id); // passa a liderança para o de maior nível
    guildRefresh(gid);
    toChar(c, { type: 'character', character: view(c) });
  }

  function presence(): PresenceView[] {
    return [...chars.values()].filter((c) => c.sockets.size).map((c) => ({
      id: c.row.id, name: c.row.name, classId: c.row.class_id, appearance: c.appearance,
      level: c.row.level, x: c.x, y: c.y, scene: c.hunt ? 'caca' : 'vila', ...petOf(c.row.id), ...mountOf(c.row.id), ...tagOf(c.row.id), ...tintOf(c.row.id), ...outfitOf(c.row.id), ...weaponOf(c.row.id), ...gearOf(c.row.id),
    }));
  }

  /** Manda a quem está na vila só o que mudou desde o último lote. Quem caça não recebe (não vê a vila). */
  function flushPresence() {
    const add: PresenceView[] = [];
    const moves: [number, number, number][] = [];
    const seen = new Set<number>();
    for (const p of presence()) {
      seen.add(p.id);
      const key = `${p.name}|${p.classId}|${p.appearance.skin}|${p.appearance.eyes}|${p.level}|${p.scene}|${p.pet ?? ''}|${p.mount ?? ''}|${p.tag ?? ''}|${p.tint ?? ''}|${p.outfit ? `${p.outfit.hue}${p.outfit.hat ?? ''}${p.outfit.style ?? ''}${p.outfit.cape ?? ''}` : ''}|${p.weapon ?? ''}|${p.gear?.join(',') ?? ''}`;
      const old = sentPresence.get(p.id);
      if (!old || old.key !== key) add.push(p);
      else if (old.x !== p.x || old.y !== p.y) moves.push([p.id, p.x, p.y]);
      sentPresence.set(p.id, { x: p.x, y: p.y, key });
    }
    const gone = [...sentPresence.keys()].filter((id) => !seen.has(id));
    for (const id of gone) sentPresence.delete(id);
    if (!add.length && !moves.length && !gone.length) return;
    const msg = JSON.stringify({ type: 'presence.delta', add, moves, gone } satisfies ServerMsg);
    for (const s of sessions.values()) if (s.char && !s.char.hunt && s.ws.readyState === 1) s.ws.send(msg);
  }

  /** Lista completa para quem acabou de chegar à vila (perdeu os lotes enquanto caçava ou criava o personagem). */
  const sendFullPresence = (c: LiveChar) => toChar(c, { type: 'presence', players: presence() });

  function load(row: CharacterRow): LiveChar {
    let c = chars.get(row.id);
    if (!c) {
      c = { row, appearance: JSON.parse(row.appearance), sockets: new Set(), x: 1504, y: 1152, hunt: null, pausedAt: null, rest: null, talents: JSON.parse(row.talents || '{}'), professions: JSON.parse(row.professions || '{}'), feats: { stats: {}, done: [], ...JSON.parse(row.feats || '{}') } };
      // regra de pontos mudou (ou talento sumiu): devolve tudo de graça para refazer
      if (spentPoints(c.talents) > talentPoints(row.level) || Object.keys(c.talents).some((id) => !NODE_BY_ID[id])) {
        c.talents = {}; row.skill = null;
        db.saveTalents(row.id, {}, null);
      }
      chars.set(row.id, c);
    }
    return c;
  }

  function attach(s: Session, c: LiveChar) {
    s.char = c;
    c.sockets.add(s.ws);
      }

  /** Este aparelho passa a abrir o porquinho `row` (lembrado pelo token do aparelho). */
  function enter(s: Session, row: CharacterRow) {
    if (s.char?.row.id === row.id) return;
    if (s.char) { s.char.sockets.delete(s.ws); s.char = null; }
    db.setSetting(`alias:${s.pid}`, String(row.id));
    const c = load(row);
    attach(s, c);
    sendFullPresence(c);
    send(s.ws, { type: 'character', character: view(c) });
    sendHuntOrRest(s);
  }

  /** Conta da Twitch/Kick confirmada (OAuth): abre o porquinho dela, ou liga a conta ao porquinho deste aparelho, ou espera a criação. */
  function useAccount(s: Session, platform: string, user: string) {
    const key = `chat:${platform}:${user}`;
    const where = platform === 'kick' ? 'Kick' : 'Twitch';
    const row = db.findById(Number(db.getSetting(key)));
    if (row?.banned) return fail(s.ws, 'Este porquinho foi banido pelo streamer.');
    if (row) { enter(s, row); return send(s.ws, { type: 'notice', text: `Bem-vindo, ${row.name}! Conectado pela ${where} (${user}).` }); }
    if (s.char) {
      db.setSetting(key, String(s.char.row.id));
      toChar(s.char, { type: 'character', character: view(s.char) });
      return send(s.ws, { type: 'notice', text: `${where} conectada! O que ${user} escrever no chat aparece em cima do seu porquinho.` });
    }
    s.account = { platform, user };
    send(s.ws, { type: 'login.account', platform, user });
  }

  function sendHuntOrRest(s: Session) {
    if (s.char?.hunt) send(s.ws, { type: 'hunt.state', hunt: huntView(s.char) });
    else if (s.char?.rest) send(s.ws, { type: 'hunt.state', hunt: null, restUntil: s.char.rest.at });
  }

  const auctions = (me: number): AuctionView[] => db.listAuctions().map((a) => ({ id: a.id, itemId: a.item_id, qty: a.qty, price: a.price, seller: a.seller, mine: a.seller_id === me, plus: a.plus }))
    .filter((a) => ITEMS[a.itemId]); // item removido do jogo: some da lista
  function persist(c: LiveChar) { db.saveCharacter({ id: c.row.id, level: c.row.level, xp: c.row.xp, gold: c.row.gold, kills: c.row.kills, season_kills: c.row.season_kills }); }

  function endHunt(c: LiveChar, reason?: string) {
    c.hunt = null;
    c.pausedAt = null;
    persist(c);
    toChar(c, { type: 'hunt.state', hunt: null, reason, restUntil: c.rest?.at });
    sendFullPresence(c);
      }

  function startHunt(c: LiveChar, regionId: string) {
    const stats = statsOf(c);
    c.rest = null;
    c.hunt = newHunt(regionId, c.row.class_id, stats, stats.maxHp, now(), skillOf(c), lanesOf(c), weaponSkillOf(c));
        toChar(c, { type: 'hunt.state', hunt: huntView(c) });
  }

  /** Aplica recompensas dos eventos ao personagem e envia tudo ao dono. */
  function deliver(c: LiveChar, events: HuntEvent[]) {
    if (!events.length || !c.hunt) return;
    let changed = false, profDirty = false, journeyDirty = false;
    for (const e of events) {
      if (raid && e.t === 'hit' && e.from === 'player') {
        raid.hp -= e.dmg;
        const d = raid.dmg.get(c.row.id) ?? { name: c.row.name, dmg: 0 };
        d.dmg += e.dmg; raid.dmg.set(c.row.id, d);
      }
      if (e.t !== 'kill') continue;
      const q = db.getQuest(c.row.id);
      if (q && QUEST_BY_ID[q.id]?.monster === e.defId && q.progress < QUEST_BY_ID[q.id].count) {
        db.setQuest(c.row.id, { id: q.id, progress: q.progress + 1 });
        if (q.progress + 1 === QUEST_BY_ID[q.id].count) toChar(c, { type: 'notice', text: `Contrato “${QUEST_BY_ID[q.id].title}” cumprido! Volte ao Quadro de Missões para receber.` });
      }
      if (MONSTERS[e.defId].boss) { announce('level', `${c.row.name} derrubou o ${MONSTERS[e.defId].name}!`); bump(c.row.id, 'bosses'); }
      const mates = partyIds(c.row.id).filter((id) => id !== c.row.id && chars.get(id)?.hunt?.regionId === c.hunt!.regionId).length;
      if (mates) { bump(c.row.id, 'party'); e.xp = Math.round(e.xp * (1 + PARTY_BONUS * mates)); e.gold = Math.round(e.gold * (1 + PARTY_BONUS * mates)); }
      const gb = guildBonus(c);
      if (gb) { e.xp = Math.round(e.xp * (1 + gb)); e.gold = Math.round(e.gold * (1 + gb)); }
      if (boostOn()) { e.xp *= 2; e.gold *= 2; } // muda o evento antes de enviar: o registro mostra o valor dobrado
      const jm = journeyMul(c);
      e.xp = Math.round(e.xp * jm.xp); e.gold = Math.round(e.gold * jm.gold);
      jRefresh(jr(c), now(), c.row.id, c.row.level);
      contractsDone(c, advance(jr(c), { kind: 'kill', defId: e.defId, gold: e.gold, boss: !!MONSTERS[e.defId].boss }));
      journeyDirty = true;
      changed = true;
      const r = c.row;
      r.kills++; r.season_kills++;
      const title = TITLES.find((t) => t.kills === r.kills);
      if (title) { announce('level', `${r.name} agora é ${title.name}!`); toChar(c, { type: 'notice', text: `Novo título da Guilda: ${title.name}!` }); }
      r.gold += e.gold;
      // coleta: quem aprendeu a profissão tira um material a mais e ganha prática
      for (const it of [...e.loot]) {
        const g = GATHER[it];
        if (!g || !(g in c.professions)) continue;
        const before = profLevel(c.professions[g]);
        if (Math.random() < gatherChance(before)) e.loot.push(it);
        c.professions[g] += GATHER_XP;
        const after = profLevel(c.professions[g]);
        if (after > before) toChar(c, { type: 'notice', text: `${PROFESSIONS[g].icon} ${PROFESSIONS[g].name} subiu para o nível ${after}!` });
        profDirty = true;
      }
      db.tx(() => { for (const it of e.loot) db.addItem(r.id, it); });
      for (const it of e.loot) {
        const rar = ITEMS[it].rarity;
        if (rar !== 'comum' && rar !== 'incomum') announce('loot', `${r.name} encontrou ${ITEMS[it].name} (${RARITY[rar].name})!`);
      }
      giveXp(c, e.xp);
    }
    const h = c.hunt;
    toChar(c, { type: 'hunt.events', events, hp: h.hp, serverNow: now(), skillReadyAt: h.skillReadyAt });
    if (changed) {
      bump(c.row.id, null); // abates e nível
      persist(c);
      if (profDirty) db.saveProfessions(c.row.id, c.professions);
      if (journeyDirty) db.saveFeats(c.row.id, c.feats);
      toChar(c, { type: 'character', character: view(c) });
    }
    if (h.ended === 'derrota') {
      announce('ko', `${c.row.name} foi nocauteado em ${REGION_BY_ID[h.regionId].name}.`);
      c.rest = { regionId: h.regionId, at: now() + REST_MS };
      endHunt(c, `Nocaute! Você descansa ${REST_MS / 1000} s na vila e volta sozinho à caçada. O progresso está salvo.`);
    }
  }

  function tick() {
    const t = now();
    const active = gate.isActive();
    const dt = t - lastTick;
    lastTick = t;
    if (active) liveMs += dt;
    if (raid && !active) raid.endsAt += dt; // live caiu: o tempo do chefe para junto
    if (!raid && active && liveMs >= nextRaidLive && [...chars.values()].some((c) => c.hunt)) { startRaid(); nextRaidLive = liveMs + raidEveryMs; }
    if (boostUntil && t >= boostUntil) {
      boostUntil = 0;
      announce('info', 'O evento de XP em dobro terminou.');
      broadcast({ type: 'gate', gate: gateView() });
    }
    for (const c of chars.values()) {
      if (c.rest && t >= c.rest.at && active) startHunt(c, c.rest.regionId);
      if (!c.hunt) continue;
      if (!active) {
        if (c.pausedAt === null) { c.pausedAt = t; toChar(c, { type: 'hunt.state', hunt: huntView(c) }); }
        continue;
      }
      if (c.pausedAt !== null) {
        shiftHunt(c.hunt, t - c.pausedAt);
        c.pausedAt = null;
        toChar(c, { type: 'hunt.state', hunt: huntView(c) });
      }
      deliver(c, stepHunt(c.hunt, t, rng));
    }
    if (raid) {
      if (raid.hp <= 0) finishRaid(true);
      else if (t >= raid.endsAt) finishRaid(false);
      else if (t - raidSentAt >= 2000) sendRaid();
    }
    if (t - lastPresenceAt >= PRESENCE_MS) { lastPresenceAt = t; flushPresence(); }
  }

  /** Bebe uma Poção de Lavagem na caçada; devolve o motivo se não deu. */
  function drinkPotion(c: LiveChar): string | null {
    const h = c.hunt;
    if (!h || c.pausedAt !== null) return 'Você não está caçando.';
    if (h.hp >= h.stats.maxHp) return 'Sua vida já está cheia.';
    // a mais fraca que já enche a vida que falta; senão a mais forte
    const missing = 1 - h.hp / h.stats.maxHp;
    const pots = db.listInventory(c.row.id).filter((i) => ITEMS[i.itemId]?.heal).sort((a, b) => ITEMS[a.itemId].heal! - ITEMS[b.itemId].heal!);
    const pot = pots.find((i) => ITEMS[i.itemId].heal! >= missing) ?? pots.at(-1);
    if (!pot || !db.consume(c.row.id, pot.id)) return 'Sem poções.';
    const ev: HuntEvent[] = [];
    heal(h, ITEMS[pot.itemId].heal!, 'potion', ev);
    deliver(c, ev);
    toChar(c, { type: 'character', character: view(c) });
    return null;
  }

  /** Mensagem do chat da live: liga a conta (!porco CODIGO), comandos (!cacar, !vila, !pocao) ou balão sobre o porquinho. */
  const cmdAt = new Map<string, number>();
  /** Comandos de consulta do chat: devolvem o texto do balão, ou null se não for um deles. */
  function infoCommand(c: LiveChar, cmd: string): string | null {
    const r = c.row, cls = CLASS_BY_ID[r.class_id];
    switch (cmd) {
      case '!status': case '!nivel': case '!nível': case '!personagem':
        return `Nv ${r.level} ${cls.name} · ${r.xp}/${xpToNext(r.level)} XP · 🪙 ${r.gold} · ${r.kills} abates${c.hunt ? ` · caçando em ${REGION_BY_ID[c.hunt.regionId].name}` : ''}`;
      case '!classe': return `${cls.name} (${cls.role}) · habilidade: ${skillOf(c).name}`;
      case '!inventario': case '!inventário': {
        const inv = db.listInventory(r.id), eq = equippedOf(r.id);
        return `Mochila: ${inv.filter((i) => !i.equipped).length} itens · arma: ${eq.arma ? ITEMS[eq.arma].name : 'mãos limpas'} · ${Object.keys(eq).length}/${SLOTS.length} espaços equipados`;
      }
      case '!missao': case '!missão': {
        const q = db.getQuest(r.id), d = q && QUEST_BY_ID[q.id];
        return d ? `Contrato: ${d.title} · ${q!.progress}/${d.count} ${MONSTERS[d.monster].name}` : 'Sem contrato. Pegue um no Quadro de Missões da vila.';
      }
      case '!ranking': {
        const pos = db.top(1000).findIndex((x) => x.id === r.id);
        return pos >= 0 ? `#${pos + 1} no Mural dos Heróis (nível ${r.level})` : `Fora do top 1000 (nível ${r.level})`;
      }
      case '!chefe': {
        const v = raidView(r.id);
        return v ? `👑 ${v.name}: ${Math.round((100 * v.hp) / v.maxHp)}% de vida · ${v.participants} lutando · meu dano ${v.myDmg}` : 'Nenhum chefe da live agora.';
      }
      case '!temporada': {
        const rank = r.season_kills ? db.seasonTop(1000).findIndex((x) => x.id === r.id) + 1 : 0;
        return `Temporada ${db.seasonNumber()}: ${r.season_kills} abates${rank ? ` · #${rank}` : ' · ainda sem posição'}`;
      }
      case '!guilda': {
        const g = guildView(c);
        return g ? `Guilda ${g.name} · ${g.members.length} membros · +${Math.round(g.bonus * 100)}% XP e ouro` : 'Sem guilda. Funde ou entre numa pelo botão 🏰 Guilda.';
      }
      case '!grupo': {
        const p = partyIds(r.id);
        return p.length ? `Grupo: ${p.map((id) => chars.get(id)?.row.name).join(', ')}` : 'Sem grupo. Convide amigos no botão 👥 Grupo.';
      }
      case '!minerar': case '!forjar': case '!profissoes': case '!profissões': {
        const ps = Object.entries(c.professions).map(([p, xp]) => `${PROFESSIONS[p as ProfId].name} ${profLevel(xp)}`);
        return ps.length ? `Profissões: ${ps.join(' · ')}` : 'Sem profissões. Aprenda 2 na Oficina de Profissões.';
      }
      case '!jornada': case '!contratos': {
        const j = jr(c); jRefresh(j, now(), c.row.id, c.row.level);
        return `📜 ${[...j.daily, ...j.weekly].map((k) => `${k.text}: ${Math.min(k.prog, k.goal)}/${k.goal}${k.claimed ? ' ✓' : ''}`).join(' · ')} · 🎟️ ${j.tokens} Fichas · ✨ ${j.rebirths} renascimentos`;
      }
      case '!pet': case '!mascote': {
        const id = equippedOf(r.id).mascote, it = id && ITEMS[id];
        if (!it) return 'Sem mascote. A Franguinha Caipira custa 250 na Lavagem & Cia.';
        const b = Object.entries(it.bonus ?? {}).map(([k, v]) => `+${v}${k === 'regen' ? ' vida/onda' : `% ${k === 'xp' ? 'XP' : k === 'gold' ? 'ouro' : 'crítico'}`}`);
        return `🐾 ${it.name} (${b.join(', ')}) ${['faz festa', 'dá uma voltinha', 'pede carinho', 'cochila no focinho'][Math.floor(rng() * 4)]}!`;
      }
      default: return null;
    }
  }

  /** !entrar: quem está só no chat entra sem abrir o jogo. Sem porquinho ligado, ganha um com o nome do usuário e classe sorteada. */
  function joinFromChat(platform: string, user: string, key: string) {
    let row = db.findById(Number(db.getSetting(key)));
    if (row?.banned) return;
    if (!row) {
      // shortcut: nome já usado ou fora da regra (3 a 16 letras, números ou _) não entra; o viewer cria pelo site.
      if (validateName(user) || db.nameTaken(user) || db.findByIdentity(platform, user)) return;
      db.createCharacter(platform, user, user, CLASSES[Math.floor(rng() * CLASSES.length)].id, { skin: Math.floor(rng() * 6), eyes: Math.floor(rng() * 3) });
      row = db.findByIdentity(platform, user)!;
      db.setSetting(key, String(row.id));
      announce('join', `${user} entrou pelo chat da ${platform === 'kick' ? 'Kick' : 'Twitch'}!`);
    }
    const c = load(row);
    if (!c.hunt && !c.rest && gate.isActive()) {
      const best = REGIONS.filter((r) => r.playable && r.minLevel <= c.row.level).at(-1);
      if (best) startHunt(c, best.id);
    }
    say(c.row.id, c.hunt ? `Partiu ${REGION_BY_ID[c.hunt.regionId].name}!` : 'Cheguei na vila!');
  }

  /** Sub, presente, bits e raid da Twitch viram ouro para o porquinho ligado e um aviso no mural/overlay. */
  function liveEvent(platform: string, user: string, ev: NonNullable<ChatMsg['event']>) {
    const gold = ev.kind === 'bits' ? Math.min(ev.amount * 10, 20_000) : ev.kind === 'raid' ? 0 : ev.kind === 'gift' ? 1000 : 2000;
    const text = ev.kind === 'bits' ? `${user} mandou ${ev.amount} bits!` : ev.kind === 'sub' ? `${user} virou sub!` : ev.kind === 'gift' ? `${user} presenteou um sub!` : `${user} chegou numa raid com ${ev.amount} pessoas!`;
    announce('live', `💜 ${text}`);
    const id = Number(db.getSetting(`chat:${platform}:${user}`));
    if (!id || !gold) return;
    const c = chars.get(id);
    if (!c) return db.addGoldOffline(id, gold);
    c.row.gold += gold; persist(c);
    toChar(c, { type: 'notice', text: `💜 Obrigado! +${gold} de ouro pelo apoio na live.` });
    toChar(c, { type: 'character', character: view(c) });
  }

  function chat({ platform, user, text, event }: ChatMsg) {
    if (event) return liveEvent(platform, user, event);
    const key = `chat:${platform}:${user}`;
    const link = /^!porco\s+([0-9a-f]{6})\b/i.exec(text.trim());
    const wait = link && loginCodes.get(link[1].toUpperCase());
    if (wait) {
      if (now() - wait.at > LOGIN_CODE_MS || wait.s.char || !sessions.has(wait.s.ws)) return;
      const linked = Number(db.getSetting(key));
      const row = linked ? db.findById(linked) : undefined;
      const where = platform === 'kick' ? 'Kick' : 'Twitch';
      if (!row) return send(wait.s.ws, { type: 'error', message: `${user} ainda não tem porquinho ligado na ${where}. Crie um aqui e digite no chat o !porco do cartão dele.` });
      if (row.banned) return fail(wait.s.ws, 'Este porquinho foi banido pelo streamer.');
      loginCodes.delete(link[1].toUpperCase());
      enter(wait.s, row);
      return send(wait.s.ws, { type: 'notice', text: `Bem-vindo de volta, ${row.name}! Entrou pela conta ${user} da ${where}.` });
    }
    if (link) {
      const c = [...chars.values()].find((x) => chatCode(x.row.id) === link[1].toUpperCase());
      if (!c) return;
      db.setSetting(key, String(c.row.id));
      codeTurn.set(c.row.id, (codeTurn.get(c.row.id) ?? 0) + 1);
      toChar(c, { type: 'character', character: view(c) });
      toChar(c, { type: 'notice', text: `Chat ligado! Tudo que ${user} escrever na ${platform === 'kick' ? 'Kick' : 'Twitch'} aparece em cima do seu porquinho.` });
      return;
    }
    if (/^!entrar\b/i.test(text.trim()) && !disabledCommands.includes('!entrar')) {
      if (now() - (cmdAt.get(`${key}:!entrar`) ?? 0) < CMD_COOLDOWN_MS) return;
      cmdAt.set(`${key}:!entrar`, now());
      return joinFromChat(platform, user, key);
    }
    const id = Number(db.getSetting(key));
    const c = chars.get(id);
    if (!c) return; // não ligado ou porquinho fora do jogo agora
    const cmd = text.trim().toLowerCase().split(/\s+/)[0];
    if (cmd.startsWith('!') && disabledCommands.includes(cmd)) return;
    const info = infoCommand(c, cmd);
    if (info !== null) {
      // respostas viram balão em cima do porquinho (o jogo só lê o chat, não escreve nele); 1 a cada 10 s por pessoa
      const k = `${key}:${cmd}`;
      if (now() - (cmdAt.get(k) ?? 0) < CMD_COOLDOWN_MS) return;
      cmdAt.set(k, now());
      return say(c.row.id, info.slice(0, 90));
    }
    if (cmd === '!cacar' || cmd === '!caçar') {
      if (c.hunt) return;
      if (!gate.isActive()) return toChar(c, { type: 'notice', text: 'O Poyarex está offline: as caçadas só acontecem durante a live.' });
      const best = REGIONS.filter((r) => r.playable && r.minLevel <= c.row.level).at(-1);
      if (best) startHunt(c, best.id);
      return;
    }
    if (cmd === '!duelo') {
      const alvo = text.trim().split(/\s+/)[1]?.replace(/^@/, '').toLowerCase();
      const t = alvo && [...chars.values()].find((x) => x.row.name.toLowerCase() === alvo);
      const k = `${key}:!duelo`;
      if (now() - (cmdAt.get(k) ?? 0) < CMD_COOLDOWN_MS) return;
      cmdAt.set(k, now());
      if (!t || t === c) return say(c.row.id, alvo ? `Não achei ${alvo} no jogo agora.` : 'Use !duelo nome-do-porquinho');
      if (now() - (duelAt.get(c.row.id) ?? 0) < DUEL_COOLDOWN_MS) return say(c.row.id, 'Ainda me recuperando do último duelo...');
      duelAsk.set(t.row.id, { from: c.row.id, at: now() });
      return say(c.row.id, `⚔️ Desafio ${t.row.name} para um duelo! Digite !aceitar`);
    }
    if (cmd === '!aceitar') {
      const ask = duelAsk.get(c.row.id), o = ask && chars.get(ask.from);
      duelAsk.delete(c.row.id);
      if (!ask || !o || now() - ask.at > DUEL_ASK_MS) return;
      duel(o, c);
      return;
    }
    if (cmd === '!vila') { c.rest = null; if (c.hunt) endHunt(c); return; }
    if (cmd === '!pocao' || cmd === '!poção') { const err = drinkPotion(c); if (err) toChar(c, { type: 'notice', text: err }); return; }
    if (text.startsWith('!')) return; // comandos de outros bots não viram balão
    say(c.row.id, text.slice(0, 90));
  }

  const fail = (ws: WebSocket, message: string) => send(ws, { type: 'error', message });

  function handle(s: Session, msg: ClientMsg) {
    const { ws } = s;
    if (msg.type === 'hello') {
      if (typeof msg.token !== 'string' || msg.token.length < 16 || msg.token.length > 128) return fail(ws, 'Identidade inválida.');
      if (s.pid) return;
      // shortcut: identidade local de desenvolvimento até o login Twitch/Kick (Fase 6) existir.
      s.platform = 'local';
      s.pid = createHash('sha256').update(msg.token).digest('hex');
      // aparelho que entrou pela conta da Twitch/Kick (login pelo chat) aponta para o porquinho de lá
      const alias = Number(db.getSetting(`alias:${s.pid}`));
      const row = db.findByIdentity(s.platform, s.pid) ?? (alias ? db.findById(alias) : undefined);
      if (row?.banned) return fail(ws, 'Este porquinho foi banido pelo streamer.');
      if (row) attach(s, load(row));
      send(ws, { type: 'welcome', character: s.char ? view(s.char) : null, gate: gateView(), players: presence(), devGate, login, channels });
      sendHuntOrRest(s);
      if (raid) send(ws, { type: 'raid', raid: raidView(s.char?.row.id) });
      return;
    }
    if (!s.pid) return fail(ws, 'Envie hello primeiro.');

    if (msg.type === 'login.ticket') {
      const t = typeof msg.ticket === 'string' ? tickets.get(msg.ticket) : undefined;
      if (!t || now() - t.at > LOGIN_CODE_MS) return fail(ws, 'Login expirou. Tente conectar de novo.');
      tickets.delete(msg.ticket);
      return useAccount(s, t.platform, t.user);
    }

    if (msg.type === 'login.code') {
      if (s.char) return;
      let code: string;
      do code = randomBytes(3).toString('hex').toUpperCase(); while (loginCodes.has(code));
      for (const [k, v] of loginCodes) if (v.s === s || now() - v.at > LOGIN_CODE_MS) loginCodes.delete(k);
      loginCodes.set(code, { s, at: now() });
      return send(ws, { type: 'login.code', code });
    }

    if (msg.type === 'create') {
      if (s.char) return fail(ws, 'Você já tem um personagem.');
      const err = validateName(msg.name);
      if (err) return fail(ws, err);
      if (!isClassId(msg.classId)) return fail(ws, 'Classe inválida.');
      const a = msg.appearance;
      const ok = (v: unknown, max: number) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
      if (!a || !ok(a.skin, 5) || !ok(a.eyes, 2)) return fail(ws, 'Aparência inválida.');
      const name = msg.name.trim();
      if (db.nameTaken(name)) return fail(ws, 'Esse nome já pertence a outro aventureiro.');
      db.createCharacter(s.platform!, s.pid, name, msg.classId, { skin: a.skin, eyes: a.eyes });
      const c = load(db.findByIdentity(s.platform!, s.pid)!);
      attach(s, c);
      if (s.account) db.setSetting(`chat:${s.account.platform}:${s.account.user}`, String(c.row.id));
      sendFullPresence(c);
      log(`[jogo] novo personagem: ${name} (${msg.classId})`);
      announce('join', `${name} chegou ao Chiqueiro!`);
      return send(ws, { type: 'character', character: view(c) });
    }

    const c = s.char;
    if (!c) return fail(ws, 'Crie seu personagem primeiro.');

    switch (msg.type) {
      case 'move': {
        if (typeof msg.x !== 'number' || !Number.isFinite(msg.x) || typeof msg.y !== 'number' || !Number.isFinite(msg.y)) return;
        c.x = Math.max(0, Math.min(VILLAGE_WIDTH, Math.round(msg.x)));
        c.y = Math.max(0, Math.min(VILLAGE_HEIGHT, Math.round(msg.y)));
                return;
      }
      case 'hunt.start': {
        if (c.hunt) return fail(ws, 'Você já está em uma caçada.');
        const region = REGION_BY_ID[msg.regionId];
        if (!region) return fail(ws, 'Região desconhecida.');
        if (!region.playable) return fail(ws, `${region.name} ainda está sendo construída.`);
        if (c.row.level < region.minLevel) return fail(ws, `Requer nível ${region.minLevel}.`);
        if (!gate.isActive()) return send(ws, { type: 'hunt.state', hunt: null, reason: 'O Poyarex está offline: as caçadas só acontecem durante a live.' });
        return startHunt(c, region.id);
      }
      case 'hunt.stop':
        c.rest = null;
        if (c.hunt) endHunt(c);
        else toChar(c, { type: 'hunt.state', hunt: null });
        return;
      case 'hunt.skill': {
        if (!c.hunt || c.pausedAt !== null) return;
        return deliver(c, castSkill(c.hunt, now(), rng));
      }
      case 'hunt.potion': {
        const err = drinkPotion(c);
        return err ? fail(ws, err) : undefined;
      }
      case 'equip':
      case 'unequip': {
        if (c.hunt) return fail(ws, 'Troque de equipamento na vila.');
        const inv = db.listInventory(c.row.id);
        if (msg.type === 'equip') {
          const it = inv.find((i) => i.id === msg.invId);
          const slot = it && slotOf(ITEMS[it.itemId]);
          if (!it || !slot) return fail(ws, 'Item não pode ser equipado.');
          const only = ITEMS[it.itemId].classes;
          if (only && !only.includes(c.row.class_id)) return fail(ws, `Só ${only.map((k) => CLASS_BY_ID[k].name).join(', ')} pode usar esse item.`);
          const armor = ITEMS[it.itemId].armor;
          if (!canWear(c.row.class_id, armor)) return fail(ws, `${CLASS_BY_ID[c.row.class_id].name} não veste armadura de ${ARMOR_NAME[armor!].toLowerCase()}.`);
          db.tx(() => {
            for (const o of inv) if (o.equipped && slotOf(ITEMS[o.itemId]) === slot) db.setEquipped(o.id, false);
            db.setEquipped(it.id, true);
          });
        } else {
          const it = inv.find((i) => i.equipped && slotOf(ITEMS[i.itemId]) === msg.slot);
          if (it) db.setEquipped(it.id, false);
        }
        return toChar(c, { type: 'character', character: view(c) });
      }
      case 'shop.buy':
      case 'shop.sell': {
        if (c.hunt) return fail(ws, 'Volte à vila para negociar com o Seu Toicinho.');
        const qty = msg.qty;
        if (!Number.isInteger(qty) || qty < 1 || qty > 99) return fail(ws, 'Quantidade inválida.');
        const r = c.row;
        if (msg.type === 'shop.buy') {
          const offer = SHOP.find((o) => o.itemId === msg.itemId);
          if (!offer) return fail(ws, 'A loja não vende isso.');
          const cost = offer.price * qty;
          if (r.gold < cost) return fail(ws, `Ouro insuficiente: custa ${cost}.`);
          db.tx(() => { r.gold -= cost; persist(c); db.addItem(r.id, offer.itemId, qty); });
        } else {
          const it = db.listInventory(r.id).find((i) => i.id === msg.invId);
          if (!it) return fail(ws, 'Item não encontrado.');
          if (it.equipped) return fail(ws, 'Desequipe o item antes de vender.');
          if (ITEMS[it.itemId]?.unique) return fail(ws, 'O Seu Toicinho não compra itens de temporada. Guarde, ou ofereça no Leilão.');
          if (it.qty < qty) return fail(ws, 'Você não tem tudo isso.');
          db.tx(() => {
            if (!db.consume(r.id, it.id, qty)) throw new Error('quantidade');
            r.gold += ITEMS[it.itemId].value * qty;
            persist(c);
          });
        }
        return toChar(c, { type: 'character', character: view(c) });
      }
      case 'forge': {
        if (c.hunt) return fail(ws, 'Volte à vila para usar a forja.');
        const rec = RECIPES.find((x) => x.itemId === msg.itemId);
        if (!rec) return fail(ws, 'A Ferreira Brasa não conhece essa receita.');
        const r = c.row;
        const it0 = ITEMS[rec.itemId], prof = profOf(it0), need = PROF_REQ[it0.rarity];
        if (!(prof in c.professions)) return fail(ws, `Aprenda ${PROFESSIONS[prof].name} na Oficina de Profissões (Ferreira Brasa) primeiro.`);
        if (profLevel(c.professions[prof]) < need) return fail(ws, `Precisa de ${PROFESSIONS[prof].name} nível ${need}.`);
        if (r.gold < rec.gold) return fail(ws, `Ouro insuficiente: custa ${rec.gold}.`);
        const inv = db.listInventory(r.id);
        const stack = (id: string) => inv.find((i) => i.itemId === id && !i.equipped);
        for (const [id, n] of Object.entries(rec.mats)) if ((stack(id)?.qty ?? 0) < n) return fail(ws, `Falta ${ITEMS[id].name} (${stack(id)?.qty ?? 0}/${n}).`);
        db.tx(() => {
          for (const [id, n] of Object.entries(rec.mats)) if (!db.consume(r.id, stack(id)!.id, n)) throw new Error('material');
          r.gold -= rec.gold;
          persist(c);
          db.addItem(r.id, rec.itemId);
        });
        const before = profLevel(c.professions[prof]);
        c.professions[prof] = (c.professions[prof] ?? 0) + PROF_XP[it0.rarity];
        db.saveProfessions(r.id, c.professions);
        bump(r.id, 'crafted');
        jRefresh(jr(c), now(), r.id, r.level); contractsDone(c, advance(jr(c), { kind: 'craft' })); db.saveFeats(r.id, c.feats);
        const after = profLevel(c.professions[prof]);
        if (after > before) send(ws, { type: 'notice', text: `${PROFESSIONS[prof].icon} ${PROFESSIONS[prof].name} subiu para o nível ${after}!` });
        const it = ITEMS[rec.itemId];
        if (it.rarity !== 'comum' && it.rarity !== 'incomum') announce('loot', `${r.name} forjou ${it.name} (${RARITY[it.rarity].name})!`);
        return toChar(c, { type: 'character', character: view(c) });
      }
      case 'prof.learn':
      case 'prof.drop': {
        const p = msg.prof as ProfId;
        if (!PROFESSIONS[p]) return fail(ws, 'Profissão desconhecida.');
        if (msg.type === 'prof.learn') {
          if (p in c.professions) return fail(ws, `Você já sabe ${PROFESSIONS[p].name}.`);
          if (Object.keys(c.professions).length >= PROF_LIMIT) return fail(ws, `Só dá para ter ${PROF_LIMIT} profissões. Abandone uma primeiro.`);
          c.professions[p] = 0;
        } else {
          if (!(p in c.professions)) return fail(ws, `Você não sabe ${PROFESSIONS[p].name}.`);
          delete c.professions[p];
        }
        db.saveProfessions(c.row.id, c.professions);
        send(ws, { type: 'notice', text: msg.type === 'prof.learn' ? `${PROFESSIONS[p].icon} Você aprendeu ${PROFESSIONS[p].name}!` : `Você abandonou ${PROFESSIONS[p].name}. A prática se perdeu.` });
        return toChar(c, { type: 'character', character: view(c) });
      }
      case 'party.invite': {
        const t = chars.get(msg.id);
        if (!t || !t.sockets.size) return fail(ws, 'Esse porquinho não está online.');
        if (t === c) return fail(ws, 'Convide outra pessoa.');
        let p = partyOf.get(c.row.id);
        if (p && partyOf.get(t.row.id) === p) return fail(ws, `${t.row.name} já está no seu grupo.`);
        if (p && parties.get(p)!.size >= PARTY_MAX) return fail(ws, `Grupo cheio (${PARTY_MAX}).`);
        if (!p) { p = ++partySeq; parties.set(p, new Set([c.row.id])); partyOf.set(c.row.id, p); refresh([c.row.id]); }
        invites.set(t.row.id, p);
        toChar(t, { type: 'party.invited', from: c.row.name });
        return send(ws, { type: 'notice', text: `Convite enviado para ${t.row.name}.` });
      }
      case 'party.accept': {
        const p = invites.get(c.row.id);
        invites.delete(c.row.id);
        const set = p ? parties.get(p) : undefined;
        if (!p || !set) return fail(ws, 'O convite expirou.');
        if (set.size >= PARTY_MAX) return fail(ws, `Grupo cheio (${PARTY_MAX}).`);
        leaveParty(c.row.id);
        set.add(c.row.id); partyOf.set(c.row.id, p);
        for (const id of set) { const m = chars.get(id); if (m && m !== c) toChar(m, { type: 'notice', text: `${c.row.name} entrou no grupo!` }); }
        return refresh([...set]);
      }
      case 'party.leave':
        return leaveParty(c.row.id);
      case 'guild.list': {
        send(ws, { type: 'guilds', list: db.guilds().map((g) => ({ id: g.id, name: g.name, tag: g.tag, open: !!g.open, members: g.members, max: GUILD_MAX })) });
        if (c.row.guild_id) send(ws, { type: 'guild.history', list: guildChatLog.get(c.row.guild_id) ?? [] });
        return;
      }
      case 'guild.create': {
        if (c.row.guild_id) return fail(ws, 'Você já está numa guilda. Saia dela primeiro.');
        const err = validateName(msg.name);
        if (err) return fail(ws, err.replace('O nome', 'O nome da guilda'));
        const tag = typeof msg.tag === 'string' ? msg.tag.trim().toUpperCase() : '';
        if (!/^[A-Z0-9]{2,4}$/.test(tag)) return fail(ws, 'A sigla precisa ter de 2 a 4 letras ou números (ex.: PORC).');
        const name = msg.name.trim();
        if (db.guildTaken(name)) return fail(ws, 'Já existe uma guilda com esse nome.');
        if (c.row.gold < GUILD_COST) return fail(ws, `Fundar uma guilda custa ${GUILD_COST} de ouro.`);
        c.row.gold -= GUILD_COST; persist(c);
        c.row.guild_id = db.createGuild(name, tag, c.row.id);
        announce('join', `${c.row.name} fundou a guilda [${tag}] ${name}!`);
        return toChar(c, { type: 'character', character: view(c) });
      }
      case 'guild.join': {
        if (c.row.guild_id) return fail(ws, 'Você já está numa guilda.');
        const g = db.guild(msg.id);
        if (!g) return fail(ws, 'Essa guilda não existe mais.');
        if (db.guildMembers(g.id).length >= GUILD_MAX) return fail(ws, `Guilda cheia (${GUILD_MAX}).`);
        if (!g.open) {
          const r = guildReq.get(g.id) ?? new Map();
          r.set(c.row.id, { name: c.row.name, level: c.row.level }); guildReq.set(g.id, r);
          const lead = chars.get(g.leader_id);
          if (lead) { toChar(lead, { type: 'notice', text: `📩 ${c.row.name} quer entrar na guilda ${g.name}.` }); toChar(lead, { type: 'character', character: view(lead) }); }
          return send(ws, { type: 'notice', text: `Pedido enviado. O líder de ${g.name} precisa aceitar.` });
        }
        db.setGuild(c.row.id, g.id); c.row.guild_id = g.id;
        guildRefresh(g.id);
        return send(ws, { type: 'notice', text: `Você entrou na guilda ${g.name}!` });
      }
      case 'guild.set': case 'guild.kick': case 'guild.accept': case 'guild.reject': {
        const g = c.row.guild_id ? db.guild(c.row.guild_id) : undefined;
        if (!g || g.leader_id !== c.row.id) return fail(ws, 'Só o líder da guilda pode fazer isso.');
        if (msg.type === 'guild.set') { db.setGuildOpen(g.id, !!msg.open); return guildRefresh(g.id); }
        const reqs = guildReq.get(g.id);
        if (msg.type === 'guild.reject') { reqs?.delete(msg.id); return toChar(c, { type: 'character', character: view(c) }); }
        if (msg.type === 'guild.accept') {
          const who = db.findById(msg.id);
          if (!reqs?.has(msg.id) || !who) return fail(ws, 'Esse pedido não existe mais.');
          reqs.delete(msg.id);
          if (who.guild_id) return toChar(c, { type: 'character', character: view(c) });
          if (db.guildMembers(g.id).length >= GUILD_MAX) return fail(ws, `Guilda cheia (${GUILD_MAX}).`);
          db.setGuild(who.id, g.id); const lc = chars.get(who.id); if (lc) lc.row.guild_id = g.id; else who.guild_id = g.id;
          if (lc) toChar(lc, { type: 'notice', text: `Você entrou na guilda ${g.name}!` });
          return guildRefresh(g.id);
        }
        // expulsar: sai na hora e deixa de receber o bônus
        const t = db.findById(msg.id);
        if (!t || t.guild_id !== g.id || t.id === c.row.id) return fail(ws, 'Não dá para expulsar esse membro.');
        db.setGuild(t.id, null);
        const tc = chars.get(t.id);
        if (tc) { tc.row.guild_id = null; toChar(tc, { type: 'notice', text: `Você foi expulso da guilda ${g.name}.` }); toChar(tc, { type: 'character', character: view(tc) }); }
        return guildRefresh(g.id);
      }
      case 'guild.chat': {
        const gid = c.row.guild_id;
        const text = typeof msg.text === 'string' ? msg.text.trim().slice(0, 120) : '';
        if (!gid || !text) return;
        const m = { from: c.row.name, text, at: now() };
        const log = guildChatLog.get(gid) ?? []; log.push(m); if (log.length > 30) log.shift(); guildChatLog.set(gid, log);
        for (const mem of db.guildMembers(gid)) { const x = chars.get(mem.id); if (x) toChar(x, { type: 'guild.msg', ...m }); }
        return;
      }
      case 'guild.leave':
        return leaveGuild(c);
      case 'raid.history':
        return send(ws, { type: 'raid.history', list: db.raidHistory(10) });
      case 'upgrade': {
        if (c.hunt) return fail(ws, 'Aprimore na vila, com a Ferreira Brasa.');
        const it = db.listInventory(c.row.id).find((i) => i.id === msg.invId);
        if (!it || !slotOf(ITEMS[it.itemId])) return fail(ws, 'Só equipamentos podem ser aprimorados.');
        if (it.plus >= UPGRADE_MAX) return fail(ws, `Já está no máximo (+${UPGRADE_MAX}).`);
        const d = ITEMS[it.itemId], cost = upgradeCost(d, it.plus);
        if (c.row.gold < cost) return fail(ws, `Ouro insuficiente: custa ${cost}.`);
        c.row.gold -= cost; // o ouro sai da economia, dando certo ou não
        const ok = rng() < UPGRADE_CHANCE[it.plus];
        db.tx(() => { persist(c); if (ok) db.setPlus(it.id, it.plus + 1); });
        send(ws, { type: 'notice', text: ok ? `🔨 ${d.name} agora é +${it.plus + 1}!` : `💥 O aprimoramento falhou. ${d.name} continua +${it.plus} (o ouro foi embora).` });
        if (ok && it.plus + 1 >= 4) announce('loot', `${c.row.name} aprimorou ${d.name} para +${it.plus + 1}!`);
        return toChar(c, { type: 'character', character: view(c) });
      }
      case 'auction.list':
        return send(ws, { type: 'auctions', list: auctions(c.row.id) });
      case 'auction.sell': {
        const { invId, qty, price } = msg;
        if (!Number.isSafeInteger(qty) || !Number.isSafeInteger(price) || qty < 1 || price < 1 || price > AUCTION_MAX_PRICE) return fail(ws, 'Quantidade ou preço inválido.');
        if (db.countAuctions(c.row.id) >= AUCTION_MAX_LISTINGS) return fail(ws, `No máximo ${AUCTION_MAX_LISTINGS} anúncios por porquinho.`);
        const it = db.listInventory(c.row.id).find((i) => i.id === invId);
        if (!it) return fail(ws, 'Item não encontrado.');
        if (it.equipped) return fail(ws, 'Desequipe o item antes de anunciar.');
        if (it.qty < qty) return fail(ws, `Você só tem ${it.qty}.`);
        db.tx(() => { if (!db.consume(c.row.id, it.id, qty)) throw new Error('item'); db.addAuction(c.row.id, it.itemId, qty, price, it.plus); });
        send(ws, { type: 'notice', text: `⚖️ ${ITEMS[it.itemId].name}${qty > 1 ? ` ×${qty}` : ''} anunciado por ${price} de ouro.` });
        toChar(c, { type: 'character', character: view(c) });
        return send(ws, { type: 'auctions', list: auctions(c.row.id) });
      }
      case 'auction.buy':
      case 'auction.cancel': {
        if (!Number.isSafeInteger(msg.id)) return fail(ws, 'Anúncio inválido.');
        const a = db.getAuction(msg.id);
        if (!a) { send(ws, { type: 'auctions', list: auctions(c.row.id) }); return fail(ws, 'Esse anúncio já saiu do Leilão.'); }
        const r = c.row;
        if (msg.type === 'auction.cancel') {
          if (a.seller_id !== r.id) return fail(ws, 'Esse anúncio não é seu.');
          db.tx(() => { db.delAuction(a.id); db.addItem(r.id, a.item_id, a.qty, a.plus); });
        } else {
          if (a.seller_id === r.id) return fail(ws, 'Esse anúncio é seu: cancele em vez de comprar.');
          if (r.gold < a.price) return fail(ws, `Ouro insuficiente: custa ${a.price}.`);
          const net = a.price - auctionFee(a.price), seller = chars.get(a.seller_id);
          db.tx(() => {
            db.delAuction(a.id);
            r.gold -= a.price;
            persist(c);
            db.addItem(r.id, a.item_id, a.qty, a.plus);
            if (seller) { seller.row.gold += net; persist(seller); } else db.addGoldOffline(a.seller_id, net);
          });
          bump(a.seller_id, 'sold');
          const name = `${ITEMS[a.item_id].name}${a.qty > 1 ? ` ×${a.qty}` : ''}`;
          send(ws, { type: 'notice', text: `⚖️ Você comprou ${name} por ${a.price} de ouro.` });
          if (seller) {
            toChar(seller, { type: 'notice', text: `⚖️ ${r.name} comprou seu ${name}: +${net} de ouro (taxa do Leilão: ${auctionFee(a.price)}).` });
            toChar(seller, { type: 'character', character: view(seller) });
          }
        }
        toChar(c, { type: 'character', character: view(c) });
        return send(ws, { type: 'auctions', list: auctions(r.id) });
      }
      case 'quest.take': {
        const def = QUEST_BY_ID[msg.questId];
        if (!def) return fail(ws, 'Contrato desconhecido.');
        if (c.row.level < def.minLevel) return fail(ws, `Requer nível ${def.minLevel}.`);
        if (db.getQuest(c.row.id)) return fail(ws, 'Termine ou abandone o contrato atual primeiro.');
        db.setQuest(c.row.id, { id: def.id, progress: 0 });
        return toChar(c, { type: 'character', character: view(c) });
      }
      case 'quest.drop':
        db.setQuest(c.row.id, null);
        return toChar(c, { type: 'character', character: view(c) });
      case 'quest.claim': {
        if (c.hunt) return fail(ws, 'Volte à vila para receber a recompensa.');
        const q = db.getQuest(c.row.id);
        const def = q && QUEST_BY_ID[q.id];
        if (!q || !def) return fail(ws, 'Nenhum contrato ativo.');
        if (q.progress < def.count) return fail(ws, `Ainda faltam ${def.count - q.progress}.`);
        const r = c.row;
        const res = addXp(r.level, r.xp, def.xp);
        db.tx(() => {
          r.xp = res.xp; r.level = res.level; r.gold += def.gold;
          persist(c);
          for (const [id, n] of Object.entries(def.items ?? {})) db.addItem(r.id, id, n);
          db.setQuest(r.id, null);
        });
        if (res.levelsGained) { toChar(c, { type: 'levelup', level: r.level }); announce('level', `${r.name} chegou ao nível ${r.level}!`); }
        return toChar(c, { type: 'character', character: view(c) });
      }
      case 'talent.learn': {
        const err = canLearn(c.row.class_id, c.row.level, c.talents, String(msg.nodeId));
        if (err) return fail(ws, err);
        c.talents[msg.nodeId] = (c.talents[msg.nodeId] ?? 0) + 1;
        // primeira habilidade de ramo aprendida já vira a ativa (dá para trocar no painel)
        if (NODE_BY_ID[msg.nodeId].skill && c.talents[msg.nodeId] === 1 && !c.row.skill) c.row.skill = msg.nodeId;
        return talentsChanged(c);
      }
      case 'talent.reset': {
        if (!spentPoints(c.talents)) return;
        const cost = respecCost(c.row.level);
        if (c.row.gold < cost) return fail(ws, `Refazer os talentos custa ${cost} de ouro.`);
        c.row.gold -= cost;
        c.talents = {};
        c.row.skill = null;
        persist(c);
        return talentsChanged(c);
      }
      case 'journey.claim': {
        const j = jr(c); jRefresh(j, now(), c.row.id, c.row.level);
        const k = [...j.daily, ...j.weekly].find((x) => x.id === msg.id);
        if (!k) return fail(ws, 'Esse contrato não existe mais (o dia virou?).');
        if (k.claimed) return fail(ws, 'Você já recebeu esse contrato.');
        if (k.prog < k.goal) return fail(ws, `Ainda falta: ${k.prog}/${k.goal}.`);
        k.claimed = true; c.row.gold += k.reward.gold; j.tokens += k.reward.tokens;
        giveXp(c, k.reward.xp); persist(c); db.saveFeats(c.row.id, c.feats);
        send(ws, { type: 'notice', text: `📜 +${k.reward.gold} ouro, +${k.reward.xp} XP e +${k.reward.tokens} Fichas do Chiqueiro!` });
        return toChar(c, { type: 'character', character: view(c) });
      }
      case 'journey.rebirth': {
        const j = jr(c), r = c.row;
        if (c.hunt) return fail(ws, 'Volte à vila para renascer.');
        if (r.level < REBIRTH_LEVEL) return fail(ws, `Renascer exige nível ${REBIRTH_LEVEL}.`);
        if (j.rebirths >= REBIRTH_MAX) return fail(ws, 'Você já renasceu o máximo de vezes.');
        j.rebirths++; j.tokens += REBIRTH_TOKENS;
        r.level = 1; r.xp = 0; c.talents = {}; r.skill = null;
        db.saveTalents(r.id, {}, null); persist(c); db.saveFeats(r.id, c.feats);
        announce('level', `✨ ${r.name} RENASCEU pela ${j.rebirths}ª vez! Agora é mais forte para sempre.`);
        send(ws, { type: 'notice', text: `✨ Renascimento ${j.rebirths}! Bônus permanente aplicado e +${REBIRTH_TOKENS} Fichas.` });
        return toChar(c, { type: 'character', character: view(c) });
      }
      case 'journey.buy': {
        const j = jr(c), o = TOKEN_SHOP.find((x) => x.id === msg.offer), r = c.row;
        if (!o) return fail(ws, 'Oferta desconhecida.');
        if (j.tokens < o.cost) return fail(ws, `Faltam Fichas: custa ${o.cost}, você tem ${j.tokens}.`);
        let got = '';
        if (o.id === 'elixir') { j.elixirUntil = Math.max(j.elixirUntil, now()) + ELIXIR_MS; got = 'Elixir do Saber ativo (+50% XP)'; }
        else if (o.id === 'pocoes') { db.tx(() => { for (let i = 0; i < 5; i++) db.addItem(r.id, 'pocao_fermentada'); }); got = '5 Poções Fermentadas'; }
        else {
          const pool = chestPool(o.id === 'bau_epico' ? 'epico' : 'raro', r.class_id);
          if (!pool.length) return fail(ws, 'O baú está vazio para sua classe.');
          const it = pool[Math.floor(rng() * pool.length)];
          db.addItem(r.id, it.id); got = it.name;
          if (o.id === 'bau_epico') announce('loot', `${r.name} abriu um Baú Real e tirou ${it.name}!`);
        }
        j.tokens -= o.cost; db.saveFeats(r.id, c.feats);
        send(ws, { type: 'notice', text: `${o.icon} ${got}!` });
        return toChar(c, { type: 'character', character: view(c) });
      }
      case 'skill.select': {
        const id = msg.nodeId === null ? null : String(msg.nodeId);
        if (id !== null && !(NODE_BY_ID[id]?.skill && NODE_BY_ID[id].cls === c.row.class_id && (c.talents[id] ?? 0) > 0)) return fail(ws, 'Aprenda essa habilidade primeiro.');
        c.row.skill = id;
        return talentsChanged(c);
      }
      default:
        return fail(ws, 'Comando desconhecido.');
    }
  }

  return {
    tick,
    /** Estado público (sem identidades) para o overlay do OBS. */
    overlay(since = 0, chatSince = 0, duelSince = 0) {
      return {
        // todo porquinho na memória (inclui quem entrou só pelo chat com !entrar), para o palco da overlay
        avatars: [...chars.values()].map((c) => ({ id: c.row.id, name: c.row.name, classId: c.row.class_id, skin: c.appearance.skin, level: c.row.level, hunting: !!c.hunt, ...petOf(c.row.id), ...mountOf(c.row.id), ...tagOf(c.row.id), ...tintOf(c.row.id), ...outfitOf(c.row.id), ...gearOf(c.row.id), ...weaponOf(c.row.id), ...elemOf(c.row.id) })),
        chat: chatLog.filter((m) => m.seq > chatSince).map(({ seq, who, text }) => ({ seq, id: who, text })),
        chatLast: chatSeq,
        duels: duelLog.filter((d) => d.seq > duelSince),
        duelLast: duelSeq,
        raidIds: raid ? [...raid.dmg.keys()] : [],
        gate: gateView(),
        online: presence().map(({ name, classId, level, scene, appearance }) => ({ name, classId, level, scene, skin: appearance.skin })),
        feed: feed.filter((f) => f.id > since),
        season: { number: db.seasonNumber(), top: db.seasonTop(5).map((r) => ({ name: r.name, kills: r.season_kills })) },
        top: db.top(10).map((r) => ({ name: r.name, classId: r.class_id, level: r.level, kills: r.kills })),
        total: db.countCharacters(),
        raid: raidView(),
        last: feedSeq,
      };
    },
    announce,
    chat,
    /** Bilhete de uso único para a aba que voltou do OAuth. */
    ticket(platform: string, user: string) {
      for (const [k, v] of tickets) if (now() - v.at > LOGIN_CODE_MS) tickets.delete(k);
      const id = randomBytes(18).toString('base64url');
      tickets.set(id, { platform, user, at: now() });
      return id;
    },
    broadcastNotice(text: string) { broadcast({ type: 'notice', text }); },
    /** Painel do streamer: chama o Chefe da Live agora. */
    startRaid,
    raidView: () => raidView(),
    /** Liga (minutos > 0) ou desliga (0) o evento de XP e ouro em dobro. */
    setBoost(minutes: number) {
      boostUntil = minutes > 0 ? now() + minutes * 60_000 : 0;
      const text = minutes > 0 ? `⚡ Evento do Palco: XP e ouro em DOBRO por ${minutes} minutos!` : 'O evento de XP em dobro terminou.';
      announce('info', text);
      broadcast({ type: 'notice', text });
      broadcast({ type: 'gate', gate: gateView() });
    },
    connect(ws: WebSocket) {
      const s: Session = { ws, platform: null, pid: null, char: null, recent: [] };
      sessions.set(ws, s);
      ws.on('message', (data) => {
        const t = now();
        s.recent = s.recent.filter((x) => t - x < RATE_WINDOW_MS);
        if (s.recent.push(t) > RATE_MAX) return; // flood: descarta em silêncio
        let msg: ClientMsg;
        try { msg = JSON.parse(String(data)); } catch { return fail(ws, 'Mensagem malformada.'); }
        if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return fail(ws, 'Mensagem malformada.');
        try { handle(s, msg); } catch (e) { log('[jogo] erro ao tratar mensagem', e); fail(ws, 'Erro interno.'); }
      });
      ws.on('close', () => {
        sessions.delete(ws);
        const c = s.char;
        if (!c) return;
        c.sockets.delete(ws);
                // A caçada continua com a aba fechada (idle); o personagem só sai da memória quando não caça.
        if (!c.sockets.size && !c.hunt && !c.rest) { leaveParty(c.row.id); invites.delete(c.row.id); persist(c); chars.delete(c.row.id); }
      });
    },
    onGateChange() {
      broadcast({ type: 'gate', gate: gateView() });
      announce('live', gate.isActive() ? 'A live começou: o mundo acordou!' : 'A live acabou: o mundo dorme até a próxima.');
    },
    saveAll() { for (const c of chars.values()) persist(c); },
    /** Painel do streamer: fecha a temporada, premia o top 10 e zera os abates da temporada. */
    endSeason() {
      for (const c of chars.values()) persist(c);
      const n = db.seasonNumber(), top = db.endSeason();
      for (const c of chars.values()) c.row.season_kills = 0; // antes dos prêmios: persist() regravaria o valor antigo
      top.forEach((t, i) => {
        const { gold, items } = seasonPrize(n, i + 1), c = chars.get(t.id);
        for (const it of items) db.addItem(t.id, it);
        const names = items.map((x) => ITEMS[x].name).join(' e ');
        if (c) { c.row.gold += gold; persist(c); toChar(c, { type: 'notice', text: `🏅 Temporada ${n}: você ficou em #${i + 1}! +${gold} de ouro${names ? `, ${names}` : ''}.` }); } else db.addGoldOffline(t.id, gold);
      });
      for (const c of chars.values()) toChar(c, { type: 'character', character: view(c) });
      const text = top.length ? `🏅 Fim da Temporada ${n}! 1º ${top[0].name} (${top[0].season_kills} abates)${top[1] ? `, 2º ${top[1].name}` : ''}${top[2] ? `, 3º ${top[2].name}` : ''}. Temporada ${n + 1} começou!` : `Temporada ${n} encerrada sem vencedores. Temporada ${n + 1} começou!`;
      announce('level', text); broadcast({ type: 'notice', text });
      return top;
    },
    /** Painel do streamer: procura porquinhos pelo nome. */
    findPlayers(part: string) {
      return db.searchByName(part).map((r) => {
        const c = chars.get(r.id);
        return { id: r.id, name: r.name, className: CLASS_BY_ID[r.class_id]?.name ?? r.class_id, level: c?.row.level ?? r.level, gold: c?.row.gold ?? r.gold, kills: c?.row.kills ?? r.kills,
          banned: !!r.banned, online: !!c?.sockets.size, hunting: c?.hunt ? REGION_BY_ID[c.hunt.regionId].name : null, accounts: db.accountsOf(r.id), createdAt: r.created_at };
      });
    },
    /** Painel do streamer: dá ouro e/ou um item. Retorna o nome do porquinho ou null. */
    reward(id: number, gold: number, itemId: string | null) {
      const row = db.findById(id);
      if (!row) return null;
      const c = chars.get(id);
      if (c) { c.row.gold += gold; persist(c); } else if (gold) db.addGoldOffline(id, gold);
      if (itemId) db.addItem(id, itemId);
      if (c) {
        toChar(c, { type: 'notice', text: `🎁 Presente do streamer: ${[gold ? `+${gold} de ouro` : '', itemId ? ITEMS[itemId].name : ''].filter(Boolean).join(' e ')}!` });
        toChar(c, { type: 'character', character: view(c) });
      }
      return row.name;
    },
    /** Painel do streamer: banir tira o porquinho do jogo na hora e impede a volta. */
    ban(id: number, on: boolean) {
      const row = db.findById(id);
      if (!row) return null;
      db.setBanned(id, on);
      const c = chars.get(id);
      if (on && c) {
        c.hunt = null; persist(c); leaveParty(id); invites.delete(id); chars.delete(id);
        for (const s of sessions.values()) if (s.char === c) { s.char = null; fail(s.ws, 'Este porquinho foi banido pelo streamer.'); s.ws.close(); }
      }
      return row.name;
    },
  };
}
