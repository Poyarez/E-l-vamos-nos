// Persistência em SQLite (node:sqlite). SQL simples e portátil para facilitar a migração para PostgreSQL.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { ITEMS, slotOf } from '../shared/items.ts';
import type { ClassId } from '../shared/classes.ts';
import type { Appearance, InventoryItem } from '../shared/protocol.ts';

export interface CharacterRow {
  id: number; platform: string; platform_user_id: string; name: string; class_id: ClassId;
  appearance: string; level: number; xp: number; gold: number; kills: number;
  /** JSON { nodeId: pontos } */ talents: string; skill: string | null;
  /** JSON { profissão: XP } */ professions: string;
  /** JSON Feats (contadores e conquistas feitas) */ feats: string;
  /** 1 = banido pelo streamer */ banned: number;
  created_at: string;
  guild_id: number | null;
  season_kills: number;
}

const MIGRATIONS = [
  `CREATE TABLE characters (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     platform TEXT NOT NULL,
     platform_user_id TEXT NOT NULL,
     name TEXT NOT NULL,
     name_key TEXT NOT NULL UNIQUE,
     class_id TEXT NOT NULL,
     appearance TEXT NOT NULL,
     level INTEGER NOT NULL DEFAULT 1,
     xp INTEGER NOT NULL DEFAULT 0,
     gold INTEGER NOT NULL DEFAULT 0,
     kills INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL DEFAULT (datetime('now')),
     updated_at TEXT NOT NULL DEFAULT (datetime('now')),
     UNIQUE (platform, platform_user_id)
   );
   CREATE TABLE inventory (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
     item_id TEXT NOT NULL,
     qty INTEGER NOT NULL,
     equipped INTEGER NOT NULL DEFAULT 0
   );
   CREATE INDEX inventory_char ON inventory(character_id);
   CREATE TABLE livegate_log (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     at TEXT NOT NULL DEFAULT (datetime('now')),
     platform TEXT NOT NULL,
     status TEXT NOT NULL,
     error TEXT
   );`,
  `CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
   CREATE INDEX characters_rank ON characters(level DESC, xp DESC);`,
  `CREATE TABLE quests (
     character_id INTEGER PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,
     quest_id TEXT NOT NULL,
     progress INTEGER NOT NULL DEFAULT 0
   );`,
  `ALTER TABLE characters ADD COLUMN talents TEXT NOT NULL DEFAULT '{}';
   ALTER TABLE characters ADD COLUMN skill TEXT;`,
  `ALTER TABLE characters ADD COLUMN professions TEXT NOT NULL DEFAULT '{}';`,
  `CREATE TABLE auctions (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     seller_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
     item_id TEXT NOT NULL,
     qty INTEGER NOT NULL,
     price INTEGER NOT NULL,
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   );`,
  `CREATE TABLE raids (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     boss TEXT NOT NULL,
     at TEXT NOT NULL DEFAULT (datetime('now')),
     won INTEGER NOT NULL,
     participants TEXT NOT NULL
   );`,
  `ALTER TABLE characters ADD COLUMN feats TEXT NOT NULL DEFAULT '{}';`,
  `ALTER TABLE inventory ADD COLUMN plus INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE auctions ADD COLUMN plus INTEGER NOT NULL DEFAULT 0;`,
  `ALTER TABLE characters ADD COLUMN banned INTEGER NOT NULL DEFAULT 0;`,
  `CREATE TABLE guilds (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     name TEXT NOT NULL,
     name_key TEXT NOT NULL UNIQUE,
     leader_id INTEGER NOT NULL,
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   );
   ALTER TABLE characters ADD COLUMN guild_id INTEGER;`,
  `ALTER TABLE guilds ADD COLUMN tag TEXT NOT NULL DEFAULT '';
   ALTER TABLE guilds ADD COLUMN open INTEGER NOT NULL DEFAULT 1;`,
  `ALTER TABLE characters ADD COLUMN season_kills INTEGER NOT NULL DEFAULT 0;
   CREATE TABLE seasons (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     ended_at TEXT NOT NULL DEFAULT (datetime('now')),
     winners TEXT NOT NULL
   );`,
];

export type Db = ReturnType<typeof openDb>;

