import { add, boom, brown, creak, decay, drive, filter, iron, level, noise, scatter, shape, sizzle, wave, weigh, type Rng } from '../dsp';
import { vary, type Recipe } from '../recipes';

/** 溶けた鉄の流れ。重くうねる低音、粘って泡立つ音、床が焼ける音を重ねる。on は時刻ごとの強さ */
function molten(r: Rng, sec: number, on: (t: number) => number) {
  const w = wave(sec);
  const at = (slow: Float32Array, t: number) => Math.abs(slow[Math.min(slow.length - 1, Math.floor((t / sec) * slow.length))]);
  // 重い物がうねりながら押してくる。うねりは遅く、むらがある
  const heave = filter(noise(sec, r), 'lp', 9);
  const top = heave.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-6);
  add(w, shape(filter(brown(sec, r), 'bp', 95, 0.5), (t) => on(t) * (0.55 + (0.9 * at(heave, t)) / top)), 0, 5);
  add(w, shape(filter(brown(sec, r), 'bp', (t) => 300 + 90 * Math.sin(t * 7), 0.7), (t) => on(t) * (0.35 + (1.1 * at(heave, t)) / top)), 0, 3.4);
  // 粘る泡。低い所から高い所へふくらんで、はじける
  add(w, scatter(sec, r, (t) => 34 * on(t), () => { const hz = 70 + r() * 130; return boom(hz, hz * (1.7 + r()), 0.028 + r() * 0.03, 0.16); }, () => 0.5 + r() * 0.5), 0, 1.5);
  // 床が焼けて弾ける
  add(w, shape(sizzle(r, sec, sec * 1.4), on), 0, 1.15);
  return w;
}

export const sounds = {
  levelerRun: { label: '溶けた鉄が床を走る', group: '敵', takes: 3, echo: 0.5, make: (r) => {
    const sec = 2.1;
    const w = molten(r, sec, (t) => Math.min(1, t / 0.07) * (t < 1.35 ? 1 : Math.exp(-(t - 1.35) / 0.22)));
    // 堰が落ちて、いっせいに流れ出す
    add(w, boom(96 * vary(r, 0.06), 31, 0.16), 0, 2.6);
    add(w, iron(r, { base: 82 * vary(r, 0.06), top: 1300, tau: 0.16, sec: 0.8, n: 22, rough: 0.005 }), 0.003, 0.7);
    add(w, creak(r, 0.9, 130, 70), 0.15, 0.3);
    return level(weigh(drive(level(shape(w, (t) => Math.min(1, (sec - t) / 0.2)), 1), 1.9)), 0.97);
  } },
  levelerPass: { label: '溶けた鉄が足元を抜ける', group: '敵', takes: 3, echo: 0.3, make: (r) => {
    const sec = 1.2;
    const w = molten(r, sec, (t) => (t < 0.22 ? (t / 0.22) ** 2 : Math.exp(-(t - 0.22) / 0.24)));
    add(w, filter(decay(noise(0.7, r), 0.16, 0.06), 'bp', (t) => 1900 * Math.exp(-t / 0.3) + 500, 0.6), 0.14, 1.3);
    return level(weigh(drive(level(shape(w, (t) => Math.min(1, (sec - t) / 0.15)), 1), 1.8)), 0.95);
  } },
} satisfies Record<string, Recipe>;
