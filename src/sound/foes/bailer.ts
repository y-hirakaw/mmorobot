import { add, boom, brown, creak, decay, drive, filter, iron, level, noise, scatter, shape, wave, weigh, type Rng } from '../dsp';
import { vary, type Recipe } from '../recipes';

/** 太い水の柱が床を破って昇る */
function column(r: Rng, sec: number) {
  const w = wave(sec);
  const on = (t: number) => Math.min(1, t / 0.03) * Math.min(1, (sec - t) / 0.5);
  add(w, boom(96 * vary(r, 0.08), 30, 0.16), 0, 3);
  add(w, shape(filter(brown(sec, r), 'lp', (t) => 900 * Math.exp(-t / 0.5) + 260), on), 0, 3.2);
  add(w, shape(filter(noise(sec, r), 'bp', (t) => 1500 * Math.exp(-t / 0.7) + 700, 0.7), on), 0, 1.3);
  add(w, scatter(sec, r, (t) => (t < 0.25 ? 0 : 70), () => { const hz = 380 + r() * 900; return boom(hz, hz * (1.4 + r()), 0.01 + r() * 0.012, 0.06); }, () => 0.5), 0, 0.5);
  return w;
}

export const sounds = {
  bailWell: { label: '床の下で水が湧き立つ', group: '敵', takes: 2, echo: 0.5, make: (r) => {
    const sec = 1.3;
    const w = wave(sec);
    add(w, shape(filter(brown(sec, r), 'bp', (t) => 90 + 180 * (t / sec) ** 2, 1.6), (t) => (t / sec) ** 1.4), 0, 6);
    add(w, scatter(sec, r, (t) => 20 + 90 * (t / sec) ** 2, () => { const hz = 160 + r() * 420; return boom(hz, hz * (1.6 + r()), 0.02 + r() * 0.02, 0.09); }, (t) => 0.3 + 0.7 * (t / sec)), 0, 1);
    return level(weigh(drive(level(shape(w, (t) => Math.min(1, (sec - t) / 0.05)), 1), 1.3)), 0.8);
  } },
  bailGush: { label: '水の柱が床から突き上げる', group: '敵', takes: 3, echo: 0.6, make: (r) => level(weigh(drive(level(column(r, 2.3), 1), 1.6)), 0.97) },
  bailTide: { label: '枠が落ち、水の輪が床を払う', group: '敵', takes: 3, echo: 0.6, make: (r) => {
    const sec = 1.9;
    const w = wave(sec);
    add(w, boom(70 * vary(r, 0.06), 27, 0.2), 0, 3);
    add(w, iron(r, { base: 88, top: 1500, tau: 0.3, sec: 1.1, n: 24 }), 0.003, 1);
    add(w, shape(filter(brown(1.7, r), 'lp', (t) => 1500 * Math.exp(-t / 0.5) + 200), (t) => Math.min(1, t / 0.08) * Math.exp(-t / 0.6)), 0.05, 3.4);
    add(w, shape(filter(noise(1.7, r), 'hp', 2300), (t) => Math.min(1, t / 0.1) * Math.exp(-t / 0.5)), 0.05, 0.9);
    return level(weigh(drive(level(w, 1), 1.6)), 0.97);
  } },
  bailHaul: { label: '枠を引き上げる', group: '敵', takes: 3, echo: 0.5, make: (r) => {
    const w = wave(1.1);
    add(w, creak(r, 0.9, 70, 170), 0, 1);
    add(w, iron(r, { base: 120, top: 1700, tau: 0.14, sec: 0.5, n: 16 }), 0.75, 0.9);
    add(w, filter(decay(noise(0.3, r), 0.05), 'lp', 1800), 0.75, 1);
    return level(weigh(w), 0.75);
  } },
} satisfies Record<string, Recipe>;