export function openDb(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const version = (db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
  for (let v = version; v < MIGRATIONS.length; v++) {
    db.exec('BEGIN');
    db.exec(MIGRATIONS[v]);
    db.exec(`PRAGMA user_version = ${v + 1}`);
    db.exec('COMMIT');
  }

  const q = {
    byIdentity: db.prepare('SELECT * FROM characters WHERE platform = ? AND platform_user_id = ?'),
    byId: db.prepare('SELECT * FROM characters WHERE id = ?'),
    search: db.prepare("SELECT * FROM characters WHERE name_key LIKE ? ESCAPE '\\' ORDER BY level DESC LIMIT 10"),
    gList: db.prepare('SELECT g.id, g.name, g.tag, g.open, g.leader_id, (SELECT COUNT(*) FROM characters c WHERE c.guild_id = g.id AND c.banned = 0) AS members FROM guilds g ORDER BY members DESC, g.id LIMIT 30'),
    gGet: db.prepare('SELECT * FROM guilds WHERE id = ?'),
    gMembers: db.prepare('SELECT id, name, class_id, level FROM characters WHERE guild_id = ? AND banned = 0 ORDER BY level DESC, id'),
    gAdd: db.prepare('INSERT INTO guilds (name, name_key, tag, leader_id) VALUES (?, ?, ?, ?)'),
    gOpen: db.prepare('UPDATE guilds SET open = ? WHERE id = ?'),
    gDel: db.prepare('DELETE FROM guilds WHERE id = ?'),
    gLeader: db.prepare('UPDATE guilds SET leader_id = ? WHERE id = ?'),
    gSet: db.prepare('UPDATE characters SET guild_id = ? WHERE id = ?'),
    gTaken: db.prepare('SELECT 1 FROM guilds WHERE name_key = ?'),
    setBanned: db.prepare('UPDATE characters SET banned = ? WHERE id = ?'),
    saveTalents: db.prepare('UPDATE characters SET talents = ?, skill = ? WHERE id = ?'),
    saveProfessions: db.prepare('UPDATE characters SET professions = ? WHERE id = ?'),
    saveFeats: db.prepare('UPDATE characters SET feats = ? WHERE id = ?'),
    accounts: db.prepare("SELECT key FROM settings WHERE key LIKE 'chat:%' AND value = ?"),
    nameTaken: db.prepare('SELECT 1 FROM characters WHERE name_key = ?'),
    insert: db.prepare(`INSERT INTO characters (platform, platform_user_id, name, name_key, class_id, appearance)
                        VALUES (?, ?, ?, ?, ?, ?)`),
    save: db.prepare(`UPDATE characters SET level = ?, xp = ?, gold = ?, kills = ?, season_kills = ?, updated_at = datetime('now') WHERE id = ?`),
    inv: db.prepare('SELECT id, item_id, qty, equipped, plus FROM inventory WHERE character_id = ? ORDER BY id'),
    invSetPlus: db.prepare('UPDATE inventory SET plus = ? WHERE id = ?'),
    invStack: db.prepare('SELECT id FROM inventory WHERE character_id = ? AND item_id = ? AND equipped = 0'),
    invAddQty: db.prepare('UPDATE inventory SET qty = qty + ? WHERE id = ?'),
    invInsert: db.prepare('INSERT INTO inventory (character_id, item_id, qty, plus) VALUES (?, ?, ?, ?)'),
    invDelete: db.prepare('DELETE FROM inventory WHERE id = ?'),
    invSetEquipped: db.prepare('UPDATE inventory SET equipped = ? WHERE id = ?'),
    questGet: db.prepare('SELECT quest_id, progress FROM quests WHERE character_id = ?'),
    questSet: db.prepare('INSERT INTO quests (character_id, quest_id, progress) VALUES (?, ?, ?) ON CONFLICT(character_id) DO UPDATE SET quest_id = excluded.quest_id, progress = excluded.progress'),
    questDel: db.prepare('DELETE FROM quests WHERE character_id = ?'),
    getSetting: db.prepare('SELECT value FROM settings WHERE key = ?'),
    setSetting: db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'),
    delSetting: db.prepare('DELETE FROM settings WHERE key = ?'),
    top: db.prepare('SELECT id, name, class_id, level, xp, kills FROM characters ORDER BY level DESC, xp DESC, id ASC LIMIT ?'),
    count: db.prepare('SELECT COUNT(*) AS n FROM characters'),
    gateLog: db.prepare('INSERT INTO livegate_log (platform, status, error) VALUES (?, ?, ?)'),
    aucList: db.prepare('SELECT a.id, a.seller_id, c.name AS seller, a.item_id, a.qty, a.price, a.plus FROM auctions a JOIN characters c ON c.id = a.seller_id ORDER BY a.id DESC LIMIT 300'),
    aucGet: db.prepare('SELECT id, seller_id, item_id, qty, price, plus FROM auctions WHERE id = ?'),
    aucAdd: db.prepare('INSERT INTO auctions (seller_id, item_id, qty, price, plus) VALUES (?, ?, ?, ?, ?)'),
    aucDel: db.prepare('DELETE FROM auctions WHERE id = ?'),
    aucCount: db.prepare('SELECT COUNT(*) AS n FROM auctions WHERE seller_id = ?'),
    addGold: db.prepare('UPDATE characters SET gold = gold + ? WHERE id = ?'),
    seasonTop: db.prepare('SELECT id, name, class_id, season_kills FROM characters WHERE season_kills > 0 AND banned = 0 ORDER BY season_kills DESC, id ASC LIMIT ?'),
    seasonCount: db.prepare('SELECT COUNT(*) AS n FROM seasons'),
    seasonAdd: db.prepare('INSERT INTO seasons (winners) VALUES (?)'),
    raidAdd: db.prepare('INSERT INTO raids (boss, won, participants) VALUES (?, ?, ?)'),
    raidList: db.prepare('SELECT boss, at, won, participants FROM raids ORDER BY id DESC LIMIT ?'),
  };

  function tx<T>(fn: () => T): T {
    db.exec('BEGIN');
    try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
  }

  function listInventory(charId: number): InventoryItem[] {
    return (q.inv.all(charId) as { id: number; item_id: string; qty: number; equipped: number; plus: number }[])
      .map((r) => ({ id: r.id, itemId: r.item_id, qty: r.qty, equipped: r.equipped === 1, plus: r.plus }));
  }

  function addItem(charId: number, itemId: string, qty = 1, plus = 0) {
    const def = ITEMS[itemId];
    if (!def) throw new Error(`item desconhecido: ${itemId}`);
    if (slotOf(def)) {
      for (let i = 0; i < qty; i++) q.invInsert.run(charId, itemId, 1, plus);
      return;
    }
    const row = q.invStack.get(charId, itemId) as { id: number } | undefined;
    if (row) q.invAddQty.run(qty, row.id);
    else q.invInsert.run(charId, itemId, qty, 0);
  }

  return {
    raw: db,
    tx,
    findByIdentity: (platform: string, pid: string) => q.byIdentity.get(platform, pid) as CharacterRow | undefined,
    saveTalents: (id: number, talents: Record<string, number>, skill: string | null) => q.saveTalents.run(JSON.stringify(talents), skill, id),
    saveProfessions: (id: number, p: Record<string, number>) => q.saveProfessions.run(JSON.stringify(p), id),
    saveFeats: (id: number, f: object) => q.saveFeats.run(JSON.stringify(f), id),
    findById: (id: number) => q.byId.get(id) as CharacterRow | undefined,
    /** Painel do streamer: busca por parte do nome. */
    searchByName: (part: string) => q.search.all(`%${part.toLowerCase().replace(/[\\%_]/g, (m) => '\\' + m)}%`) as unknown as CharacterRow[],
    guilds: () => q.gList.all() as unknown as { id: number; name: string; tag: string; open: number; leader_id: number; members: number }[],
    setGuildOpen: (id: number, open: boolean) => q.gOpen.run(open ? 1 : 0, id),
    guild: (id: number) => q.gGet.get(id) as unknown as { id: number; name: string; tag: string; open: number; leader_id: number } | undefined,
    guildMembers: (id: number) => q.gMembers.all(id) as unknown as { id: number; name: string; class_id: ClassId; level: number }[],
    guildTaken: (name: string) => !!q.gTaken.get(name.toLowerCase()),
    createGuild: (name: string, tag: string, leader: number) => { const id = Number(q.gAdd.run(name, name.toLowerCase(), tag, leader).lastInsertRowid); q.gSet.run(id, leader); return id; },
    setGuild: (charId: number, guildId: number | null) => q.gSet.run(guildId, charId),
    deleteGuild: (id: number) => q.gDel.run(id),
    setGuildLeader: (id: number, leader: number) => q.gLeader.run(leader, id),
    setBanned: (id: number, on: boolean) => q.setBanned.run(on ? 1 : 0, id),
    /** Contas de chat ligadas ao porquinho, como "twitch/fulano". */
    accountsOf: (id: number) => (q.accounts.all(String(id)) as { key: string }[]).map((r) => r.key.slice(5).replace(':', '/')),
    nameTaken: (name: string) => !!q.nameTaken.get(name.toLowerCase()),
    createCharacter(platform: string, pid: string, name: string, classId: ClassId, appearance: Appearance) {
      return tx(() => {
        const r = q.insert.run(platform, pid, name, name.toLowerCase(), classId, JSON.stringify(appearance));
        const id = Number(r.lastInsertRowid);
        addItem(id, 'pocao_lavagem', 3);
        return id;
      });
    },
    saveCharacter: (c: { id: number; level: number; xp: number; gold: number; kills: number; season_kills: number }) =>
      q.save.run(c.level, c.xp, c.gold, c.kills, c.season_kills, c.id),
    /** Temporada: ranking por abates desde a última virada. */
    seasonTop: (n: number) => q.seasonTop.all(n) as unknown as { id: number; name: string; class_id: ClassId; season_kills: number }[],
    seasonNumber: () => (q.seasonCount.get() as { n: number }).n + 1,
    /** Fecha a temporada: guarda os vencedores e zera os abates de todos. */
    endSeason: () => tx(() => {
      const top = q.seasonTop.all(10) as unknown as { id: number; name: string; season_kills: number }[];
      q.seasonAdd.run(JSON.stringify(top.map((t) => ({ id: t.id, name: t.name, kills: t.season_kills }))));
      db.exec('UPDATE characters SET season_kills = 0');
      return top;
    }),
    listInventory,
    addItem,
    /** Remove `qty` do item; devolve false se não houver o suficiente. */
    consume(charId: number, invId: number, qty = 1) {
      const row = listInventory(charId).find((r) => r.id === invId);
      if (!row || row.qty < qty || row.equipped) return false;
      if (row.qty === qty) q.invDelete.run(invId);
      else q.invAddQty.run(-qty, invId);
      return true;
    },
    setEquipped: (invId: number, on: boolean) => q.invSetEquipped.run(on ? 1 : 0, invId),
    setPlus: (invId: number, plus: number) => q.invSetPlus.run(plus, invId),
    logGate: (platform: string, status: string, error: string | null) => q.gateLog.run(platform, status, error),
    getQuest: (charId: number) => {
      const r = q.questGet.get(charId) as { quest_id: string; progress: number } | undefined;
      return r ? { id: r.quest_id, progress: r.progress } : null;
    },
    setQuest: (charId: number, quest: { id: string; progress: number } | null) => {
      if (quest) q.questSet.run(charId, quest.id, quest.progress); else q.questDel.run(charId);
    },
    getSetting: (key: string) => (q.getSetting.get(key) as { value: string } | undefined)?.value ?? null,
    setSetting: (key: string, value: string | null) => { if (value === null) q.delSetting.run(key); else q.setSetting.run(key, value); },
    top: (n: number) => q.top.all(n) as { id: number; name: string; class_id: ClassId; level: number; xp: number; kills: number }[],
    countCharacters: () => (q.count.get() as { n: number }).n,
    listAuctions: () => (q.aucList.all() as { id: number; seller_id: number; seller: string; item_id: string; qty: number; price: number; plus: number }[]),
    getAuction: (id: number) => q.aucGet.get(id) as { id: number; seller_id: number; item_id: string; qty: number; price: number; plus: number } | undefined,
    addAuction: (seller: number, itemId: string, qty: number, price: number, plus = 0) => q.aucAdd.run(seller, itemId, qty, price, plus),
    delAuction: (id: number) => q.aucDel.run(id),
    countAuctions: (seller: number) => (q.aucCount.get(seller) as { n: number }).n,
    /** ouro para quem não está carregado na memória (vendedor offline) */
    addGoldOffline: (id: number, n: number) => q.addGold.run(n, id),
    addRaid: (boss: string, won: boolean, participants: { name: string; dmg: number }[]) => q.raidAdd.run(boss, won ? 1 : 0, JSON.stringify(participants)),
    raidHistory: (n: number) => (q.raidList.all(n) as { boss: string; at: string; won: number; participants: string }[])
      .map((r) => ({ boss: r.boss, at: r.at, won: r.won === 1, participants: JSON.parse(r.participants) as { name: string; dmg: number }[] })),
    close: () => db.close(),
  };
}
