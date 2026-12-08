// Visual de cada armadura: peças desenhadas sobre a silhueta do pacote Cute Fantasy (tools/build_cf_gear.py).
// Chave = parte (c peito, l pernas, b botas) + material + paleta: c_placa_4, l_couro_1, b_couro_2…
// Material muda a textura (placas com rebites, malha, couro com costura, tecido com dobras); o tier muda a paleta
// (bronze, ferro, aço azul, carmim, ouro, místico); armaduras especiais têm paleta própria.

const SPECIAL: Record<string, [string, number]> = {
  colete_sapo: ['couro', 6], cota_cristal: ['malha', 7], armadura_sombria: ['placa', 8], couraca_demonio: ['placa', 9],
  armadura_escamas: ['malha', 10], tunica_templo: ['tecido', 11], veste_espiritual: ['tecido', 12],
};

/** Chaves das camadas visíveis (botas, pernas, peito) para o que está equipado; o cliente ignora as que não tiver. */
const HEAD_SPECIAL: Record<string, string> = { capacete_minerador: 'h_placa_0', elmo_presas: 'h_placa_1' };
const STYLE_IDX: Record<string, number> = { bastiao: 13, furia: 14, arcano: 15, agil: 16 };

export function gearLayers(eq: Record<string, string | undefined>): string[] {
  const out: string[] = [];
  for (const [slot, part] of [['pes', 'b'], ['pernas', 'l'], ['peito', 'c'], ['cintura', 't'], ['maos', 'g'], ['ombros', 's'], ['cabeca', 'h']] as const) {
    const id = eq[slot];
    const m = id && /^eq_(\d)_([a-z]+)_(peito|pernas|pes|cintura|maos|ombros|cabeca)(?:_([a-z]+))?$/.exec(id);
    if (m) out.push(`${part}_${part === 'b' ? 'couro' : m[2]}_${m[4] ? STYLE_IDX[m[4]] : Number(m[1]) % 6}`);
    else if (part === 'h' && id && HEAD_SPECIAL[id]) out.push(HEAD_SPECIAL[id]);
    else if (part === 'c' && id && SPECIAL[id]) out.push(`c_${SPECIAL[id][0]}_${SPECIAL[id][1]}`);
  }
  return out;
}
