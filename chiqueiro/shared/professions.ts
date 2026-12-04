// Profissões: cada receita pertence a uma profissão (pelo tipo do item) e pede um nível nela.
// Criar itens dá experiência na profissão; itens mais raros dão mais e pedem mais nível.
import type { ItemDef, Rarity } from './items.ts';

export type ProfId = 'ferraria' | 'couraria' | 'alfaiataria' | 'joalheria' | 'alquimia' | 'mineracao' | 'esfolamento' | 'herbalismo';
export const PROFESSIONS: Record<ProfId, { name: string; icon: string; description: string; gather?: boolean }> = {
  ferraria: { name: 'Ferraria', icon: '🔨', description: 'Armas, armaduras de placas e de malha, escudos e punhais.' },
  couraria: { name: 'Couraria', icon: '🧵', description: 'Armaduras de couro para ladinos, druidas e monges.' },
  alfaiataria: { name: 'Alfaiataria', icon: '🪡', description: 'Armaduras de tecido, capas e grimórios.' },
  joalheria: { name: 'Joalheria', icon: '💍', description: 'Anéis, berloques, amuletos e as Relíquias de cada ramo de talento.' },
  alquimia: { name: 'Alquimia', icon: '⚗️', description: 'Poções mais fortes que a Poção de Lavagem da loja.' },
  mineracao: { name: 'Mineração', icon: '⛏️', description: 'Mais minérios, cristais e brasas a cada abate.', gather: true },
  esfolamento: { name: 'Esfolamento', icon: '🔪', description: 'Mais peles, presas, chifres e escamas a cada abate.', gather: true },
  herbalismo: { name: 'Herbalismo', icon: '🌿', description: 'Mais gosmas, esporos, essências e penas a cada abate.', gather: true },
};
export const PROF_IDS = Object.keys(PROFESSIONS) as ProfId[];
/** como nos MMOs: duas profissões por personagem (coleta conta) */
export const PROF_LIMIT = 2;
/** material → profissão de coleta que tira mais dele */
export const GATHER: Record<string, ProfId> = {
  minerio_ferro: 'mineracao', cristal_azul: 'mineracao', brasa_viva: 'mineracao', escama_magma: 'mineracao', nucleo_brasa: 'mineracao',
  presa_javali: 'esfolamento', pele_urso: 'esfolamento', coroa_javali: 'esfolamento', chifre_demonio: 'esfolamento', escama_serpente: 'esfolamento', olho_vigia: 'esfolamento',
  gosma_lodo: 'herbalismo', esporo_brilhante: 'herbalismo', coracao_lodo: 'herbalismo', essencia_sombria: 'herbalismo', pena_sabia: 'herbalismo', essencia_ancestral: 'herbalismo', olho_ciclope: 'herbalismo',
};
/** chance de vir um a mais do material, pelo nível da coleta */
export const gatherChance = (level: number) => Math.min(0.75, 0.25 + 0.025 * level);
export const GATHER_XP = 3;
export const PROF_MAX = 20;
export const PROF_REQ: Record<Rarity, number> = { comum: 1, incomum: 2, raro: 4, epico: 7, lendario: 10 };
export const PROF_XP: Record<Rarity, number> = { comum: 10, incomum: 25, raro: 60, epico: 150, lendario: 300 };

export function profOf(it: ItemDef): ProfId {
  if (it.prof) return it.prof as ProfId;
  if (it.kind === 'amuleto') return 'joalheria';
  if (it.kind === 'consumivel') return 'alquimia';
  if (it.armor === 'couro') return 'couraria';
  if (it.armor === 'tecido' || it.slot === 'capa' || it.id.includes('grimorio')) return 'alfaiataria';
  return 'ferraria';
}
/** nível 1 com 0 XP; o nível n pede 12·(n−1)² de XP */
export const profLevel = (xp = 0) => Math.min(PROF_MAX, 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 12)));
export const profXpFor = (level: number) => 12 * (level - 1) ** 2;
