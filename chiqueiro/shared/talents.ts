// Árvores de talento e de habilidades: 3 ramos por classe, 1 ponto por nível a partir do 10 (51 no nível 60).
// Cada ramo tem 7 andares e 29 pontos: passivos, 1 habilidade nova, uma ESCOLHA entre dois talentos (só um)
// e uma maestria forte que custa algo. 51 pontos fecham só um ramo: a build tem que ser pensada.
// Nós mais fundos pedem pontos gastos no mesmo ramo (TIER_REQ). Tudo é validado no servidor.
import type { ClassId, Skill, SkillKind } from './classes.ts';

/** Efeitos dos talentos, por ponto. hp/atk/def/haste/leech/skill/cd/gold/xp/dodge em %, crit e regen em pontos percentuais. */
export type TalentStat = 'hp' | 'atk' | 'def' | 'crit' | 'haste' | 'leech' | 'skill' | 'cd' | 'gold' | 'xp' | 'dodge' | 'regen';

export const STAT_LABEL: Record<TalentStat, string> = {
  hp: 'vida', atk: 'ataque', def: 'defesa', crit: 'chance de crítico', haste: 'velocidade de ataque', leech: 'do dano vira vida',
  skill: 'poder da habilidade', cd: 'menos recarga da habilidade', gold: 'ouro', xp: 'experiência', dodge: 'chance de esquivar', regen: 'vida recuperada entre ondas',
};

export interface TalentNode {
  id: string; name: string; tier: number; maxRank: number;
  stat?: TalentStat; per?: number;
  /** nó de habilidade: libera esta habilidade; cada ponto extra dá +SKILL_RANK_BONUS de poder */
  skill?: Skill;
  /** vários atributos por ponto (escolhas e maestrias; pode ter negativos) */
  bonus?: Partial<Record<TalentStat, number>>;
  /** nós do mesmo grupo se excluem: só um pode ter pontos */
  group?: string;
  description?: string;
}
export interface Branch { id: string; name: string; description: string; nodes: TalentNode[] }

export const TIER_REQ = [0, 5, 10, 15, 20, 25, 28];
export const SKILL_RANK_BONUS = 0.15;
export const TALENT_START = 10;
export const talentPoints = (level: number) => Math.max(0, level - TALENT_START + 1);
/** Refazer os pontos custa ouro (sobe com o nível). */
export const respecCost = (level: number) => 25 * level;

type P = [name: string, stat: TalentStat, per: number, maxRank: number];
type S = [name: string, description: string, kind: SkillKind, power: number, cooldownMs: number, hits?: number];

