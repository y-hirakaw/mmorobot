import { add, decay, filter, iron, level, noise, shape, swell, turbine, wave } from '../dsp';
import { gun, vary, type Recipe } from '../recipes';

export const sounds = {
  sniperShot: { label: '長銃（遠くまで裂ける一発）', group: '撃つ', takes: 3, echo: 1, make: (r) => {
    const w = wave(1.7);
    add(w, gun(r, 3.4, { sec: 1.6, snap: 1.6, action: 0.7, body: 1, tail: 0.34 }), 0, 1);
    // 音より速い弾が、空気を裂いていく
    add(w, shape(filter(noise(0.9, r), 'bp', (t) => 3400 * Math.exp(-t / 0.35) + 500, 1.4), (t) => Math.min(1, t / 0.01) * Math.exp(-t / 0.2)), 0.012, 0.5);
    return level(shape(w, (t) => Math.min(1, (1.7 - t) / 0.12)), 0.97);
  } },
  sniperAim: { label: '狙撃の溜め', group: '機体', takes: 2, echo: 0.3, make: (r) => {
    const w = wave(1.2);
    add(w, shape(turbine(r, 1.15, (t) => 190 + 520 * (t / 1.15) ** 2, 0.35), swell(0.95, 0.12, 0.04)), 0, 1);
    return level(shape(w, (t) => Math.min(1, (1.2 - t) / 0.05)), 0.55);
  } },
  sniperLock: { label: '狙いが決まる', group: '機体', takes: 2, echo: 0.4, make: (r) => {
    const w = wave(0.3);
    add(w, iron(r, { base: 900 * vary(r, 0.03), top: 6500, tau: 0.03, sec: 0.2 }), 0, 1);
    add(w, filter(decay(noise(0.02, r), 0.003), 'hp', 2500), 0, 0.8);
    return level(shape(w, (t) => Math.min(1, (0.3 - t) / 0.05)), 0.8);
  } },
} satisfies Record<string, Recipe>;
