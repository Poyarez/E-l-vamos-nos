// Arsenal: armas com elemento, traço (efeito no ataque automático) e habilidade própria, para builds diferentes.
// O elemento vale nos ataques da arma e na habilidade dela; monstros têm fraqueza/resistência (MON_ELEM).
import type { ClassId, Skill } from './classes.ts';
import type { ItemDef } from './items.ts';
import type { TalentStat } from './talents.ts';

export type Element = 'fogo' | 'gelo' | 'raio' | 'veneno' | 'sagrado' | 'sombra';
export const ELEMENTS: Record<Element, { name: string; color: string }> = {
  fogo: { name: 'Fogo', color: '#ff7a3a' }, gelo: { name: 'Gelo', color: '#7ad7ff' }, raio: { name: 'Raio', color: '#ffe14a' },
  veneno: { name: 'Veneno', color: '#7cd44a' }, sagrado: { name: 'Sagrado', color: '#fff2a8' }, sombra: { name: 'Sombra', color: '#b07cff' },
};
export const ELEM_WEAK = 1.4, ELEM_RESIST = 0.7;

export type Trait = 'sangrar' | 'envenenar' | 'queimar' | 'atordoar' | 'perfurar' | 'corrente' | 'execucao' | 'ceifar';
/** Chance por ataque (quando tem) e texto. Números usados em hunt.ts. */
export const TRAITS: Record<Trait, { name: string; chance: number; text: string }> = {
  sangrar: { name: 'Sangrar', chance: 0.3, text: '30%: sangramento (3 golpes de 30% do ataque).' },
  envenenar: { name: 'Envenenar', chance: 0.35, text: '35%: veneno (4 golpes de 22% do ataque).' },
  queimar: { name: 'Queimar', chance: 0.3, text: '30%: queimadura (3 golpes de 35% do ataque).' },
  atordoar: { name: 'Atordoar', chance: 0.18, text: '18%: atordoa o alvo por 1,5s.' },
  perfurar: { name: 'Perfurar', chance: 0, text: 'Ignora 40% da defesa do alvo.' },
  corrente: { name: 'Corrente', chance: 0.3, text: '30%: o golpe salta para outro inimigo (60% do dano).' },
  execucao: { name: 'Execução', chance: 0, text: '+60% de dano em inimigos com menos de 30% de vida.' },
  ceifar: { name: 'Ceifar', chance: 0, text: 'Cada abate cura 5% da vida.' },
};

/** Fraqueza (x1,4) e resistência (x0,7) de cada monstro. */
export const MON_ELEM: Record<string, { weak?: Element; resist?: Element }> = {
  lodinho: { weak: 'fogo', resist: 'veneno' }, cogumelo_bravo: { weak: 'fogo', resist: 'veneno' }, lodo_anciao: { weak: 'fogo', resist: 'veneno' },
  toupeira: { weak: 'raio' }, morcego: { weak: 'raio', resist: 'sombra' }, caveira: { weak: 'sagrado', resist: 'veneno' },
  ciclope: { weak: 'raio', resist: 'gelo' }, javali: { weak: 'fogo', resist: 'gelo' }, urso: { weak: 'fogo', resist: 'gelo' },
  fera: { weak: 'raio' }, rei_javali: { weak: 'gelo', resist: 'fogo' }, caveira_sombria: { weak: 'sagrado', resist: 'sombra' },
  olho_vigia: { weak: 'raio', resist: 'sagrado' }, alma_penada: { weak: 'sagrado', resist: 'sombra' }, ciclope_demonio: { weak: 'gelo', resist: 'fogo' },
  chama_viva: { weak: 'gelo', resist: 'fogo' }, dragaozinho: { weak: 'gelo', resist: 'fogo' }, lagarto_brasa: { weak: 'gelo', resist: 'fogo' },
  brasa_ancestral: { weak: 'gelo', resist: 'fogo' }, serpente: { weak: 'fogo', resist: 'veneno' }, coruja: { weak: 'raio' },
  fogo_fatuo: { weak: 'gelo', resist: 'fogo' }, espirito_ancestral: { weak: 'sombra', resist: 'sagrado' },
};
export function elemMul(e: Element | undefined, monsterId: string): number {
  const m = e && MON_ELEM[monsterId];
  return !m ? 1 : m.weak === e ? ELEM_WEAK : m.resist === e ? ELEM_RESIST : 1;
}

