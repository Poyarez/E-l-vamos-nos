export type Rarity = 'comum' | 'incomum' | 'raro' | 'epico' | 'lendario';
export type ItemKind = 'material' | 'consumivel' | 'arma' | 'armadura';
export type Slot = 'arma' | 'armadura';

export interface ItemDef {
  id: string;
  name: string;
  kind: ItemKind;
  rarity: Rarity;
  description: string;
  atk?: number;
  def?: number;
  heal?: number; // fração da vida máxima
}

export const RARITY: Record<Rarity, { name: string; color: string }> = {
  comum: { name: 'Comum', color: '#d9d2bf' },
  incomum: { name: 'Incomum', color: '#7fd36b' },
  raro: { name: 'Raro', color: '#6fb2ff' },
  epico: { name: 'Épico', color: '#c58bff' },
  lendario: { name: 'Lendário', color: '#E9B95E' },
};

const ITEM_LIST: ItemDef[] = [
  { id: 'pocao_lavagem', name: 'Poção de Lavagem', kind: 'consumivel', rarity: 'comum', heal: 0.4,
    description: 'Morna, grossa e estranhamente revigorante. Recupera 40% da vida.' },
  { id: 'gosma_lodo', name: 'Gosma de Lodo', kind: 'material', rarity: 'comum',
    description: 'Gruda em tudo. Os ferreiros dizem que serve para alguma coisa.' },
  { id: 'esporo_brilhante', name: 'Esporo Brilhante', kind: 'material', rarity: 'incomum',
    description: 'Brilha no escuro e faz espirrar.' },
  { id: 'coracao_lodo', name: 'Coração de Lodo', kind: 'material', rarity: 'raro',
    description: 'Ainda pulsa. Um pouco.' },
  { id: 'graveto_afiado', name: 'Graveto Afiado', kind: 'arma', rarity: 'comum', atk: 2,
    description: 'Melhor que nada. Bem pouco melhor.' },
  { id: 'adaga_gosmenta', name: 'Lâmina Gosmenta', kind: 'arma', rarity: 'incomum', atk: 5,
    description: 'Escorregadia, mas corta.' },
  { id: 'cajado_brejo', name: 'Relíquia do Brejo', kind: 'arma', rarity: 'raro', atk: 9,
    description: 'Arrancada do fundo do brejo, ainda pinga.' },
  { id: 'colete_sapo', name: 'Colete de Couro de Sapo', kind: 'armadura', rarity: 'comum', def: 2,
    description: 'Cheira a brejo, mas protege.' },
  { id: 'capa_musgo', name: 'Capa Musgosa', kind: 'armadura', rarity: 'incomum', def: 5,
    description: 'Camuflagem perfeita para quem vive no bosque.' },
];

export const ITEMS = Object.fromEntries(ITEM_LIST.map((i) => [i.id, i])) as Record<string, ItemDef>;

export function slotOf(item: ItemDef): Slot | null {
  return item.kind === 'arma' || item.kind === 'armadura' ? item.kind : null;
}
