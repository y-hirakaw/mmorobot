import { add, blast, boom, brown, creak, crack, decay, drive, filter, iron, level, lower, noise, scatter, shape, swell, turbine, wave, weigh } from './dsp';
import { gun, vary, type Recipe } from './recipes';

/** 使い方の違う武器（core/arms/）の音 */
export const ARM_SOUNDS = {
  hookThrow: { label: '引き爪：撃ち出す（ガシュッ、鎖が走る）', group: '撃つ', takes: 3, echo: 0.3, make: (r) => {
    const w = wave(0.62);
    // 座から蹴り出す空気と、留め具の外れる音
    add(w, blast(0.006), 0, 1.4);
    add(w, filter(decay(noise(0.2, r), 0.03), 'bp', 720 * vary(r, 0.1), 0.6), 0, 2);
    add(w, iron(r, { base: 210, top: 3800, tau: 0.03, sec: 0.2, n: 40, rough: 0.002 }), 0, 0.8);
    // 鎖の環が、座の縁を続けて叩いて出ていく
    add(w, scatter(0.5, r, (t) => 74 * Math.exp(-t / 0.3), () => iron(r, { base: 330 + r() * 240, top: 4200, tau: 0.008 + r() * 0.008, sec: 0.07, n: 22, rough: 0.002 }), (t) => Math.exp(-t / 0.28)), 0.02, 0.55);
    return level(shape(w, (t) => Math.min(1, (0.62 - t) / 0.1)), 0.85);
  } },
  hookBite: { label: '引き爪：装甲に刺さる（ガヅッ）', group: '当たる', takes: 3, echo: 0.45, make: (r) => {
    const w = wave(0.6);
    add(w, blast(0.008), 0, 1.6);
    add(w, boom(132, 50, 0.05), 0, 1.1);
    add(w, filter(decay(noise(0.1, r), 0.014), 'bp', 1300 * vary(r, 0.1), 0.6), 0, 2);
    add(w, iron(r, { base: 150 * vary(r, 0.08), top: 3000, tau: 0.05, sec: 0.35, n: 40, rough: 0.004 }), 0, 1.1);
    // 少し遅れて、指が食い込む
    add(w, iron(r, { base: 260, top: 2600, tau: 0.03, sec: 0.2, n: 34, rough: 0.006 }), 0.055, 0.8);
    return level(weigh(drive(shape(w, (t) => Math.min(1, (0.6 - t) / 0.1)), 1.4)), 0.95);
  } },
  hookReel: { label: '引き爪：自分が引き寄せられる（巻き上げ）', group: '機体', takes: 2, echo: 0.2, make: (r) => {
    const sec = 0.66;
    const w = wave(sec);
    add(w, shape(turbine(r, sec, (t) => 90 + 210 * Math.min(1, t / 0.4), 0.7), swell(0.05, 0.4, 0.14)), 0, 0.9);
    add(w, shape(filter(brown(sec, r), 'lp', 180), swell(0.03, 0.45, 0.14)), 0, 1.2);
    // 歯止めが、だんだん速く鳴る
    for (let t = 0.02, d = 0.055; t < sec - 0.12; t += d *= 0.93) add(w, iron(r, { base: 300, top: 3600, tau: 0.007, sec: 0.06, n: 20, rough: 0.002 }), t, 0.5);
    return level(shape(w, (t) => Math.min(1, (sec - t) / 0.08)), 0.8);
  } },
  chokeWide: { label: 'すぼめ散弾：開いたまま（ドバッ）', group: '撃つ', takes: 3, echo: 0.7, make: (r) => {
    const w = wave(1);
    add(w, lower(gun(r, 2.6, { sec: 0.9, snap: 0.8, action: 0.3, body: 1, tail: 0.14 }), 0.94), 0, 1);
    add(w, filter(decay(noise(0.34, r), 0.07, 0.004), 'bp', 1500 * vary(r, 0.1), 0.5), 0.004, 1.1);
    add(w, iron(r, { base: 360, top: 3400, tau: 0.02, sec: 0.12 }), 0.42, 0.16);
    return level(shape(w, (t) => Math.min(1, (1 - t) / 0.1)), 0.95);
  } },
  chokeTight: { label: 'すぼめ散弾：絞り切って（ズドン）', group: '撃つ', takes: 3, echo: 0.9, make: (r) => {
    const w = wave(1.3);
    // 散る音を削り、鋭い衝撃と低い一打ちに寄せる
    add(w, filter(crack(0.0008), 'hp', 700), 0, 1.5);
    add(w, lower(gun(r, 4.4, { sec: 1.2, snap: 1.2, action: 0, body: 1.3, tail: 0.24 }), 0.82), 0, 1);
    add(w, boom(96, 38, 0.09), 0.002, 0.9);
    add(w, iron(r, { base: 250, top: 2800, tau: 0.03, sec: 0.16 }), 0.44, 0.18);
    return level(shape(w, (t) => Math.min(1, (1.3 - t) / 0.14)), 1);
  } },
  chokeLock: { label: 'すぼめ散弾：閉じきった合図（カチッ）', group: '操作', takes: 2, echo: 0, make: (r) => {
    const w = wave(0.24);
    for (const [t, g] of [[0, 0.6], [0.045, 1]] as const) {
      add(w, filter(decay(noise(0.03, r), 0.0035), 'bp', 2300, 0.8), t, 1.1 * g);
      add(w, iron(r, { base: 300, top: 4200, tau: 0.014, sec: 0.12, n: 36, rough: 0.0015 }), t, g);
    }
    add(w, boom(150, 84, 0.018), 0.045, 0.6);
    return level(w, 0.6);
  } },
  nestOpen: { label: '束ね筒：蓋が開く', group: '機体', takes: 2, echo: 0.15, make: (r) => {
    const w = wave(0.36);
    add(w, iron(r, { base: 230, top: 3000, tau: 0.03, sec: 0.2, n: 36, rough: 0.003 }), 0, 0.8);
    add(w, shape(filter(noise(0.14, r), 'bp', 900, 0.7), swell(0.03, 0.03, 0.06)), 0.02, 0.9);
    add(w, iron(r, { base: 180, top: 2600, tau: 0.035, sec: 0.2, n: 36, rough: 0.003 }), 0.09, 1);
    return level(shape(w, (t) => Math.min(1, (0.36 - t) / 0.06)), 0.7);
  } },
  nestPop: { label: '束ね筒：小さい弾が1発出る（ボシュ）', group: '撃つ', takes: 5, echo: 0.25, make: (r) => {
    const w = wave(0.42);
    add(w, blast(0.0035), 0, 1.3);
    add(w, boom(190 * vary(r, 0.1), 88, 0.02), 0, 0.8);
    add(w, filter(decay(noise(0.3, r), 0.055, 0.002), 'bp', (t) => 1500 * Math.exp(-t / 0.12) + 420, 0.6), 0.002, 1.5);
    return level(shape(w, (t) => Math.min(1, (0.42 - t) / 0.08)), 0.8);
  } },
  threadTie: { label: '繋ぎ糸：2体を結ぶ（ビィン、ギッ）', group: '術', takes: 2, echo: 0.4, make: (r) => {
    const w = wave(0.8);
    // 張った綱が締まる、低いきしみと震え。澄んだ高い音は使わない
    add(w, blast(0.004), 0, 1);
    add(w, shape(creak(r, 0.3, 46, 120), swell(0.02, 0.1, 0.16)), 0.01, 0.9);
    const hz = 68 * vary(r, 0.05);
    add(w, wave(0.75).map((_, i) => {
      const t = i / 44100;
      return Math.tanh(3 * Math.sin(6.2832 * hz * t * (1 + 0.1 * Math.exp(-t / 0.05)))) * Math.exp(-t / 0.15);
    }), 0.05, 0.5);
    add(w, filter(decay(noise(0.3, r), 0.05), 'bp', 620, 0.8), 0.05, 0.9);
    return level(shape(w, (t) => Math.min(1, (0.8 - t) / 0.1)), 0.8);
  } },
  threadPass: { label: '繋ぎ糸：ダメージが伝わる（ブッ）', group: '術', takes: 3, echo: 0.2, make: (r) => {
    const w = wave(0.26);
    add(w, boom(210 * vary(r, 0.08), 74, 0.028), 0, 1);
    add(w, filter(decay(noise(0.12, r), 0.018), 'bp', 880 * vary(r, 0.12), 0.7), 0, 1.3);
    return level(shape(w, (t) => Math.min(1, (0.26 - t) / 0.05)), 0.7);
  } },
} satisfies Record<string, Recipe>;
