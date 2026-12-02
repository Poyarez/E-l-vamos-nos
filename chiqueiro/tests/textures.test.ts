import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../shared/classes.ts';
import { ANIMS, ANIM_ORDER, FH, FW, HI, NPC_KITS, SKINS, classOutfit, drawKo, drawPig } from '../client/src/pixel/pig.ts';
import * as W from '../client/src/pixel/world.ts';
import { Raster } from '../client/src/pixel/raster.ts';

const filled = (r: Raster) => r.data.reduce((n, v) => n + (v ? 1 : 0), 0);

test('raster: contorno envolve a forma e rotação de 90° preserva os pixels', () => {
  const r = new Raster(8, 8);
  r.rect(3, 3, 2, 2, '#ff0000');
  assert.equal(filled(r), 4);
  r.outline();
  assert.equal(filled(r), 12);
  assert.equal(filled(r.rot90()), 12);
  const big = new Raster(8, 8, 2);
  big.px(1, 1, '#ff0000');
  assert.equal(filled(big), 4, 'px em escala 2 pinta um bloco 2x2');
});

test('todas as classes, aparências e NPCs geram todos os quadros sem sair da moldura', () => {
  for (const c of CLASSES) for (let s = 0; s < SKINS.length; s += 2) for (let e = 0; e < 3; e++) {
    for (const a of ANIM_ORDER) for (const p of ANIMS[a]) {
      const f = drawPig(classOutfit(c.id), SKINS[s], e, p);
      assert.equal(f.w, FW * HI); assert.equal(f.h, FH * HI);
      assert.ok(filled(f) > 300, `${c.id}/${a} quase vazio`);
    }
    assert.ok(filled(drawKo(classOutfit(c.id), SKINS[s], e)) > 300);
  }
  for (const k of NPC_KITS) assert.ok(filled(drawPig(k.outfit, SKINS[0], 0, ANIMS.idle[0])) > 300);
});

test('monstros e efeitos geram folhas com o número de quadros esperado', () => {
  for (const [sh, m] of [[W.slimeSheet(), W.SLIME], [W.shroomSheet(), W.SHROOM], [W.elderSheet(), W.ELDER]] as const) {
    assert.equal(sh.w / m.w, 8);
    assert.equal(sh.h, m.h);
  }
  for (const [k, r] of Object.entries(W.fxPixels())) assert.ok(filled(r) > 3, k);
});
