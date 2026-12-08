import { weaponArtKey } from '../client/src/pack/assets.ts';
import { WEAPON_ART, AI_WEAPONS } from '../shared/weaponart.ts';
const store: Record<string, HTMLCanvasElement> = {};
const scene: any = { textures: { exists: (k: string) => k in store, addCanvas: (k: string, c: HTMLCanvasElement) => { store[k] = c; }, get: () => ({ setFilter() {} }) } };
const out: Record<string, string> = {};
for (const id of Object.keys(WEAPON_ART)) { if (AI_WEAPONS.has(id)) continue; weaponArtKey(scene, id, WEAPON_ART[id]); out[id] = store['arma-' + id].toDataURL('image/png'); }
(window as any).__weapons = out;
