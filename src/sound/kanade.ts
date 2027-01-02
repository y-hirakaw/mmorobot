import { add, blast, boom, brown, decay, drive, filter, iron, level, noise, scrape, shape, turbine, wave, weigh, type Wave } from './dsp';
import { vary, type Recipe } from './recipes';

const fade = (w: Wave, sec: number, tail = 0.05) => shape(w, (t) => Math.min(1, Math.max(0, (sec - t) / tail)));

/** カナデのスキルと残像の音。どれも刃と機構の音で、音の高さが分かる「きらきら」は使わない */
export const KANADE_SOUNDS = {
  kanadeStep: { label: '調子が1段上がる', group: 'カナデ', takes: 2, echo: 0.15, make: (r) => {
    const w = wave(0.7);
    // 機体の奥で、回り続ける物の勢いが1つ上がり、留め具が噛み合う
    add(w, shape(turbine(r, 0.6, (t) => 70 + 120 * (1 - Math.exp(-t / 0.12)), 0.7), (t) => Math.min(1, t / 0.05) * Math.exp(-t / 0.16)), 0, 1);
    add(w, iron(r, { base: 165, top: 2400, tau: 0.045, sec: 0.3, n: 50 }), 0.07, 0.8);
    add(w, boom(96, 52, 0.05), 0.07, 0.9);
    return level(fade(weigh(drive(w, 1.3)), 0.7), 0.7);
  } },
  kanadeDart: { label: '連ね縮地', group: 'カナデ', takes: 3, echo: 0.35, make: (r) => {
    const w = wave(0.8);
    // 弁が一瞬だけ開き、空気を裂いて、刃が抜ける
    add(w, blast(0.006), 0, 1.6);
    add(w, filter(decay(noise(0.5, r), 0.07, 0.003), 'bp', (t) => 600 + 3600 * Math.min(1, t / 0.09), 0.7), 0.004, 2.4);
    add(w, scrape(r, { sec: 0.13, from: 260, to: 760, base: 340 * vary(r, 0.06), top: 5200, tau: 0.03, grit: 0.7 }), 0.05, 0.55);
    add(w, boom(110, 44, 0.07), 0, 1.3);
    return level(fade(weigh(drive(w, 1.4), 0.95, 0.4), 0.8), 0.85);
  } },
  kanadeWheel: { label: '輪舞', group: 'カナデ', takes: 3, echo: 0.3, make: (r) => {
    const sec = 0.85;
    const w = wave(sec);
    // 刃がひと回りする。手前を通るところで近く、後ろで遠くなる
    const pass = (t: number) => Math.exp(-(((t - 0.13) / 0.075) ** 2)) + 0.75 * Math.exp(-(((t - 0.36) / 0.1) ** 2));
    add(w, shape(filter(noise(sec, r), 'bp', (t) => 480 + 1500 * pass(t), 0.8), (t) => pass(t)), 0, 2.6);
    add(w, shape(filter(brown(sec, r), 'lp', 190), (t) => pass(t)), 0, 2);
    add(w, shape(scrape(r, { sec: 0.4, from: 130, to: 220, base: 190 * vary(r, 0.08), top: 3800, tau: 0.05, grit: 0.8 }), (t) => pass(t)), 0, 0.4);
    return level(fade(drive(w, 1.3), sec, 0.15), 0.85);
  } },
  kanadeVolley: { label: '斉射の構え', group: 'カナデ', takes: 2, echo: 0.2, make: (r) => {
    const w = wave(0.5);
    // 左右の腕の留めが続けて外れ、弾が一度に送り込まれる
    for (const [t, base, g] of [[0, 230, 0.8], [0.05, 300, 1], [0.095, 180, 1.2]] as const) {
      add(w, iron(r, { base: base * vary(r, 0.06), top: 4200, tau: 0.022, sec: 0.16, n: 50 }), t, g);
      add(w, filter(decay(noise(0.03, r), 0.005), 'bp', 2100, 0.8), t, 0.9 * g);
    }
    add(w, boom(120, 60, 0.04), 0.095, 1);
    return level(fade(weigh(drive(w, 1.4)), 0.5), 0.8);
  } },
  kanadeTrace: { label: '残像の一太刀', group: 'カナデ', takes: 4, echo: 0.1, make: (r) => {
    const w = wave(0.3);
    // 芯の無い、薄い刃が通る。自分の一撃の後ろに隠れる大きさ
    add(w, filter(decay(noise(0.2, r), 0.028, 0.002), 'bp', (t) => 3400 - 9000 * t, 0.9), 0, 2);
    add(w, scrape(r, { sec: 0.07, from: 300, to: 640, base: 420 * vary(r, 0.1), top: 4600, tau: 0.016, grit: 0.6 }), 0, 0.7);
    add(w, boom(150, 80, 0.018), 0, 0.5);
    return level(fade(drive(w, 1.2), 0.3, 0.08), 0.7);
  } },
  kanadeGather: { label: '総奏で囲む', group: 'カナデ', takes: 2, echo: 0.3, make: (r) => {
    const sec = 0.62;
    const w = wave(sec);
    // 空気が1点へ吸い込まれて、斬り込む直前で途切れる
    const rise = (t: number) => (t < 0.4 ? (t / 0.4) ** 2.2 : Math.max(0, 1 - (t - 0.4) / 0.03));
    add(w, shape(filter(brown(sec, r), 'lp', (t) => 120 + 500 * t), rise), 0, 2.6);
    add(w, shape(filter(noise(sec, r), 'bp', (t) => 300 + 2600 * (t / sec) ** 2, 0.7), rise), 0, 1.5);
    add(w, shape(turbine(r, 0.6, (t) => 50 + 190 * (t / 0.6) ** 1.6, 0.6), rise), 0, 0.9);
    for (const t of [0.02, 0.09, 0.15, 0.2]) add(w, iron(r, { base: 150 + 60 * r(), top: 2600, tau: 0.03, sec: 0.2, n: 40 }), t, 0.35);
    return level(fade(weigh(drive(w, 1.4)), sec), 0.85);
  } },
  kanadeCut: { label: '総奏の一太刀', group: 'カナデ', takes: 4, echo: 0.6, make: (r) => {
    const w = wave(1);
    // 重い一撃が先、刃が鋼を走る音が後
    add(w, blast(0.011), 0, 1.9);
    add(w, boom(112, 36, 0.12), 0, 1.9);
    add(w, filter(decay(noise(0.3, r), 0.02), 'bp', 1500, 0.6), 0, 2);
    add(w, scrape(r, { sec: 0.22, from: 120, to: 360, base: 170 * vary(r, 0.08), top: 4400, tau: 0.06, grit: 1.1 }), 0.008, 0.95);
    add(w, iron(r, { base: 84 * vary(r, 0.1), top: 3600, tau: 0.1, sec: 0.6, rough: 0.006 }), 0.01, 0.8);
    return level(fade(weigh(drive(w, 1.5), 0.9, 0.5), 1, 0.2), 0.92);
  } },
} satisfies Record<string, Recipe>;
