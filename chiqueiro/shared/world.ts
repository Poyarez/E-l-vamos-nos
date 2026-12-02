// Regiões e monstros. Só regiões com `playable: true` aceitam caçadas nesta fase.

export interface LootEntry { itemId: string; chance: number }

export interface MonsterDef {
  id: string;
  name: string;
  hp: number;
  atk: number;
  def: number;
  attackMs: number;
  xp: number;
  gold: [number, number];
  loot: LootEntry[];
}

export interface RegionDef {
  id: string;
  name: string;
  description: string;
  minLevel: number;
  playable: boolean;
  monsters: { id: string; weight: number }[];
  waveSize: [number, number];
}

export const MONSTERS: Record<string, MonsterDef> = {
  lodinho: { id: 'lodinho', name: 'Lodinho', hp: 32, atk: 6, def: 1, attackMs: 1600, xp: 12, gold: [1, 3],
    loot: [{ itemId: 'gosma_lodo', chance: 0.45 }, { itemId: 'pocao_lavagem', chance: 0.06 }, { itemId: 'graveto_afiado', chance: 0.03 }] },
  cogumelo_bravo: { id: 'cogumelo_bravo', name: 'Cogumelo Rabugento', hp: 44, atk: 8, def: 2, attackMs: 1800, xp: 17, gold: [2, 5],
    loot: [{ itemId: 'esporo_brilhante', chance: 0.3 }, { itemId: 'colete_sapo', chance: 0.04 }, { itemId: 'pocao_lavagem', chance: 0.08 }] },
  lodo_anciao: { id: 'lodo_anciao', name: 'Lodo Ancião', hp: 110, atk: 12, def: 4, attackMs: 2200, xp: 55, gold: [8, 16],
    loot: [{ itemId: 'coracao_lodo', chance: 0.5 }, { itemId: 'adaga_gosmenta', chance: 0.12 }, { itemId: 'capa_musgo', chance: 0.1 }, { itemId: 'cajado_brejo', chance: 0.03 }] },
};

export const REGIONS: RegionDef[] = [
  { id: 'bosque_lodos', name: 'Bosque dos Lodos', minLevel: 1, playable: true, waveSize: [1, 3],
    description: 'Um bosque úmido onde lodos saltitantes e cogumelos de mau humor disputam cada poça.',
    monsters: [{ id: 'lodinho', weight: 60 }, { id: 'cogumelo_bravo', weight: 34 }, { id: 'lodo_anciao', weight: 6 }] },
  { id: 'minas_esquecidas', name: 'Minas Esquecidas', minLevel: 5, playable: false, waveSize: [1, 3],
    description: 'Túneis abandonados cheios de minério e de coisas que não gostam de visitas.', monsters: [] },
  { id: 'caverna_rei_javali', name: 'Caverna do Rei Javali', minLevel: 10, playable: false, waveSize: [1, 1],
    description: 'A primeira masmorra. O Rei Javali não divide o trono.', monsters: [] },
  { id: 'fortaleza_porcos_sombrios', name: 'Fortaleza dos Porcos Sombrios', minLevel: 15, playable: false, waveSize: [1, 1],
    description: 'Desafio coletivo: só um bando inteiro derruba esses portões.', monsters: [] },
];

export const REGION_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r])) as Record<string, RegionDef>;
