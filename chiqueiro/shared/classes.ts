// As 10 classes do Chiqueiro RPG. Lista fechada: não acrescentar classes sem autorização do Poyarex.

export type ClassId =
  | 'guerreiro' | 'paladino' | 'cacador' | 'ladino' | 'sacerdote'
  | 'xama' | 'mago' | 'bruxo' | 'druida' | 'monge';

export type SkillKind = 'golpe' | 'area' | 'cura' | 'combo' | 'dreno' | 'dot' | 'escudo' | 'atordoa';
export type AttackStyle = 'corpo' | 'distancia' | 'magia';

export interface Skill {
  name: string;
  description: string;
  kind: SkillKind;
  /** dot: dano por golpe contínuo (x ataque, `hits` golpes, em todos); escudo: fração da vida; atordoa: golpe + `hits` segundos de atordoamento em todos */
  power: number;      // multiplicador sobre o ataque (golpe/area/combo/dreno) ou fração da vida máxima (cura)
  hits?: number;      // combo: número de golpes
  cooldownMs: number;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  role: 'Tanque' | 'Dano' | 'Suporte' | 'Híbrido';
  tagline: string;
  style: AttackStyle;
  base: { hp: number; atk: number; def: number };
  perLevel: { hp: number; atk: number; def: number };
  attackMs: number;   // intervalo do ataque automático
  critChance: number;
  colors: { tunic: string; trim: string; accent: string };
  gear: { head: string; weapon: string };
  skill: Skill;
}

const C = (d: ClassDef) => d;

