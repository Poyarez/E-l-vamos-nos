import { WEAPON_ART, type WeaponArt } from './weaponart.ts';
export type Rarity = 'comum' | 'incomum' | 'raro' | 'epico' | 'lendario';
import { seasonItems } from './seasons.ts';
import type { ClassId } from './classes.ts';
import type { TalentStat } from './talents.ts';
import { ARSENAL, type Element, type Trait } from './arsenal.ts';
import type { Skill } from './classes.ts';
import { BUILD_ITEMS, BUILD_RECIPES } from './classItems.ts';
import { GEAR_ITEMS, GEAR_RECIPES, type ArmorType, type GearSlot } from './gear.ts';

export type ItemKind = 'material' | 'consumivel' | 'arma' | 'armadura' | 'amuleto';
export type Slot = 'arma' | 'peito' | 'amuleto' | GearSlot | 'mascote' | 'montaria' | 'cosmetico' | 'traje';
/** ordem da ficha: coluna esquerda, coluna direita, mãos */
export const SLOTS: Slot[] = ['cabeca', 'amuleto', 'ombros', 'capa', 'peito', 'maos', 'cintura', 'pernas', 'pes', 'anel', 'berloque', 'arma', 'secundaria', 'mascote', 'montaria', 'cosmetico', 'traje'];
export const SLOT_NAME: Record<Slot, string> = {
  cabeca: 'Cabeça', amuleto: 'Pescoço', ombros: 'Ombros', capa: 'Capa', peito: 'Peito', maos: 'Mãos', cintura: 'Cintura',
  pernas: 'Pernas', pes: 'Pés', anel: 'Anel', berloque: 'Berloque', arma: 'Arma', secundaria: 'Mão secundária', mascote: 'Mascote', montaria: 'Montaria', cosmetico: 'Cosmético', traje: 'Traje',
};

