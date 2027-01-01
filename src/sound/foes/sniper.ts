import { add, boom, brown, decay, drive, filter, iron, level, lower, noise, RATE, shape, swell, turbine, wave, weigh } from '../dsp';
import { gun, vary, type Recipe } from '../recipes';

export const sounds = {
  sniperShot: { label: '長銃（腹に来る一発と、かすかな耳鳴り）', group: '撃つ', takes: 3, echo: 1, make: (r) => {
    const w = wave(2.9);
    // 機体の大きさの対物ライフル。弾ける鋭さは残し、口径の分だけ低く太くする
    add(w, lower(gun(r, 8.5, { sec: 2.2, snap: 1.5, action: 0, body: 1.25, tail: 0.5 }), 0.84), 0, 1);
    add(w, boom(74, 27, 0.34, 1.7), 0.003, 0.85);
    add(w, shape(filter(brown(2.6, r), 'lp', 105), (t) => Math.min(1, t / 0.03) * Math.exp(-t / 0.55)), 0.01, 0.55);
    // 音より速い弾が、空気を裂いていく
    add(w, shape(filter(noise(0.9, r), 'bp', (t) => 2900 * Math.exp(-t / 0.35) + 380, 1.3), (t) => Math.min(1, t / 0.01) * Math.exp(-t / 0.22)), 0.012, 0.34);
    // 大きな薬莢を吐き、重い遊底が閉じる
    add(w, iron(r, { base: 210, top: 3800, tau: 0.07, sec: 0.5 }), 0.34, 0.1);
    add(w, iron(r, { base: 150, top: 3000, tau: 0.09, sec: 0.5 }), 0.47, 0.14);
    const shot = level(weigh(drive(w, 1.35), 1, 0.42), 0.95);
    // 撃った直後に、耳の奥でかすかに「キーン」と鳴る。高さは1つだけにして、濁らせない
    add(shot, shape(wave(2.6).map((_, i) => Math.sin((i / RATE) * Math.PI * 2 * 4700)), (t) => Math.min(1, t / 0.16) * Math.exp(-t / 0.62)), 0.09, 0.034);
    return level(shape(shot, (t) => Math.min(1, (2.9 - t) / 0.2)), 0.99);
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
