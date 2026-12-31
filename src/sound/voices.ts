import { add, boom, decay, drive, filter, level, noise, RATE, shape, wave, type Rng, type Wave } from './dsp';

/** 曲を弾く楽器。録音を使わず、弦や管の鳴り方から計算する */
export type VoiceId = 'string' | 'reed' | 'cello' | 'bar' | 'brass' | 'guitar' | 'thumb' | 'bass' | 'pad' | 'growl';
/** 用意しておく高さ（MIDIの番号）。間の高さは、近い物の速さを変えて鳴らす */
export const PITCHES: Record<VoiceId, number[]> = {
  string: [46, 54, 62, 70], cello: [46, 54, 62, 70], brass: [46, 54, 62, 70],
  reed: [50, 59, 68, 77], bar: [62, 70, 78], guitar: [58, 66, 74, 80], thumb: [62, 70, 78],
  bass: [34, 42], pad: [48, 57, 66], growl: [36, 42, 48],
};
export const VOICE_IDS = Object.keys(PITCHES) as VoiceId[];
export const hzOf = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** 倍音を重ねた1周期を、揺らしながら読む */
function tone(hz: number, sec: number, harm: (n: number) => number, vib: { rate: number; depth: number; from: number } = { rate: 5, depth: 0, from: 0 }): Wave {
  const N = 2048;
  const top = Math.min(48, Math.floor(7000 / hz));
  const t = new Float32Array(N + 1);
  for (let n = 1; n <= top; n++) for (let i = 0; i <= N; i++) t[i] += Math.sin((i / N) * 6.2832 * n) * harm(n);
  let p = 0;
  return wave(sec).map((_, i) => {
    const s = i / RATE;
    const k = Math.min(1, Math.max(0, (s - vib.from) / 0.4));
    p += (hz * (1 + vib.depth * k * Math.sin(s * vib.rate * 6.2832))) / RATE;
    p -= Math.floor(p);
    const x = p * N;
    const j = Math.floor(x);
    return t[j] + (t[j + 1] - t[j]) * (x - j);
  });
}
/** はじいた弦。短い雑音が、弦の長さぶんを行き来しながら丸くなる */
function pluck(r: Rng, hz: number, sec: number, keep: number, soft: number): Wave {
  // 丸める計算でも少し遅れるので、その分だけ弦を短くして高さを合わせる
  const len = RATE / hz - 0.61;
  const n = Math.floor(len);
  const frac = len - n;
  const line = filter(noise((n + 2) / RATE, r), 'lp', soft);
  const out = wave(sec);
  let low = 0;
  for (let i = 0; i < out.length; i++) {
    const a = i <= n ? (line[i] ?? 0) : out[i - n];
    const b = i <= n ? (line[Math.max(0, i - 1)] ?? 0) : out[i - n - 1];
    const v = i <= n ? a : a * (1 - frac) + b * frac;
    low += (v - low) * 0.62;
    out[i] = i <= n ? v : low * keep;
  }
  return filter(out, 'hp', 40);
}
const hold = (sec: number, up: number, fall: number) => (t: number) => Math.min(1, t / up) * Math.min(1, (sec - t) / 0.08) * (0.55 + 0.45 * Math.exp(-t / fall));

