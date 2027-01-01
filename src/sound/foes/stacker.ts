import { add, boom, brown, creak, decay, drive, filter, iron, level, noise, shape, wave, weigh, type Rng } from '../dsp';
import { vary, type Recipe } from '../recipes';

/** 重い水袋が、金具ごとどすんと座る */
function plop(r: Rng, sec: number, big: number) {
  const w = wave(sec);
  add(w, boom(96 * vary(r, 0.07), 34, 0.1 * big), 0, 2.6);
  add(w, filter(decay(brown(sec, r), 0.12 * big, 0.006), 'bp', 240, 0.8), 0, 5);
  add(w, filter(decay(noise(sec, r), 0.05 * big, 0.008), 'lp', 1500), 0.01, 1);
  add(w, iron(r, { base: 210, top: 3400, tau: 0.05, sec: 0.35, n: 18 }), 0.004, 0.5);
  return w;
}
export const sounds = {
  stackCall: { label: '積み子が寄り集まる', group: '敵', takes: 3, echo: 0.4, make: (r) => {
    const w = wave(0.7);
    for (const t of [0, 0.13, 0.26]) add(w, iron(r, { base: 300 * vary(r, 0.1), top: 4200, tau: 0.03, sec: 0.2, n: 22 }), t, 0.8);
    add(w, shape(filter(brown(0.6, r), 'bp', (t) => 180 + 260 * t, 3), (t) => Math.sin((t / 0.6) * Math.PI)), 0.05, 5);
    return level(w, 0.7);
  } },
  stackSet: { label: '水の角が積み重なる', group: '敵', takes: 4, echo: 0.3, make: (r) => level(weigh(drive(level(plop(r, 0.6, 1), 1), 1.5)), 0.85) },
  stackLean: { label: '塔が傾いて狙いをつける', group: '敵', takes: 2, echo: 0.4, make: (r) => {
    const w = wave(1.2);
    add(w, creak(r, 1.1, 70, 190), 0, 1.1);
    add(w, shape(filter(brown(1.1, r), 'bp', (t) => 110 + 210 * t, 3), (t) => (t / 1.1) ** 1.4), 0.02, 6);
    return level(drive(level(w, 1), 1.3), 0.8);
  } },
  stackCrash: { label: '塔が倒れ込む', group: '敵', takes: 3, echo: 0.6, make: (r) => {
    const w = wave(1.6);
    for (const [i, t] of [0, 0.05, 0.11, 0.18].entries()) add(w, plop(r, 1, 1.5 - i * 0.15), t, 1 - i * 0.12);
    add(w, filter(decay(noise(1.3, r), 0.24, 0.02), 'lp', (t) => 3600 * Math.exp(-t / 0.3) + 300), 0.05, 2.2);
    return level(weigh(drive(level(w, 1), 1.7)), 0.97);
  } },
} satisfies Record<string, Recipe>;
