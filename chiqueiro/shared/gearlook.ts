// Visual de cada armadura: qual peça do pacote Cute Fantasy (folha cf/gear/<chave>.png) aparece no corpo do porquinho.
// Material x tier dá uma peça diferente (família + cor); armaduras especiais têm a sua própria.

const TIERS: Record<string, { chest: [string, string[]]; legs: [string, string[]] }> = {
  tecido: { chest: ['farmer_shirt', ['green', 'orange', 'blue', 'purple', 'pink', 'red']], legs: ['farmer_pants', ['green', 'orange', 'blue', 'purple', 'pink', 'red']] },
  couro: { chest: ['lumber_shirt', ['brown', 'green', 'orange', 'red', 'purple', 'black']], legs: ['og_pants', ['brown', 'green', 'orange', 'red', 'purple', 'black']] },
  malha: { chest: ['royal_shirt', ['white', 'blue', 'green', 'purple', 'red', 'black']], legs: ['royal_pants', ['white', 'blue', 'green', 'purple', 'red', 'black']] },
  placa: { chest: ['plate_chest', ['bronze', 'iron', 'blue', 'red', 'gold', 'purple']], legs: ['plate_legs', ['bronze', 'iron', 'blue', 'red', 'gold', 'purple']] },
};
const SHOES = ['brown', 'black', 'blue', 'green', 'red', 'white'];
const SPECIAL: Record<string, string> = {
  colete_sapo: 'lumber_shirt_green', cota_cristal: 'royal_shirt_blue', armadura_sombria: 'plate_chest_purple', couraca_demonio: 'plate_chest_red',
  armadura_escamas: 'plate_chest_green', tunica_templo: 'royal_shirt_white', veste_espiritual: 'royal_shirt_purple',
};

/** Chaves das camadas visíveis (pés, pernas, peito) para o que está equipado; o cliente ignora as que não tiver. */
export function gearLayers(eq: Record<string, string | undefined>): string[] {
  const out: string[] = [];
  const of = (id: string | undefined, part: 'peito' | 'pernas' | 'pes'): string | null => {
    const m = id && /^eq_(\d)_(\w+)_(peito|pernas|pes)$/.exec(id);
    if (!m) return part === 'peito' && id ? SPECIAL[id] ?? null : null;
    const t = TIERS[m[2]]; if (!t) return null;
    const tier = Number(m[1]);
    if (part === 'pes') return `shoes_${SHOES[(tier + Object.keys(TIERS).indexOf(m[2])) % SHOES.length]}`;
    const [fam, cols] = part === 'peito' ? t.chest : t.legs;
    return `${fam}_${cols[tier % cols.length]}`;
  };
  for (const [slot, part] of [['pes', 'pes'], ['pernas', 'pernas'], ['peito', 'peito']] as const) { const k = of(eq[slot], part); if (k) out.push(k); }
  return out;
}
