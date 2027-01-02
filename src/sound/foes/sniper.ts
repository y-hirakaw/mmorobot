import { add, blast, boom, brown, crackle, decay, drive, filter, iron, level, lower, noise, RATE, shape, swell, turbine, wave, weigh } from '../dsp';
import { gun, vary, type Recipe } from '../recipes';

export const sounds = {
  sniperShot: { label: '長銃（腹に来る一発と、かすかな耳鳴り）', group: '撃つ', takes: 3, echo: 1, make: (r) => {
    const w = wave(2.9);
    // 機体の大きさの対物ライフル。弾ける鋭さは残し、口径の分だけ低く太くする
    add(w, lower(gun(r, 8.5, { sec: 2.2, snap: 1.1, action: 0, body: 1.25, tail: 0.42 }), 0.84), 0, 0.6);
    // 頭の0.3秒は、火薬の爆発。圧が2度続けて押し、燃えるガスが広い高さで噴き、火の粉がばらばらと弾ける
    const powder = wave(0.9);
    add(powder, blast(0.011), 0, 0.9);
    add(powder, blast(0.02), 0.016, 0.5);
    add(powder, filter(decay(noise(0.8, r), 0.085, 0.0008), 'lp', (t) => 5200 * Math.exp(-t / 0.07) + 420, 0.7), 0.001, 3);
    add(powder, filter(decay(noise(0.6, r), 0.07, 0.001), 'bp', 620 * vary(r, 0.08), 0.5), 0.002, 3);
    add(powder, filter(decay(noise(0.5, r), 0.06, 0.001), 'bp', 240, 0.6), 0.002, 6);
    add(powder, shape(crackle(r, 0.45, 26, (t) => 0.9 * Math.exp(-t / 0.16)), (t) => Math.min(1, t / 0.01) * Math.exp(-t / 0.14)), 0.012, 0.5);
    add(w, level(drive(level(powder, 1), 2.4), 1), 0.002, 1.7);
    // 低い響きは、爆発の後ろから押し上げる。頭から鳴らすと、爆発の音を覆ってしまう
    add(w, shape(boom(74, 27, 0.34, 1.7), (t) => 0.45 + 0.55 * Math.min(1, t / 0.22)), 0.003, 0.72);
    add(w, shape(filter(brown(2.6, r), 'lp', 105), (t) => Math.min(1, t / 0.2) * Math.exp(-t / 0.55)), 0.01, 0.62);
    // 音より速い弾が、空気を裂いていく。爆発より前に出さない
    add(w, shape(filter(noise(0.9, r), 'bp', (t) => 2900 * Math.exp(-t / 0.35) + 380, 1.3), (t) => Math.min(1, t / 0.05) * Math.exp(-t / 0.22)), 0.03, 0.2);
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
