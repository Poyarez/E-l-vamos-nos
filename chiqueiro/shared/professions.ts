// Profissões: cada receita pertence a uma profissão (pelo tipo do item) e pede um nível nela.
// Criar itens dá experiência na profissão; itens mais raros dão mais e pedem mais nível.
import type { ItemDef, Rarity } from './items.ts';

export type ProfId = 'ferraria' | 'joalheria' | 'alquimia';
export const PROFESSIONS: Record<ProfId, { name: string; icon: string; description: string }> = {
  ferraria: { name: 'Ferraria', icon: '🔨', description: 'Armas e armaduras forjadas com o que cai dos monstros.' },
  joalheria: { name: 'Joalheria', icon: '💍', description: 'Amuletos e as Relíquias de cada ramo de talento.' },
  alquimia: { name: 'Alquimia', icon: '⚗️', description: 'Poções mais fortes que a Poção de Lavagem da loja.' },
};
export const PROF_IDS = Object.keys(PROFESSIONS) as ProfId[];
export const PROF_MAX = 20;
export const PROF_REQ: Record<Rarity, number> = { comum: 1, incomum: 2, raro: 4, epico: 7, lendario: 10 };
export const PROF_XP: Record<Rarity, number> = { comum: 10, incomum: 25, raro: 60, epico: 150, lendario: 300 };

export const profOf = (it: ItemDef): ProfId => (it.kind === 'amuleto' ? 'joalheria' : it.kind === 'consumivel' ? 'alquimia' : 'ferraria');
/** nível 1 com 0 XP; o nível n pede 12·(n−1)² de XP */
export const profLevel = (xp = 0) => Math.min(PROF_MAX, 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 12)));
export const profXpFor = (level: number) => 12 * (level - 1) ** 2;
