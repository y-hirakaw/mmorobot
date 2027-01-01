import { add, boom, brown, creak, decay, drive, filter, iron, level, noise, scatter, shape, wave, weigh, type Rng } from '../dsp';
import { vary, type Recipe } from '../recipes';

/** 圧のかかった水が細い口から噴く音。高い「シャー」に、口の鳴きを細く重ねる */
function jet(r: Rng, sec: number, on: (t: number) => number, hz = 6200) {
  const w = wave(sec);
  add(w, shape(filter(noise(sec, r), 'bp', (t) => hz * (1 + 0.05 * Math.sin(t * 37)), 0.9), on), 0, 2.2);
  add(w, shape(filter(noise(sec, r), 'hp', 7800), on), 0, 0.9);
  add(w, shape(filter(noise(sec, r), 'bp', (t) => 2450 + 130 * Math.sin(t * 9), 7), on), 0, 1.5);
  // 床や壁を叩く、低いうなり
  add(w, shape(filter(brown(sec, r), 'bp', 210, 0.6), on), 0, 3.4);
  return w;
}
/** 水の塊がぶつかって砕ける */
function splash(r: Rng, sec: number, big: number) {
  const w = wave(sec);
  add(w, boom(120 * vary(r, 0.08), 38, 0.09 * big), 0, 2.2);
  add(w, filter(decay(noise(sec, r), 0.16 * big, 0.012), 'lp', (t) => 3800 * Math.exp(-t / (0.22 * big)) + 380), 0, 2.6);
  add(w, filter(decay(noise(sec, r), 0.05), 'hp', 2600), 0.004, 0.8);
  // あとから落ちてくる粒
  add(w, scatter(sec, r, (t) => (t < 0.08 ? 0 : 130 * Math.exp(-t / (0.3 * big))), () => { const hz = 500 + r() * 1300; return boom(hz, hz * (1.5 + r()), 0.008 + r() * 0.01, 0.05); }, (t) => Math.exp(-t / (0.4 * big))), 0, 0.55);
  return w;
}

export const sounds = {
  wringPress: { label: '板が水を圧し縮める', group: '敵', takes: 3, echo: 0.4, make: (r) => {
    const sec = 1.5;
    const w = wave(sec);
    add(w, boom(74 * vary(r, 0.06), 30, 0.14), 0, 2.8);
    add(w, iron(r, { base: 105, top: 1600, tau: 0.12, sec: 0.6, n: 18 }), 0.002, 0.7);
    // 縮むほど高くなる、詰まった水のうなり
    add(w, shape(filter(brown(1.3, r), 'bp', (t) => 130 + 620 * (t / 1.3) ** 2, 4), (t) => (t / 1.3) ** 1.3), 0.1, 8);
    add(w, creak(r, 1.2, 90, 240), 0.12, 0.55);
    add(w, shape(filter(noise(1.3, r), 'bp', (t) => 1500 + 3600 * (t / 1.3) ** 2, 3), (t) => (t / 1.3) ** 3), 0.1, 0.9);
    return level(weigh(drive(level(shape(w, (t) => Math.min(1, (sec - t) / 0.06)), 1), 1.5)), 0.92);
  } },
  wringCut: { label: '水の刃が薙ぐ', group: '敵', takes: 2, echo: 0.3, make: (r) => {
    const sec = 3.2;
    const w = jet(r, sec, (t) => Math.min(1, t / 0.02) * (t < 2.75 ? 0.82 + 0.18 * Math.sin(t * 5.2) : Math.exp(-(t - 2.75) / 0.12)));
    add(w, boom(160, 46, 0.06), 0, 1.8);
    add(w, filter(decay(noise(0.3, r), 0.03), 'hp', 1800), 0, 2.2);
    return level(drive(level(shape(w, (t) => Math.min(1, (sec - t) / 0.1)), 1), 1.3), 0.8);
  } },
  wringDive: { label: '水の塊へ飛び込む、飛び出す', group: '敵', takes: 3, echo: 0.5, make: (r) => level(weigh(drive(level(splash(r, 1.3, 1), 1), 1.5)), 0.9) },
  wringBurst: { label: '圧が抜けて水が噴き出す', group: '敵', takes: 3, echo: 0.6, make: (r) => {
    const w = splash(r, 1.9, 1.7);
    add(w, filter(decay(noise(0.9, r), 0.2, 0.003), 'bp', (t) => 5200 * Math.exp(-t / 0.35) + 900, 0.8), 0, 1.8);
    add(w, iron(r, { base: 140, top: 2600, tau: 0.16, sec: 0.9, n: 22 }), 0.01, 0.7);
    return level(weigh(drive(level(w, 1), 1.7)), 0.97);
  } },
  waterGun: { label: '水刃銃', group: '撃つ', takes: 5, echo: 0.1, make: (r) => level(jet(r, 0.2, (t) => Math.min(1, t / 0.03) * Math.min(1, (0.2 - t) / 0.09), 5600 * vary(r, 0.04)), 0.6) },
} satisfies Record<string, Recipe>;
