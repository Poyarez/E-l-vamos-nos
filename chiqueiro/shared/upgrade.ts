// Aprimoramento (+1 a +5) feito pela Ferreira Brasa: cada nível soma 10% do ataque/defesa da peça
// (no mínimo +1). Custa ouro e pode falhar: a falha perde só o ouro, nunca o item.
import type { ItemDef } from './items.ts';

export const UPGRADE_MAX = 5;
export const UPGRADE_CHANCE = [1, 0.9, 0.75, 0.6, 0.45];
export const upgradeCost = (d: ItemDef, plus: number) => Math.round((d.value + 10) * 2 * (plus + 1) ** 2);
/** valor extra de ataque/defesa num item +plus */
export const plusStat = (base = 0, plus = 0) => (base > 0 && plus > 0 ? Math.max(plus, Math.round(base * 0.1 * plus)) : 0);
