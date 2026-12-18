// Conquistas: metas de longo prazo com recompensa em ouro. Contadores novos ficam em `feats` no banco;
// abates e nível vêm do próprio personagem.

export type FeatStat = 'kills' | 'level' | 'bosses' | 'raids' | 'crafted' | 'sold' | 'party';
export interface Achievement { id: string; name: string; description: string; stat: FeatStat; goal: number; gold: number }

const A = (id: string, name: string, description: string, stat: FeatStat, goal: number, gold: number): Achievement => ({ id, name, description, stat, goal, gold });
export const ACHIEVEMENTS: Achievement[] = [
  A('abate_100', 'Focinho Sujo', 'Derrote 100 monstros.', 'kills', 100, 50),
  A('abate_1000', 'Terror do Bosque', 'Derrote 1.000 monstros.', 'kills', 1000, 300),
  A('abate_10000', 'Lenda do Chiqueiro', 'Derrote 10.000 monstros.', 'kills', 10000, 2000),
  A('nivel_10', 'Leitão Crescido', 'Chegue ao nível 10.', 'level', 10, 80),
  A('nivel_30', 'Porco Veterano', 'Chegue ao nível 30.', 'level', 30, 500),
  A('nivel_60', 'Javali Ancestral', 'Chegue ao nível 60.', 'level', 60, 3000),
  A('chefe_1', 'Caçador de Coroas', 'Derrote um chefe de região.', 'bosses', 1, 100),
  A('chefe_25', 'Pesadelo dos Chefes', 'Derrote 25 chefes de região.', 'bosses', 25, 800),
  A('raid_1', 'Ombro a Ombro', 'Vença um Chefe da Live.', 'raids', 1, 150),
  A('raid_10', 'Guardião da Live', 'Vença 10 Chefes da Live.', 'raids', 10, 1200),
  A('oficio_10', 'Mão na Massa', 'Crie 10 itens com profissões.', 'crafted', 10, 120),
  A('oficio_100', 'Mestre Artesão', 'Crie 100 itens com profissões.', 'crafted', 100, 900),
  A('leilao_5', 'Mascate', 'Venda 5 lotes no Leilão.', 'sold', 5, 100),
  A('leilao_50', 'Barão do Leilão', 'Venda 50 lotes no Leilão.', 'sold', 50, 800),
  A('grupo_100', 'Bando Unido', 'Derrote 100 monstros caçando em grupo.', 'party', 100, 200),
];
export const ACHIEVEMENT_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
export const STAT_NAME: Record<FeatStat, string> = { kills: 'abates', level: 'nível', bosses: 'chefes', raids: 'Chefes da Live', crafted: 'itens criados', sold: 'lotes vendidos', party: 'abates em grupo' };

export interface Feats { stats: Partial<Record<FeatStat, number>>; done: string[]; /** contratos, bestiário, renascimento (shared/journey.ts) */ journey?: import('./journey.ts').Journey }
/** Conquistas recém-completadas (não marca nada: quem chama dá a recompensa e grava). */
export const newlyDone = (f: Feats, value: (s: FeatStat) => number) => ACHIEVEMENTS.filter((a) => !f.done.includes(a.id) && value(a.stat) >= a.goal);