export interface ItemDef {
  id: string;
  name: string;
  kind: ItemKind;
  rarity: Rarity;
  description: string;
  atk?: number;
  def?: number;
  heal?: number; // fração da vida máxima
  /** atributos de build, nas mesmas unidades dos talentos */
  bonus?: Partial<Record<TalentStat, number>>;
  /** arma: elemento, traço de ataque e habilidade própria (dispara junto com as outras) */
  element?: Element;
  trait?: Trait;
  wskill?: Skill;
  /** só estas classes podem equipar */
  classes?: ClassId[];
  /** espaço quando não é o padrão do tipo (armadura vai no peito, amuleto no pescoço) */
  slot?: Slot;
  /** tipo de armadura: cada classe veste o seu e os mais leves */
  armor?: ArmorType;
  /** profissão que cria (quando não dá para deduzir pelo tipo) */
  prof?: string;
  /** mascote: textura do bichinho que segue o porquinho */
  pet?: string;
  /** montaria: textura do bicho que carrega o porquinho */
  mount?: string;
  /** cosmético: cor que tinge o porquinho (0xRRGGBB) */
  tint?: number;
  /** traje: gira a cor das roupas (graus de matiz) e põe um chapéu opcional */
  outfit?: { hue: number; hat?: 'coroa' | 'cartola' | 'festa'; style?: 'listras' | 'xadrez' | 'placas' | 'borda'; cape?: string };
  /** item exclusivo de temporada: a loja não compra */
  unique?: boolean;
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
  { id: 'pocao_fermentada', value: 20, name: 'Poção de Lavagem Fermentada', kind: 'consumivel', rarity: 'raro', heal: 0.7,
    description: 'Fermentada com coração de lodo. Recupera 70% da vida.' },
  { id: 'elixir_ancestral', value: 60, name: 'Elixir Ancestral', kind: 'consumivel', rarity: 'epico', heal: 1,
    description: 'Brilha no escuro e cheira a templo. Recupera toda a vida.' },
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
  { id: 'presa_javali', value: 6, name: 'Presa de Javali', kind: 'material', rarity: 'comum',
    description: 'Curva, amarelada e muito pontuda.' },
  { id: 'pele_urso', value: 10, name: 'Pele de Urso', kind: 'material', rarity: 'incomum',
    description: 'Quente, grossa e com cheiro de caverna.' },
  { id: 'coroa_javali', value: 50, name: 'Coroa Amassada do Rei', kind: 'material', rarity: 'raro',
    description: 'Prova de que você derrubou o Rei Javali. Ele tem outras.' },
  { id: 'elmo_presas', value: 70, name: 'Elmo de Presas', kind: 'armadura', rarity: 'raro', def: 14,
    description: 'Duas presas enormes na testa. Ninguém chega perto.' },
  { id: 'machado_presas', value: 80, name: 'Machado de Presas', kind: 'arma', rarity: 'raro', atk: 16,
    description: 'Lâmina feita de presa de javali. Morde de volta.' },
  { id: 'manto_rei', value: 220, name: 'Manto do Rei Javali', kind: 'armadura', rarity: 'epico', def: 19,
    description: 'Pesado, real e um pouco babado.' },
  { id: 'cetro_rei', value: 240, name: 'Cetro do Rei Javali', kind: 'arma', rarity: 'epico', atk: 23,
    description: 'O Rei usava para coçar as costas. Você usa para outra coisa.' },
  // Fortaleza
  { id: 'essencia_sombria', value: 10, name: 'Essência Sombria', kind: 'material', rarity: 'comum', description: 'Fumaça escura que não sai do frasco.' },
  { id: 'olho_vigia', value: 16, name: 'Olho Vigia', kind: 'material', rarity: 'incomum', description: 'Continua vigiando você. Mesmo dentro da mochila.' },
  { id: 'chifre_demonio', value: 80, name: 'Chifre do Ciclope Demônio', kind: 'material', rarity: 'raro', description: 'Quente ao toque. Cheira a enxofre.' },
  { id: 'espada_sombria', value: 110, name: 'Espada Sombria', kind: 'arma', rarity: 'raro', atk: 21, description: 'A lâmina engole a luz da tocha.' },
  { id: 'armadura_sombria', value: 105, name: 'Armadura Sombria', kind: 'armadura', rarity: 'raro', def: 18, description: 'Placas negras da guarda caída.' },
  { id: 'machado_demonio', value: 300, name: 'Machado do Demônio', kind: 'arma', rarity: 'epico', atk: 28, description: 'Feito com o chifre do Ciclope. Ainda resmunga.' },
  { id: 'couraca_demonio', value: 290, name: 'Couraça do Demônio', kind: 'armadura', rarity: 'epico', def: 24, description: 'Pesada como a culpa de quem derrubou o Rei.' },
  // Vulcão
  { id: 'brasa_viva', value: 14, name: 'Brasa Viva', kind: 'material', rarity: 'comum', description: 'Nunca apaga. Nem na lavagem.' },
  { id: 'escama_magma', value: 22, name: 'Escama de Magma', kind: 'material', rarity: 'incomum', description: 'Dura como pedra, quente como forno.' },
  { id: 'nucleo_brasa', value: 120, name: 'Núcleo da Brasa', kind: 'material', rarity: 'raro', description: 'O coração da Brasa Ancestral. Pulsa em laranja.' },
  { id: 'lamina_magma', value: 160, name: 'Lâmina de Magma', kind: 'arma', rarity: 'raro', atk: 27, description: 'Corta e cauteriza ao mesmo tempo.' },
  { id: 'armadura_escamas', value: 150, name: 'Armadura de Escamas', kind: 'armadura', rarity: 'raro', def: 23, description: 'Escamas de dragãozinho costuradas a fogo.' },
  { id: 'espada_ancestral', value: 420, name: 'Espada da Brasa Ancestral', kind: 'arma', rarity: 'epico', atk: 35, description: 'A lâmina ainda solta faíscas.' },
  { id: 'manto_chamas', value: 400, name: 'Manto de Chamas', kind: 'armadura', rarity: 'epico', def: 30, description: 'Esquenta no inverno. E no verão também.' },
  // Templo
  { id: 'pena_sabia', value: 20, name: 'Pena Sábia', kind: 'material', rarity: 'comum', description: 'Dizem que escreve sozinha.' },
  { id: 'escama_serpente', value: 30, name: 'Escama de Serpente', kind: 'material', rarity: 'incomum', description: 'Brilha em verde quando alguém mente.' },
  { id: 'essencia_ancestral', value: 200, name: 'Essência Ancestral', kind: 'material', rarity: 'epico', description: 'Um pedacinho do espírito mais antigo do mundo.' },
  { id: 'cajado_templo', value: 220, name: 'Cajado do Templo', kind: 'arma', rarity: 'raro', atk: 33, description: 'Esculpido na madeira das colunas do templo.' },
  { id: 'tunica_templo', value: 210, name: 'Túnica do Templo', kind: 'armadura', rarity: 'raro', def: 28, description: 'Leve como pena, firme como pedra.' },
  { id: 'lamina_espiritual', value: 560, name: 'Lâmina Espiritual', kind: 'arma', rarity: 'epico', atk: 42, description: 'Só aparece por inteiro quando acerta.' },
  { id: 'veste_espiritual', value: 540, name: 'Veste Espiritual', kind: 'armadura', rarity: 'epico', def: 36, description: 'Os golpes passam através. Quase sempre.' },
  { id: 'presa_fundador', value: 1500, name: 'Presa Dourada do Fundador', kind: 'arma', rarity: 'lendario', atk: 50, description: 'A arma da estátua da praça. Agora é sua.' },
  { id: 'manto_fundador', value: 1500, name: 'Manto do Fundador', kind: 'armadura', rarity: 'lendario', def: 44, description: 'O manto de quem fundou o chiqueiro.' },
];