// Segunda habilidade de cada ramo (andar 3): quem aprende várias dispara todas juntas, cada uma na sua recarga.
const S2: Record<string, S> = {
  'guerreiro.muralha': ['Postura de Ferro', 'Ergue um escudo que absorve dano.', 'escudo', 0.3, 15000],
  'guerreiro.furia': ['Sangria', 'Abre feridas em todos os inimigos.', 'dot', 0.4, 11000, 4],
  'guerreiro.veterano': ['Pancada de Elite', 'Golpe pesado e certeiro.', 'golpe', 3.0, 10000],
  'paladino.luz': ['Aura Protetora', 'Um escudo de luz sobre o paladino.', 'escudo', 0.25, 14000],
  'paladino.juramento': ['Grito de Guerra', 'Atordoa os inimigos por 2s.', 'atordoa', 0.9, 13000, 2],
  'paladino.cruzada': ['Punição Sagrada', 'Queima os inimigos com fogo sagrado.', 'dot', 0.45, 11000, 4],
  'cacador.mira': ['Disparo Mortal', 'Tiro único e devastador.', 'golpe', 3.8, 12000],
  'cacador.rastreio': ['Armadilha de Gelo', 'Prende todos por 2s.', 'atordoa', 0.8, 13000, 2],
  'cacador.rajada': ['Flechas Venenosas', 'Envenena todos os inimigos.', 'dot', 0.35, 10000, 5],
  'ladino.sombras': ['Cortina de Fumaça', 'Atordoa os inimigos por 2s.', 'atordoa', 1.0, 13000, 2],
  'ladino.venenos': ['Lâmina Letal', 'Veneno forte no alvo da frente.', 'dot', 0.8, 10000, 5],
  'ladino.gatuno': ['Golpe Baixo', 'Golpe rápido e dolorido.', 'golpe', 3.0, 9000],
  'sacerdote.sagrado': ['Escudo de Luz', 'Barreira que protege contra o dano.', 'escudo', 0.3, 14000],
  'sacerdote.disciplina': ['Palavra de Poder', 'Uma barreira firme de fé.', 'escudo', 0.4, 16000],
  'sacerdote.sombra': ['Toque do Vazio', 'Corrói a vida de todos os inimigos.', 'dot', 0.4, 10000, 5],
  'xama.elemental': ['Terremoto', 'Abala todos os inimigos.', 'area', 1.5, 11000],
  'xama.restauracao': ['Totem da Maré', 'Cura com a água do totem.', 'cura', 0.3, 10000],
  'xama.aprimoramento': ['Lobos Fantasmas', 'Cinco mordidas seguidas.', 'combo', 0.7, 10000, 5],
  'mago.fogo': ['Inferno', 'Queima todos os inimigos.', 'dot', 0.5, 11000, 4],
  'mago.gelo': ['Prisão de Gelo', 'Congela todos por 2s.', 'atordoa', 1.1, 13000, 2],
  'mago.arcano': ['Barreira Arcana', 'Escudo de magia pura.', 'escudo', 0.3, 15000],
  'bruxo.aflicao': ['Corrupção', 'Apodrece todos os inimigos.', 'dot', 0.45, 10000, 5],
  'bruxo.demonologia': ['Pele de Demônio', 'Couraça infernal que absorve dano.', 'escudo', 0.35, 15000],
  'bruxo.destruicao': ['Rajada Caótica', 'Dispara seis raios seguidos.', 'combo', 0.65, 10000, 6],
  'druida.equilibrio': ['Fogo Estelar', 'Queima o alvo com luz de estrela.', 'dot', 0.6, 10000, 4],
  'druida.feral': ['Mordida Feroz', 'Mordida que cura o druida.', 'dreno', 2.2, 10000],
  'druida.restauracao': ['Casca de Carvalho', 'Escudo de casca grossa.', 'escudo', 0.3, 14000],
  'monge.vento': ['Chuva de Socos', 'Cinco socos seguidos.', 'combo', 0.75, 9000, 5],
  'monge.mestre': ['Gole Revigorante', 'Um gole que cura.', 'cura', 0.3, 10000],
  'monge.tecelao': ['Mão Pesada', 'Atordoa e fere o alvo.', 'atordoa', 1.6, 13000, 2],
};

function s2Node(cls: ClassId, id: string): TalentNode {
  const [name, description, kind, power, cooldownMs, hits] = S2[`${cls}.${id}`];
  return { id: `${cls}.${id}.s2`, name, tier: 3, maxRank: 3, skill: { name, description, kind, power, cooldownMs, ...(hits ? { hits } : {}) } };
}

/** Ordem dos nós no ramo: passivo (tier 0), passivo (1), habilidade (2), passivo (3), passivo (4). */
function branch(cls: ClassId, id: string, name: string, description: string, p: [P, P, P, P], s: S): Branch {
  const pas = (i: number, [n, stat, per, maxRank]: P, tier: number): TalentNode => ({ id: `${cls}.${id}.${i}`, name: n, tier, maxRank, stat, per });
  const [sn, sd, kind, power, cooldownMs, hits] = s;
  return {
    id: `${cls}.${id}`, name, description,
    nodes: [
      pas(0, p[0], 0), pas(1, p[1], 1),
      { id: `${cls}.${id}.s`, name: sn, tier: 2, maxRank: 3, skill: { name: sn, description: sd, kind, power, cooldownMs, ...(hits ? { hits } : {}) } },
      pas(3, [p[2][0], p[2][1], p[2][2], 5], 3), pas(4, p[3], 4),
      ...deep(cls, id), s2Node(cls, id),
    ],
  };
}

