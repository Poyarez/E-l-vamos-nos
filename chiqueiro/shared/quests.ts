// Contratos do Quadro de Missões: derrote N monstros de um tipo e receba XP, ouro e às vezes itens.
// Um contrato por vez, repetível. O progresso conta no servidor a cada abate.

import { xpToNext } from './rules.ts';

export interface QuestDef { id: string; title: string; monster: string; count: number; minLevel: number; xp: number; gold: number; items?: Record<string, number> }

export const QUESTS: QuestDef[] = ([
  { id: 'lodos_15', title: 'Limpeza das Poças', monster: 'lodinho', count: 15, minLevel: 1, gold: 30 },
  { id: 'cogumelos_10', title: 'Cogumelos Mal-Humorados', monster: 'cogumelo_bravo', count: 10, minLevel: 1, gold: 40, items: { pocao_lavagem: 2 } },
  { id: 'anciao_2', title: 'O Ancião do Brejo', monster: 'lodo_anciao', count: 2, minLevel: 3, gold: 70 },
  { id: 'toupeiras_15', title: 'Túneis Desentupidos', monster: 'toupeira', count: 15, minLevel: 5, gold: 90 },
  { id: 'morcegos_15', title: 'Silêncio nas Galerias', monster: 'morcego', count: 15, minLevel: 5, gold: 90, items: { pocao_lavagem: 3 } },
  { id: 'caveiras_10', title: 'Ossos no Lugar', monster: 'caveira', count: 10, minLevel: 6, gold: 120 },
  { id: 'javalis_20', title: 'Guarda Desfeita', monster: 'javali', count: 20, minLevel: 10, gold: 220 },
  { id: 'ursos_12', title: 'Capangas no Chão', monster: 'urso', count: 12, minLevel: 10, gold: 200, items: { pocao_lavagem: 4 } },
  { id: 'rei_1', title: 'Abaixo o Rei!', monster: 'rei_javali', count: 1, minLevel: 10, gold: 400, items: { presa_javali: 5 } },
  { id: 'caveiras_sombrias_25', title: 'Ossos Sombrios', monster: 'caveira_sombria', count: 25, minLevel: 15, gold: 400 },
  { id: 'almas_20', title: 'Descanso para as Almas', monster: 'alma_penada', count: 20, minLevel: 15, gold: 380, items: { pocao_lavagem: 5 } },
  { id: 'demonio_1', title: 'O Demônio da Fortaleza', monster: 'ciclope_demonio', count: 1, minLevel: 15, gold: 700, items: { essencia_sombria: 10 } },
  { id: 'chamas_30', title: 'Apagando Incêndios', monster: 'chama_viva', count: 30, minLevel: 22, gold: 650 },
  { id: 'dragoes_20', title: 'Ninho de Dragãozinhos', monster: 'dragaozinho', count: 20, minLevel: 22, gold: 620, items: { pocao_lavagem: 6 } },
  { id: 'brasa_1', title: 'A Brasa Ancestral', monster: 'brasa_ancestral', count: 1, minLevel: 22, gold: 1100, items: { brasa_viva: 15 } },
  { id: 'serpentes_30', title: 'Serpentes no Altar', monster: 'serpente', count: 30, minLevel: 30, gold: 950 },
  { id: 'corujas_30', title: 'Silêncio no Templo', monster: 'coruja', count: 30, minLevel: 30, gold: 900, items: { pocao_lavagem: 8 } },
  { id: 'espirito_1', title: 'O Espírito Ancestral', monster: 'espirito_ancestral', count: 1, minLevel: 30, gold: 1800, items: { pena_sabia: 20 } },
  { id: 'ciclope_1', title: 'Um Olho Só', monster: 'ciclope', count: 1, minLevel: 7, gold: 160, items: { cristal_azul: 3 } },
] as Omit<QuestDef, 'xp'>[]).map((q) => ({ ...q, xp: Math.round(0.35 * xpToNext(q.minLevel + 1)) })); // XP acompanha a curva de níveis

export const QUEST_BY_ID = Object.fromEntries(QUESTS.map((q) => [q.id, q])) as Record<string, QuestDef>;