/** O que a Lavagem & Cia. vende (preço em ouro). Comprar caro e vender barato drena ouro da economia. */
export const SHOP: { itemId: string; price: number }[] = [
  { itemId: 'pocao_lavagem', price: 12 },
  { itemId: 'graveto_afiado', price: 30 },
  { itemId: 'colete_sapo', price: 40 },
  { itemId: 'amuleto_sorte', price: 150 },
  { itemId: 'pet_pintinho', price: 250 },
  { itemId: 'pet_galinha', price: 600 },
  { itemId: 'mont_vaca', price: 1500 },
  { itemId: 'traje_carmesim', price: 2500 },
  { itemId: 'traje_esmeralda', price: 2500 },
  { itemId: 'traje_cartola', price: 4000 },
  { itemId: 'traje_circo', price: 3000 },
  { itemId: 'traje_xadrez', price: 3500 },
  { itemId: 'traje_placas', price: 6000 },
  { itemId: 'traje_realeza', price: 9000 },
];

/** Trajes: roupas de outra cor (e chapéu). Os da loja são para sempre; os de temporada, não. */
const OUTFITS: ItemDef[] = [
  { id: 'traje_carmesim', name: 'Traje Carmesim', kind: 'amuleto', slot: 'traje', rarity: 'incomum', value: 600, outfit: { hue: 330 }, description: 'Cosmético. Roupas vermelho-vivo. Vendido na Lavagem & Cia.' },
  { id: 'traje_esmeralda', name: 'Traje Esmeralda', kind: 'amuleto', slot: 'traje', rarity: 'incomum', value: 600, outfit: { hue: 110 }, description: 'Cosmético. Roupas verde-esmeralda. Vendido na Lavagem & Cia.' },
  { id: 'traje_cartola', name: 'Traje de Gala com Cartola', kind: 'amuleto', slot: 'traje', rarity: 'raro', value: 1000, outfit: { hue: 250, hat: 'cartola' }, description: 'Cosmético. Roupas azul-noite e uma cartola elegante. Vendido na Lavagem & Cia.' },
  { id: 'traje_circo', name: 'Traje de Circo', kind: 'amuleto', slot: 'traje', rarity: 'raro', value: 800, outfit: { hue: 20, style: 'listras', hat: 'festa' }, description: 'Cosmético. Listras alegres e chapéu de festa. Vendido na Lavagem & Cia.' },
  { id: 'traje_xadrez', name: 'Manto Xadrez', kind: 'amuleto', slot: 'traje', rarity: 'raro', value: 900, outfit: { hue: 200, style: 'xadrez', cape: '#3b6ea5' }, description: 'Cosmético. Roupa xadrez com capa azul. Vendido na Lavagem & Cia.' },
  { id: 'traje_placas', name: 'Armadura de Placas Polida', kind: 'amuleto', slot: 'traje', rarity: 'epico', value: 1500, outfit: { hue: 0, style: 'placas', cape: '#8c2f39' }, description: 'Cosmético. Aço polido com rebites e capa carmim. Vendida na Lavagem & Cia.' },
  { id: 'traje_realeza', name: 'Traje da Realeza', kind: 'amuleto', slot: 'traje', rarity: 'epico', value: 2000, outfit: { hue: 285, style: 'borda', hat: 'coroa', cape: '#6a2c91' }, description: 'Cosmético. Veludo roxo com debrum dourado, coroa e capa. Vendido na Lavagem & Cia.' },
];