// Fundo de cada ramo: tier 5 = escolha UM de dois (5 pontos), tier 6 = maestria (1 ponto, forte e com um preço).
// [nome A, bônus A por ponto, nome B, bônus B por ponto, maestria, descrição, bônus da maestria]
type D = [string, B, string, B, string, string, B];
type B = Partial<Record<TalentStat, number>>;
const DEEP: Record<string, D> = {
  'guerreiro.muralha': ['Pele de Couraça', { def: 4 }, 'Corpanzil', { hp: 4 }, 'Bastião Vivo', 'Uma muralha que quase não ataca.', { def: 30, hp: 25, atk: -15 }],
  'guerreiro.furia': ['Carnificina', { crit: 2 }, 'Ímpeto', { haste: 4 }, 'Berserker', 'Golpes devastadores, guarda aberta.', { atk: 30, crit: 10, def: -25 }],
  'guerreiro.veterano': ['Velha Guarda', { regen: 4 }, 'Caçador de Recompensa', { gold: 6 }, 'Lenda do Chiqueiro', 'Vive de luta e de saque.', { leech: 8, gold: 30, hp: -10 }],
  'paladino.luz': ['Mãos Curadoras', { skill: 8 }, 'Prece Rápida', { cd: 5 }, 'Avatar da Aurora', 'Cura enorme, braço fraco.', { skill: 40, regen: 20, atk: -20 }],
  'paladino.juramento': ['Égide', { def: 4 }, 'Devoção', { hp: 4 }, 'Guardião Eterno', 'Ninguém passa, nem você.', { def: 35, dodge: 6, haste: -15 }],
  'paladino.cruzada': ['Zelo Ardente', { atk: 3 }, 'Julgamento Veloz', { haste: 4 }, 'Cruzado Implacável', 'Tudo no ataque.', { atk: 25, skill: 25, def: -20 }],
  'cacador.mira': ['Olho de Águia', { crit: 2 }, 'Flecha Pesada', { atk: 3 }, 'Atirador de Elite', 'Cada flecha conta, mas demora.', { crit: 15, atk: 25, haste: -15 }],
  'cacador.rastreio': ['Pés Leves', { dodge: 2 }, 'Faro de Ouro', { gold: 6 }, 'Mestre da Trilha', 'Ninguém te acerta, ninguém te teme.', { dodge: 12, xp: 20, atk: -15 }],
  'cacador.rajada': ['Mãos Rápidas', { haste: 4 }, 'Aljava Funda', { cd: 5 }, 'Tempestade de Flechas', 'Rajada sem fim, flechas fracas.', { haste: 35, cd: 15, atk: -15 }],
  'ladino.sombras': ['Passo Sombrio', { dodge: 2 }, 'Emboscada', { crit: 2 }, 'Mestre das Sombras', 'Some no ar, mas é frágil.', { dodge: 15, crit: 8, hp: -20 }],
  'ladino.venenos': ['Veneno Mortal', { atk: 3 }, 'Toxina Vampírica', { leech: 2 }, 'Envenenador', 'Cada corte cura você.', { leech: 10, skill: 30, def: -20 }],
  'ladino.gatuno': ['Bolso Fundo', { gold: 6 }, 'Mão Leve', { haste: 4 }, 'Rei dos Ladrões', 'Rico e rápido, nunca forte.', { gold: 40, haste: 15, atk: -15 }],
  'sacerdote.sagrado': ['Hino', { skill: 8 }, 'Prece Curta', { cd: 5 }, 'Santo do Chiqueiro', 'Milagres, nenhuma força.', { skill: 45, regen: 15, atk: -25 }],
  'sacerdote.disciplina': ['Escudo de Fé', { def: 4 }, 'Penitência', { hp: 4 }, 'Inquebrável', 'Aguenta tudo, bate pouco.', { def: 30, hp: 20, atk: -15 }],
  'sacerdote.sombra': ['Mente Sombria', { atk: 3 }, 'Sede Sombria', { leech: 2 }, 'Forma de Sombra', 'Poder sombrio cobra vida.', { atk: 30, leech: 8, hp: -20 }],
  'xama.elemental': ['Raio Concentrado', { skill: 8 }, 'Sobrecarga', { crit: 2 }, 'Senhor dos Trovões', 'Raios enormes, corpo exposto.', { skill: 40, crit: 8, def: -25 }],
  'xama.restauracao': ['Maré Curativa', { regen: 4 }, 'Espírito da Água', { hp: 4 }, 'Fonte Viva', 'Cura sem parar, sem pressa.', { regen: 30, hp: 15, haste: -15 }],
  'xama.aprimoramento': ['Arma de Fúria', { haste: 4 }, 'Lobo Espiritual', { leech: 2 }, 'Tempestade Encarnada', 'Ataques sem fim, guarda baixa.', { haste: 30, atk: 15, def: -20 }],
  'mago.fogo': ['Combustão', { crit: 2 }, 'Pirotecnia', { skill: 8 }, 'Fênix', 'Queima tudo, inclusive a própria defesa.', { skill: 40, crit: 10, def: -30 }],
  'mago.gelo': ['Pele de Gelo', { def: 4 }, 'Inverno Eterno', { cd: 5 }, 'Bloco de Gelo', 'Congelado e seguro.', { def: 30, dodge: 8, atk: -20 }],
  'mago.arcano': ['Mente Arcana', { xp: 4 }, 'Pulso Arcano', { haste: 4 }, 'Arquimago', 'Aprende rápido, ataca devagar.', { xp: 30, cd: 20, haste: -15 }],
  'bruxo.aflicao': ['Agonia', { atk: 3 }, 'Drenar Alma', { leech: 2 }, 'Colheita de Almas', 'Vive da vida dos outros.', { leech: 12, atk: 15, hp: -20 }],
  'bruxo.demonologia': ['Pacto de Sangue', { hp: 4 }, 'Pele Demoníaca', { def: 4 }, 'Metamorfose', 'Vira um demônio lento.', { hp: 30, def: 25, haste: -20 }],
  'bruxo.destruicao': ['Caos', { crit: 2 }, 'Chuva de Fogo', { skill: 8 }, 'Destruidor', 'Apocalipse de vidro.', { skill: 45, atk: 15, hp: -25 }],
  'druida.equilibrio': ['Fúria Lunar', { skill: 8 }, 'Eclipse', { crit: 2 }, 'Avatar Estelar', 'Poder das estrelas, corpo frágil.', { skill: 35, crit: 10, def: -25 }],
  'druida.feral': ['Garras', { atk: 3 }, 'Instinto', { crit: 2 }, 'Rei da Selva', 'Fera pura, nada de cura.', { atk: 25, haste: 15, regen: -20 }],
  'druida.restauracao': ['Rejuvenescer', { regen: 4 }, 'Casca Grossa', { def: 4 }, 'Árvore da Vida', 'Raízes fundas, passos lentos.', { regen: 30, hp: 25, haste: -20 }],
  'monge.vento': ['Golpes Rápidos', { haste: 4 }, 'Ponto Vital', { crit: 2 }, 'Punhos Furiosos', 'Uma tempestade de socos sem defesa.', { haste: 30, crit: 8, def: -25 }],
  'monge.mestre': ['Barriga Firme', { hp: 4 }, 'Ginga', { dodge: 2 }, 'Bêbado Lendário', 'Ninguém acerta um bêbado... mas ele também erra.', { dodge: 15, hp: 20, atk: -20 }],
  'monge.tecelao': ['Névoa Densa', { leech: 2 }, 'Sabedoria', { xp: 4 }, 'Sábio da Névoa', 'Cura com cada golpe, golpes leves.', { leech: 12, regen: 15, atk: -20 }],
};

