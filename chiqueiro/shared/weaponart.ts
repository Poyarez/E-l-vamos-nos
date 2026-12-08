// Visual de cada arma, desenhado em pixel art por código (client/src/pack/assets.ts → weaponArtKey):
// forma (kind) + parâmetros + cor do metal + gema/destaque + efeito (deco).
export type Deco = 'gema' | 'chamas' | 'espinhos' | 'raio' | 'folhas' | 'runas' | 'dourado' | 'veneno' | 'gelo' | 'sombra' | 'nenhum';
export type Kind = 'espada' | 'adaga' | 'gemeas' | 'machado' | 'machado2' | 'picareta' | 'martelo' | 'arco' | 'cajado' | 'cetro' | 'tocha' | 'livro' | 'bastao';
export interface WeaponArt {
  kind: Kind; metal: string; accent: string; deco: Deco;
  /** comprimento/largura da lâmina (espadas) ou ponta do cajado */
  w?: number; len?: number; top?: 'orbe' | 'lua' | 'folha' | 'cristal' | 'totem' | 'caveira'; guard?: 'cruz' | 'asas' | 'disco'; serra?: boolean; wood?: string;
  scale?: number;
}
export const WEAPON_ART: Record<string, WeaponArt> = {
  graveto_afiado: { kind: 'bastao', metal: '#b89868', accent: '#6fbf4f', deco: 'folhas', wood: '#9a7448', scale: 0.8 },
  adaga_gosmenta: { kind: 'adaga', metal: '#8fd87a', accent: '#7fe05a', deco: 'veneno', scale: 0.85 },
  cajado_brejo: { kind: 'cajado', metal: '#7fa06a', accent: '#4fb04f', deco: 'folhas', top: 'folha', wood: '#6a5a3a' },
  picareta_velha: { kind: 'picareta', metal: '#b0805e', accent: '#c0602a', deco: 'nenhum', scale: 0.9 },
  machado_minerador: { kind: 'machado', metal: '#c8c0b0', accent: '#f5c542', deco: 'dourado' },
  lamina_ciclope: { kind: 'espada', metal: '#dfe4ec', accent: '#ff4d4d', deco: 'gema', w: 3, guard: 'disco' },
  machado_presas: { kind: 'machado2', metal: '#efe8d4', accent: '#f6f0dc', deco: 'espinhos', wood: '#7a5a38' },
  cetro_rei: { kind: 'cetro', metal: '#f5c542', accent: '#d63b4b', deco: 'dourado', scale: 1.1 },
  espada_sombria: { kind: 'espada', metal: '#6a58a0', accent: '#a070ff', deco: 'sombra', w: 3, serra: true, guard: 'asas', scale: 1.1 },
  machado_demonio: { kind: 'machado2', metal: '#9a2a3a', accent: '#ff5a2a', deco: 'chamas', wood: '#3a2a30', scale: 1.15 },
  lamina_magma: { kind: 'espada', metal: '#e0602e', accent: '#ffb02a', deco: 'chamas', w: 3, serra: true, guard: 'cruz', scale: 1.1 },
  espada_ancestral: { kind: 'espada', metal: '#f0c050', accent: '#ff7a2a', deco: 'chamas', w: 5, guard: 'asas', scale: 1.25 },
  cajado_templo: { kind: 'cajado', metal: '#efe2b0', accent: '#7ad0ff', deco: 'runas', top: 'lua', wood: '#c8b27a', scale: 1.1 },
  lamina_espiritual: { kind: 'espada', metal: '#a8dcff', accent: '#d8f2ff', deco: 'gelo', w: 3, guard: 'asas', scale: 1.15 },
  presa_fundador: { kind: 'espada', metal: '#f8d050', accent: '#fff2a0', deco: 'runas', w: 5, guard: 'disco', scale: 1.3 },
  arma_guerreiro: { kind: 'espada', metal: '#cdd4de', accent: '#4aa3ff', deco: 'gema', w: 5, guard: 'cruz' },
  arma_paladino: { kind: 'martelo', metal: '#f5e8b0', accent: '#f5c542', deco: 'dourado', scale: 1.1 },
  arma_cacador: { kind: 'arco', metal: '#d8c8a0', accent: '#f0e8d0', deco: 'espinhos', wood: '#8a5a2a' },
  arma_ladino: { kind: 'gemeas', metal: '#8a94a3', accent: '#9a5ae8', deco: 'veneno', scale: 0.9 },
  arma_sacerdote: { kind: 'cetro', metal: '#fff0b0', accent: '#ffffff', deco: 'runas' },
  arma_xama: { kind: 'cajado', metal: '#cfc6b0', accent: '#ffe14a', deco: 'raio', top: 'totem', wood: '#7a5a3a' },
  arma_mago: { kind: 'cajado', metal: '#c08a5a', accent: '#6ad0ff', deco: 'gema', top: 'orbe', wood: '#7a4a2a' },
  arma_bruxo: { kind: 'livro', metal: '#7a3a9a', accent: '#8bff5a', deco: 'veneno' },
  arma_druida: { kind: 'cajado', metal: '#6a9a4a', accent: '#9be05a', deco: 'folhas', top: 'cristal', wood: '#5a4a2a' },
  arma_monge: { kind: 'bastao', metal: '#d9534f', accent: '#f5c542', deco: 'dourado', wood: '#c0392b' },
};

/** Armas com arte gerada por IA (tools/build_ai_weapons.py): ícone grande no inventário e versão limpa de 24 px na mão. */
export const AI_WEAPONS = new Set(['lamina_magma', 'lamina_espiritual', 'presa_fundador', 'machado_demonio', 'arma_paladino', 'arma_cacador', 'arma_mago', 'cajado_templo', 'cetro_rei', 'arma_bruxo', 'arma_ladino']);
