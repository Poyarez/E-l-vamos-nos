// Regiões e monstros. Só regiões com `playable: true` aceitam caçadas nesta fase.
import { ARSENAL_DROPS } from './arsenal.ts';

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
  boss?: boolean; // chefe: aparece sozinho a cada `boss.every` ondas e fica furioso com metade da vida
}

export interface RegionDef {
  id: string;
  name: string;
  description: string;
  minLevel: number;
  playable: boolean;
  monsters: { id: string; weight: number }[];
  waveSize: [number, number];
  boss?: { id: string; every: number };
}

export const MONSTERS: Record<string, MonsterDef> = {
  lodinho: { id: 'lodinho', name: 'Lodinho', hp: 32, atk: 5, def: 1, attackMs: 1600, xp: 12, gold: [1, 3],
    loot: [{ itemId: 'gosma_lodo', chance: 0.45 }, { itemId: 'pocao_lavagem', chance: 0.06 }, { itemId: 'graveto_afiado', chance: 0.03 }, { itemId: 'pet_lodinho', chance: 0.002 }] },
  cogumelo_bravo: { id: 'cogumelo_bravo', name: 'Cogumelo Rabugento', hp: 44, atk: 7, def: 2, attackMs: 1800, xp: 17, gold: [2, 5],
    loot: [{ itemId: 'esporo_brilhante', chance: 0.3 }, { itemId: 'colete_sapo', chance: 0.04 }, { itemId: 'pocao_lavagem', chance: 0.08 }, { itemId: 'amuleto_musgo', chance: 0.008 }] },
  lodo_anciao: { id: 'lodo_anciao', name: 'Lodo Ancião', hp: 110, atk: 12, def: 4, attackMs: 2200, xp: 55, gold: [8, 16],
    loot: [{ itemId: 'coracao_lodo', chance: 0.5 }, { itemId: 'adaga_gosmenta', chance: 0.12 }, { itemId: 'capa_musgo', chance: 0.1 }, { itemId: 'cajado_brejo', chance: 0.03 }, { itemId: 'amuleto_musgo', chance: 0.04 }, { itemId: 'pet_lodinho', chance: 0.02 }] },
  toupeira: { id: 'toupeira', name: 'Toupeira Ranzinza', hp: 70, atk: 11, def: 5, attackMs: 1800, xp: 34, gold: [4, 8],
    loot: [{ itemId: 'minerio_ferro', chance: 0.5 }, { itemId: 'pocao_lavagem', chance: 0.08 }, { itemId: 'picareta_velha', chance: 0.035 }] },
  morcego: { id: 'morcego', name: 'Morcego das Galerias', hp: 52, atk: 11, def: 3, attackMs: 1500, xp: 30, gold: [3, 7],
    loot: [{ itemId: 'cristal_azul', chance: 0.25 }, { itemId: 'capacete_minerador', chance: 0.03 }, { itemId: 'pocao_lavagem', chance: 0.08 }] },
  caveira: { id: 'caveira', name: 'Caveira Saltitante', hp: 88, atk: 12, def: 7, attackMs: 2000, xp: 42, gold: [5, 10],
    loot: [{ itemId: 'minerio_ferro', chance: 0.3 }, { itemId: 'cristal_azul', chance: 0.2 }, { itemId: 'machado_minerador', chance: 0.025 }, { itemId: 'cota_cristal', chance: 0.02 }, { itemId: 'amuleto_cristal', chance: 0.008 }] },
  ciclope: { id: 'ciclope', name: 'Ciclope das Minas', hp: 240, atk: 17, def: 9, attackMs: 2400, xp: 150, gold: [20, 40],
    loot: [{ itemId: 'olho_ciclope', chance: 0.6 }, { itemId: 'machado_minerador', chance: 0.12 }, { itemId: 'cota_cristal', chance: 0.1 }, { itemId: 'lamina_ciclope', chance: 0.03 }, { itemId: 'amuleto_cristal', chance: 0.06 }] },
  javali: { id: 'javali', name: 'Javali da Guarda', hp: 120, atk: 16, def: 8, attackMs: 1700, xp: 62, gold: [7, 13],
    loot: [{ itemId: 'presa_javali', chance: 0.5 }, { itemId: 'pocao_lavagem', chance: 0.1 }, { itemId: 'elmo_presas', chance: 0.02 }, { itemId: 'mont_javali', chance: 0.004 }] },
  urso: { id: 'urso', name: 'Urso Capanga', hp: 160, atk: 17, def: 10, attackMs: 2100, xp: 80, gold: [9, 16],
    loot: [{ itemId: 'pele_urso', chance: 0.45 }, { itemId: 'presa_javali', chance: 0.2 }, { itemId: 'pocao_lavagem', chance: 0.1 }] },
  fera: { id: 'fera', name: 'Fera das Presas', hp: 135, atk: 18, def: 7, attackMs: 1900, xp: 74, gold: [8, 15],
    loot: [{ itemId: 'presa_javali', chance: 0.35 }, { itemId: 'pele_urso', chance: 0.2 }, { itemId: 'machado_presas', chance: 0.02 }, { itemId: 'amuleto_presa', chance: 0.008 }] },
  rei_javali: { id: 'rei_javali', name: 'Rei Javali', hp: 950, atk: 21, def: 11, attackMs: 2300, xp: 650, gold: [80, 140], boss: true,
    loot: [{ itemId: 'coroa_javali', chance: 1 }, { itemId: 'machado_presas', chance: 0.25 }, { itemId: 'elmo_presas', chance: 0.25 }, { itemId: 'manto_rei', chance: 0.06 }, { itemId: 'amuleto_presa', chance: 0.1 }, { itemId: 'pet_leitao', chance: 0.04 }, { itemId: 'mont_javali', chance: 0.06 }] },
  // Fortaleza dos Porcos Sombrios (15+)
  caveira_sombria: { id: 'caveira_sombria', name: 'Caveira Sombria', hp: 230, atk: 20, def: 13, attackMs: 1900, xp: 120, gold: [12, 20],
    loot: [{ itemId: 'essencia_sombria', chance: 0.5 }, { itemId: 'pocao_lavagem', chance: 0.1 }, { itemId: 'espada_sombria', chance: 0.015 }] },
  olho_vigia: { id: 'olho_vigia', name: 'Olho Vigia', hp: 190, atk: 21, def: 11, attackMs: 1700, xp: 110, gold: [11, 19],
    loot: [{ itemId: 'olho_vigia', chance: 0.35 }, { itemId: 'essencia_sombria', chance: 0.2 }, { itemId: 'pocao_lavagem', chance: 0.1 }] },
  alma_penada: { id: 'alma_penada', name: 'Alma Penada', hp: 260, atk: 19, def: 14, attackMs: 2000, xp: 130, gold: [13, 22],
    loot: [{ itemId: 'essencia_sombria', chance: 0.4 }, { itemId: 'armadura_sombria', chance: 0.015 }, { itemId: 'amuleto_sombra', chance: 0.006 }] },
  ciclope_demonio: { id: 'ciclope_demonio', name: 'Ciclope Demônio', hp: 1700, atk: 24, def: 15, attackMs: 2300, xp: 1100, gold: [150, 240], boss: true,
    loot: [{ itemId: 'chifre_demonio', chance: 1 }, { itemId: 'espada_sombria', chance: 0.2 }, { itemId: 'armadura_sombria', chance: 0.2 }, { itemId: 'machado_demonio', chance: 0.04 }, { itemId: 'amuleto_sombra', chance: 0.1 }] },
  // Vulcão da Brasa Eterna (22+)
  chama_viva: { id: 'chama_viva', name: 'Chama Viva', hp: 300, atk: 26, def: 15, attackMs: 1600, xp: 180, gold: [18, 28],
    loot: [{ itemId: 'brasa_viva', chance: 0.5 }, { itemId: 'pocao_lavagem', chance: 0.12 }, { itemId: 'lamina_magma', chance: 0.015 }] },
  dragaozinho: { id: 'dragaozinho', name: 'Dragãozinho', hp: 360, atk: 27, def: 18, attackMs: 1900, xp: 210, gold: [20, 32],
    loot: [{ itemId: 'escama_magma', chance: 0.35 }, { itemId: 'brasa_viva', chance: 0.25 }, { itemId: 'armadura_escamas', chance: 0.015 }, { itemId: 'amuleto_brasa', chance: 0.006 }] },
  lagarto_brasa: { id: 'lagarto_brasa', name: 'Lagarto Brasa', hp: 330, atk: 25, def: 17, attackMs: 1800, xp: 195, gold: [19, 30],
    loot: [{ itemId: 'escama_magma', chance: 0.3 }, { itemId: 'pocao_lavagem', chance: 0.12 }] },
  brasa_ancestral: { id: 'brasa_ancestral', name: 'Brasa Ancestral', hp: 2500, atk: 30, def: 19, attackMs: 2200, xp: 1800, gold: [240, 380], boss: true,
    loot: [{ itemId: 'nucleo_brasa', chance: 1 }, { itemId: 'lamina_magma', chance: 0.2 }, { itemId: 'armadura_escamas', chance: 0.2 }, { itemId: 'espada_ancestral', chance: 0.04 }, { itemId: 'amuleto_brasa', chance: 0.1 }] },
  // Templo dos Espíritos (30+)
  serpente: { id: 'serpente', name: 'Serpente do Templo', hp: 430, atk: 33, def: 20, attackMs: 1700, xp: 270, gold: [26, 40],
    loot: [{ itemId: 'escama_serpente', chance: 0.4 }, { itemId: 'pocao_lavagem', chance: 0.12 }, { itemId: 'cajado_templo', chance: 0.015 }] },
  coruja: { id: 'coruja', name: 'Coruja Sábia', hp: 400, atk: 34, def: 19, attackMs: 1600, xp: 260, gold: [25, 38],
    loot: [{ itemId: 'pena_sabia', chance: 0.5 }, { itemId: 'tunica_templo', chance: 0.015 }, { itemId: 'amuleto_espiritos', chance: 0.006 }] },
  fogo_fatuo: { id: 'fogo_fatuo', name: 'Fogo-Fátuo', hp: 470, atk: 32, def: 22, attackMs: 1900, xp: 290, gold: [28, 42],
    loot: [{ itemId: 'pena_sabia', chance: 0.3 }, { itemId: 'escama_serpente', chance: 0.25 }, { itemId: 'pocao_lavagem', chance: 0.12 }] },
  espirito_ancestral: { id: 'espirito_ancestral', name: 'Espírito Ancestral', hp: 3600, atk: 38, def: 24, attackMs: 2200, xp: 2800, gold: [360, 560], boss: true,
    loot: [{ itemId: 'essencia_ancestral', chance: 1 }, { itemId: 'cajado_templo', chance: 0.2 }, { itemId: 'tunica_templo', chance: 0.2 }, { itemId: 'lamina_espiritual', chance: 0.04 }, { itemId: 'amuleto_espiritos', chance: 0.1 }] },
};
for (const d of ARSENAL_DROPS) MONSTERS[d.monster].loot.push({ itemId: d.itemId, chance: d.chance });

