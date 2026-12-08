// Visual de cada arma: forma base do pacote (ícone de cf/tools.png) + cor do metal + um detalhe desenhado em código.
// icon: arco 0, lança 1, picareta 2, machado 3, espada 4, bastão 5, martelo 6, vara 7, tocha 9
export type Deco = 'gema' | 'chamas' | 'espinhos' | 'raio' | 'folhas' | 'runas' | 'dourado' | 'veneno' | 'gelo' | 'sombra';
export interface WeaponArt { icon: number; tint: string; deco: Deco; accent: string; scale?: number }

export const WEAPON_ART: Record<string, WeaponArt> = {
  graveto_afiado: { icon: 7, tint: '#b89868', deco: 'folhas', accent: '#6fbf4f', scale: 0.8 },
  adaga_gosmenta: { icon: 4, tint: '#8fd87a', deco: 'veneno', accent: '#7fe05a', scale: 0.8 },
  cajado_brejo: { icon: 7, tint: '#7fa06a', deco: 'folhas', accent: '#4fb04f' },
  picareta_velha: { icon: 2, tint: '#b07a5a', deco: 'espinhos', accent: '#c0602a', scale: 0.9 },
  machado_minerador: { icon: 3, tint: '#d4b068', deco: 'dourado', accent: '#f5c542' },
  lamina_ciclope: { icon: 4, tint: '#dfe4ec', deco: 'gema', accent: '#ff4d4d' },
  machado_presas: { icon: 3, tint: '#efe8d4', deco: 'espinhos', accent: '#f6f0dc' },
  cetro_rei: { icon: 1, tint: '#f5c542', deco: 'gema', accent: '#d63b4b', scale: 1.1 },
  espada_sombria: { icon: 4, tint: '#5a4880', deco: 'sombra', accent: '#a070ff', scale: 1.1 },
  machado_demonio: { icon: 3, tint: '#8a2a36', deco: 'chamas', accent: '#ff5a2a', scale: 1.15 },
  lamina_magma: { icon: 4, tint: '#e0602e', deco: 'chamas', accent: '#ffb02a', scale: 1.1 },
  espada_ancestral: { icon: 4, tint: '#f0c050', deco: 'chamas', accent: '#ff7a2a', scale: 1.25 },
  cajado_templo: { icon: 7, tint: '#efe2b0', deco: 'runas', accent: '#7ad0ff', scale: 1.1 },
  lamina_espiritual: { icon: 4, tint: '#a8dcff', deco: 'gelo', accent: '#d8f2ff', scale: 1.15 },
  presa_fundador: { icon: 4, tint: '#f8d050', deco: 'runas', accent: '#fff2a0', scale: 1.3 },
  arma_guerreiro: { icon: 4, tint: '#cdd4de', deco: 'gema', accent: '#4aa3ff' },
  arma_paladino: { icon: 6, tint: '#f5e8b0', deco: 'dourado', accent: '#f5c542', scale: 1.1 },
  arma_cacador: { icon: 0, tint: '#a0703a', deco: 'espinhos', accent: '#f0e8d0' },
  arma_ladino: { icon: 4, tint: '#8a94a3', deco: 'veneno', accent: '#9a5ae8', scale: 0.85 },
  arma_sacerdote: { icon: 1, tint: '#fff0b0', deco: 'runas', accent: '#ffffff' },
  arma_xama: { icon: 7, tint: '#8a6a4a', deco: 'raio', accent: '#ffe14a' },
  arma_mago: { icon: 9, tint: '#c08a5a', deco: 'chamas', accent: '#ff8a3a' },
  arma_bruxo: { icon: 9, tint: '#7a3a9a', deco: 'veneno', accent: '#8bff5a' },
  arma_druida: { icon: 7, tint: '#6a9a4a', deco: 'folhas', accent: '#9be05a' },
  arma_monge: { icon: 5, tint: '#d9534f', deco: 'dourado', accent: '#f5c542' },
};
