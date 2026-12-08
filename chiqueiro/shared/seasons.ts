// Prêmios de temporada: itens únicos de cada temporada, que só saem no encerramento dela e nunca mais voltam.
import type { ItemDef } from './items.ts';

export const SEASON_MAX = 40; // temporadas com prêmio já definido (uma por mês, mais de 3 anos); depois só ouro
const MOUNTS = [
  ['mon-dragaozinho', 'Dragãozinho'], ['mon-coruja', 'Coruja Real'], ['mon-fera', 'Fera Selvagem'], ['mon-urso', 'Urso de Guerra'],
  ['mon-lagarto_brasa', 'Lagarto de Brasa'], ['mon-chama_viva', 'Chama Viva'], ['mon-caveira_sombria', 'Caveira Sombria'], ['mon-serpente', 'Serpente'],
] as const;
/** Cosméticos: tingem o porquinho. 1º dourado, 2º prata, 3º bronze, 4º ao 10º verde-festa. */
const TIERS = [
  { name: 'Pelagem de Ouro', tint: 0xffd54a, rarity: 'epico' as const },
  { name: 'Pelagem de Prata', tint: 0xcfe0ff, rarity: 'epico' as const },
  { name: 'Pelagem de Bronze', tint: 0xe39a5a, rarity: 'raro' as const },
  { name: 'Pelagem de Participante', tint: 0x9be39b, rarity: 'incomum' as const },
];

export const seasonItemId = (n: number, kind: 'mont' | 'cos0' | 'cos1' | 'cos2' | 'cos3' | 'tr0' | 'tr1' | 'tr2' | 'tr3') => `s${n}_${kind}`;

export function seasonItems(): ItemDef[] {
  const out: ItemDef[] = [];
  for (let n = 1; n <= SEASON_MAX; n++) {
    const [mount, mname] = MOUNTS[(n - 1) % MOUNTS.length];
    out.push({ id: seasonItemId(n, 'mont'), name: `${mname} da Temporada ${n}`, kind: 'amuleto', slot: 'montaria', rarity: 'lendario', value: 1, unique: true, mount, bonus: { xp: 6, gold: 6 },
      description: `Montaria exclusiva do campeão da Temporada ${n}. Nunca mais será distribuída.` });
    TIERS.forEach((t, i) => out.push({ id: seasonItemId(n, `cos${i}` as 'cos0'), name: `${t.name} · T${n}`, kind: 'amuleto', slot: 'cosmetico', rarity: t.rarity, value: 1, unique: true, tint: t.tint,
      description: `Cosmético da Temporada ${n} (${['1º lugar', '2º lugar', '3º lugar', 'top 10'][i]}). Só saiu naquela temporada.` }));
    // trajes: cada temporada gira o matiz de um jeito (os 4 níveis da mesma temporada ficam parecidos, de cor própria da temporada)
    const hue = (n * 47) % 360;
    // 1º: debrum dourado + coroa + capa; 2º: armadura de placas + cartola + capa; 3º: xadrez + capa; 4º ao 10º: listras
    const cape = `#${[0, 1, 2].map((k) => (80 + ((n * (53 + 37 * k)) % 120)).toString(16).padStart(2, '0')).join('')}`;
    ([['coroa', 'borda', cape, 'Traje Real'], ['cartola', 'placas', cape, 'Armadura de Gala'], [undefined, 'xadrez', cape, 'Manto de Festa'], [undefined, 'listras', undefined, 'Traje']] as const).forEach(([hat, style, cp, nm], i) => out.push({
      id: seasonItemId(n, `tr${i}` as 'tr0'), name: `${nm} · T${n}`, kind: 'amuleto', slot: 'traje', rarity: i < 3 ? 'epico' : 'raro', value: 1, unique: true, outfit: { hue, hat, style, cape: cp },
      description: `Traje cosmético da Temporada ${n} (${['1º lugar', '2º lugar', '3º lugar', 'top 10'][i]}). Só saiu naquela temporada.` }));
  }
  return out;
}

/** O que cada posição do top 10 leva no encerramento da temporada `n`. */
export function seasonPrize(n: number, place: number) {
  const gold = [5000, 3000, 1500][place - 1] ?? 500;
  const items: string[] = [];
  if (n <= SEASON_MAX) {
    if (place === 1) items.push(seasonItemId(n, 'mont'));
    items.push(seasonItemId(n, `cos${Math.min(place, 4) - 1}` as 'cos0'), seasonItemId(n, `tr${Math.min(place, 4) - 1}` as 'tr0'));
  }
  return { gold, items };
}
