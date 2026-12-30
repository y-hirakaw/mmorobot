import { add, boom, creak, drive, filter, growl, iron, level, noise, shape, wave, type Rng } from '../dsp';
import type { Recipe } from '../recipes';

export const houndGrowl: Recipe = {
  label: '追い牙が伏せて唸る', group: '敵', takes: 4, echo: 0.3,
  // 腹の底の低い唸りが、跳ぶ直前へ向けて膨らむ。関節が沈み、金具がきしむ
  make: (r: Rng) => {
    const sec = 1.05;
    const w = wave(sec);
    const k = 0.92 + r() * 0.16;
    const env = (t: number) => Math.min(1, t / 0.06) * (0.55 + 0.45 * Math.min(1, t / 0.75) ** 2) * Math.min(1, Math.max(0, (sec - t) / 0.2)) ** 1.5;
    // 喉を鳴らすように、低い速さで途切れさせる
    const roll = (t: number) => 0.55 + 0.45 * Math.sin(Math.PI * 2 * (23 + 9 * t) * t);
    add(w, shape(growl(r, sec, (t) => (58 + 26 * t) * k, (t) => 480 + 1500 * t ** 1.5, 0.9), (t) => env(t) * roll(t)), 0, 1.5);
    add(w, shape(filter(noise(sec, r), 'bp', (t) => 420 + 700 * t, 0.8), (t) => env(t) * roll(t)), 0, 1.3);
    add(w, creak(r, 0.4, 260, 130), 0.04, 0.35);
    add(w, iron(r, { base: 120, top: 2600, tau: 0.04, sec: 0.25, n: 40, rough: 0.005 }), 0.02, 0.5);
    add(w, boom(92, 40, 0.06), 0.02, 0.9);
    return level(drive(w, 1.5), 0.9);
  },
};

export const sounds = { houndGrowl };
