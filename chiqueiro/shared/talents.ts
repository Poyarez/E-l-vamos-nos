// Árvores de talento e de habilidades: 3 ramos por classe, 1 ponto por nível a partir do 2.
// Cada ramo tem 5 nós: 4 talentos passivos e 1 habilidade nova (que o viewer pode escolher como habilidade ativa).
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
}
export interface Branch { id: string; name: string; description: string; nodes: TalentNode[] }

export const TIER_REQ = [0, 3, 6, 10, 15];
export const SKILL_RANK_BONUS = 0.15;
export const talentPoints = (level: number) => Math.max(0, level - 1);
/** Refazer os pontos custa ouro (sobe com o nível). */
export const respecCost = (level: number) => 25 * level;

type P = [name: string, stat: TalentStat, per: number, maxRank: number];
type S = [name: string, description: string, kind: SkillKind, power: number, cooldownMs: number, hits?: number];

/** Ordem dos nós no ramo: passivo (tier 0), passivo (1), habilidade (2), passivo (3), passivo (4). */
function branch(cls: ClassId, id: string, name: string, description: string, p: [P, P, P, P], s: S): Branch {
  const pas = (i: number, [n, stat, per, maxRank]: P, tier: number): TalentNode => ({ id: `${cls}.${id}.${i}`, name: n, tier, maxRank, stat, per });
  const [sn, sd, kind, power, cooldownMs, hits] = s;
  return {
    id: `${cls}.${id}`, name, description,
    nodes: [
      pas(0, p[0], 0), pas(1, p[1], 1),
      { id: `${cls}.${id}.s`, name: sn, tier: 2, maxRank: 3, skill: { name: sn, description: sd, kind, power, cooldownMs, ...(hits ? { hits } : {}) } },
      pas(3, p[2], 3), pas(4, p[3], 4),
    ],
  };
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
  return null;
}

/** Soma dos efeitos dos talentos aprendidos. */
export function talentBonus(t: Talents, extra: Partial<Record<TalentStat, number>>[] = []) {
  const b: Record<TalentStat, number> = { hp: 0, atk: 0, def: 0, crit: 0, haste: 0, leech: 0, skill: 0, cd: 0, gold: 0, xp: 0, dodge: 0, regen: 0 };
  for (const [id, r] of Object.entries(t)) { const n = NODE_BY_ID[id]; if (n?.stat) b[n.stat] += n.per! * r; }
  for (const e of extra) for (const [k, v] of Object.entries(e)) b[k as TalentStat] += v ?? 0;
  return b;
}

/** Habilidade ativa: a inicial da classe ou uma de ramo aprendida (com o bônus dos pontos extras e dos talentos). */
export function activeSkill(base: Skill, t: Talents, chosen: string | null, extra: Partial<Record<TalentStat, number>>[] = []): Skill {
  const n = chosen ? NODE_BY_ID[chosen] : undefined;
  const rank = n?.skill ? t[n.id] ?? 0 : 0;
  const sk = n?.skill && rank > 0 ? n.skill : base;
  const bonus = talentBonus(t, extra);
  const power = sk.power * (1 + (rank > 1 ? (rank - 1) * SKILL_RANK_BONUS : 0)) * (1 + bonus.skill / 100);
  return { ...sk, power: Math.round((sk.kind === 'cura' ? Math.min(0.9, power) : power) * 100) / 100, cooldownMs: Math.round(sk.cooldownMs * (1 - Math.min(40, bonus.cd) / 100)) };
}