/** Como a arma aparece na mão do porquinho: forma pelo nome, cor da gema pela raridade. */
export function weaponLook(id?: string): { shape: 'espada' | 'cajado' | 'machado' | 'arco'; gem: string; icon: number; id: string; art?: WeaponArt; element?: string; kind?: string } | undefined {
  const it = id ? ITEMS[id] : undefined;
  if (!it || it.kind !== 'arma') return undefined;
  const n = it.name.toLowerCase();
  const shape = /cajado|varinha|rel[ií]quia|bast[aã]o|graveto/.test(n) ? 'cajado' : /machado|picareta|martelo/.test(n) ? 'machado' : /arco|besta/.test(n) ? 'arco' : 'espada';
  // ícone do pacote Cute Fantasy (cf/tools.png): arco 0, lança 1, picareta 2, machado 3, espada 4, martelo 6, bastão 7, tocha 9
  const icon = /picareta/.test(n) ? 2 : /machado/.test(n) ? 3 : /martelo/.test(n) ? 6 : /arco|besta/.test(n) ? 0 : /grim[oó]rio|defumado|magma|brasa/.test(n) ? 9 : /cetro|lan[cç]a/.test(n) ? 1 : /cajado|totem|graveto|rel[ií]quia/.test(n) ? 7 : 4;
  const art = WEAPON_ART[it.id];
  return { shape, gem: RARITY[it.rarity].color, icon, id: it.id, art, kind: art?.kind ?? shape, ...(it.element ? { element: it.element } : {}) };
}

/** Montarias: o porquinho anda montado (na vila para todo mundo ver e na caçada). */
const MOUNTS: ItemDef[] = [
  { id: 'mont_vaca', name: 'Vaca Mansa', kind: 'amuleto', slot: 'montaria', rarity: 'incomum', value: 400, mount: 'an-cow', bonus: { gold: 4 }, description: 'Montaria. Passo tranquilo, bolso cheio. Vendida na Lavagem & Cia.' },
  { id: 'mont_javali', name: 'Javali de Guerra', kind: 'amuleto', slot: 'montaria', rarity: 'epico', value: 700, mount: 'mon-javali', bonus: { xp: 5, crit: 1 }, description: 'Montaria. Cai dos Javalis da Guarda (raro) e do Rei Javali.' },
];

