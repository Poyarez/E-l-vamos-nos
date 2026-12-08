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
  { cls: 'guerreiro', id: 'espada_justa', name: 'Espada do Duelista', atk: 24, bonus: { crit: 6, dodge: 4 }, trait: 'execucao', skill: sk('Estocada', 'Estocada precisa no inimigo da frente.', 'golpe', 3.2, 8000), text: 'Leve e veloz: para quem luta com técnica.', from: 'toupeira', chance: 0.03 },
  { cls: 'guerreiro', id: 'machado_brasa', name: 'Machado de Brasa', atk: 29, bonus: { atk: 5, def: -4 }, element: 'fogo', trait: 'queimar', skill: sk('Redemoinho Flamejante', 'Giro de fogo em todos.', 'area', 1.8, 11000), text: 'Fúria em chamas: ataque alto, guarda baixa.', from: 'lagarto_brasa', chance: 0.02 },
  { cls: 'guerreiro', id: 'espada_tita', name: 'Espada Titã', atk: 38, bonus: { haste: -15, hp: 8 }, trait: 'perfurar', skill: sk('Golpe Titânico', 'Um golpe lentíssimo e esmagador.', 'golpe', 4.6, 12000), text: 'Pesadíssima: poucos golpes, cada um um terremoto.', from: 'rei_javali', chance: 0.04 },
  { cls: 'paladino', id: 'espada_aurora', name: 'Espada da Aurora', atk: 25, bonus: { regen: 6, def: 4 }, element: 'sagrado', trait: 'ceifar', skill: sk('Cura da Aurora', 'Uma onda de luz cura o paladino.', 'cura', 0.35, 11000), text: 'Cada abate renova o juramento.', from: 'caveira', chance: 0.02 },
  { cls: 'paladino', id: 'martelo_gelo', name: 'Martelo da Geada', atk: 28, bonus: { def: 8, haste: -5 }, element: 'gelo', trait: 'atordoar', skill: sk('Marreta Gélida', 'Atordoa todos por 2,5s.', 'atordoa', 1.4, 13000, 2), text: 'O muro que congela quem chega perto.', from: 'urso', chance: 0.02 },
  { cls: 'paladino', id: 'lamina_cruzada', name: 'Lâmina da Cruzada', atk: 30, bonus: { atk: 5, skill: 6, def: -5 }, element: 'sagrado', trait: 'perfurar', skill: sk('Cruzada', 'Queima os impuros por 4 golpes.', 'dot', 0.7, 10000, 4), text: 'Tudo no ataque, nada na defesa.', from: 'ciclope_demonio', chance: 0.02 },
  { cls: 'cacador', id: 'arco_gelo', name: 'Arco de Gelo Eterno', atk: 24, bonus: { crit: 4, def: 3 }, element: 'gelo', trait: 'atordoar', skill: sk('Flecha Congelante', 'Prende todos por 2s.', 'atordoa', 1.2, 12000, 2), text: 'A flecha congela o que acerta.', from: 'urso', chance: 0.02 },
  { cls: 'cacador', id: 'arco_trovao', name: 'Arco do Relâmpago', atk: 23, bonus: { haste: 12 }, element: 'raio', trait: 'corrente', skill: sk('Tempestade de Flechas', 'Seis flechas seguidas.', 'combo', 0.7, 9000, 6), text: 'Rajada de flechas elétricas.', from: 'fera', chance: 0.03 },
  { cls: 'cacador', id: 'arco_cacador_fantasma', name: 'Arco Fantasma', atk: 28, bonus: { crit: 8, dodge: 4, hp: -6 }, element: 'sombra', trait: 'execucao', skill: sk('Tiro Fantasma', 'Disparo que atravessa tudo.', 'golpe', 4.0, 11000), text: 'Mira de elite: ninguém escapa do último tiro.', from: 'caveira_sombria', chance: 0.02 },
  { cls: 'ladino', id: 'adagas_fogo', name: 'Adagas Incendiárias', atk: 22, bonus: { haste: 8, crit: 3 }, element: 'fogo', trait: 'queimar', skill: sk('Corte Flamejante', 'Queima todos os inimigos.', 'dot', 0.6, 9000, 4), text: 'Cada corte deixa uma brasa.', from: 'chama_viva', chance: 0.02 },
  { cls: 'ladino', id: 'lamina_sangue', name: 'Lâmina Rubra', atk: 23, bonus: { leech: 4, crit: 4 }, trait: 'sangrar', skill: sk('Retalhar', 'Cinco cortes rápidos.', 'combo', 0.75, 9000, 5), text: 'Quanto mais sangra, mais cura.', from: 'morcego', chance: 0.03 },
  { cls: 'ladino', id: 'adaga_assassina', name: 'Adaga do Assassino', atk: 30, bonus: { crit: 10, hp: -8 }, trait: 'execucao', skill: sk('Assassinar', 'Golpe mortal no inimigo da frente.', 'golpe', 4.4, 12000), text: 'Vidro e veneno: letal e frágil.', from: 'ciclope_demonio', chance: 0.02 },
  { cls: 'mago', id: 'cajado_trovao', name: 'Cajado da Tempestade', atk: 23, bonus: { skill: 10, haste: 5 }, element: 'raio', trait: 'corrente', skill: sk('Raio em Cadeia', 'Raio que pula entre todos.', 'area', 1.6, 9000), text: 'Raios que saltam de alvo em alvo.', from: 'coruja', chance: 0.02 },
  { cls: 'mago', id: 'cajado_arcano', name: 'Cajado do Arquimago', atk: 20, bonus: { skill: 18, cd: 10, hp: -6 }, trait: 'perfurar', skill: sk('Barreira Arcana', 'Escudo mágico poderoso.', 'escudo', 0.4, 14000), text: 'Mais magia, menos corpo.', from: 'olho_vigia', chance: 0.02 },
  { cls: 'mago', id: 'varinha_venenosa', name: 'Varinha Peçonhenta', atk: 21, bonus: { skill: 8, xp: 8 }, element: 'veneno', trait: 'envenenar', skill: sk('Nuvem Venenosa', 'Veneno forte em todos.', 'dot', 0.6, 10000, 5), text: 'Magia lenta e cruel.', from: 'serpente', chance: 0.02 },
  { cls: 'bruxo', id: 'cajado_ossos', name: 'Cajado de Ossos', atk: 25, bonus: { leech: 3, hp: 6 }, element: 'sombra', trait: 'sangrar', skill: sk('Maldição', 'Apodrece todos por 5 golpes.', 'dot', 0.55, 10000, 5), text: 'Maldições que corroem e curam.', from: 'caveira', chance: 0.03 },
  { cls: 'bruxo', id: 'grimorio_caos', name: 'Grimório do Caos', atk: 22, bonus: { skill: 16, crit: 4, def: -6 }, element: 'fogo', trait: 'queimar', skill: sk('Cataclismo', 'Explosão devastadora em todos.', 'area', 2.2, 12000), text: 'Poder demais para o corpo.', from: 'ciclope_demonio', chance: 0.02 },
  { cls: 'bruxo', id: 'cetro_demonio', name: 'Cetro do Demônio', atk: 28, bonus: { def: 8, hp: 8, haste: -6 }, element: 'sombra', trait: 'ceifar', skill: sk('Pele Demoníaca', 'Escudo infernal.', 'escudo', 0.35, 13000), text: 'Um demônio lento e resistente.', from: 'ciclope_demonio', chance: 0.02 },
  { cls: 'sacerdote', id: 'maca_santa', name: 'Maça Santa', atk: 24, bonus: { def: 6, hp: 8 }, element: 'sagrado', trait: 'atordoar', skill: sk('Escudo da Fé', 'Escudo de luz resistente.', 'escudo', 0.4, 13000), text: 'Para o sacerdote que aguenta o tranco.', from: 'alma_penada', chance: 0.02 },
  { cls: 'sacerdote', id: 'cajado_sombra_sac', name: 'Cajado do Penitente', atk: 25, bonus: { atk: 5, leech: 3 }, element: 'sombra', trait: 'sangrar', skill: sk('Palavra Sombria', 'Corrói a vida de todos.', 'dot', 0.5, 10000, 5), text: 'Fé sombria: cura machucando.', from: 'caveira_sombria', chance: 0.02 },
  { cls: 'xama', id: 'totem_fogo', name: 'Totem de Magma', atk: 26, bonus: { atk: 4, haste: 4 }, element: 'fogo', trait: 'queimar', skill: sk('Erupção', 'Lava em todos.', 'area', 1.8, 11000), text: 'Calor do vulcão num pedaço de madeira.', from: 'brasa_ancestral', chance: 0.02 },
  { cls: 'xama', id: 'totem_gelo', name: 'Totem Glacial', atk: 22, bonus: { def: 6, regen: 6 }, element: 'gelo', trait: 'atordoar', skill: sk('Névoa Gélida', 'Congela todos por 2s.', 'atordoa', 1.0, 12000, 2), text: 'Segura o inimigo no lugar.', from: 'javali', chance: 0.02 },
  { cls: 'xama', id: 'totem_espirito', name: 'Totem Ancestral', atk: 24, bonus: { regen: 8, skill: 8 }, element: 'sagrado', trait: 'ceifar', skill: sk('Espírito Curador', 'Os ancestrais curam o xamã.', 'cura', 0.35, 10000), text: 'Os ancestrais cuidam de quem os honra.', from: 'espirito_ancestral', chance: 0.02 },
  { cls: 'druida', id: 'cajado_fogo_druida', name: 'Cajado Solar', atk: 25, bonus: { skill: 8, atk: 4 }, element: 'fogo', trait: 'queimar', skill: sk('Raio de Sol', 'Queima todos por 4 golpes.', 'dot', 0.6, 10000, 4), text: 'O druida queimado de sol.', from: 'dragaozinho', chance: 0.02 },
  { cls: 'druida', id: 'cajado_geada_druida', name: 'Cajado do Inverno', atk: 21, bonus: { def: 6, hp: 6, regen: 4 }, element: 'gelo', trait: 'atordoar', skill: sk('Pele de Casca', 'Casca grossa protege o druida.', 'escudo', 0.35, 13000), text: 'Resistir ao inverno também é uma arte.', from: 'urso', chance: 0.02 },
  { cls: 'monge', id: 'luvas_gelo', name: 'Manoplas de Gelo', atk: 22, bonus: { def: 4, dodge: 4 }, element: 'gelo', trait: 'atordoar', skill: sk('Toque Gélido', 'Atordoa todos por 2s.', 'atordoa', 1.2, 12000, 2), text: 'Cada soco congela um pouquinho.', from: 'javali', chance: 0.02 },
  { cls: 'monge', id: 'bastao_veneno', name: 'Bastão da Víbora', atk: 21, bonus: { haste: 8, dodge: 3 }, element: 'veneno', trait: 'envenenar', skill: sk('Mordida da Víbora', 'Veneno forte no alvo.', 'dot', 0.9, 9000, 5), text: 'Rápido como cobra.', from: 'serpente', chance: 0.02 },
  { cls: 'monge', id: 'punhos_sagrados', name: 'Punhos Sagrados', atk: 25, bonus: { regen: 6, leech: 3 }, element: 'sagrado', trait: 'ceifar', skill: sk('Palma Curativa', 'Golpe que cura o monge.', 'dreno', 2.4, 9000), text: 'Cada pancada alivia a dor.', from: 'alma_penada', chance: 0.02 },
];

export const ARSENAL: ItemDef[] = LIST.map((w) => ({
  id: w.id, name: w.name, kind: 'arma', rarity: 'raro', value: 90, atk: w.atk, classes: [w.cls], bonus: w.bonus,
  element: w.element, trait: w.trait, wskill: w.skill, description: w.text,
}));
/** Onde cada arma cai (registrado nos monstros em world.ts). */
export const ARSENAL_DROPS = LIST.map((w) => ({ monster: w.from, itemId: w.id, chance: w.chance }));
