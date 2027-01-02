import { add, blast, boom, brown, creak, decay, drive, filter, fracture, growl, iron, level, noise, rubble, scrape, shape, swell, turbine, wave, weigh, type Wave } from './dsp';
import { vary, type Recipe } from './recipes';

const fade = (w: Wave, sec: number, tail = 0.05) => shape(w, (t) => Math.min(1, Math.max(0, (sec - t) / tail)));

/** ミカボシの音。軋む、折れる、低く詰まる。どれも鉄と岩と重みの音で、音の高さが分かる「きらきら」は使わない */
export const MIKABOSHI_SOUNDS = {
  starPress: { label: '圧縮で圧し縮め始める', group: 'ミカボシ', takes: 2, echo: 0.4, make: (r) => {
    const sec = 1.6;
    const w = wave(sec);
    // 見えない壁が四方から寄り、太い鉄骨がずっと軋む
    add(w, shape(growl(r, 1.5, (t) => 58 - 16 * t, (t) => 180 + 420 * t), swell(0.25, 0.95, 0.1)), 0, 1.1);
    add(w, shape(filter(brown(1.5, r), 'lp', (t) => 110 + 90 * t), swell(0.2, 1, 0.1)), 0, 2);
    for (const [t, from, to, g] of [[0.05, 92, 64, 0.8], [0.42, 120, 78, 0.9], [0.86, 150, 92, 1]] as const) add(w, creak(r, 0.5, from * vary(r, 0.08), to), t, g);
    add(w, shape(rubble(r, 1.4, 0.9, 1.2), swell(0.3, 0.8, 0.1)), 0, 0.4);
    return level(fade(weigh(drive(w, 1.35), 0.9, 0.55), sec, 0.12), 0.72);
  } },
  starCrack: { label: '圧縮のバキッ', group: 'ミカボシ', takes: 6, echo: 0.3, make: (r) => {
    const w = wave(0.7);
    // 厚い装甲が折れる鋭い一瞬。続けて、折れた端が隣の鉄へ食い込み、止まる
    add(w, filter(decay(noise(0.03, r), 0.0032, 0.0001), 'hp', 1300), 0, 2);
    add(w, blast(0.007), 0, 2);
    add(w, filter(decay(noise(0.07, r), 0.009, 0.0002), 'bp', 1700 * vary(r, 0.15), 0.5), 0, 3.6);
    add(w, fracture(r, 0.75 + 0.2 * r(), 0.22), 0, 1.7);
    add(w, scrape(r, { sec: 0.1, from: 150, to: 60, base: 110 * vary(r, 0.15), top: 2400, tau: 0.03, grit: 1.4 }), 0.03, 1);
    add(w, fracture(r, 0.5, 0.16), 0.055 + 0.02 * r(), 1.2);
    add(w, iron(r, { base: 68 * vary(r, 0.2), top: 2300, tau: 0.06, sec: 0.4, n: 80, rough: 0.022 }), 0.058, 1.2);
    add(w, boom(112, 36, 0.085), 0.002, 1.9);
    return level(fade(weigh(drive(w, 1.8), 0.85, 0.6), 0.7, 0.15), 0.92);
  } },
  starClench: { label: '圧縮の詰まり', group: 'ミカボシ', takes: 3, echo: 0.55, make: (r) => {
    const w = wave(1.3);
    // 全部が一度に折れ、行き場が無くなって、低く止まる
    for (const t of [0, 0.022, 0.05]) add(w, fracture(r, 0.8, 0.24), t, 0.9);
    add(w, blast(0.02), 0.03, 2.4);
    add(w, boom(92, 24, 0.24), 0.03, 2.7);
    add(w, iron(r, { base: 40 * vary(r, 0.1), top: 1500, tau: 0.13, sec: 0.8, n: 90, rough: 0.016 }), 0.03, 1.3);
    add(w, filter(decay(noise(0.4, r), 0.05), 'lp', (t) => 1900 * Math.exp(-t / 0.05) + 150), 0.03, 2);
    return level(fade(weigh(drive(w, 1.5), 0.75, 0.8), 1.3, 0.3), 0.92);
  } },
  starForm: { label: '塊になる', group: 'ミカボシ', takes: 4, echo: 0.3, make: (r) => {
    const w = wave(0.8);
    // 3回に分けて詰まり、最後は石のように鈍く固まる
    for (const [t, g] of [[0, 0.7], [0.12, 0.85], [0.24, 1]] as const) {
      add(w, fracture(r, 0.45, 0.14), t, g);
      add(w, iron(r, { base: 110 * vary(r, 0.15), top: 1900, tau: 0.035, sec: 0.2, n: 50, rough: 0.02 }), t, 0.8 * g);
    }
    add(w, boom(130, 54, 0.07), 0.25, 1.9);
    add(w, filter(decay(noise(0.1, r), 0.014), 'bp', 620, 0.7), 0.25, 2);
    return level(fade(weigh(drive(w, 1.4)), 0.8, 0.2), 0.8);
  } },
  starMerge: { label: '2つの星が合わさる', group: 'ミカボシ', takes: 3, echo: 0.2, make: (r) => {
    const w = wave(0.55);
    add(w, filter(decay(noise(0.06, r), 0.009), 'bp', 900 * vary(r, 0.1), 0.6), 0, 2.4);
    add(w, boom(140, 62, 0.055), 0, 1.7);
    add(w, scrape(r, { sec: 0.14, from: 120, to: 60, base: 150, top: 2200, tau: 0.03, grit: 1.2 }), 0.01, 0.6);
    add(w, rubble(r, 0.4, 0.1, 0.6), 0.03, 0.5);
    return level(fade(weigh(drive(w, 1.3)), 0.55, 0.12), 0.75);
  } },
  starThrow: { label: '星弾を投げる', group: 'ミカボシ', takes: 3, echo: 0.25, make: (r) => {
    const w = wave(0.8);
    // 重い物を引いて、押し出す。速さより重さを先に聞かせる
    add(w, shape(growl(r, 0.14, (t) => 60 + 260 * t, () => 500), (t) => Math.min(1, t / 0.09)), 0, 0.8);
    add(w, blast(0.013), 0.11, 2.1);
    add(w, boom(112, 38, 0.12), 0.11, 2);
    add(w, shape(filter(noise(0.6, r), 'bp', (t) => 900 * Math.exp(-t / 0.2) + 200, 0.7), (t) => Math.min(1, t / 0.02) * Math.exp(-t / 0.13)), 0.11, 2.4);
    return level(fade(weigh(drive(w, 1.35)), 0.8, 0.2), 0.82);
  } },
  starHit: { label: '星弾が当たる', group: 'ミカボシ', takes: 4, echo: 0.45, make: (r) => {
    const w = wave(1.3);
    // 岩と鉄の塊が、装甲ごと押し込む
    add(w, blast(0.016), 0, 2.5);
    add(w, boom(98, 29, 0.17), 0, 2.4);
    add(w, filter(decay(noise(0.3, r), 0.018), 'bp', 1050 * vary(r, 0.12), 0.5), 0, 3);
    add(w, iron(r, { base: 54 * vary(r, 0.12), top: 2300, tau: 0.12, sec: 0.8, n: 90, rough: 0.014 }), 0.004, 1.5);
    add(w, fracture(r, 0.9, 0.3), 0.01, 1.1);
    add(w, rubble(r, 1, 0.22, 1.7), 0.05, 1);
    return level(fade(weigh(drive(w, 1.5), 0.8, 0.7), 1.3, 0.3), 0.94);
  } },
  starRise: { label: '星を空へ上げる', group: 'ミカボシ', takes: 2, echo: 0.5, make: (r) => {
    const sec = 1;
    const w = wave(sec);
    add(w, blast(0.018), 0.13, 2);
    add(w, shape(growl(r, 0.9, (t) => 48 + 120 * t, (t) => 260 + 1300 * t), swell(0.14, 0.15, 0.3)), 0, 1.3);
    add(w, shape(filter(noise(0.9, r), 'bp', (t) => 240 + 1700 * t, 0.7), (t) => (t < 0.13 ? 0.2 : Math.exp(-(t - 0.13) / 0.25))), 0, 1.7);
    add(w, boom(120, 40, 0.1), 0.13, 1.6);
    return level(fade(weigh(drive(w, 1.3)), sec, 0.25), 0.8);
  } },
  starCrash: { label: '星が落ちる', group: 'ミカボシ', takes: 4, echo: 0.8, make: (r) => {
    const w = wave(1.9);
    // 空気を押し下げる一瞬のあと、地面ごと沈む
    add(w, shape(filter(noise(0.09, r), 'bp', (t) => 500 + 6000 * t, 0.8), (t) => (t / 0.08) ** 2 * (t < 0.08 ? 1 : 0)), 0, 1.3);
    add(w, blast(0.024), 0.08, 2.7);
    add(w, boom(84, 23, 0.26), 0.08, 2.7);
    add(w, filter(decay(noise(0.8, r), 0.1), 'lp', (t) => 3000 * Math.exp(-t / 0.07) + 200), 0.08, 2.4);
    add(w, rubble(r, 1.6, 0.36, 2.5), 0.11, 1.3);
    return level(fade(weigh(drive(w, 1.45), 0.75, 0.75), 1.9, 0.4), 0.95);
  } },
  starSpin: { label: '星環', group: 'ミカボシ', takes: 2, echo: 0.3, make: (r) => {
    const sec = 2.2;
    const w = wave(sec);
    // 重い塊が、近くと遠くを順に通り過ぎる
    const pass = (t: number) => 0.3 + 0.7 * Math.abs(Math.sin(t * 4.7)) ** 3;
    const env = swell(0.18, 0.9, 0.45);
    add(w, shape(filter(brown(sec, r), 'lp', (t) => 120 + 160 * pass(t)), (t) => pass(t) * env(t)), 0, 2.8);
    add(w, shape(filter(noise(sec, r), 'bp', (t) => 260 + 520 * pass(t), 0.8), (t) => pass(t) * env(t)), 0, 1.6);
    add(w, shape(turbine(r, sec, () => 46, 0.5), env), 0, 0.5);
    return level(fade(weigh(drive(w, 1.3)), sec, 0.3), 0.66);
  } },
  starGrind: { label: '星環が削る', group: 'ミカボシ', takes: 5, echo: 0.2, make: (r) => {
    const w = wave(0.45);
    add(w, blast(0.007), 0, 1.4);
    add(w, scrape(r, { sec: 0.16, from: 210, to: 90, base: 130 * vary(r, 0.15), top: 3200, tau: 0.04, grit: 1.3 }), 0, 1.1);
    add(w, boom(130, 58, 0.045), 0, 1.5);
    add(w, filter(decay(noise(0.06, r), 0.008), 'bp', 1300, 0.6), 0, 1.8);
    return level(fade(weigh(drive(w, 1.4)), 0.45, 0.1), 0.78);
  } },
} satisfies Record<string, Recipe>;