const PLAY: Record<VoiceId, (r: Rng, hz: number) => Wave> = {
  // 錆びた太い弦。胴が鳴り、弾いた爪の音が少し乗る
  string: (r, hz) => {
    const w = pluck(r, hz, 2, 0.9965, 2600);
    const body = filter(w.slice(), 'bp', 240, 1.2);
    add(w, body, 0, 0.9);
    add(w, filter(decay(noise(0.03, r), 0.004, 0.001), 'bp', 1900), 0, 0.12);
    return drive(level(w, 1), 1.5);
  },
  // 息の混じる、木の笛
  reed: (r, hz) => {
    const sec = 2.8;
    const w = tone(hz, sec, (n) => [1, 0.42, 0.3, 0.1, 0.07][n - 1] ?? 0, { rate: 4.8, depth: 0.006, from: 0.3 });
    add(w, filter(noise(sec, r), 'bp', hz * 2, 3), 0, 0.28);
    add(w, filter(decay(noise(0.12, r), 0.03, 0.01), 'bp', hz * 3, 1), 0, 0.5);
    return shape(filter(w, 'lp', 3600), hold(sec, 0.075, 1.4));
  },
  // 低く引きずる弓
  cello: (r, hz) => {
    const sec = 2.8;
    const saw = tone(hz, sec, (n) => 1 / n, { rate: 5.2, depth: 0.0055, from: 0.25 });
    add(saw, filter(noise(sec, r), 'bp', 2400, 1), 0, 0.09);
    const w = filter(saw.slice(), 'lp', 1500);
    add(w, filter(saw.slice(), 'bp', 420, 2), 0, 0.7);
    add(w, filter(saw, 'bp', 1150, 2.4), 0, 0.35);
    return shape(w, hold(sec, 0.1, 2));
  },
  // 工場の鉄の棒を、並べて叩く
  bar: (r, hz) => {
    const w = wave(1.5);
    for (const [k, g, tau] of [[1, 1, 0.42], [2.756, 0.42, 0.13], [5.404, 0.2, 0.05]]) add(w, decay(tone(hz * k, 1.5, (n) => (n === 1 ? 1 : 0)), tau, 0.0015), 0, g);
    add(w, filter(decay(noise(0.05, r), 0.006, 0.001), 'bp', 2800, 0.8), 0, 0.5);
    add(w, boom(170, 110, 0.025), 0, 0.5);
    return drive(level(w, 1), 1.6);
  },
  // 押し出す金管。吹き始めに明るくなり、すぐ落ち着く
  brass: (r, hz) => {
    const sec = 2.2;
    const w = tone(hz, sec, (n) => 1 / n ** 0.8, { rate: 5, depth: 0.004, from: 0.4 });
    add(w, filter(noise(sec, r), 'bp', 1500, 1), 0, 0.08);
    return shape(drive(level(filter(w, 'lp', (t) => 420 + 2500 * Math.min(1, t / 0.06) * (0.45 + 0.55 * Math.exp(-t / 0.35)), 0.8), 1), 2), hold(sec, 0.03, 0.9));
  },
  // ひずませた弦。上に倍の高さを薄く重ねる
  guitar: (r, hz) => {
    const w = pluck(r, hz, 1.9, 0.9985, 4200);
    add(w, pluck(r, hz * 1.003, 1.9, 0.998, 3000), 0, 0.7);
    return shape(filter(filter(drive(level(w, 1), 9), 'lp', 3400), 'hp', 160), hold(1.9, 0.004, 1.1));
  },
  // 親指で弾く、小さな鉄の舌
  thumb: (r, hz) => {
    const w = wave(1.6);
    for (const [k, g, tau] of [[1, 1, 0.5], [2, 0.12, 0.3], [5.8, 0.1, 0.05]]) add(w, decay(tone(hz * k, 1.6, (n) => (n === 1 ? 1 : 0)), tau, 0.003), 0, g);
    add(w, filter(decay(noise(0.04, r), 0.006, 0.002), 'lp', 900), 0, 0.7);
    return w;
  },
  // 拍の下を支える低い弦
  bass: (r, hz) => {
    const w = tone(hz, 0.9, (n) => (n > 9 ? 0 : 1 / n ** 1.15));
    add(w, pluck(r, hz, 0.9, 0.99, 1200), 0, 0.5);
    return shape(filter(drive(level(w, 1), 1.8), 'lp', (t) => 300 + 900 * Math.exp(-t / 0.12)), (t) => Math.min(1, t / 0.005) * Math.exp(-t / 0.34) * Math.min(1, (0.9 - t) / 0.05));
  },
  // 戦いの低音。唸るように開いて、すぐ閉じる
  growl: (r, hz) => {
    const sec = 0.42;
    const w = tone(hz, sec, (n) => 1 / n ** 0.75);
    add(w, tone(hz * 1.007, sec, (n) => 1 / n ** 0.75), 0, 0.8);
    add(w, noise(sec, r), 0, 0.05);
    const o = filter(w, 'lp', (t) => 300 + 4200 * Math.min(1, t / 0.006) * Math.exp(-t / 0.09), 1.2);
    return shape(drive(level(o, 1), 3.2), (t) => Math.min(1, t / 0.003) * Math.exp(-t / 0.2) * Math.min(1, (sec - t) / 0.04));
  },
  // 遠くの幕のうなり。和音で薄く敷く
  pad: (r, hz) => {
    const sec = 4.6;
    const w = tone(hz, sec, (n) => (n > 12 ? 0 : 1 / n ** 1.3), { rate: 0.31, depth: 0.0016, from: 0 });
    add(w, tone(hz * 1.004, sec, (n) => (n > 12 ? 0 : 1 / n ** 1.3), { rate: 0.23, depth: 0.002, from: 0 }), 0, 1);
    add(w, filter(noise(sec, r), 'bp', hz * 2, 2), 0, 0.15);
    return shape(filter(w, 'lp', 900), (t) => Math.sin(Math.min(1, t / 1.1) * 1.5708) ** 2 * Math.sin(Math.min(1, (sec - t) / 1.5) * 1.5708) ** 2);
  },
};
/** 楽器ごとの大きさをそろえる。短く減る音も、伸びる音も、弾き始めの0.4秒の強さで合わせる */
export const makeVoice = (id: VoiceId, r: Rng): Wave[] => PITCHES[id].map((m) => {
  const w = PLAY[id](r, hzOf(m));
  const from = id === 'pad' ? Math.round(1.2 * RATE) : 0;
  const n = Math.round(0.4 * RATE);
  let e = 0;
  for (let i = from; i < from + n; i++) e += w[i] ** 2;
  const k = 0.2 / Math.sqrt(e / n);
  // 端で音が跳ねないよう、最後をなめらかに閉じる
  const out = w.map((v, i) => Math.tanh(v * k) * Math.min(1, i / 40, (w.length - 1 - i) / 2000));
  return out;
});
