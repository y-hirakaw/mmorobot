import { add, boom, brown, creak, decay, drive, filter, iron, level, noise, rubble, shape, sizzle, wave, weigh } from '../dsp';
import { vary, type Recipe } from '../recipes';

export const sounds = {
  kilnHammer: { label: '天井の槌が床を打つ', group: '敵', takes: 3, echo: 0.9, make: (r) => {
    const w = wave(1.8);
    add(w, boom(84 * vary(r, 0.06), 30, 0.2), 0, 2.6);
    add(w, filter(decay(noise(0.2, r), 0.018), 'lp', 2600), 0, 2);
    // 厚い鉄の、低く長い響き
    add(w, iron(r, { base: 74 * vary(r, 0.05), top: 1500, tau: 0.42, sec: 1.6, n: 26, rough: 0.004 }), 0.004, 1);
    add(w, rubble(r, 0.9, 0.22, 0.5), 0.05, 0.6);
    return level(weigh(drive(shape(w, (t) => Math.min(1, (1.8 - t) / 0.2)), 1.4)), 0.97);
  } },
  kilnPour: { label: '溶けた鉄が弾ける', group: '敵', takes: 3, echo: 0.4, make: (r) => {
    const w = wave(1.3);
    add(w, boom(110 * vary(r, 0.08), 48, 0.07), 0, 1);
    add(w, filter(decay(brown(0.7, r), 0.16, 0.01), 'bp', 420, 0.8), 0, 2.4);
    add(w, sizzle(r, 1.2, 0.35), 0.02, 1.1);
    return level(shape(w, (t) => Math.min(1, (1.3 - t) / 0.2)), 0.8);
  } },
  kilnBrew: { label: '炉が息を吸い込む', group: '敵', takes: 2, echo: 0.6, make: (r) => {
    const sec = 1.8;
    const w = wave(sec);
    const up = (t: number) => Math.min(1, t / 0.1) * (0.25 + 0.75 * (t / sec) ** 1.6) * Math.min(1, (sec - t) / 0.03);
    add(w, shape(filter(noise(sec, r), 'bp', (t) => 180 + 1500 * (t / sec) ** 2, 1.1), up), 0, 2);
    add(w, shape(filter(brown(sec, r), 'lp', 140), up), 0, 2.4);
    add(w, creak(r, 1.2, 90, 210), 0.4, 0.5);
    return level(drive(w, 1.3), 0.9);
  } },
} satisfies Record<string, Recipe>;
