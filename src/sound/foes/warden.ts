import { add, blast, decay, drive, filter, iron, level, noise, shape, swell, turbine, wave, weigh } from '../dsp';
import { gun, vary, type Recipe } from '../recipes';

export const sounds = {
  wardenShot: { label: '散弾砲', group: '撃つ', takes: 4, echo: 0.8, make: (r) => {
    const w = wave(1);
    add(w, gun(r, 2.8, { sec: 0.95, snap: 1.1, action: 0.4, body: 1.1, tail: 0.17 }), 0, 1);
    // 粒が広がる、ざらついた風切り
    add(w, filter(decay(noise(0.3, r), 0.045, 0.002), 'bp', 2600 * vary(r, 0.1), 0.6), 0.004, 0.7);
    // 次の弾を送り込む
    add(w, iron(r, { base: 420, top: 4200, tau: 0.02, sec: 0.12 }), 0.34 * vary(r, 0.06), 0.16);
    add(w, iron(r, { base: 330, top: 3600, tau: 0.025, sec: 0.14 }), 0.47 * vary(r, 0.06), 0.2);
    return level(shape(w, (t) => Math.min(1, (1 - t) / 0.08)), 0.95);
  } },
  wardenBrace: { label: '盾を引いて溜める', group: '機体', takes: 2, echo: 0.3, make: (r) => {
    const w = wave(0.75);
    add(w, shape(turbine(r, 0.7, (t) => 70 + 160 * (t / 0.7) ** 2, 0.6), swell(0.6, 0.04, 0.04)), 0, 1);
    add(w, iron(r, { base: 210, top: 2600, tau: 0.05, sec: 0.25 }), 0, 0.5);
    return level(shape(drive(w, 1.4), (t) => Math.min(1, (0.75 - t) / 0.05)), 0.8);
  } },
  wardenShove: { label: '盾がぶつかる', group: '当たる', takes: 3, echo: 0.6, make: (r) => {
    const w = wave(1.1);
    add(w, blast(0.01), 0, 1.8);
    add(w, iron(r, { base: 88 * vary(r, 0.08), top: 3000, tau: 0.16, sec: 0.8 }), 0, 1.5);
    add(w, filter(decay(noise(0.3, r), 0.03), 'bp', 900, 0.6), 0, 2);
    return level(weigh(drive(shape(w, (t) => Math.min(1, (1.1 - t) / 0.1)), 1.5)), 0.95);
  } },
} satisfies Record<string, Recipe>;