export const REGIONS: RegionDef[] = [
  { id: 'bosque_lodos', name: 'Bosque dos Lodos', minLevel: 1, playable: true, waveSize: [1, 3],
    description: 'Um bosque úmido onde lodos saltitantes e cogumelos de mau humor disputam cada poça.',
    monsters: [{ id: 'lodinho', weight: 60 }, { id: 'cogumelo_bravo', weight: 34 }, { id: 'lodo_anciao', weight: 6 }] },
  { id: 'minas_esquecidas', name: 'Minas Esquecidas', minLevel: 5, playable: true, waveSize: [1, 3],
    description: 'Túneis abandonados cheios de minério e de coisas que não gostam de visitas.',
    monsters: [{ id: 'toupeira', weight: 40 }, { id: 'morcego', weight: 32 }, { id: 'caveira', weight: 23 }, { id: 'ciclope', weight: 5 }] },
  { id: 'caverna_rei_javali', name: 'Caverna do Rei Javali', minLevel: 10, playable: true, waveSize: [1, 3], boss: { id: 'rei_javali', every: 6 },
    description: 'A primeira masmorra. A cada 6 ondas o Rei Javali sai do trono, e com metade da vida ele fica furioso.',
    monsters: [{ id: 'javali', weight: 45 }, { id: 'urso', weight: 30 }, { id: 'fera', weight: 25 }] },
  { id: 'fortaleza_porcos_sombrios', name: 'Fortaleza dos Porcos Sombrios', minLevel: 15, playable: true, waveSize: [1, 3], boss: { id: 'ciclope_demonio', every: 7 },
    description: 'A antiga fortaleza dos porcos caídos. Caveiras e almas guardam o Ciclope Demônio.',
    monsters: [{ id: 'caveira_sombria', weight: 40 }, { id: 'olho_vigia', weight: 30 }, { id: 'alma_penada', weight: 30 }] },
  { id: 'vulcao_brasa', name: 'Vulcão da Brasa Eterna', minLevel: 22, playable: true, waveSize: [1, 3], boss: { id: 'brasa_ancestral', every: 8 },
    description: 'O chão queima o casco. No coração do vulcão dorme a Brasa Ancestral.',
    monsters: [{ id: 'chama_viva', weight: 40 }, { id: 'dragaozinho', weight: 30 }, { id: 'lagarto_brasa', weight: 30 }] },
  { id: 'templo_espiritos', name: 'Templo dos Espíritos', minLevel: 30, playable: true, waveSize: [1, 3], boss: { id: 'espirito_ancestral', every: 8 },
    description: 'O lugar mais antigo do mundo. Só os maiores heróis do chiqueiro chegam ao Espírito Ancestral.',
    monsters: [{ id: 'serpente', weight: 35 }, { id: 'coruja', weight: 35 }, { id: 'fogo_fatuo', weight: 30 }] },
];

export const REGION_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r])) as Record<string, RegionDef>;