function deep(cls: ClassId, id: string): TalentNode[] {
  const d = DEEP[`${cls}.${id}`];
  if (!d) throw new Error(`ramo sem fundo: ${cls}.${id}`);
  const [an, ab, bn, bb, cn, cd, cb] = d;
  const g = `${cls}.${id}.escolha`;
  return [
    { id: `${cls}.${id}.a`, name: an, tier: 5, maxRank: 5, bonus: ab, group: g },
    { id: `${cls}.${id}.b`, name: bn, tier: 5, maxRank: 5, bonus: bb, group: g },
    { id: `${cls}.${id}.m`, name: cn, tier: 6, maxRank: 1, bonus: cb, description: cd },
  ];
}

export const TALENTS: Record<ClassId, Branch[]> = {
  guerreiro: [
    branch('guerreiro', 'muralha', 'Muralha de Toicinho', 'Aguenta tudo na frente do bando.',
      [['Couro Grosso', 'def', 5, 5], ['Barriga de Ferro', 'hp', 4, 5], ['Escudo Atento', 'dodge', 2, 3], ['Inabalável', 'hp', 6, 5]],
      ['Parede de Escudos', 'Firma o escudo e recupera vida.', 'cura', 0.35, 12000]),
    branch('guerreiro', 'furia', 'Fúria do Javali', 'Troca defesa por golpes que racham pedra.',
      [['Presas Afiadas', 'atk', 3, 5], ['Sangue Quente', 'crit', 2, 5], ['Golpe Brutal', 'skill', 8, 3], ['Frenesi', 'haste', 4, 5]],
      ['Redemoinho de Aço', 'Gira a espada e acerta todos os inimigos.', 'area', 1.5, 9000]),
    branch('guerreiro', 'veterano', 'Veterano do Chiqueiro', 'Experiência de mil batalhas na lama.',
      [['Fôlego de Batalha', 'regen', 5, 5], ['Lições da Lama', 'xp', 3, 5], ['Saque do Campo', 'gold', 5, 3], ['Sede de Luta', 'leech', 2, 5]],
      ['Corte Duplo', 'Dois golpes rápidos no mesmo alvo.', 'combo', 1.4, 8000, 2]),
  ],
  paladino: [
    branch('paladino', 'luz', 'Luz da Aurora', 'A lavagem sagrada fecha qualquer ferida.',
      [['Fé Firme', 'regen', 5, 5], ['Bênção', 'hp', 4, 5], ['Graça Rápida', 'cd', 5, 3], ['Aurora Plena', 'skill', 8, 5]],
      ['Luz Restauradora', 'Uma luz quente devolve muita vida.', 'cura', 0.45, 12000]),
    branch('paladino', 'juramento', 'Juramento de Proteção', 'Escudo e armadura de quem não recua.',
      [['Armadura Consagrada', 'def', 5, 5], ['Vigília', 'dodge', 2, 5], ['Coração Leal', 'hp', 5, 3], ['Bastião', 'def', 6, 5]],
      ['Escudo Sagrado', 'Bate com o escudo bento e rouba vida.', 'dreno', 2.2, 10000]),
    branch('paladino', 'cruzada', 'Cruzada do Martelo', 'Justiça na ponta do martelo.',
      [['Martelo Pesado', 'atk', 3, 5], ['Zelo', 'crit', 2, 5], ['Ritmo Santo', 'haste', 4, 3], ['Julgamento', 'skill', 10, 5]],
      ['Martelo do Juízo', 'O martelo cai sobre todos os inimigos.', 'area', 1.5, 10000]),
  ],
  cacador: [
    branch('cacador', 'mira', 'Mira Certeira', 'Cada flecha no lugar certo.',
      [['Olho de Águia', 'crit', 2, 5], ['Corda Tensa', 'atk', 3, 5], ['Ponto Fraco', 'skill', 8, 3], ['Tiro Perfeito', 'crit', 3, 5]],
      ['Flecha Perfurante', 'Um tiro carregado que atravessa a armadura.', 'golpe', 3.0, 9000]),
    branch('cacador', 'rastreio', 'Rastreador', 'Conhece cada trilha do bosque.',
      [['Passos Leves', 'dodge', 2, 5], ['Rastro do Ouro', 'gold', 5, 5], ['Caçada Longa', 'xp', 4, 3], ['Instinto', 'dodge', 3, 5]],
      ['Armadilha de Espinhos', 'Espinhos ferem todos os inimigos.', 'area', 1.3, 8000]),
    branch('cacador', 'rajada', 'Rajada', 'Mais flechas, menos conversa.',
      [['Mão Rápida', 'haste', 4, 5], ['Aljava Funda', 'cd', 5, 5], ['Disparo Contínuo', 'haste', 3, 3], ['Tempestade de Penas', 'skill', 10, 5]],
      ['Tiro Triplo', 'Três flechas seguidas no mesmo alvo.', 'combo', 1.1, 8000, 3]),
  ],
  ladino: [
    branch('ladino', 'sombras', 'Sombras da Lama', 'Some, reaparece e corta.',
      [['Passo Sombrio', 'dodge', 3, 5], ['Lâmina Oculta', 'crit', 2, 5], ['Esconderijo', 'cd', 5, 3], ['Fantasma', 'dodge', 3, 5]],
      ['Golpe das Sombras', 'Surge das sombras e acerta em cheio.', 'golpe', 3.6, 11000]),
    branch('ladino', 'venenos', 'Venenos', 'Lâminas besuntadas de lavagem podre.',
      [['Veneno Fraco', 'leech', 2, 5], ['Lâmina Suja', 'atk', 3, 5], ['Toxina', 'skill', 8, 3], ['Peste', 'leech', 3, 5]],
      ['Nuvem Tóxica', 'Uma nuvem de veneno em todos os inimigos.', 'area', 1.3, 9000]),
    branch('ladino', 'gatuno', 'Gatuno', 'A carteira do inimigo já é sua.',
      [['Mãos Leves', 'gold', 6, 5], ['Agilidade', 'haste', 4, 5], ['Esperteza', 'xp', 4, 3], ['Golpe de Sorte', 'crit', 3, 5]],
      ['Facadas Rápidas', 'Quatro facadas seguidas.', 'combo', 1.0, 8000, 4]),
  ],
  sacerdote: [
    branch('sacerdote', 'sagrado', 'Sagrado', 'Curas maiores e mais rápidas.',
      [['Oração', 'skill', 8, 5], ['Devoção', 'regen', 5, 5], ['Graça', 'cd', 6, 3], ['Milagre', 'skill', 10, 5]],
      ['Renovação', 'Cura profunda que salva qualquer porquinho.', 'cura', 0.6, 13000]),
    branch('sacerdote', 'disciplina', 'Disciplina', 'Fé que vira escudo.',
      [['Penitência', 'def', 5, 5], ['Corpo Firme', 'hp', 4, 5], ['Proteção Divina', 'dodge', 2, 3], ['Armadura de Fé', 'def', 6, 5]],
      ['Penitência Radiante', 'Luz que fere o inimigo e cura você.', 'dreno', 2.2, 10000]),
    branch('sacerdote', 'sombra', 'Sombra', 'O lado escuro da lavagem.',
      [['Mente Sombria', 'atk', 4, 5], ['Toque Vampírico', 'leech', 2, 5], ['Loucura', 'crit', 3, 3], ['Vazio', 'atk', 5, 5]],
      ['Explosão Mental', 'Uma onda sombria em todos os inimigos.', 'area', 1.4, 9000]),
  ],
  xama: [
    branch('xama', 'elemental', 'Elemental', 'Trovão, fogo e terra a seu favor.',
      [['Fúria do Trovão', 'atk', 3, 5], ['Faísca', 'crit', 2, 5], ['Tempestade', 'skill', 8, 3], ['Senhor dos Raios', 'skill', 10, 5]],
      ['Corrente de Raios', 'Um raio que pula três vezes no alvo.', 'combo', 1.2, 9000, 3]),
    branch('xama', 'restauracao', 'Restauração', 'Águas e espíritos que curam.',
      [['Maré Calma', 'regen', 5, 5], ['Espírito Antigo', 'hp', 4, 5], ['Fluxo', 'cd', 5, 3], ['Fonte Viva', 'regen', 6, 5]],
      ['Onda Curativa', 'Água sagrada que cura muita vida.', 'cura', 0.45, 11000]),
    branch('xama', 'aprimoramento', 'Aprimoramento', 'Arma encantada e golpes rápidos.',
      [['Arma de Pedra', 'atk', 3, 5], ['Ventania', 'haste', 4, 5], ['Lâmina de Fogo', 'leech', 2, 3], ['Fúria do Vento', 'haste', 4, 5]],
      ['Golpe da Tempestade', 'A arma estala com o trovão.', 'golpe', 2.8, 9000]),
  ],
  mago: [
    branch('mago', 'fogo', 'Fogo', 'Tudo que é bom fica defumado.',
      [['Chama Viva', 'atk', 3, 5], ['Combustão', 'crit', 3, 5], ['Brasas', 'skill', 8, 3], ['Inferno', 'skill', 10, 5]],
      ['Chuva de Meteoros', 'Meteoros caem sobre todos os inimigos.', 'area', 1.6, 11000]),
    branch('mago', 'gelo', 'Gelo', 'Congela o inimigo e o tempo.',
      [['Pele de Gelo', 'def', 5, 5], ['Inverno', 'hp', 4, 5], ['Frio Cortante', 'dodge', 3, 3], ['Era do Gelo', 'cd', 6, 5]],
      ['Lança de Gelo', 'Três lanças de gelo no mesmo alvo.', 'combo', 1.2, 9000, 3]),
    branch('mago', 'arcano', 'Arcano', 'Magia pura, rápida e cara.',
      [['Mente Afiada', 'cd', 5, 5], ['Estudo', 'xp', 4, 5], ['Pressa Arcana', 'haste', 4, 3], ['Poder Arcano', 'atk', 5, 5]],
      ['Míssil Arcano', 'Um raio arcano que suga energia do alvo.', 'dreno', 2.4, 9000]),
  ],
  bruxo: [
    branch('bruxo', 'aflicao', 'Aflição', 'Maldições que corroem por dentro.',
      [['Maldição Lenta', 'leech', 2, 5], ['Agonia', 'atk', 3, 5], ['Praga', 'skill', 8, 3], ['Ruína', 'leech', 3, 5]],
      ['Praga Podre', 'A maldição se espalha por todos os inimigos.', 'area', 1.4, 10000]),
    branch('bruxo', 'demonologia', 'Demonologia', 'Pactos com os porcos do abismo.',
      [['Pacto', 'hp', 4, 5], ['Pele Demoníaca', 'def', 5, 5], ['Servo', 'regen', 5, 3], ['Senhor Demônio', 'hp', 6, 5]],
      ['Chamado do Abismo', 'Um demônio ataca quatro vezes.', 'combo', 1.0, 10000, 4]),
    branch('bruxo', 'destruicao', 'Destruição', 'Fogo vil e caos.',
      [['Fogo Vil', 'atk', 4, 5], ['Caos', 'crit', 3, 5], ['Cataclismo', 'cd', 5, 3], ['Destruidor', 'skill', 12, 5]],
      ['Raio do Caos', 'Um raio que destrói um alvo.', 'golpe', 3.4, 10000]),
  ],
  druida: [
    branch('druida', 'equilibrio', 'Equilíbrio', 'Sol e lua no mesmo cajado.',
      [['Luz da Lua', 'atk', 3, 5], ['Eclipse', 'crit', 2, 5], ['Astral', 'skill', 8, 3], ['Fúria Estelar', 'skill', 10, 5]],
      ['Chuva Estelar', 'Estrelas caem sobre todos os inimigos.', 'area', 1.5, 10000]),
    branch('druida', 'feral', 'Feral', 'Vira fera e ataca com garras.',
      [['Garras', 'haste', 4, 5], ['Instinto Selvagem', 'crit', 2, 5], ['Sede de Sangue', 'leech', 2, 3], ['Rei da Mata', 'atk', 5, 5]],
      ['Rasgar', 'Três garradas seguidas.', 'combo', 1.2, 8000, 3]),
    branch('druida', 'restauracao', 'Restauração', 'O bosque cura quem cuida dele.',
      [['Seiva', 'regen', 5, 5], ['Casca de Árvore', 'def', 5, 5], ['Florescer', 'cd', 5, 3], ['Árvore da Vida', 'hp', 6, 5]],
      ['Flor da Vida', 'Uma flor que cura muita vida.', 'cura', 0.5, 12000]),
  ],
  monge: [
    branch('monge', 'vento', 'Andarilho do Vento', 'Mais rápido que o pensamento.',
      [['Punhos Ligeiros', 'haste', 4, 5], ['Chute Giratório', 'crit', 2, 5], ['Fluxo', 'cd', 5, 3], ['Furacão', 'haste', 4, 5]],
      ['Chute do Tufão', 'Um chute giratório em todos os inimigos.', 'area', 1.4, 9000]),
    branch('monge', 'mestre', 'Mestre Cervejeiro', 'Bebe, cambaleia e não cai.',
      [['Barril', 'hp', 4, 5], ['Cambaleio', 'dodge', 3, 5], ['Gole Revigorante', 'regen', 5, 3], ['Bêbado Invencível', 'dodge', 3, 5]],
      ['Gole de Lavagem', 'Um gole da lavagem do mestre: recupera vida.', 'cura', 0.4, 11000]),
    branch('monge', 'tecelao', 'Tecelão da Névoa', 'Golpes que fecham feridas.',
      [['Névoa', 'leech', 2, 5], ['Disciplina', 'xp', 4, 5], ['Equilíbrio', 'atk', 3, 3], ['Mão Curadora', 'leech', 3, 5]],
      ['Palma da Névoa', 'Um golpe que rouba vida do inimigo.', 'dreno', 2.4, 9000]),
  ],
};