/** Mascotes: seguem o porquinho na vila e na caçada; bônus pequeno, para não virar obrigação. */
const PETS: ItemDef[] = [
  { id: 'pet_pintinho', name: 'Franguinha Caipira', kind: 'amuleto', slot: 'mascote', rarity: 'comum', value: 60, pet: 'an-chicken_brown', bonus: { xp: 2 }, description: 'Mascote. Vendida na Lavagem & Cia.' },
  { id: 'pet_galinha', name: 'Galinha Pintadinha', kind: 'amuleto', slot: 'mascote', rarity: 'incomum', value: 150, pet: 'an-chicken', bonus: { gold: 3 }, description: 'Mascote. Cisca moedas pelo caminho. Vendida na Lavagem & Cia.' },
  { id: 'pet_lodinho', name: 'Lodinho de Estimação', kind: 'amuleto', slot: 'mascote', rarity: 'raro', value: 200, pet: 'mon-lodinho', bonus: { regen: 3 }, description: 'Mascote. Um lodinho que resolveu gostar de você. Raro nos lodos do Bosque.' },
  { id: 'pet_leitao', name: 'Leitão Negro', kind: 'amuleto', slot: 'mascote', rarity: 'epico', value: 500, pet: 'an-pig_black', bonus: { xp: 3, gold: 3 }, description: 'Mascote. Herdeiro do Rei Javali (cai dele, às vezes).' },
  { id: 'pet_gato', name: 'Gato do Celeiro', kind: 'amuleto', slot: 'mascote', rarity: 'epico', value: 500, pet: 'an-cat', bonus: { crit: 2 }, description: 'Mascote. Só aparece para quem dá o maior dano num Chefe da Live.' },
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
  { itemId: 'elmo_presas', gold: 120, mats: { presa_javali: 12, pele_urso: 4 } },
  { itemId: 'machado_presas', gold: 140, mats: { presa_javali: 15, minerio_ferro: 10 } },
  { itemId: 'manto_rei', gold: 300, mats: { coroa_javali: 3, pele_urso: 10 } },
  { itemId: 'cetro_rei', gold: 350, mats: { coroa_javali: 4, presa_javali: 20, olho_ciclope: 2 } },
  { itemId: 'espada_sombria', gold: 250, mats: { essencia_sombria: 20, olho_vigia: 5 } },
  { itemId: 'armadura_sombria', gold: 240, mats: { essencia_sombria: 18, pele_urso: 6 } },
  { itemId: 'machado_demonio', gold: 600, mats: { chifre_demonio: 4, essencia_sombria: 25 } },
  { itemId: 'couraca_demonio', gold: 580, mats: { chifre_demonio: 4, olho_vigia: 10 } },
  { itemId: 'lamina_magma', gold: 400, mats: { brasa_viva: 25, escama_magma: 6 } },
  { itemId: 'armadura_escamas', gold: 380, mats: { escama_magma: 12, brasa_viva: 10 } },
  { itemId: 'espada_ancestral', gold: 900, mats: { nucleo_brasa: 5, escama_magma: 15 } },
  { itemId: 'manto_chamas', gold: 850, mats: { nucleo_brasa: 5, brasa_viva: 30 } },
  { itemId: 'cajado_templo', gold: 600, mats: { pena_sabia: 30, escama_serpente: 8 } },
  { itemId: 'tunica_templo', gold: 580, mats: { escama_serpente: 14, pena_sabia: 15 } },
  { itemId: 'lamina_espiritual', gold: 1400, mats: { essencia_ancestral: 5, escama_serpente: 20 } },
  { itemId: 'veste_espiritual', gold: 1300, mats: { essencia_ancestral: 5, pena_sabia: 40 } },
  // lendários: a meta de longo prazo, junta um pouco de cada chefe
  { itemId: 'presa_fundador', gold: 5000, mats: { essencia_ancestral: 15, nucleo_brasa: 10, chifre_demonio: 10, coroa_javali: 10 } },
  { itemId: 'manto_fundador', gold: 5000, mats: { essencia_ancestral: 15, nucleo_brasa: 10, chifre_demonio: 10, olho_ciclope: 10 } },
];

RECIPES.push(...BUILD_RECIPES, ...GEAR_RECIPES,
  // Alquimia
  { itemId: 'pocao_lavagem', gold: 2, mats: { gosma_lodo: 4, esporo_brilhante: 1 } },
  { itemId: 'pocao_fermentada', gold: 15, mats: { coracao_lodo: 1, cristal_azul: 2, esporo_brilhante: 3 } },
  { itemId: 'elixir_ancestral', gold: 60, mats: { escama_serpente: 2, brasa_viva: 4, pena_sabia: 3, comp_joalheria_5: 1 } },
);
// peças antigas que não são do peito
for (const [id, slot] of [['capacete_minerador', 'cabeca'], ['elmo_presas', 'cabeca'], ['capa_musgo', 'capa'], ['manto_rei', 'capa'], ['manto_chamas', 'capa'], ['manto_fundador', 'capa']] as const) ITEM_LIST.find((i) => i.id === id)!.slot = slot;
export const ITEMS = Object.fromEntries([...ITEM_LIST, ...BUILD_ITEMS, ...ARSENAL, ...GEAR_ITEMS, ...PETS, ...MOUNTS, ...OUTFITS, ...seasonItems()].map((i) => [i.id, i])) as Record<string, ItemDef>;

export function slotOf(item: ItemDef): Slot | null {
  if (item.slot) return item.slot;
  return item.kind === 'arma' ? 'arma' : item.kind === 'armadura' ? 'peito' : item.kind === 'amuleto' ? 'amuleto' : null;
}
