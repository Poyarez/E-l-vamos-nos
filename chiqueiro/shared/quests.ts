// Contratos do Quadro de Missões: derrote N monstros de um tipo e receba XP, ouro e às vezes itens.
// Um contrato por vez, repetível. O progresso conta no servidor a cada abate.

export interface QuestDef { id: string; title: string; monster: string; count: number; minLevel: number; xp: number; gold: number; items?: Record<string, number> }

export const QUESTS: QuestDef[] = [
  { id: 'lodos_15', title: 'Limpeza das Poças', monster: 'lodinho', count: 15, minLevel: 1, xp: 90, gold: 30 },
  { id: 'cogumelos_10', title: 'Cogumelos Mal-Humorados', monster: 'cogumelo_bravo', count: 10, minLevel: 1, xp: 110, gold: 40, items: { pocao_lavagem: 2 } },
  { id: 'anciao_2', title: 'O Ancião do Brejo', monster: 'lodo_anciao', count: 2, minLevel: 3, xp: 180, gold: 70 },
  { id: 'toupeiras_15', title: 'Túneis Desentupidos', monster: 'toupeira', count: 15, minLevel: 5, xp: 450, gold: 90 },
  { id: 'morcegos_15', title: 'Silêncio nas Galerias', monster: 'morcego', count: 15, minLevel: 5, xp: 420, gold: 90, items: { pocao_lavagem: 3 } },
  { id: 'caveiras_10', title: 'Ossos no Lugar', monster: 'caveira', count: 10, minLevel: 6, xp: 500, gold: 120 },
  { id: 'javalis_20', title: 'Guarda Desfeita', monster: 'javali', count: 20, minLevel: 10, xp: 1200, gold: 220 },
  { id: 'ursos_12', title: 'Capangas no Chão', monster: 'urso', count: 12, minLevel: 10, xp: 1100, gold: 200, items: { pocao_lavagem: 4 } },
  { id: 'rei_1', title: 'Abaixo o Rei!', monster: 'rei_javali', count: 1, minLevel: 10, xp: 1800, gold: 400, items: { presa_javali: 5 } },
  { id: 'ciclope_1', title: 'Um Olho Só', monster: 'ciclope', count: 1, minLevel: 7, xp: 600, gold: 160, items: { cristal_azul: 3 } },
];

export const QUEST_BY_ID = Object.fromEntries(QUESTS.map((q) => [q.id, q])) as Record<string, QuestDef>;