export const NODE_BY_ID: Record<string, TalentNode & { cls: ClassId; branch: string }> = {};
for (const [cls, branches] of Object.entries(TALENTS) as [ClassId, Branch[]][])
  for (const b of branches) for (const n of b.nodes) NODE_BY_ID[n.id] = { ...n, cls, branch: b.id };

export type Talents = Record<string, number>;

export const spentPoints = (t: Talents) => Object.values(t).reduce((a, b) => a + b, 0);
const branchPoints = (t: Talents, branchId: string) => Object.entries(t).reduce((a, [id, r]) => a + (NODE_BY_ID[id]?.branch === branchId ? r : 0), 0);

/** Motivo de não poder aprender (ou null se pode). */
export function canLearn(cls: ClassId, level: number, t: Talents, nodeId: string): string | null {
  const n = NODE_BY_ID[nodeId];
  if (!n || n.cls !== cls) return 'Talento desconhecido.';
  if ((t[nodeId] ?? 0) >= n.maxRank) return 'Esse talento já está no máximo.';
  if (spentPoints(t) >= talentPoints(level)) return 'Sem pontos de talento: suba de nível.';
  const need = TIER_REQ[n.tier];
  if (branchPoints(t, n.branch) < need) return `Gaste ${need} pontos neste ramo primeiro.`;
  const rival = n.group && Object.keys(t).find((id) => id !== nodeId && (t[id] ?? 0) > 0 && NODE_BY_ID[id]?.group === n.group);
  if (rival) return `Você já escolheu ${NODE_BY_ID[rival].name}: é um ou outro.`;
  return null;
}