type B = Partial<Record<TalentStat, number>>;
interface W { cls: ClassId; id: string; name: string; atk: number; bonus: B; element?: Element; trait?: Trait; skill: Skill; text: string; from: string; chance: number }
const sk = (name: string, description: string, kind: Skill['kind'], power: number, cooldownMs: number, hits?: number): Skill => ({ name, description, kind, power, cooldownMs, ...(hits ? { hits } : {}) });

const LIST: W[] = [
  { cls: 'guerreiro', id: 'espada_sangrenta', name: 'Espada Sedenta', atk: 22, bonus: { leech: 3 }, trait: 'sangrar', skill: sk('Hemorragia', 'Abre feridas em todos os inimigos.', 'dot', 0.45, 11000, 4), text: 'Lâmina serrilhada que nunca fecha a ferida.', from: 'javali', chance: 0.02 },
  { cls: 'guerreiro', id: 'machado_glacial', name: 'Machado Glacial', atk: 30, bonus: { haste: -6, def: 5 }, element: 'gelo', trait: 'atordoar', skill: sk('Racha-Gelo', 'Golpe pesado que congela todos por 2s.', 'atordoa', 2.2, 12000, 2), text: 'Pesado, lento, e deixa a plateia dura.', from: 'urso', chance: 0.02 },
  { cls: 'paladino', id: 'martelo_solar', name: 'Martelo Solar', atk: 26, bonus: { skill: 10, regen: 4 }, element: 'sagrado', trait: 'execucao', skill: sk('Sentença Solar', 'Um golpe de luz que condena o alvo.', 'golpe', 3.4, 10000), text: 'Quem fica fraco diante dele é julgado.', from: 'alma_penada', chance: 0.02 },
  { cls: 'paladino', id: 'maca_trovao', name: 'Maça do Trovão', atk: 27, bonus: { haste: 4, atk: 3 }, element: 'raio', trait: 'corrente', skill: sk('Escudo de Fé', 'Cria um escudo que absorve dano.', 'escudo', 0.3, 14000), text: 'Cada pancada faísca no vizinho.', from: 'ciclope', chance: 0.02 },
  { cls: 'cacador', id: 'balestra_pesada', name: 'Balestra Perfurante', atk: 32, bonus: { haste: -10, crit: 5 }, trait: 'perfurar', skill: sk('Virote de Aço', 'Um tiro que atravessa qualquer couraça.', 'golpe', 3.8, 10000), text: 'Devagar, mas atravessa armadura.', from: 'ciclope', chance: 0.02 },
  { cls: 'cacador', id: 'arco_peconha', name: 'Arco da Peçonha', atk: 22, bonus: { haste: 6, crit: 3 }, element: 'veneno', trait: 'envenenar', skill: sk('Chuva Tóxica', 'Envenena todos os inimigos.', 'dot', 0.4, 10000, 5), text: 'Cada flecha molhada em veneno de serpente.', from: 'serpente', chance: 0.02 },
  { cls: 'ladino', id: 'adaga_peconhenta', name: 'Adaga Peçonhenta', atk: 20, bonus: { crit: 4, haste: 8 }, element: 'veneno', trait: 'envenenar', skill: sk('Corte Tóxico', 'Golpe rápido que envenena o alvo.', 'dot', 0.9, 9000, 4), text: 'Pequena, rápida e suja.', from: 'lodo_anciao', chance: 0.03 },
  { cls: 'ladino', id: 'lamina_umbral', name: 'Lâmina Umbral', atk: 25, bonus: { crit: 6, dodge: 3 }, element: 'sombra', trait: 'execucao', skill: sk('Golpe nas Costas', 'Um golpe devastador no inimigo da frente.', 'golpe', 3.6, 10000), text: 'Termina o que já está caído.', from: 'caveira_sombria', chance: 0.02 },
  { cls: 'mago', id: 'cajado_chama', name: 'Cajado da Chama Viva', atk: 24, bonus: { skill: 12, crit: 3 }, element: 'fogo', trait: 'queimar', skill: sk('Bola de Fogo', 'Explosão em todos os inimigos.', 'area', 1.7, 11000), text: 'Tudo que toca vira brasa.', from: 'chama_viva', chance: 0.02 },
  { cls: 'mago', id: 'cajado_geada', name: 'Cajado da Geada', atk: 22, bonus: { skill: 8, def: 4, cd: 5 }, element: 'gelo', trait: 'atordoar', skill: sk('Nevasca', 'Congela todos os inimigos por 2s.', 'atordoa', 1.0, 12000, 2), text: 'O vento cortante deixa tudo lento.', from: 'olho_vigia', chance: 0.02 },
  { cls: 'bruxo', id: 'grimorio_sombrio', name: 'Grimório Sombrio', atk: 24, bonus: { leech: 4, skill: 8 }, element: 'sombra', trait: 'ceifar', skill: sk('Sifão de Almas', 'Rouba vida do inimigo da frente.', 'dreno', 2.6, 10000), text: 'Cada alma devolve um pouco de fôlego.', from: 'alma_penada', chance: 0.02 },
  { cls: 'bruxo', id: 'tocha_demoniaca', name: 'Tocha Demoníaca', atk: 26, bonus: { atk: 4, hp: -4 }, element: 'fogo', trait: 'queimar', skill: sk('Chama Infernal', 'Queima todos os inimigos por 4 turnos.', 'dot', 0.5, 11000, 4), text: 'Arde sem parar, em você também.', from: 'lagarto_brasa', chance: 0.02 },
  { cls: 'sacerdote', id: 'cajado_luz', name: 'Cajado da Aurora', atk: 16, bonus: { skill: 14, regen: 8, hp: 4 }, element: 'sagrado', skill: sk('Bênção da Aurora', 'Cura uma boa parte da vida.', 'cura', 0.3, 9000), text: 'Feito para curar, não para bater.', from: 'espirito_ancestral', chance: 0.02 },
  { cls: 'sacerdote', id: 'bastao_pregador', name: 'Bastão do Pregador', atk: 22, bonus: { def: 4, atk: 3 }, element: 'sagrado', trait: 'perfurar', skill: sk('Sermão Atordoante', 'Atordoa todos por 2s.', 'atordoa', 0.8, 12000, 2), text: 'Um sermão que ninguém quer ouvir.', from: 'caveira', chance: 0.03 },
  { cls: 'xama', id: 'totem_trovao', name: 'Totem do Trovão', atk: 25, bonus: { haste: 6, skill: 6 }, element: 'raio', trait: 'corrente', skill: sk('Relâmpago', 'Raio em todos os inimigos.', 'area', 1.6, 10000), text: 'O trovão salta de inimigo em inimigo.', from: 'coruja', chance: 0.02 },
  { cls: 'xama', id: 'totem_pantano', name: 'Totem do Pântano', atk: 20, bonus: { regen: 6, hp: 5 }, element: 'veneno', trait: 'envenenar', skill: sk('Névoa do Pântano', 'Uma névoa densa que te protege como um escudo.', 'escudo', 0.25, 13000), text: 'Cheira mal e protege bem.', from: 'cogumelo_bravo', chance: 0.03 },
  { cls: 'druida', id: 'cajado_vinhas', name: 'Cajado de Vinhas', atk: 20, bonus: { regen: 8, def: 4 }, element: 'veneno', trait: 'envenenar', skill: sk('Espinhos', 'Vinhas que envenenam todos os inimigos.', 'dot', 0.4, 10000, 5), text: 'Espinhos que crescem durante a luta.', from: 'cogumelo_bravo', chance: 0.02 },
  { cls: 'druida', id: 'cajado_lunar', name: 'Cajado Lunar', atk: 24, bonus: { skill: 10, crit: 4 }, element: 'sombra', trait: 'execucao', skill: sk('Raio Lunar', 'Um raio de luar no inimigo da frente.', 'golpe', 3.2, 9000), text: 'A lua escolhe quem já está fraco.', from: 'fogo_fatuo', chance: 0.02 },
  { cls: 'monge', id: 'bastao_tormenta', name: 'Bastão da Tormenta', atk: 23, bonus: { haste: 10 }, element: 'raio', trait: 'corrente', skill: sk('Chuva de Golpes', 'Cinco golpes seguidos.', 'combo', 0.8, 9000, 5), text: 'Cada golpe estala como um trovão.', from: 'morcego', chance: 0.03 },
  { cls: 'monge', id: 'punhos_brasa', name: 'Punhos de Brasa', atk: 24, bonus: { atk: 4, leech: 2 }, element: 'fogo', trait: 'queimar', skill: sk('Palma Ardente', 'Palma que queima o alvo.', 'dot', 1.0, 9000, 4), text: 'Mãos nuas, em brasa.', from: 'brasa_ancestral', chance: 0.02 },
];

export const ARSENAL: ItemDef[] = LIST.map((w) => ({
  id: w.id, name: w.name, kind: 'arma', rarity: 'raro', value: 90, atk: w.atk, classes: [w.cls], bonus: w.bonus,
  element: w.element, trait: w.trait, wskill: w.skill, description: w.text,
}));
/** Onde cada arma cai (registrado nos monstros em world.ts). */
export const ARSENAL_DROPS = LIST.map((w) => ({ monster: w.from, itemId: w.id, chance: w.chance }));