export const CLASSES: ClassDef[] = [
  C({ id: 'guerreiro', name: 'Guerreiro', role: 'Tanque', style: 'corpo',
    tagline: 'Escudo na frente, focinho firme e nenhum passo para trás.',
    base: { hp: 130, atk: 11, def: 7 }, perLevel: { hp: 16, atk: 2, def: 1.6 }, attackMs: 1300, critChance: 0.05,
    colors: { tunic: '#B94F3D', trim: '#E9B95E', accent: '#7a2f24' }, gear: { head: 'elmo_chifres', weapon: 'espada' },
    skill: { name: 'Investida do Javali', description: 'Avança com o escudo e acerta um golpe esmagador.', kind: 'golpe', power: 2.6, cooldownMs: 9000 } }),
  C({ id: 'paladino', name: 'Paladino', role: 'Híbrido', style: 'corpo',
    tagline: 'Juramento de proteger o chiqueiro e a lavagem sagrada.',
    base: { hp: 120, atk: 10, def: 6 }, perLevel: { hp: 14, atk: 2, def: 1.4 }, attackMs: 1400, critChance: 0.05,
    colors: { tunic: '#F4E5BD', trim: '#E9B95E', accent: '#283653' }, gear: { head: 'elmo_alado', weapon: 'martelo' },
    skill: { name: 'Martelo da Aurora', description: 'Golpe radiante que fere o inimigo e cura parte da vida.', kind: 'dreno', power: 2.0, cooldownMs: 10000 } }),
  C({ id: 'cacador', name: 'Caçador', role: 'Dano', style: 'distancia',
    tagline: 'Fareja rastros no barro a três léguas de distância.',
    base: { hp: 95, atk: 12, def: 4 }, perLevel: { hp: 11, atk: 2.4, def: 0.9 }, attackMs: 1200, critChance: 0.1,
    colors: { tunic: '#547F75', trim: '#8a5a33', accent: '#2f4a44' }, gear: { head: 'chapeu_pena', weapon: 'arco' },
    skill: { name: 'Chuva de Flechas', description: 'Dispara uma saraivada que atinge todos os inimigos.', kind: 'area', power: 1.4, cooldownMs: 9000 } }),
  C({ id: 'ladino', name: 'Ladino', role: 'Dano', style: 'corpo',
    tagline: 'Some na lama e reaparece com a sua carteira.',
    base: { hp: 90, atk: 13, def: 4 }, perLevel: { hp: 10, atk: 2.6, def: 0.8 }, attackMs: 950, critChance: 0.2,
    colors: { tunic: '#3a3347', trim: '#B94F3D', accent: '#211B2A' }, gear: { head: 'capuz_mascara', weapon: 'adagas' },
    skill: { name: 'Golpe Traiçoeiro', description: 'Um ataque pelas costas que sempre é crítico.', kind: 'golpe', power: 3.4, cooldownMs: 10000 } }),
  C({ id: 'sacerdote', name: 'Sacerdote', role: 'Suporte', style: 'magia',
    tagline: 'Abençoa a lavagem e cura até ferida de espinho.',
    base: { hp: 95, atk: 10, def: 4 }, perLevel: { hp: 12, atk: 2.1, def: 0.9 }, attackMs: 1400, critChance: 0.05,
    colors: { tunic: '#f7f0dc', trim: '#77618E', accent: '#E9B95E' }, gear: { head: 'aureola_capuz', weapon: 'cetro' },
    skill: { name: 'Prece da Lavagem Bendita', description: 'Recupera uma grande parte da vida.', kind: 'cura', power: 0.55, cooldownMs: 11000 } }),
  C({ id: 'xama', name: 'Xamã', role: 'Híbrido', style: 'magia',
    tagline: 'Conversa com os trovões e com as poças de chuva.',
    base: { hp: 105, atk: 11, def: 5 }, perLevel: { hp: 13, atk: 2.2, def: 1.1 }, attackMs: 1350, critChance: 0.06,
    colors: { tunic: '#2f5f7a', trim: '#E9B95E', accent: '#6fb2c9' }, gear: { head: 'mascara_osso', weapon: 'totem' },
    skill: { name: 'Totem do Trovão', description: 'Raios caem sobre todos os inimigos.', kind: 'area', power: 1.5, cooldownMs: 10000 } }),
  C({ id: 'mago', name: 'Mago', role: 'Dano', style: 'magia',
    tagline: 'Estudou nove anos para esquentar a lavagem com o olhar.',
    base: { hp: 100, atk: 14, def: 4 }, perLevel: { hp: 12, atk: 2.8, def: 0.9 }, attackMs: 1500, critChance: 0.07,
    colors: { tunic: '#283653', trim: '#E9B95E', accent: '#5b7bd5' }, gear: { head: 'chapeu_pontudo', weapon: 'varinha' },
    skill: { name: 'Bola de Fogo Defumada', description: 'Uma explosão de fogo que causa dano enorme.', kind: 'golpe', power: 3.2, cooldownMs: 10000 } }),
  C({ id: 'bruxo', name: 'Bruxo', role: 'Dano', style: 'magia',
    tagline: 'Fez um pacto com algo que mora no fundo do chiqueiro.',
    base: { hp: 95, atk: 13, def: 4 }, perLevel: { hp: 11, atk: 2.5, def: 0.9 }, attackMs: 1450, critChance: 0.06,
    colors: { tunic: '#77618E', trim: '#7fd36b', accent: '#3d2f52' }, gear: { head: 'capuz_chifres', weapon: 'grimorio' },
    skill: { name: 'Maldição da Lavagem Podre', description: 'Drena a vida do inimigo para si.', kind: 'dreno', power: 2.4, cooldownMs: 10000 } }),
  C({ id: 'druida', name: 'Druida', role: 'Híbrido', style: 'magia',
    tagline: 'Guardião do bosque, amigo de todo cogumelo.',
    base: { hp: 110, atk: 11, def: 5 }, perLevel: { hp: 13, atk: 2.2, def: 1.1 }, attackMs: 1350, critChance: 0.06,
    colors: { tunic: '#6b8f4e', trim: '#c98f4a', accent: '#3e5a2c' }, gear: { head: 'coroa_galhos', weapon: 'cajado_folhas' },
    skill: { name: 'Raízes do Bosque', description: 'Raízes prendem e ferem todos os inimigos.', kind: 'area', power: 1.3, cooldownMs: 9000 } }),
  C({ id: 'monge', name: 'Monge', role: 'Híbrido', style: 'corpo',
    tagline: 'Treinou no Mosteiro do Focinho Sereno: punhos de pedra, mente de lama calma.',
    base: { hp: 110, atk: 12, def: 5 }, perLevel: { hp: 13, atk: 2.3, def: 1.1 }, attackMs: 900, critChance: 0.1,
    colors: { tunic: '#E9B95E', trim: '#B94F3D', accent: '#8a5a1f' }, gear: { head: 'faixa', weapon: 'punhos' },
    skill: { name: 'Palma dos Mil Focinhos', description: 'Sequência relâmpago de cinco golpes.', kind: 'combo', power: 0.8, hits: 5, cooldownMs: 9000 } }),
];

export const CLASS_BY_ID = Object.fromEntries(CLASSES.map((c) => [c.id, c])) as Record<ClassId, ClassDef>;

export function isClassId(v: unknown): v is ClassId {
  return typeof v === 'string' && v in CLASS_BY_ID;
}
