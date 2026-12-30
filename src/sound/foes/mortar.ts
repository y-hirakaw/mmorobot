import { add, blast, boom, brown, decay, drive, filter, howl, iron, level, noise, shape, swell, wave, weigh } from '../dsp';
import { vary, type Recipe } from '../recipes';

export const sounds = {
  mortarShot: { label: '臼砲（ズポンと抜ける）', group: '撃つ', takes: 3, echo: 0.9, make: (r) => {
    const w = wave(1.3);
    // 太く短い筒の中で鳴ってから、口が開いて抜ける
    add(w, boom(96 * vary(r, 0.06), 44, 0.11), 0, 2.4);
    add(w, blast(0.011), 0.006, 1.6);
    add(w, filter(decay(noise(0.4, r), 0.05, 0.004), 'bp', (t) => 520 * Math.exp(-t / 0.08) + 150, 1.6), 0.004, 3.2);
    add(w, filter(decay(noise(0.12, r), 0.012), 'hp', 1400), 0.002, 0.9);
    add(w, filter(decay(brown(1, r), 0.22, 0.02), 'lp', 190), 0.02, 1.6);
    // 砲身が反動で沈み、戻る
    add(w, iron(r, { base: 130, top: 2200, tau: 0.05, sec: 0.3 }), 0.13, 0.35);
    return level(weigh(drive(w, 1.4)), 0.95);
  } },
  mortarFall: { label: '臼砲の弾が落ちてくる', group: '撃つ', takes: 2, echo: 0.3, make: (r) => {
    const w = wave(1.05);
    add(w, shape(howl(r, 1, (t) => 1500 - 850 * t), swell(0.8, 0.03, 0.05)), 0, 1);
    return level(shape(w, (t) => Math.min(1, (1.05 - t) / 0.05)), 0.5);
  } },
} satisfies Record<string, Recipe>;
