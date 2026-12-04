// Itens de build: relíquias de ramo (amuleto, só da classe), armas de classe e amuletos de atributos.
// Os bônus usam as mesmas unidades dos talentos (STAT_LABEL), então itens e talentos se somam.
import type { ClassId } from './classes.ts';
import { TALENTS, type TalentStat } from './talents.ts';
import type { ItemDef } from './items.ts';

type Recipe = { itemId: string; gold: number; mats: Record<string, number> };

/** Quanto cada atributo vale numa relíquia (o primeiro do ramo vale inteiro, o segundo 3/4). */
const AMT: Record<TalentStat, number> = { hp: 8, atk: 6, def: 8, crit: 4, haste: 6, leech: 3, skill: 12, cd: 8, gold: 10, xp: 6, dodge: 4, regen: 6 };
const RELIC_MATS: Record<string, number>[] = [
  { presa_javali: 10, coracao_lodo: 4 },
  { pele_urso: 6, cristal_azul: 8 },
  { olho_ciclope: 2, presa_javali: 8 },
];

export const BUILD_ITEMS: ItemDef[] = [];
export const BUILD_RECIPES: Recipe[] = [];

for (const [cls, branches] of Object.entries(TALENTS) as [ClassId, (typeof TALENTS)[ClassId]][]) {
  branches.forEach((b, i) => {
    const stats = [...new Set(b.nodes.filter((n) => n.stat).map((n) => n.stat!))];
    const bonus: Partial<Record<TalentStat, number>> = { [stats[0]]: AMT[stats[0]] };
    if (stats[1]) bonus[stats[1]] = Math.round(AMT[stats[1]] * 0.75);
    bonus.skill = (bonus.skill ?? 0) + 8;
    const id = `reliquia_${b.id.replace('.', '_')}`;
    BUILD_ITEMS.push({ id, value: 120, name: `Relíquia: ${b.name}`, kind: 'amuleto', rarity: 'epico', classes: [cls], bonus,
      description: `Amuleto forjado para quem segue o ramo ${b.name}. ${b.description}` });
    BUILD_RECIPES.push({ itemId: id, gold: 250, mats: RELIC_MATS[i] });
  });
}

const W = (cls: ClassId, id: string, name: string, bonus: Partial<Record<TalentStat, number>>, description: string): ItemDef =>
  ({ id, value: 150, name, kind: 'arma', rarity: 'epico', atk: 24, classes: [cls], bonus, description });

BUILD_ITEMS.push(
  W('guerreiro', 'arma_guerreiro', 'Espada-Escudo do Chiqueiro', { def: 8, hp: 6 }, 'Espada larga com escudo preso no punho.'),
  W('paladino', 'arma_paladino', 'Martelo Consagrado', { regen: 6, skill: 10 }, 'Bento com a lavagem mais pura do templo.'),
  W('cacador', 'arma_cacador', 'Arco de Chifre de Javali', { crit: 4, haste: 5 }, 'Curvo, leve e certeiro.'),
  W('ladino', 'arma_ladino', 'Adagas Gêmeas da Lama', { crit: 5, dodge: 3 }, 'Uma em cada mão, nenhuma no lugar certo.'),
  W('sacerdote', 'arma_sacerdote', 'Cetro da Lavagem Bendita', { skill: 15, cd: 6 }, 'Pinga água benta (e um pouco de lavagem).'),
  W('xama', 'arma_xama', 'Totem de Trovão Portátil', { haste: 5, leech: 2 }, 'Estala quando chove.'),
  W('mago', 'arma_mago', 'Cajado Defumado', { skill: 14, crit: 3 }, 'Cheira a bacon e a magia proibida.'),
  W('bruxo', 'arma_bruxo', 'Grimório da Lavagem Podre', { leech: 4, atk: 5 }, 'As páginas grudam. Melhor não perguntar.'),
  W('druida', 'arma_druida', 'Cajado de Raiz Viva', { regen: 6, hp: 5 }, 'Ainda dá brotos na primavera.'),
  W('monge', 'arma_monge', 'Faixas do Mestre Cervejeiro', { haste: 6, dodge: 3 }, 'Enroladas nos punhos, com cheiro de barril.'),
);
for (const it of BUILD_ITEMS.filter((i) => i.id.startsWith('arma_'))) BUILD_RECIPES.push({ itemId: it.id, gold: 300, mats: { essencia_sombria: 15, olho_vigia: 3 } });

const A = (id: string, name: string, rarity: ItemDef['rarity'], value: number, bonus: Partial<Record<TalentStat, number>>, description: string): ItemDef =>
  ({ id, value, name, kind: 'amuleto', rarity, bonus, description });

/** Amuletos de qualquer classe: caem dos monstros (veja world.ts) ou são vendidos na loja. */
BUILD_ITEMS.push(
  A('amuleto_sorte', 'Amuleto da Ferradura', 'comum', 30, { gold: 6, xp: 3 }, 'Ferradura torta num barbante. Dá sorte (dizem).'),
  A('amuleto_musgo', 'Pingente de Musgo', 'incomum', 40, { regen: 4, hp: 4 }, 'Úmido e reconfortante.'),
  A('amuleto_cristal', 'Colar de Cristal Azul', 'raro', 80, { crit: 3, skill: 6 }, 'Brilha quando você mira.'),
  A('amuleto_presa', 'Colar de Presas', 'raro', 90, { leech: 3, atk: 4 }, 'Cada presa conta uma história.'),
  A('amuleto_sombra', 'Medalhão Sombrio', 'epico', 180, { dodge: 4, haste: 5 }, 'Some na escuridão junto com você.'),
  A('amuleto_brasa', 'Coração de Brasa', 'epico', 220, { atk: 6, crit: 4 }, 'Quente demais para segurar sem luva.'),
  A('amuleto_espiritos', 'Lágrima dos Espíritos', 'epico', 260, { cd: 8, xp: 6, gold: 8 }, 'Sussurra conselhos antigos.'),
);
