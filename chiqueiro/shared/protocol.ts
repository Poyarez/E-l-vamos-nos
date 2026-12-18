import type { Stats } from './rules.ts';
// Mensagens trocadas via WebSocket. O servidor valida tudo que chega; estes tipos só documentam o formato.
import type { ClassId, Skill } from './classes.ts';
import type { EliteId, HuntEvent } from './hunt.ts';
import type { Slot } from './items.ts';

export interface Appearance { skin: number; eyes: number }

export interface GuildListed { id: number; name: string; tag: string; open: boolean; members: number; max: number }
export interface GuildView { id: number; name: string; tag: string; open: boolean; leader: boolean; bonus: number; /** pedidos de entrada (só o líder vê) */ requests: { id: number; name: string; level: number }[]; members: { id: number; name: string; classId: ClassId; level: number; online: boolean }[] }
export interface InventoryItem { id: number; itemId: string; qty: number; equipped: boolean; /** aprimoramento +0 a +5 */ plus: number }

export interface CharacterView {
  id: number;
  name: string;
  classId: ClassId;
  appearance: Appearance;
  platform: string;
  level: number;
  xp: number;
  xpToNext: number;
  gold: number;
  kills: number;
  stats: Stats;
  /** pontos por talento, pontos livres, habilidade de ramo escolhida (null = a da classe) e a habilidade ativa já calculada */
  talents: Record<string, number>;
  /** XP em cada profissão */
  professions: Record<string, number>;
  talentPoints: number;
  skill: string | null;
  activeSkill: Skill;
  equipped: Partial<Record<Slot, string>>;
  inventory: InventoryItem[];
  quest: { id: string; progress: number } | null;
  /** digitado no chat da live como !porco CODIGO para ligar a conta do chat */
  chatCode: string;
  /** contas do chat ligadas, ex.: "twitch/fulano" */
  accounts: string[];
  /** temporada atual: número, seus abates e posição (null = ainda sem abates) */
  season: { number: number; kills: number; rank: number | null };
  /** guilda (comunidade) a que você pertence, com os membros e o bônus de XP/ouro */
  guild: GuildView | null;
  /** grupo atual (inclui você) */
  party: PartyMember[] | null;
  /** contadores das conquistas (abates e nível inclusos) e ids das feitas */
  feats: { stats: Record<string, number>; done: string[] };
  /** contratos do dia e da semana, bestiário, renascimentos, fichas e quando vira o dia/semana */
  journey: import('./journey.ts').Journey & { nextDay: number; nextWeek: number; bonus: { xp: number; gold: number; power: number; beast: number } };
}

export interface PlatformStatus { platform: 'twitch' | 'kick' | 'manual' | 'dev'; status: 'online' | 'offline' | 'unknown'; checkedAt: number | null; error?: string }
export interface GateView { active: boolean; platforms: PlatformStatus[]; /** fim do evento de XP em dobro */ boostUntil?: number | null }

export interface PresenceView { id: number; name: string; classId: ClassId; appearance: Appearance; level: number; x: number; y: number; scene: 'vila' | 'caca'; /** textura do mascote */ pet?: string; /** textura da montaria */ mount?: string; /** sigla da guilda */ tag?: string; /** cor do cosmético */ tint?: number; /** camadas de armadura (cf/gear) */ gear?: string[]; /** id da arma equipada */ weapon?: string; /** traje cosmético */ outfit?: { hue: number; hat?: string; style?: string; cape?: string } }

export interface HuntView {
  regionId: string;
  hp: number;
  maxHp: number;
  wave: number;
  monsters: { uid: number; defId: string; hp: number; maxHp: number; elite?: EliteId }[];
  skillReadyAt: number;
  serverNow: number;
  paused: boolean;
}

