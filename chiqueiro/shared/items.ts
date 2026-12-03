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
  value: number; // ouro pago pela loja ao comprar do jogador
}

export const RARITY: Record<Rarity, { name: string; color: string }> = {
  comum: { name: 'Comum', color: '#d9d2bf' },
  incomum: { name: 'Incomum', color: '#7fd36b' },
  raro: { name: 'Raro', color: '#6fb2ff' },
  epico: { name: 'Épico', color: '#c58bff' },
  lendario: { name: 'Lendário', color: '#E9B95E' },
};

const ITEM_LIST: ItemDef[] = [
  { id: 'pocao_lavagem', value: 4, name: 'Poção de Lavagem', kind: 'consumivel', rarity: 'comum', heal: 0.4,
    description: 'Morna, grossa e estranhamente revigorante. Recupera 40% da vida.' },
  { id: 'gosma_lodo', value: 1, name: 'Gosma de Lodo', kind: 'material', rarity: 'comum',
    description: 'Gruda em tudo. Os ferreiros dizem que serve para alguma coisa.' },
  { id: 'esporo_brilhante', value: 3, name: 'Esporo Brilhante', kind: 'material', rarity: 'incomum',
    description: 'Brilha no escuro e faz espirrar.' },
  { id: 'coracao_lodo', value: 12, name: 'Coração de Lodo', kind: 'material', rarity: 'raro',
    description: 'Ainda pulsa. Um pouco.' },
  { id: 'graveto_afiado', value: 5, name: 'Graveto Afiado', kind: 'arma', rarity: 'comum', atk: 2,
    description: 'Melhor que nada. Bem pouco melhor.' },
  { id: 'adaga_gosmenta', value: 18, name: 'Lâmina Gosmenta', kind: 'arma', rarity: 'incomum', atk: 5,
    description: 'Escorregadia, mas corta.' },
  { id: 'cajado_brejo', value: 45, name: 'Relíquia do Brejo', kind: 'arma', rarity: 'raro', atk: 9,
    description: 'Arrancada do fundo do brejo, ainda pinga.' },
  { id: 'colete_sapo', value: 8, name: 'Colete de Couro de Sapo', kind: 'armadura', rarity: 'comum', def: 2,
    description: 'Cheira a brejo, mas protege.' },
  { id: 'capa_musgo', value: 20, name: 'Capa Musgosa', kind: 'armadura', rarity: 'incomum', def: 5,
    description: 'Camuflagem perfeita para quem vive no bosque.' },
  { id: 'minerio_ferro', value: 3, name: 'Minério de Ferro', kind: 'material', rarity: 'comum',
    description: 'Pesado, frio e cheio de promessas para a Ferraria.' },
  { id: 'cristal_azul', value: 8, name: 'Cristal Azul', kind: 'material', rarity: 'incomum',
    description: 'Zumbe baixinho quando ninguém está olhando.' },
  { id: 'olho_ciclope', value: 30, name: 'Olho de Ciclope', kind: 'material', rarity: 'raro',
    description: 'Ainda pisca. Não encare por muito tempo.' },
  { id: 'picareta_velha', value: 22, name: 'Picareta Enferrujada', kind: 'arma', rarity: 'incomum', atk: 7,
    description: 'Abriu muito túnel. Agora abre monstros.' },
  { id: 'machado_minerador', value: 60, name: 'Machado do Minerador', kind: 'arma', rarity: 'raro', atk: 12,
    description: 'Cabo de carvalho, lâmina de ferro das minas.' },
  { id: 'lamina_ciclope', value: 140, name: 'Lâmina do Ciclope', kind: 'arma', rarity: 'epico', atk: 17,
    description: 'Forjada com o olhar de um ciclope. Corta até sombra.' },
  { id: 'capacete_minerador', value: 25, name: 'Capacete com Lampião', kind: 'armadura', rarity: 'incomum', def: 7,
    description: 'Ilumina o caminho e protege o cocuruto.' },
  { id: 'cota_cristal', value: 65, name: 'Cota de Cristal', kind: 'armadura', rarity: 'raro', def: 11,
    description: 'Brilha azul no escuro. Assusta morcegos.' },
];

/** O que a Lavagem & Cia. vende (preço em ouro). Comprar caro e vender barato drena ouro da economia. */
export const SHOP: { itemId: string; price: number }[] = [
  { itemId: 'pocao_lavagem', price: 12 },
  { itemId: 'graveto_afiado', price: 30 },
  { itemId: 'colete_sapo', price: 40 },
];

/** Receitas da Ferraria da Brasa: materiais das caçadas + ouro viram equipamento. */
export const RECIPES: { itemId: string; gold: number; mats: Record<string, number> }[] = [
  { itemId: 'adaga_gosmenta', gold: 20, mats: { gosma_lodo: 10, esporo_brilhante: 2 } },
  { itemId: 'capa_musgo', gold: 25, mats: { esporo_brilhante: 6, gosma_lodo: 6 } },
  { itemId: 'cajado_brejo', gold: 60, mats: { coracao_lodo: 3, esporo_brilhante: 4 } },
  { itemId: 'picareta_velha', gold: 30, mats: { minerio_ferro: 8 } },
  { itemId: 'capacete_minerador', gold: 40, mats: { minerio_ferro: 10, cristal_azul: 2 } },
  { itemId: 'machado_minerador', gold: 90, mats: { minerio_ferro: 15, cristal_azul: 4 } },
  { itemId: 'cota_cristal', gold: 110, mats: { cristal_azul: 8, minerio_ferro: 10 } },
  { itemId: 'lamina_ciclope', gold: 200, mats: { olho_ciclope: 3, cristal_azul: 6 } },
];

export const ITEMS = Object.fromEntries(ITEM_LIST.map((i) => [i.id, i])) as Record<string, ItemDef>;

export function slotOf(item: ItemDef): Slot | null {
  return item.kind === 'arma' || item.kind === 'armadura' ? item.kind : null;
}
