import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/core/math';
import { RATE } from '../src/sound/dsp';
import { ANVIL, RECIPES, SOUND_IDS } from '../src/sound/recipes';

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
    // 大きい砲ほど余韻が長い
    for (const [id, t] of [['smg', 0.18], ['rifle', 0.18], ['cannon', 0.33]] as const) {
      const w = RECIPES[id].make(makeRng(5));
      expect(rms(w, 0, 0.02)).toBeGreaterThan(rms(w, t, t + 0.02) * 3);
    }
  });
  it('強化で打つ音は、どの打ちも同じ高さで、近い高さが混ざって濁らない', () => {
    const power = (w: Float32Array, hz: number) => {
      let [a, b] = [0, 0];
      for (let i = 400; i < 6400; i++) {
        a += w[i] * Math.cos((6.28318 * hz * i) / RATE);
        b += w[i] * Math.sin((6.28318 * hz * i) / RATE);
      }
      return Math.hypot(a, b);
    };
    for (const seed of [1, 2, 3, 4]) {
      const w = RECIPES.hammer.make(makeRng(seed));
      const top = power(w, ANVIL);
      // 半音から短3度まで、濁りのもとになる所に、別の響きが立っていない
      for (const k of [0.84, 0.89, 0.944, 1.06, 1.12, 1.19]) expect(power(w, ANVIL * k) / top, `${seed} の ${k}倍`).toBeLessThan(0.2);
      // カーン：打った瞬間が最も強く、そのあと長く響く。高い響きも芯と一緒に残る（芯だけが残ると、木琴の音になる）
      expect(rms(w, 0, 0.03)).toBeGreaterThan(rms(w, 0.3, 0.33) * 2);
      expect(rms(w, 0.3, 0.33)).toBeGreaterThan(rms(w, 0, 0.03) * 0.08);
      expect(power(w, ANVIL * 2.76) / top).toBeGreaterThan(0.5);
    }
  });
  it('良い物が落ちた音は、レアと同じくらい明るく長く、ふつうの部品よりずっと派手で、レアとも違う', () => {
    const [glint, better, jackpot] = (['glint', 'better', 'jackpot'] as const).map((id) => RECIPES[id].make(makeRng(3)));
    const size = (w: Float32Array) => rms(w, 0, w.length / RATE) * Math.sqrt(w.length);
    expect(size(better)).toBeGreaterThan(size(glint) * 2);
    expect(size(better) / size(jackpot)).toBeGreaterThan(0.85);
    // 3段目が始まる所で、もう1度強くなる
    expect(rms(better, 0.27, 0.32)).toBeGreaterThan(rms(better, 0.2, 0.25) * 1.3);
  });
  it('同じ音でも、1つずつ少し違う', () => {
    expect(RECIPES.rifle.make(makeRng(1))).not.toEqual(RECIPES.rifle.make(makeRng(2)));
  });
});