export type ClientMsg =
  | { type: 'hello'; token: string }
  | { type: 'login.code' }
  | { type: 'login.ticket'; ticket: string }
  | { type: 'create'; name: string; classId: ClassId; appearance: Appearance }
  | { type: 'move'; x: number; y: number }
  | { type: 'hunt.start'; regionId: string }
  | { type: 'hunt.stop' }
  | { type: 'hunt.skill' }
  | { type: 'hunt.potion' }
  | { type: 'equip'; invId: number }
  | { type: 'unequip'; slot: Slot }
  | { type: 'shop.buy'; itemId: string; qty: number }
  | { type: 'shop.sell'; invId: number; qty: number }
  | { type: 'forge'; itemId: string }
  | { type: 'prof.learn'; prof: string }
  | { type: 'prof.drop'; prof: string }
  | { type: 'party.invite'; id: number }
  | { type: 'party.accept' }
  | { type: 'party.leave' }
  | { type: 'guild.list' }
  | { type: 'guild.create'; name: string; tag: string }
  | { type: 'guild.set'; open: boolean }
  | { type: 'guild.kick'; id: number }
  | { type: 'guild.accept'; id: number }
  | { type: 'guild.reject'; id: number }
  | { type: 'guild.chat'; text: string }
  | { type: 'guild.join'; id: number }
  | { type: 'guild.leave' }
  | { type: 'raid.history' }
  | { type: 'upgrade'; invId: number }
  | { type: 'auction.list' }
  | { type: 'auction.sell'; invId: number; qty: number; price: number }
  | { type: 'auction.buy'; id: number }
  | { type: 'auction.cancel'; id: number }
  | { type: 'quest.take'; questId: string }
  | { type: 'quest.claim' }
  | { type: 'quest.drop' }
  | { type: 'talent.learn'; nodeId: string }
  | { type: 'talent.reset' }
  | { type: 'skill.select'; nodeId: string | null }
  | { type: 'journey.claim'; id: string }
  | { type: 'journey.rebirth' }
  | { type: 'journey.buy'; offer: string };

export type ServerMsg =
  | { type: 'welcome'; character: CharacterView | null; gate: GateView; players: PresenceView[]; devGate: boolean; login: { twitch: boolean; kick: boolean }; channels?: { twitch: string; kick: string } }
  | { type: 'character'; character: CharacterView }
  | { type: 'gate'; gate: GateView }
  | { type: 'presence'; players: PresenceView[] }
  | { type: 'presence.delta'; add: PresenceView[]; moves: [number, number, number][]; gone: number[] }
  | { type: 'hunt.state'; hunt: HuntView | null; reason?: string; restUntil?: number }
  | { type: 'hunt.events'; events: HuntEvent[]; hp: number; serverNow: number; skillReadyAt: number }
  | { type: 'levelup'; level: number }
  | { type: 'notice'; text: string }
  | { type: 'chat'; id: number; text: string }
  | { type: 'login.code'; code: string }
  | { type: 'login.account'; platform: string; user: string }
  | { type: 'auctions'; list: AuctionView[] }
  | { type: 'guilds'; list: GuildListed[] }
  | { type: 'guild.msg'; from: string; text: string; at: number }
  | { type: 'guild.history'; list: { from: string; text: string; at: number }[] }
  | { type: 'party.invited'; from: string }
  | { type: 'raid'; raid: RaidView | null }
  | { type: 'raid.history'; list: RaidRecord[] }
  | { type: 'error'; message: string };

/** Anúncio do Leilão: preço é pelo lote inteiro */
export interface AuctionView { id: number; itemId: string; qty: number; price: number; seller: string; mine: boolean; plus: number }

/** Membro do grupo (até 5). Caçar na mesma região rende mais XP e ouro. */
export interface PartyMember { id: number; name: string; classId: ClassId; level: number; region: string | null }

/** Chefe da Live: vida compartilhada; todo dano das caçadas também acerta ele. */
export interface RaidView { bossId: string; name: string; hp: number; maxHp: number; endsAt: number; serverNow: number; top: { name: string; dmg: number }[]; participants: number; myDmg?: number }
export interface RaidRecord { boss: string; at: string; won: boolean; participants: { name: string; dmg: number }[] }