/** Soma dos efeitos dos talentos aprendidos. */
export function talentBonus(t: Talents, extra: Partial<Record<TalentStat, number>>[] = []) {
  const b: Record<TalentStat, number> = { hp: 0, atk: 0, def: 0, crit: 0, haste: 0, leech: 0, skill: 0, cd: 0, gold: 0, xp: 0, dodge: 0, regen: 0 };
  for (const [id, r] of Object.entries(t)) {
    const n = NODE_BY_ID[id];
    if (n?.stat) b[n.stat] += n.per! * r;
    for (const [k, v] of Object.entries(n?.bonus ?? {})) b[k as TalentStat] += (v ?? 0) * r;
  }
  for (const e of extra) for (const [k, v] of Object.entries(e)) b[k as TalentStat] += v ?? 0;
  return b;
}

/** Habilidade ativa: a inicial da classe ou uma de ramo aprendida (com o bônus dos pontos extras e dos talentos). */
function scaleSkill(sk: Skill, rank: number, bonus: Record<TalentStat, number>): Skill {
  const power = sk.power * (1 + (rank > 1 ? (rank - 1) * SKILL_RANK_BONUS : 0)) * (1 + bonus.skill / 100);
  return { ...sk, power: Math.round((sk.kind === 'cura' || sk.kind === 'escudo' ? Math.min(0.9, power) : power) * 100) / 100, cooldownMs: Math.round(sk.cooldownMs * (1 - Math.min(40, bonus.cd) / 100)) };
}

export function activeSkill(base: Skill, t: Talents, chosen: string | null, extra: Partial<Record<TalentStat, number>>[] = []): Skill {
  const n = chosen ? NODE_BY_ID[chosen] : undefined;
  const rank = n?.skill ? t[n.id] ?? 0 : 0;
  return scaleSkill(n?.skill && rank > 0 ? n.skill : base, rank, talentBonus(t, extra));
}

/** Todas as outras habilidades que o jogador tem (a da classe e as aprendidas, menos a ativa): disparam juntas, sozinhas. */
export function laneSkills(base: Skill, t: Talents, chosen: string | null, extra: Partial<Record<TalentStat, number>>[] = []): Skill[] {
  const bonus = talentBonus(t, extra);
  const learned = Object.keys(t).filter((id) => t[id] > 0 && NODE_BY_ID[id]?.skill && id !== chosen);
  const baseActive = !chosen || !NODE_BY_ID[chosen]?.skill || !(t[chosen] > 0); // a base é a ativa?
  return [...(baseActive ? [] : [scaleSkill(base, 0, bonus)]), ...learned.map((id) => scaleSkill(NODE_BY_ID[id].skill!, t[id], bonus))];
}
