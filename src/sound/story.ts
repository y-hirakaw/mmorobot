import type { Recipe } from './recipes';
import { add, arcing, blast, boom, brown, decay, drive, filter, gale, level, noise, ring, shape, turbine, wave } from './dsp';

/** 話の場面の音 */
export const STORY_SOUNDS = {
  storyBell: { label: '遠くの除夜の鐘', group: '話', takes: 1, echo: 0.9, make: (r) => {
    // 大きな梵鐘。低い唸りが長く残り、撞木の当たりは遠くてこもる
    const w = wave(6);
    add(w, filter(decay(noise(0.2, r), 0.03, 0.004), 'lp', 420), 0, 1.2);
    add(w, ring([[92, 2.2, 1], [93.4, 2, 0.8], [184, 1.3, 0.5], [236, 0.8, 0.3], [331, 0.45, 0.16]], 6, r, 0.002), 0, 1);
    return level(shape(filter(w, 'lp', 620), (t) => Math.min(1, (6 - t) / 1.2)), 0.6);
  } },
  storyGlitch: { label: '画面が乱れる', group: '話', takes: 2, echo: 0.1, make: (r) => {
    const w = wave(0.9);
    add(w, arcing(r, 0.8, (t) => (Math.sin(t * 37) > 0.1 ? 1 : 0.1)), 0, 0.8);
    add(w, filter(brown(0.85, r), 'bp', 100, 2), 0, 0.7);
    return level(shape(w, (t) => Math.min(1, t / 0.01) * Math.min(1, (0.9 - t) / 0.1)), 0.6);
  } },
  storyWhite: { label: '光に飲まれる', group: '話', takes: 1, echo: 0.8, make: (r) => {
    // 吸い込まれるように高まり、当たって、遠のく
    const w = wave(4);
    const up = 1.3;
    add(w, shape(turbine(r, up, (t) => 60 + 420 * (t / up) ** 3, 0.9), (t) => (t / up) ** 2), 0, 1);
    add(w, shape(gale(r, up, 900), (t) => (t / up) ** 3), 0, 0.8);
    add(w, blast(0.02), up, 1.8);
    add(w, boom(90, 26, 0.5), up, 1.6);
    add(w, shape(filter(noise(2.6, r), 'lp', (t) => 2600 * Math.exp(-t / 0.5) + 90), (t) => Math.exp(-t / 0.7) * Math.min(1, (2.6 - t) / 0.5)), up, 0.9);
    return level(drive(w, 1.1), 0.9);
  } },
  storyBuzz: { label: '煙が付いた機体のジリジリ', group: '話', takes: 2, echo: 0.15, make: (r) => {
    // 細かい火花が途切れず続き、下で低くうなる
    const sec = 2.6;
    const w = wave(sec);
    add(w, filter(arcing(r, sec, (t) => 0.35 + 0.3 * Math.sin(t * 9) ** 2), 'hp', 900), 0, 1);
    add(w, filter(brown(sec, r), 'bp', 118, 6), 0, 0.5);
    return level(shape(w, (t) => Math.min(1, t / 0.35) * Math.min(1, (sec - t) / 0.9)), 0.5);
  } },
  storyGauge: { label: '適性を測る輪', group: '話', takes: 1, echo: 0.5, make: (r) => {
    const w = wave(2.4);
    add(w, shape(turbine(r, 2.4, (t) => 90 + 130 * Math.min(1, t / 1.6), 0.6), (t) => Math.min(1, t / 0.7) * Math.min(1, (2.4 - t) / 0.6)), 0, 1);
    add(w, shape(filter(brown(2.4, r), 'lp', 160), (t) => Math.min(1, t / 0.9) * Math.min(1, (2.4 - t) / 0.6)), 0, 0.7);
    for (let i = 0; i < 9; i++) add(w, filter(decay(noise(0.03, r), 0.004), 'bp', 2100, 0.9), 0.3 + i * 0.17 * (1 - i * 0.03), 0.5);
    return level(w, 0.7);
  } },
} satisfies Record<string, Recipe>;
