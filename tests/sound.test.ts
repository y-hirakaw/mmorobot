import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/core/math';
import { RATE } from '../src/sound/dsp';
import { RECIPES, SOUND_IDS } from '../src/sound/recipes';

const rms = (w: Float32Array, from: number, to: number) => {
  const s = w.slice(from * RATE, to * RATE);
  return Math.sqrt(s.reduce((a, v) => a + v * v, 0) / s.length);
};

describe('音の波形', () => {
  it.each(SOUND_IDS)('%s は壊れた値や音割れがなく、静かに終わる', (id) => {
    const w = RECIPES[id].make(makeRng(3));
    expect(w.every((v) => Number.isFinite(v) && Math.abs(v) <= 1.0001)).toBe(true);
    expect(rms(w, 0, w.length / RATE)).toBeGreaterThan(0.01);
    if (id !== 'jet' && id !== 'hover') expect(Math.abs(w[w.length - 1])).toBeLessThan(0.001);
  });
  it('銃声は鳴り始めが最も強く、すぐに落ちる', () => {
    for (const id of ['smg', 'rifle', 'cannon'] as const) {
      const w = RECIPES[id].make(makeRng(5));
      expect(rms(w, 0, 0.02)).toBeGreaterThan(rms(w, 0.18, 0.2) * 3);
    }
  });
  it('同じ音でも、1つずつ少し違う', () => {
    expect(RECIPES.rifle.make(makeRng(1))).not.toEqual(RECIPES.rifle.make(makeRng(2)));
  });
});
