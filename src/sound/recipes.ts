import { makeRng } from '../core/math';
import { ARM_SOUNDS } from './arms';
import { FOE_SOUNDS } from './foes';
import { KANADE_SOUNDS } from './kanade';
import { MIKABOSHI_SOUNDS } from './mikaboshi';
import { STORY_SOUNDS } from './story';
import { add, anvil, clang, arcing, blast, boom, brown, comb, crack, crackle, creak, decay, drive, filter, fracture, gale, growl, howl, iron, level, loop, lower, noise, plate, RATE, ring, rubble, scatter, scrape, shape, sizzle, swell, thunderclap, turbine, wave, weigh, type Rng, type Wave } from './dsp';

/** 音の作り方。r を変えると、同じ音でも毎回わずかに違う1つができる */
export interface Recipe {
  label: string;
  group: string;
  /** 用意しておく種類の数 */
  takes: number;
  /** 反響へ送る量 */
  echo: number;
  make: (r: Rng) => Wave;
}
export const vary = (r: Rng, k: number) => 1 + (r() * 2 - 1) * k;

/** 当たりの角。耳が拾いやすい中ほどの高さを短く足し、低音だけでこもるのを防ぐ */
export const bite = (r: Rng, hz: number, tau: number) => filter(decay(noise(tau * 8, r), tau, 0.0006), 'bp', (t) => hz * (0.45 + 0.55 * Math.exp(-t / tau)), 0.5);

/** 火砲。size 1 が30mm級の機関砲、4 で大型の榴弾砲 */
export function gun(r: Rng, size: number, o: { sec: number; snap: number; action: number; body?: number; tail?: number }): Wave {
  const out = wave(o.sec);
  const s = size ** 0.7;
  // 弾の衝撃波。銃口の音より先に届く
  add(out, filter(crack(0.0003 * s), 'hp', 900), 0, 1.5 * o.snap);
  // 銃口の爆風と、地面からの跳ね返り
  const puff = blast(0.0022 * s * vary(r, 0.12));
  add(out, puff, 0.0012, 1.7);
  add(out, filter(puff.slice(), 'lp', 2400 / s), 0.0012 + 0.006 * s, -0.75);
  // 燃えるガスの噴き出し。高い音から先に消える
  add(out, filter(decay(noise(0.05 * s, r), 0.011 * s), 'hp', 1700 / s ** 0.5), 0.001, 2.0 * o.snap);
  // 耳に刺さる中ほどの高さ。距離の近さはここで決まる
  add(out, filter(decay(noise(0.2 * s, r), 0.026 * s ** 0.7), 'bp', 1050 / s ** 0.4, 0.6), 0.001, 2.6);
  add(out, filter(decay(noise(0.4 * s, r), 0.05 * s, 0.001), 'lp', (t) => 5200 / s * Math.exp(-t / (0.045 * s)) + 240), 0.001, 2.2);
  add(out, boom(150 / s, 52 / s ** 0.6, 0.06 * s), 0.001, 0.95);
  if (o.body) {
    // 口径の大きな砲を速く撃つ。1発ずつが小さな爆発で、腹に来る低い圧が付く
    add(out, blast(0.0085 * s), 0.001, 1.5 * o.body);
    add(out, boom(118, 41, 0.052), 0.001, 2.3 * o.body);
    add(out, filter(decay(noise(0.4, r), 0.05), 'lp', (t) => 2600 * Math.exp(-t / 0.03) + 170, 0.8), 0.001, 3.2 * o.body);
    add(out, filter(decay(brown(0.4, r), 0.07), 'lp', 110), 0.001, 1.6 * o.body);
    // 胸に当たる高さ。低音だけだと、鳴っているのに押されない
    add(out, filter(decay(noise(0.3, r), 0.034), 'bp', 210, 0.7), 0.001, 5.5 * o.body);
  }
  let hot = drive(level(weigh(drive(out, 1.25), 0.95, 0.45), 1), o.body ? 1.6 : 1);
  if (o.body) {
    // 火薬が弾ける鋭い一瞬。低音と一緒に潰すと消えるので、あとから上に重ねる
    const snap = wave(o.sec);
    add(snap, filter(crack(0.00055), 'hp', 500), 0, 1.6);
    add(snap, filter(decay(noise(0.03, r), 0.0032, 0.0001), 'hp', 1500), 0.0002, 1.9);
    add(snap, filter(decay(noise(0.08, r), 0.0085, 0.0002), 'bp', 1500 * vary(r, 0.1), 0.5), 0.0004, 3.4);
    add(snap, filter(decay(noise(0.14, r), 0.021, 0.0004), 'bp', 720 * vary(r, 0.1), 0.6), 0.0006, 2.4);
    // 銃声が地面と空気を伝って伸びる「ーン」
    const tail = shape(filter(noise(o.sec, r), 'bp', (t) => 1150 * Math.exp(-t / 0.13) + 330, 0.75), (t) => Math.min(1, t / 0.012) * Math.exp(-t / (o.tail ?? 0.12)));
    add(snap, level(tail, 1), 0.004, 1.5);
    const mix = wave(o.sec);
    add(mix, hot, 0.0028, 0.5);
    add(mix, drive(level(snap, 1), 1.5), 0, 0.9);
    hot = drive(mix, 1.1);
  }
  // 機関部。遊底が下がり、戻って閉じる
  if (o.action > 0) {
    for (const [t, base, g] of [[0.026, 1450, 0.5], [0.052, 1050, 0.75]] as const) {
      add(hot, ring(plate(base * vary(r, 0.08), 0.018, 8), 0.12, r, 0.1), t * vary(r, 0.12), 0.055 * g * o.action);
      add(hot, filter(decay(noise(0.02, r), 0.004), 'bp', 3200, 1.2), t, 0.35 * g * o.action);
    }
  }
  return hot;
}

/** 屋外の大きな爆発。衝撃、火球、地鳴り、降ってくる破片 */
/** debris を 0 にすると、遅れて落ちる破片を鳴らさない */
export function explosion(r: Rng, size: number, sec: number, debris = 1): Wave {
  const out = wave(sec);
  const s = size ** 0.6;
  add(out, blast(0.012 * s), 0, 2.4);
  add(out, filter(blast(0.012 * s), 'lp', 700), 0.021 * s, -1.0);
  add(out, filter(decay(noise(0.09, r), 0.02 * s), 'hp', 700), 0, 1.3);
  // 火球が膨らむ、ざらついた低い轟き
  const fire = filter(noise(sec, r), 'lp', (t) => 6500 * Math.exp(-t / (0.11 * s)) + 900 * Math.exp(-t / (0.5 * s)) + 90, 0.8);
  const churn = filter(noise(sec, r), 'lp', 16);
  add(out, shape(fire, (t) => (Math.exp(-t / (0.13 * s)) + 0.2 * Math.exp(-t / (0.5 * s))) * (1 + 7 * churn[Math.min(churn.length - 1, Math.round(t * RATE))])), 0.002, 3.0);
  add(out, boom(88 / s, 34 / s ** 0.5, 0.2 * s, sec), 0.002, 1.5);
  add(out, shape(filter(brown(sec, r), 'lp', 130), (t) => Math.min(1, t / 0.06) * Math.exp(-t / (0.42 * s))), 0, 0.85);
  add(out, filter(decay(noise(0.6 * s, r), 0.07 * s), 'bp', 900, 0.6), 0.001, 2.4);
  const hot = weigh(drive(out, 1.3), 0.95, 0.4);
  // 遅れて落ちてくる破片
  const bits = scatter(sec, r, (t) => (t < 0.2 ? 0 : 34 * size * Math.exp(-(t - 0.2) / (0.55 * s))), () => {
    const k = r();
    return k < 0.5
      ? filter(decay(noise(0.05, r), 0.008 + r() * 0.012), 'bp', 700 + r() * 2600, 1.4)
      : level(iron(r, { base: 150 + r() * 260, top: 3200, tau: 0.03 + r() * 0.04, sec: 0.22, n: 16 }), 0.6);
  }, (t) => Math.exp(-t / (1.1 * s)));
  return add(hot, bits, 0, 0.3 * debris);
}

/** 厚い鉄がひしゃげて裂ける音。引っかかっては滑る、低くきしむ連なり */
export function crush(r: Rng, sec: number, base: number): Wave {
  const out = wave(sec + 0.15);
  // 折れる一撃を不規則に重ねる
  let t = 0;
  while (t < sec) {
    const g = (0.35 + r() * 0.65) * (1 - 0.6 * (t / sec));
    add(out, iron(r, { base: base * (0.8 + r() * 0.9), top: 4600, tau: 0.028 + r() * 0.035, sec: 0.2, n: 36, rough: 0.003 + r() * 0.006 }), t, g);
    t += 0.012 + r() ** 2 * 0.075;
  }
  // 板どうしがこすれる、低いきしみ
  let p = 0;
  const jerk = filter(noise(sec, r), 'lp', 22);
  const groan = wave(sec).map((_, i) => {
    p += (base * 1.5 * (1 + 5 * jerk[i])) / RATE;
    return ((p % 1) * 2 - 1) * Math.sin((Math.PI * i) / (sec * RATE));
  });
  for (const [hz, g] of [[260, 0.5], [610, 0.4], [1150, 0.25]]) add(out, filter(groan.slice(), 'bp', hz, 2.2), 0, g);
  return level(drive(out, 1.5), 1);
}

/**
 * ロケットの噴流。1つの雑音を絞るだけだと、空気の漏れる軽い音になる。
 * 地を這う轟き、胴鳴り、噴き出し、はぜる衝撃の4つを、別々の速さで揺らして重ねる
 */
export function rocket(r: Rng, sec: number, bright: number): Wave {
  const out = wave(sec);
  const layer = (src: Wave, sway: number, depth: number, gain: number) => {
    const am = filter(noise(sec, r), 'lp', sway);
    let m = 0;
    for (const v of am) m = Math.max(m, Math.abs(v));
    for (let i = 0; i < out.length; i++) out[i] += src[i] * gain * Math.max(0, 1 + (depth * am[i]) / m);
  };
  layer(filter(brown(sec, r), 'lp', 95), 6, 0.8, 1.5);
  layer(filter(noise(sec, r), 'bp', 170 * bright, 0.7), 11, 1.0, 3.4);
  layer(filter(noise(sec, r), 'bp', 480 * bright, 0.6), 19, 1.0, 1.7);
  layer(filter(noise(sec, r), 'bp', 1900 * bright, 0.5), 31, 0.9, 0.42);
  // 噴流の中で生まれる小さな衝撃波。片側へ尖ったはぜる音
  add(out, scatter(sec, r, () => 95, () => filter(blast(0.0004 + r() * 0.0011), 'lp', 3800)), 0, 1.1);
  // 地面からの跳ね返りが重なるうねり
  const slow = 0.6 + r() * 0.5;
  const w = comb(out, (t) => 0.0042 + 0.0018 * Math.sin(t * slow * 6.28), 0.45);
  return filter(drive(level(w, 1), 1.9), 'hp', 28);
}

/** 回転1周ぶんの音。2枚羽の通過音と倍音に、電動機の鳴きを足したもの */
const TONE = new Float32Array(8192).map((_, i, w) => {
  const p = (i / w.length) * Math.PI * 2;
  let v = 0.34 * Math.sin(p * 7) + 0.22 * Math.sin(p * 14 + 1) + 0.1 * Math.sin(p * 21);
  for (let h = 1; h <= 11; h++) v += Math.sin(p * 2 * h + h * h) / h ** 0.85;
  return v;
});
const STEP = TONE.length / (Math.PI * 2);

/** 小型機の回転翼。4つの回転がわずかにずれて、うなりになる。speed は秒から毎秒の回転数を返す */
export function rotors(r: Rng, sec: number, speed: (t: number) => number): Wave {
  const out = wave(sec);
  const wash = filter(noise(sec, r), 'bp', (t) => 500 + speed(t) * 21, 0.7);
  for (let m = 0; m < 4; m++) {
    const off = 1 + (m - 1.5) * 0.017 + (r() - 0.5) * 0.01;
    const lag = m * 0.045;
    const wob = 3 + r() * 4;
    let p = r() * 6;
    for (let i = 0; i < out.length; i++) {
      const t = i / RATE;
      const n = speed(Math.max(0, t - lag)) * off * (1 + 0.006 * Math.sin(t * wob * 6.28));
      p += (Math.PI * 2 * n) / RATE;
      const v = TONE[((p * STEP) | 0) & (TONE.length - 1)];
      const k = Math.min(1, n / 95) ** 1.6;
      out[i] += v * k * 0.16;
      if (m === 0) out[i] += wash[i] * k * 1.1;
    }
  }
  return out;
}

type Cut = Parameters<typeof scrape>[1] & { bass: number; deep: number; wire: number; powder: number; charge: number };
const SWORD: Cut = { sec: 0.24, from: 110, to: 330, base: 210, top: 4600, tau: 0.045, grit: 1, bass: 1, deep: 40, wire: 0.62, powder: 1.8, charge: 3.8 };
const AXE: Cut = { sec: 0.15, from: 70, to: 170, base: 110, top: 2800, tau: 0.06, grit: 1.2, bass: 2.2, deep: 27, wire: 0.42, powder: 2.4, charge: 7 };
/** 刃が鋼に食い込んで走る。当たる瞬間の重低音と、ワイヤーで鋼をこするような響きを重ねる。deep は低音の行き着く高さ。
 * powder は当たった瞬間に弾ける火薬の強さ、charge はその量（大きいほど太く長い） */
const cut = (r: Rng, o: Cut) => {
  const k = vary(r, 0.09);
  const low = wave(o.sec + 0.75);
  add(low, blast(0.013), 0, 1.5);
  add(low, boom(o.deep * 3, o.deep, 0.09 + 0.05 * o.bass), 0, 2.4);
  add(low, filter(decay(brown(0.5, r), 0.1), 'lp', 120), 0, 1.2);
  add(low, filter(decay(noise(0.12, r), 0.014, 0.0005), 'lp', 900), 0, 1.4);
  const out = level(drive(weigh(level(low, 1), 1, 0.7), 1.8), 0.8 * Math.min(1.1, 0.6 + 0.4 * o.bass));
  // 低音と一緒に潰すと濁って消えるので、こする音はあとから重ねる
  const wire = scrape(r, { ...o, sec: o.sec * vary(r, 0.12), from: o.from * k, to: o.to * k, base: o.base * k, top: o.top * k });
  // 火薬が弾ける一瞬は、こする音を控えて隠さない。弾けたあとから、こする音が前に出る
  const duck = 0.03 * o.charge ** 0.5;
  add(out, shape(level(drive(wire, 2.6), 1), (t) => 1 - 0.75 * Math.exp(-t / duck)), 0.008, o.wire);
  add(out, level(gun(r, o.charge * vary(r, 0.12), { sec: 0.22 + 0.1 * o.charge, snap: 0.9, action: 0, body: 1, tail: 0.05 }), 1), 0, o.powder);
  return level(drive(out, 1.2), 0.95);
};

/** 光の音。わずかにずらした2本で、きらめきを作る。めったに出ない物が落ちたときは、どれもこれを使う */
const gleam = (hz: number, tau: number): Wave => wave(tau * 6).map((_, i) => {
  const t = i / RATE;
  const a = Math.PI * 2 * hz * t;
  return (Math.sin(a) + 0.7 * Math.sin(a * 1.0028) + 0.32 * Math.sin(a * 2.004) * Math.exp(-t / (tau * 0.4)) + 0.2 * Math.sin(a * 2.76) * Math.exp(-t / 0.05)) * Math.exp(-t / tau) * Math.min(1, t / 0.0015);
});
/** 素早く駆け上がる「キュ」 */
const swoop = (from: number, to: number, sec: number): Wave => {
  let p = 0;
  return wave(sec).map((_, i) => {
    const t = i / RATE;
    p += (Math.PI * 2 * (from + (to - from) * (t / sec) ** 1.7)) / RATE;
    return (Math.sin(p) + 0.35 * Math.sin(p * 2)) * Math.min(1, t / 0.006) * Math.min(1, (sec - t) / 0.012);
  });
};

/** 強化で打つ響きの高さ（シ）。成功の音の和音（ミ、シ）に合わせる */
export const ANVIL = 988;
/**
 * 強化で打つ。鋼の短い響き「カン」に、剣で斬り当てた音（clash）の、食い込む「ガッ」を混ぜる。blade はその量。
 * 剣の音は打つたびに響きが変わり、続けて鳴らすと濁るので、いつも同じ1本を使う。響きの高さもどの打ちも同じにし、強さだけを変える
 */
export const strike = (r: Rng, blade = 2, hz = ANVIL): Wave => {
  const w = wave(0.6);
  add(w, boom(170, 90, 0.018), 0, 0.32);
  add(w, anvil(r, hz, 0.1, 0.85 + r() * 0.3), 0, 1);
  const kan = level(drive(level(w, 1), 1.9), 0.8);
  const bite = shape(cut(makeRng(29), SWORD).slice(0, kan.length), (t) => Math.exp(-t / 0.075));
  add(kan, bite, 0, 0.62 * blade);
  return level(kan, 0.85);
};
/** 強化に成功。最後の一打ちが長く響き、その上で鋼の響きが下から上へ3つ伸びる */
export const forged = (r: Rng, hz = ANVIL, edge = 1): Wave => {
  const w = wave(3);
  add(w, boom(140, 66, 0.05), 0, 0.5);
  add(w, anvil(r, hz, 0.5, 1.1, edge), 0, 1);
  add(w, gleam(659, 0.2), 0, 0.2);
  add(w, gleam(988, 0.24), 0.1, 0.26);
  add(w, gleam(1319, 0.4), 0.2, 0.36);
  add(w, gleam(1976, 0.3), 0.2, 0.16);
  add(w, scatter(0.7, r, (t) => 70 * Math.exp(-t / 0.2), () => filter(decay(noise(0.01, r), 0.0015), 'hp', 5000), (t) => Math.exp(-t / 0.25)), 0.04, 0.4);
  return level(drive(level(w, 1), 2), 0.85);
};
const BASE = {
  rifle: { label: '機関砲（標準ライフル）', group: '撃つ', takes: 6, echo: 0.75, make: (r) => level(lower(gun(r, 1.7, { sec: 0.8, snap: 0.8, action: 0.8, body: 1, tail: 0.15 }), 0.92), 0.95) },
  smg: { label: '軽機関銃', group: '撃つ', takes: 6, echo: 0.5, make: (r) => level(lower(gun(r, 1.05, { sec: 0.55, snap: 0.9, action: 1.1, body: 0.8, tail: 0.095 }), 0.94), 0.9) },
  cannon: { label: '標準キャノン', group: '撃つ', takes: 3, echo: 0.7, make: (r) => {
    const w = add(wave(1.7), lower(gun(r, 4.6, { sec: 1.3, snap: 0.8, action: 0 }), 0.86));
    // 閉鎖機が開き、空の薬莢が落ちる
    add(w, ring(plate(330, 0.07, 9), 0.4, r), 0.42, 0.045);
    add(w, ring(plate(1180, 0.16, 7), 0.6, r), 0.78, 0.018);
    return level(add(w, ring(plate(1240, 0.12, 7), 0.5, r), 0.97, 0.01), 0.95);
  } },
  howitzer: { label: '奪った榴弾砲・巨砲', group: '撃つ', takes: 2, echo: 1, make: (r) => {
    const w = add(wave(2.6), lower(gun(r, 11, { sec: 2.1, snap: 0.65, action: 0 }), 0.9));
    add(w, shape(filter(brown(2.4, r), 'lp', 95), (t) => Math.exp(-t / 0.5)), 0, 0.35);
    add(w, ring(plate(190, 0.12, 9), 0.6, r), 0.62, 0.06);
    return level(w, 1);
  } },
  missile: { label: 'ミサイル発射', group: '撃つ', takes: 3, echo: 0.45, make: (r) => {
    const w = wave(1.5);
    add(w, blast(0.005), 0, 1.0);
    add(w, filter(decay(noise(0.1, r), 0.025), 'hp', 500), 0, 0.8);
    const go = filter(rocket(r, 1.45, 1.5), 'lp', (t) => 9000 * Math.exp(-t / 0.4) + 300);
    add(w, shape(go, (t) => Math.min(1, t / 0.02) * Math.exp(-t / 0.36)), 0.02, 1.3);
    return level(w, 0.75);
  } },
  hit: { label: '弾が装甲に当たる', group: '当たる', takes: 8, echo: 0.12, make: (r) => {
    const w = wave(0.42);
    // 弾が潰れる硬い一撃と、厚い板の詰まった響き
    add(w, filter(decay(noise(0.02, r), 0.0025), 'bp', 2300, 0.6), 0, 1.5);
    add(w, iron(r, { base: 135 * vary(r, 0.25), top: 5200, tau: 0.05 + r() * 0.03, sec: 0.35, n: 90 }), 0, 0.95);
    add(w, boom(170, 75, 0.022), 0, 0.8);
    add(w, rubble(r, 0.3, 0.05, 0.7), 0.012, 0.28);
    return level(weigh(drive(w, 1.5), 0.95, 0.5), 0.65);
  } },
  heavyHit: { label: '砲弾が当たる', group: '当たる', takes: 4, echo: 0.35, make: (r) => {
    const w = wave(1.2);
    add(w, blast(0.005), 0, 1.6);
    add(w, filter(decay(noise(0.3, r), 0.05), 'lp', (t) => 5200 * Math.exp(-t / 0.05) + 380), 0, 2.0);
    add(w, iron(r, { base: 58 * vary(r, 0.15), top: 4000, tau: 0.2, sec: 1.1, n: 90, rough: 0.007 }), 0, 1.9);
    add(w, boom(105, 38, 0.11), 0, 1.3);
    // ひしゃげた板が、もう一度骨組みに当たる
    add(w, iron(r, { base: 105, top: 2200, tau: 0.09, sec: 0.5, rough: 0.008 }), 0.075 * vary(r, 0.3), 0.55);
    add(w, rubble(r, 0.95, 0.2, 1.4), 0.05, 0.5);
    return level(weigh(drive(w, 1.4)), 0.92);
  } },
  crit: { label: 'クリティカル', group: '当たる', takes: 4, echo: 0.4, make: (r) => {
    const w = wave(1.3);
    // 急所を貫く。鋭い破裂のすぐあとに、奥の骨組みが裂ける
    add(w, blast(0.003), 0, 2.2);
    add(w, bite(r, 2600, 0.03), 0, 2.4);
    add(w, boom(150, 48, 0.09), 0.004, 2);
    add(w, iron(r, { base: 74 * vary(r, 0.12), top: 5200, tau: 0.13, sec: 0.8, n: 100, rough: 0.009 }), 0.012, 1.9);
    add(w, shape(growl(r, 0.3, (t) => 190 - 380 * t, (t) => 2600 * Math.exp(-t / 0.12) + 300), (t) => Math.exp(-t / 0.08)), 0.03, 0.9);
    add(w, rubble(r, 0.8, 0.14, 1.6), 0.07, 0.4);
    return level(drive(weigh(w, 0.7, 0.8), 1.6), 0.92);
  } },
  // ふつうの当たりとは別の形にして、音だけで「急所に入った」と分かるようにする。きらきらさせず、鋼を貫く硬い2連で短く切る
  critSnap: { label: 'クリティカルの合図', group: '当たる', takes: 4, echo: 0.12, make: (r) => {
    const w = wave(0.3);
    for (const [t, g] of [[0, 0.8], [0.034, 1.2]] as const) {
      add(w, filter(crack(0.0006), 'hp', 1400), t, 1.6 * g);
      add(w, bite(r, 3000 * vary(r, 0.06), 0.007), t, 2.6 * g);
      add(w, iron(r, { base: 620 * vary(r, 0.08), top: 6500, tau: 0.022, sec: 0.16, n: 40 }), t, 1.5 * g);
    }
    add(w, boom(170, 62, 0.035), 0.034, 1.5);
    return level(drive(weigh(w, 0.8, 0.4), 1.5), 0.85);
  } },
  hurt: { label: '自機が撃たれる（中で聞く）', group: '当たる', takes: 4, echo: 0.1, make: (r) => {
    const w = wave(1);
    add(w, blast(0.007), 0, 1.5);
    add(w, iron(r, { base: 46 * vary(r, 0.12), top: 1500, tau: 0.22, sec: 0.95, n: 56, rough: 0.01 }), 0, 1.7);
    add(w, boom(88, 36, 0.1), 0, 1.3);
    add(w, iron(r, { base: 90, top: 1700, tau: 0.08, sec: 0.5, rough: 0.008 }), 0.1 * vary(r, 0.3), 0.5);
    add(w, rubble(r, 0.8, 0.16, 1.2), 0.05, 0.4);
    return level(weigh(drive(filter(w, 'lp', 2600), 1.4), 0.95, 0.7), 0.9);
  } },
  tear: { label: '装甲が剥がれる', group: '壊れる', takes: 4, echo: 0.25, make: (r) => {
    const w = wave(1.1);
    add(w, crush(r, 0.42, 95 * vary(r, 0.2)), 0, 1);
    // 留め具が切れて、板が外れる
    add(w, iron(r, { base: 72 * vary(r, 0.2), top: 4200, tau: 0.13, sec: 0.7, n: 90, rough: 0.006 }), 0.2 * vary(r, 0.25), 0.95);
    add(w, boom(95, 42, 0.07), 0.2, 0.8);
    add(w, rubble(r, 0.75, 0.22, 1.3), 0.22, 0.5);
    return level(weigh(drive(w, 1.4)), 0.8);
  } },
  breakOff: { label: '部位がもげる', group: '壊れる', takes: 3, echo: 0.6, make: (r) => {
    const w = wave(2.4);
    add(w, blast(0.009), 0, 1.7);
    add(w, filter(decay(noise(0.5, r), 0.1), 'lp', (t) => 6500 * Math.exp(-t / 0.08) + 350), 0, 1.9);
    add(w, boom(98, 34, 0.15), 0, 1.5);
    add(w, crush(r, 0.75, 62), 0.03, 1.1);
    add(w, iron(r, { base: 40, top: 3400, tau: 0.3, sec: 1.6, n: 100, rough: 0.012 }), 0.02, 1.4);
    // 油圧が抜け、骨組みがぶつかり合いながら崩れる
    add(w, shape(filter(noise(0.8, r), 'bp', 2600, 0.7), (t) => Math.min(1, t / 0.05) * Math.exp(-t / 0.24)), 0.22, 0.35);
    for (const [t, g] of [[0.5, 0.75], [0.74, 0.5], [1.08, 0.4]]) {
      add(w, iron(r, { base: 60 + r() * 50, top: 2200, tau: 0.12, sec: 0.7, rough: 0.008 }), t * vary(r, 0.12), g);
      add(w, boom(80, 40, 0.06), t, g * 0.7);
    }
    add(w, rubble(r, 1.9, 0.55, 1.8), 0.15, 0.6);
    return level(weigh(drive(w, 1.35)), 1);
  } },
  thud: { label: '部品が地面に落ちる', group: '壊れる', takes: 5, echo: 0.15, make: (r) => {
    const w = wave(1);
    add(w, boom(82, 38, 0.07), 0, 1.5);
    add(w, filter(decay(noise(0.2, r), 0.035), 'lp', 700), 0, 1.6);
    add(w, iron(r, { base: 70 * vary(r, 0.3), top: 3000, tau: 0.08, sec: 0.5, rough: 0.006 }), 0, 1.5);
    // 転がって、もう一度落ちる
    const t = 0.17 + r() * 0.1;
    add(w, iron(r, { base: 90 * vary(r, 0.3), top: 2800, tau: 0.05, sec: 0.35, rough: 0.006 }), t, 0.75);
    add(w, boom(75, 42, 0.04), t, 0.6);
    add(w, rubble(r, 0.8, 0.16, 1.7), 0.01, 0.65);
    return level(weigh(w), 0.75);
  } },
  blast: { label: '榴弾の爆発', group: '爆発', takes: 4, echo: 0.8, make: (r) => level(explosion(r, 1, 2.2), 0.95) },
  explode: { label: '敵の爆発（大）', group: '爆発', takes: 3, echo: 1, make: (r) => {
    const w = add(wave(4), explosion(r, 2.6, 3.8));
    // 弾薬の誘爆
    for (const t of [0.34, 0.61, 1.05]) add(w, explosion(r, 0.35, 0.9), t * vary(r, 0.2), 0.42);
    return level(w, 1);
  } },
  pop: { label: '敵の爆発（小）', group: '爆発', takes: 4, echo: 0.6, make: (r) => level(explosion(r, 0.5, 1.5), 0.85) },
  drone: { label: 'ドローン起動', group: 'ドローン', takes: 1, echo: 0.1, make: (r) => {
    const w = wave(4.4);
    // 起動の合図。小さな電動機を鳴らして出す音なので、少しざらつく
    [1046, 1318, 1568].forEach((f, i) => add(w, wave(0.085).map((_, k) => {
      const t = k / RATE;
      return Math.tanh(3 * Math.sin(t * f * 6.283)) * Math.min(1, t / 0.004) * Math.min(1, (0.085 - t) / 0.01);
    }), 0.05 + i * 0.115, 0.085));
    const speed = (t: number) => 118 * (1 - Math.exp(-(Math.max(0, t) ** 1.7) / 0.34)) * (t > 1.15 ? 1 + 0.16 * Math.exp(-(t - 1.15) / 0.5) * Math.min(1, (t - 1.15) / 0.12) : 1);
    const spin = rotors(r, 3.9, speed);
    // 上がっていくほど、小さく、こもる
    filter(spin, 'lp', (t) => (t < 1.5 ? 11000 : 11000 * Math.exp(-(t - 1.5) / 0.75) + 500));
    add(w, shape(spin, (t) => (t < 1.5 ? 1 : 1 / (1 + ((t - 1.5) * 1.7) ** 2))), 0.48, 1);
    return level(w, 0.6);
  } },
  hover: { label: 'ドローンの飛行音（繰り返し）', group: 'ドローン', takes: 1, echo: 0, make: (r) => level(loop(filter(rotors(r, 3.4, () => 112), 'lp', 5200), 0.4), 0.5) },
  dash: { label: '急加速', group: '機体', takes: 4, echo: 0.5, make: (r) => {
    const w = wave(1.9);
    // 弁が開き、点火して、一気に噴き、機体の後ろへ抜けていく
    add(w, iron(r, { base: 150, top: 3600, tau: 0.03, sec: 0.2, n: 50 }), 0, 0.35);
    add(w, blast(0.011), 0.018, 2.2);
    add(w, filter(decay(noise(0.3, r), 0.05), 'bp', 700, 0.6), 0.018, 2.4);
    add(w, boom(96, 34, 0.16), 0.018, 1.5);
    const jet = rocket(r, 1.8, 1.25);
    const open = filter(jet, 'lp', (t) => 500 + 7500 * Math.min(1, t / 0.05) * Math.exp(-t / 0.3), 0.8);
    const pass = comb(open, (t) => 0.0012 + 0.011 * Math.min(1, t / 0.8) ** 1.4, 0.7);
    add(w, shape(pass, (t) => Math.min(1, t / 0.022) * (Math.exp(-t / 0.2) + 0.32 * Math.exp(-t / 0.55))), 0.02, 2.0);
    add(w, shape(comb(filter(noise(1, r), 'bp', (t) => 3400 * Math.exp(-t / 0.5) + 500, 0.6), (t) => 0.0008 + 0.007 * t, 0.7), (t) => Math.min(1, t / 0.03) * Math.exp(-t / 0.17)), 0.02, 1.1);
    // 加速で骨組みがきしむ
    add(w, iron(r, { base: 62, top: 1500, tau: 0.1, sec: 0.6, rough: 0.01 }), 0.05, 0.4);
    return level(weigh(drive(w, 1.4), 0.95, 0.5), 0.9);
  } },
  ignite: { label: 'ブースト点火', group: '機体', takes: 3, echo: 0.35, make: (r) => {
    const w = wave(1);
    add(w, blast(0.008), 0.01, 1.2);
    add(w, filter(decay(noise(0.25, r), 0.045), 'bp', 480, 0.6), 0.01, 2.0);
    add(w, boom(84, 40, 0.09), 0.01, 1.1);
    add(w, shape(filter(rocket(r, 0.95, 1), 'lp', (t) => 300 + 3600 * Math.min(1, t / 0.12)), (t) => Math.min(1, t / 0.09) * Math.exp(-t / 0.24)), 0.01, 1.1);
    return level(weigh(w, 0.95, 0.5), 0.75);
  } },
  liftOff: { label: '浮揚が切れる', group: '機体', takes: 1, echo: 0.4, make: (r) => {
    const w = wave(1.7);
    add(w, shape(turbine(r, 1.4, (t) => 45 + 330 * Math.exp(-t / 0.36)), (t) => Math.exp(-t / 0.5) * Math.min(1, t / 0.01)), 0, 0.9);
    add(w, iron(r, { base: 80, top: 2600, tau: 0.09, sec: 0.6 }), 0, 0.8);
    add(w, iron(r, { base: 52, top: 1600, tau: 0.16, sec: 0.9, rough: 0.01 }), 0.42, 0.9);
    add(w, boom(80, 32, 0.14), 0.42, 1.2);
    return level(weigh(drive(w, 1.4)), 0.85);
  } },
  liftOn: { label: '浮揚が戻る', group: '機体', takes: 1, echo: 0.3, make: (r) => {
    const w = wave(1.6);
    add(w, shape(turbine(r, 1.5, (t) => 60 + 240 * (1 - Math.exp(-t / 0.35))), swell(0.35, 0.15, 0.35)), 0, 0.9);
    add(w, shape(filter(brown(1.5, r), 'lp', 120), swell(0.4, 0.1, 0.3)), 0, 1.2);
    add(w, rubble(r, 0.9, 0.3, 0.8), 0.25, 0.18);
    return level(weigh(w), 0.7);
  } },
  jet: { label: '噴射（繰り返し）', group: '機体', takes: 1, echo: 0, make: (r) => level(loop(rocket(r, 3.2, 1), 0.4), 0.6) },
  // 水路と滝。高い「サー」を抑え、低い揺れと細かい泡の粒で水にする
  stream: { label: 'コロニーの水音（繰り返し）', group: '街', takes: 1, echo: 0, make: (r) => {
    const sec = 4.2;
    const w = filter(brown(sec, r), 'bp', 420, 0.5);
    const gurgle = scatter(sec, r, () => 34, () => { const hz = 380 + r() * 700; return boom(hz * 0.8, hz * 1.25, 0.012 + r() * 0.02); }, () => 0.25 + r() * 0.5);
    add(w, filter(gurgle, 'lp', 1700), 0, 0.3);
    add(w, filter(noise(sec, r), 'bp', 1500, 0.5), 0, 0.05);
    return level(loop(w, 0.5), 0.5);
  } },
  // 前の足音は、中くらいの高さの響き（82→40Hz、150→80Hz）が残り、板張りの床を踏んだように聞こえた（本人、2027-01-02）。
  // 響きを無くし、重さは低い一打、地面は砂利の粒で作る
  step: { label: '足音（土）', group: '機体', takes: 6, echo: 0.05, make: (r) => {
    const w = wave(0.95);
    // 何十トンかが乗る。耳より腹に来る高さで、すぐ止まる
    add(w, boom(58 * vary(r, 0.08), 31, 0.085), 0.01, 1.35);
    add(w, filter(decay(brown(0.5, r), 0.1, 0.006), 'bp', 140, 0.6), 0.008, 4.4);
    // 足の裏で土と砂利がつぶれる。踏んでから沈むまで、粒が続く
    add(w, filter(rubble(r, 0.34, 0.085, 0.45), 'lp', 1800), 0.014, 2.3);
    add(w, filter(shape(noise(0.3, r), (t) => Math.min(1, t / 0.03) * Math.exp(-t / 0.075)), 'bp', 520 * vary(r, 0.2), 0.6), 0.01, 1.5);
    // 体の重さが遅れて乗り、地面が沈む
    add(w, boom(48 * vary(r, 0.06), 29, 0.08), 0.1, 0.8);
    // 装甲がわずかに鳴る。つま先側が少し遅れて着く
    add(w, iron(r, { base: 190 * vary(r, 0.2), top: 1500, tau: 0.018, sec: 0.12, n: 16 }), 0.016, 0.22);
    add(w, filter(decay(noise(0.12, r), 0.028, 0.004), 'lp', 520), 0.085 + r() * 0.02, 1.5);
    return level(weigh(w, 0.9, 0.6), 0.5);
  } },
  stepHard: { label: '足音（工場の床）', group: '機体', takes: 6, echo: 0.16, make: (r) => {
    const w = wave(0.75);
    add(w, boom(60 * vary(r, 0.08), 33, 0.075), 0.006, 1.35);
    // 厚い床に鋼の足が当たる。板のように鳴らさず、硬い一打で止める
    add(w, filter(decay(noise(0.05, r), 0.006, 0.0008), 'bp', 1150 * vary(r, 0.15), 0.6), 0, 2.6);
    add(w, filter(decay(brown(0.4, r), 0.08, 0.002), 'bp', 170, 0.6), 0.002, 4.2);
    add(w, iron(r, { base: 240 * vary(r, 0.2), top: 2600, tau: 0.022, sec: 0.16, n: 22 }), 0.002, 0.45);
    add(w, filter(decay(noise(0.06, r), 0.01, 0.001), 'bp', 900, 0.6), 0.09 + r() * 0.02, 1.3);
    return level(weigh(w, 0.9, 0.6), 0.5);
  } },
  shoe: { label: '人の足音（土）', group: '機体', takes: 8, echo: 0.02, make: (r) => {
    const w = wave(0.28);
    // かかとは鈍く小さく、つま先で砂がこすれる。音の高さは感じさせない
    add(w, filter(decay(noise(0.06, r), 0.011, 0.002), 'lp', 420 * vary(r, 0.15)), 0, 4);
    add(w, filter(rubble(r, 0.13, 0.03, 0.05), 'bp', 1300, 0.5), 0.004, 0.16);
    const len = 0.085 + r() * 0.03;
    add(w, filter(shape(noise(len, r), (t) => Math.sin(Math.PI * Math.min(1, t / len)) ** 1.5 * (0.6 + 0.4 * r())), 'bp', 1500 * vary(r, 0.25), 0.7), 0.055 + r() * 0.015, 0.24);
    return level(w, 0.5);
  } },
  shoeHard: { label: '人の足音（石畳と床）', group: '機体', takes: 8, echo: 0.07, make: (r) => {
    const w = wave(0.22);
    // ゴム底が硬い床に当たる。短く詰まった一打と、つま先の軽い一打
    add(w, filter(decay(noise(0.04, r), 0.005, 0.0006), 'bp', 1500 * vary(r, 0.15), 0.5), 0, 1.1);
    add(w, filter(decay(noise(0.06, r), 0.012, 0.001), 'lp', 380), 0, 3.4);
    add(w, filter(decay(noise(0.05, r), 0.007, 0.003), 'bp', 2800 * vary(r, 0.2), 0.6), 0.06 + r() * 0.015, 0.45);
    return level(w, 0.5);
  } },
  servo: { label: 'マガネに乗り降りする（綱を巻く）', group: '機体', takes: 2, echo: 0.2, make: (r) => {
    const w = wave(1.3);
    add(w, shape(turbine(r, 1.0, (t) => 300 + t * 120, 0.5), (t) => Math.min(1, t * 9) * Math.min(1, Math.max(0, (1 - t) * 6))), 0.08, 0.3);
    for (const t of [0, 1.06]) {
      add(w, iron(r, { base: 260, top: 5000, tau: 0.025, sec: 0.2, n: 40, rough: 0.002 }), t, 0.8);
      add(w, boom(120, 70, 0.03), t, 0.6);
    }
    return level(w, 0.5);
  } },
  slam: { label: '重い着地', group: '機体', takes: 2, echo: 0.7, make: (r) => {
    const w = wave(2.2);
    add(w, blast(0.014), 0, 1.6);
    add(w, boom(78, 30, 0.19), 0, 1.7);
    add(w, filter(decay(noise(1.2, r), 0.17), 'lp', (t) => 3600 * Math.exp(-t / 0.09) + 260), 0, 2.2);
    add(w, iron(r, { base: 48, top: 1500, tau: 0.16, sec: 0.9, n: 50, rough: 0.01 }), 0.004, 0.8);
    add(w, rubble(r, 1.6, 0.35, 2), 0.05, 0.5);
    add(w, scatter(2, r, (t) => (t < 0.12 ? 0 : 80 * Math.exp(-(t - 0.12) / 0.35)), () => filter(decay(noise(0.04, r), 0.006 + r() * 0.01), 'bp', 500 + r() * 2200, 1.2)), 0, 0.3);
    return level(weigh(drive(w, 1.35)), 1);
  } },
  charge: { label: '巨砲の溜め', group: '機体', takes: 1, echo: 0.6, make: (r) => {
    const w = wave(1.6);
    add(w, shape(turbine(r, 1.5, (t) => 48 + 210 * (t / 1.3) ** 2, 0.5), swell(1.25, 0.05, 0.05)), 0, 1);
    add(w, shape(filter(brown(1.5, r), 'lp', 90), swell(1.25, 0.05, 0.06)), 0, 1.4);
    add(w, iron(r, { base: 60, top: 1800, tau: 0.1, sec: 0.5 }), 0, 0.7);
    return level(weigh(drive(w, 1.5)), 0.9);
  } },
  pull: { label: '引力', group: '術', takes: 2, echo: 0.9, make: (r) => {
    // 周りの音ごと吸い込まれ、最後に一点で潰れる
    const w = wave(2.6);
    add(w, shape(growl(r, 0.95, (t) => 74 - 32 * t, (t) => 160 + 1500 * t * t), swell(0.82, 0, 0.03)), 0, 1.7);
    add(w, shape(comb(filter(noise(1, r), 'bp', (t) => 140 + 900 * t * t, 0.7), (t) => 0.014 - 0.012 * Math.min(1, t), 0.8), swell(0.82, 0, 0.03)), 0, 1.3);
    add(w, shape(rubble(r, 0.95, 0.9, 1.6), swell(0.8, 0, 0.05)), 0, 0.6);
    add(w, blast(0.018), 0.82, 2.4);
    add(w, boom(105, 25, 0.32), 0.82, 2.6);
    add(w, iron(r, { base: 38, top: 1500, tau: 0.3, sec: 1.4, n: 90, rough: 0.014 }), 0.82, 1.2);
    add(w, crush(r, 0.6, 52), 0.84, 0.6);
    add(w, bite(r, 900, 0.05), 0.82, 2.8);
    return level(drive(weigh(w, 0.5, 0.95), 1.6), 0.72);
  } },
  lift: { label: '衝天', group: '術', takes: 2, echo: 0.9, make: (r) => {
    // 地の底で溜まったものが、地面ごと突き上がる
    const w = wave(2.6);
    add(w, blast(0.02), 0, 2.4);
    add(w, boom(130, 30, 0.22), 0, 2.2);
    add(w, explosion(r, 1.1, 2), 0, 0.9);
    add(w, shape(growl(r, 1.4, (t) => 38 + 95 * Math.min(1, t / 0.7) ** 1.4, (t) => 300 + 1500 * Math.min(1, t / 0.5)), swell(0.09, 0.25, 0.3)), 0.02, 1.5);
    add(w, shape(comb(filter(noise(1.3, r), 'bp', (t) => 260 + 1300 * Math.min(1, t / 0.6), 0.7), (t) => 0.007 - 0.004 * Math.min(1, t), 0.7), swell(0.1, 0.1, 0.32)), 0.02, 0.9);
    add(w, rubble(r, 2.2, 0.55, 2.2), 0.02, 1);
    add(w, bite(r, 1000, 0.06), 0, 2.6);
    return level(drive(weigh(w, 0.5, 0.95), 1.5), 0.78);
  } },
  press: { label: '重圧', group: '術', takes: 2, echo: 1, make: (r) => {
    // 見えない塊が落ちてきて、鉄も地面も押し潰し続ける
    const w = wave(2.8);
    add(w, shape(growl(r, 0.2, (t) => 210 - 700 * t, () => 900), (t) => (t / 0.09) ** 2 * (t < 0.09 ? 1 : 0)), 0, 0.7);
    add(w, blast(0.028), 0.09, 2.6);
    add(w, boom(96, 22, 0.42), 0.09, 2.8);
    add(w, iron(r, { base: 34, top: 1700, tau: 0.32, sec: 1.6, n: 110, rough: 0.016 }), 0.09, 1.6);
    add(w, shape(growl(r, 1.6, (t) => 42 - 8 * t, (t) => 520 * Math.exp(-t / 0.7) + 90, 0.9), swell(0.03, 0.35, 0.4)), 0.09, 1.3);
    add(w, crush(r, 1, 44), 0.13, 1);
    add(w, rubble(r, 2.2, 0.55, 2.6), 0.1, 0.9);
    add(w, bite(r, 900, 0.05), 0.09, 3);
    return level(drive(weigh(w, 0.5, 0.95), 1.6), 0.75);
  } },
  swing: { label: '剣・斧を振る', group: '撃つ', takes: 4, echo: 0.2, make: (r) => {
    const w = wave(0.7);
    // 刃が空気を押しのける音。中ほどで最も高くなる
    const peak = 0.13;
    add(w, shape(filter(noise(0.6, r), 'bp', (t) => 260 + 1500 * Math.exp(-(((t - peak) / 0.07) ** 2)), 0.9), (t) => Math.exp(-(((t - peak) / 0.075) ** 2))), 0, 2);
    add(w, shape(filter(brown(0.6, r), 'lp', 320), (t) => Math.exp(-(((t - peak) / 0.09) ** 2))), 0, 1);
    return level(weigh(w), 0.6);
  } },
  greatBurn: { label: '大剣の加速器', group: '撃つ', takes: 3, echo: 0.6, make: (r) => {
    const w = wave(1.5);
    // 点火の一打から、振り抜くまで唸りが高くなる
    add(w, blast(0.008), 0.13, 1.1);
    add(w, boom(110, 40, 0.1), 0.13, 1.4);
    const up = (t: number) => Math.min(1, t / 0.4);
    const body = (t: number) => Math.min(1, t / 0.03) * (0.4 + 0.6 * up(t)) * (t < 0.42 ? 1 : Math.exp(-(t - 0.42) / 0.13));
    add(w, shape(filter(noise(1.2, r), 'bp', (t) => 420 + 1900 * up(t) ** 1.6, 0.6), body), 0.13, 1.5);
    add(w, shape(growl(r, 1.2, (t) => 62 + 150 * up(t) ** 1.5, (t) => 500 + 2200 * up(t)), body), 0.13, 1.1);
    add(w, shape(filter(brown(1.2, r), 'lp', 240), body), 0.13, 1.4);
    return level(drive(weigh(w, 0.7, 0.8), 1.4), 0.85);
  } },
  strain: { label: '大剣の重さに腕がきしむ', group: '機体', takes: 3, echo: 0.2, make: (r) => {
    const w = wave(1.3);
    add(w, shape(turbine(r, 0.9, (t) => 170 - t * 90, 0.6), (t) => Math.sin(Math.PI * Math.min(1, t / 0.9)) * (0.6 + 0.4 * Math.sin(t * 90))), 0, 0.5);
    for (const t of [0.05, 0.32, 0.5, 0.72]) add(w, iron(r, { base: 90 * vary(r, 0.3), top: 1700, tau: 0.09, sec: 0.5, n: 60, rough: 0.03 }), t, 0.8);
    add(w, shape(crush(r, 0.7, 40), (t) => Math.min(1, t * 6)), 0.1, 0.5);
    return level(drive(weigh(w, 0.8, 0.6), 1.3), 0.7);
  } },
  clash: { label: '剣で斬る（バギャリッ）', group: '当たる', takes: 5, echo: 0.35, make: (r) => cut(r, SWORD) },
  chopHit: { label: '斧で断つ（ドゴォッ）', group: '当たる', takes: 4, echo: 0.5, make: (r) => cut(r, AXE) },
  parry: { label: '刃や盾で受け止める（ガカーン）', group: '当たる', takes: 4, echo: 0.5, make: (r) => {
    const w = wave(1.6);
    // 分厚い刃が、装甲ごと叩き潰す
    add(w, blast(0.009), 0, 1.8);
    add(w, filter(crack(0.0008), 'hp', 350), 0, 1);
    add(w, iron(r, { base: 56 * vary(r, 0.12), top: 2300, tau: 0.2, sec: 1.1, n: 110, rough: 0.009 }), 0, 2);
    add(w, boom(108, 32, 0.15), 0, 2);
    add(w, crush(r, 0.45, 72), 0.012, 0.9);
    add(w, iron(r, { base: 190, top: 3600, tau: 0.09, sec: 0.5, n: 90, rough: 0.007 }), 0.032 * vary(r, 0.2), 0.65);
    add(w, rubble(r, 1, 0.24, 1.7), 0.06, 0.45);
    const out = shape(level(drive(weigh(w), 1.7), 0.62), (t) => 0.28 + 0.7 * Math.exp(-t / 0.09));
    // 「カーン」。厚い鋼を打った、低く鈍い響き
    add(out, clang(r, 430 * vary(r, 0.07), 0.38, 1.55), 0.008, 1.1);
    return level(drive(out, 1.35), 0.95);
  } },
  cleave: { label: '真っ二つに断つ', group: '壊れる', takes: 3, echo: 0.7, make: (r) => {
    const w = wave(2.2);
    // 刃が厚い胴を通り抜ける。鋼がちぎれる、低くざらついた音
    add(w, shape(comb(filter(noise(0.28, r), 'bp', (t) => 500 + 9000 * t, 0.8), (t) => 0.0008 + 0.004 * t, 0.75), (t) => Math.min(1, t / 0.012) * Math.exp(-(((t - 0.09) / 0.06) ** 2))), 0, 1.7);
    const buzz = filter(noise(0.4, r), 'lp', 55);
    const rip = shape(iron(r, { base: 120, top: 3400, tau: 0.3, sec: 0.4, n: 100, rough: 0.05 }), (t) => Math.exp(-(((t - 0.09) / 0.08) ** 2)));
    add(w, rip.map((v, i) => v * (0.35 + 9 * Math.abs(buzz[i] ?? 0))), 0.01, 1.7);
    // 断ち切れた瞬間。響きを残さず、重い塊が2つに割れる
    add(w, blast(0.012), 0.14, 2.2);
    add(w, crack(0.0009), 0.14, 1);
    add(w, boom(92, 28, 0.2), 0.14, 2.4);
    add(w, iron(r, { base: 50 * vary(r, 0.1), top: 2400, tau: 0.17, sec: 1, n: 120, rough: 0.011 }), 0.14, 2);
    add(w, crush(r, 0.4, 88), 0.15, 0.9);
    // 半分になった機体がずれて、こすれながら崩れる
    add(w, crush(r, 0.7, 48), 0.46, 0.65);
    add(w, rubble(r, 1.4, 0.4, 2), 0.2, 0.5);
    add(w, bite(r, 1100, 0.04), 0.14, 2.4);
    return level(drive(weigh(w, 0.7, 0.65), 1.6), 0.9);
  } },
  slash: { label: '縮地・斬撃', group: '術', takes: 3, echo: 0.45, make: (r) => {
    const w = wave(1.3);
    // 空気を裂いて踏み込み、
    add(w, shape(comb(filter(noise(0.5, r), 'bp', (t) => 320 + 2300 * Math.exp(-(((t - 0.08) / 0.06) ** 2)), 0.8), (t) => 0.0009 + 0.008 * t, 0.75), (t) => Math.exp(-(((t - 0.08) / 0.055) ** 2))), 0, 2);
    add(w, shape(growl(r, 0.3, (t) => 130 - 260 * t, () => 900), (t) => Math.exp(-(((t - 0.08) / 0.06) ** 2))), 0, 0.8);
    // 重い一太刀が通る
    add(w, blast(0.007), 0.1, 1.7);
    add(w, boom(120, 36, 0.12), 0.1, 1.8);
    add(w, iron(r, { base: 85, top: 3200, tau: 0.14, sec: 0.9, n: 110, rough: 0.012 }), 0.1, 1.5);
    add(w, crush(r, 0.35, 105), 0.11, 0.8);
    return level(drive(weigh(w, 0.7, 0.6), 1.5), 0.8);
  } },
  bolt: { label: '落雷', group: '術', takes: 4, echo: 0.9, make: (r) => {
    const w = wave(3.15);
    // 地面から迎えの放電が伸びる「ジジッ」
    add(w, arcing(r, 0.06, (t) => 0.5 + 9 * t), 0, 0.5);
    const hit = 0.05;
    // 目の前に落ちた雷は、爆発そのもの。空気の壁が先に来て、
    add(w, crack(0.0022), hit, 2);
    add(w, blast(0.022), hit, 3);
    add(w, explosion(r, 3, 3.2, 0), hit, 1.7);
    // 稲妻の道の全体が、少し遅れて次々に裂ける。同じ道を電気が何度も駆け下りる
    const clap = shape(drive(thunderclap(r, 3.2, 24), 4), (t) => Math.exp(-t / 0.28) + 0.16 * Math.exp(-t / 1.4));
    for (const [t, g] of [[0, 2.2], [0.06, 1.5], [0.135, 1.6], [0.23, 0.9]]) {
      add(w, clap, hit + t * vary(r, 0.2), g);
      add(w, blast(0.012), hit + t, 1.4 * g);
      add(w, bite(r, 1700, 0.045), hit + t, 1.8 * g);
    }
    // 腹の底を揺らす地鳴り
    add(w, boom(78, 21, 0.4), hit, 2.6);
    add(w, shape(filter(brown(3.2, r), 'lp', 95), (t) => Math.min(1, t / 0.04) * Math.exp(-t / 0.7)), hit, 2);
    return level(drive(weigh(w, 0.65, 0.95), 1.3), 1);
  } },
  orb: { label: '杖の弾', group: '撃つ', takes: 4, echo: 0.4, make: (r) => {
    const w = wave(0.45);
    // 空気を押し出す丸い音に、細かな粒が混じる
    add(w, boom(420 * vary(r, 0.08), 150, 0.045), 0, 1);
    add(w, filter(decay(noise(0.3, r), 0.05, 0.004), 'bp', (t) => 700 + 2400 * Math.exp(-t / 0.05), 1.1), 0, 1.5);
    add(w, level(ring(plate(980 * vary(r, 0.1), 0.09, 4), 0.35, r, 0.05), 1), 0.004, 0.16);
    return level(w, 0.6);
  } },
  flame: { label: '炎', group: '術', takes: 4, echo: 0.8, make: (r) => {
    const w = wave(2.2);
    // 空気を吸い込み、
    add(w, shape(comb(filter(noise(0.14, r), 'bp', (t) => 300 + 5000 * t, 0.8), () => 0.003, 0.6), (t) => (t / 0.11) ** 2 * (t < 0.11 ? 1 : 0)), 0, 0.9);
    // ごうっと燃え広がる。炎の塊がうねる低い轟き
    const at = 0.1;
    add(w, blast(0.016), at, 2);
    add(w, boom(92, 30, 0.2), at, 2);
    add(w, explosion(r, 0.8, 1.6), at, 0.8);
    const lick = filter(noise(2, r), 'lp', 9);
    const roar = add(filter(brown(1.9, r), 'bp', (t) => 110 + 420 * Math.exp(-t / 0.2), 0.5), filter(noise(1.9, r), 'bp', (t) => 420 + 900 * Math.exp(-t / 0.16), 0.5), 0, 0.16);
    add(w, shape(roar, (t) => Math.min(1, t / 0.03) * Math.exp(-t / 0.42) * (0.55 + 12 * Math.abs(lick[Math.floor(t * RATE)] ?? 0))), at, 4.6);
    add(w, scatter(1.4, r, (t) => 46 * Math.exp(-t / 0.5), () => filter(decay(noise(0.02, r), 0.002 + r() * 0.003), 'bp', 700 + r() * 1900, 0.9), (t) => Math.exp(-t / 0.7)), at + 0.05, 0.6);
    add(w, bite(r, 1100, 0.07), at, 2.6);
    return level(drive(weigh(w, 0.5, 0.95), 1.5), 0.75);
  } },
  frost: { label: '氷（ヒュオーと吹雪が来て、凍りつく）', group: '術', takes: 4, echo: 0.9, make: (r) => {
    const w = wave(3);
    // 「ヒュオー」。突風が駆け上がってきて、凍らせたあとも遠くで鳴り続ける
    const top = 980 * vary(r, 0.1);
    add(w, shape(howl(r, 2, (t) => 430 + (top - 430) * Math.sin(Math.min(1, t / 0.62) * Math.PI * 0.5) ** 1.6 - 330 * Math.min(1, Math.max(0, t - 0.62) / 1.1)), (t) => (t < 0.3 ? (t / 0.3) ** 0.8 : 0.32 + 0.68 * Math.exp(-(t - 0.3) / 0.16)) * (t < 0.7 ? 1 : Math.exp(-(t - 0.7) / 0.4))), 0, 1.5);
    // 立っていられないほどの、太い風の塊が続く
    add(w, shape(gale(r, 2.8, 430 * vary(r, 0.15)), (t) => Math.min(1, t / 0.28) ** 1.8 * (Math.exp(-t / 0.5) + 0.16 * Math.exp(-t / 1.1))), 0, 1.7);
    add(w, shape(filter(brown(2.4, r), 'lp', 130), (t) => Math.min(1, t / 0.3) ** 2 * Math.exp(-t / 0.6)), 0, 1.3);
    // 雪と氷の粒が、装甲に当たって砕ける
    add(w, filter(scatter(1.6, r, (t) => 1500 * Math.min(1, t / 0.28) * Math.exp(-t / 0.5), () => decay(noise(0.004, r), 0.0004 + r() * 0.0006, 0.00005), (t) => Math.exp(-t / 0.6)), 'bp', 2600, 0.5), 0, 1.1);
    // 機体ごと氷に閉じ込められる。厚い氷が一気に張り、きしんで締まる
    const lock = 0.32;
    add(w, blast(0.012), lock, 1.6);
    add(w, boom(88, 29, 0.16), lock, 1.5);
    add(w, fracture(r, 1, 0.34), lock, 2.6);
    add(w, creak(r, 0.75, 95, 38), lock + 0.1, 1.2);
    add(w, crackle(r, 0.9, 6, () => 0.7), lock + 0.14, 0.6);
    return level(drive(weigh(w, 0.75, 0.55), 1.4), 0.82);
  } },
  shatter: { label: '装甲が割れる（熱と冷え）', group: '当たる', takes: 4, echo: 0.8, make: (r) => {
    const w = wave(1.98);
    // 急な温度差で装甲がきしみ、ひびが走り、
    add(w, creak(r, 0.13, 90, 260), 0, 0.8);
    const t = 0.11;
    // 耐えきれずに、厚い装甲が弾け割れる
    add(w, crack(0.0012), t, 1.6);
    add(w, blast(0.014), t, 2.4);
    add(w, explosion(r, 1, 1.9), t, 1);
    add(w, boom(108, 28, 0.22), t, 2.4);
    add(w, fracture(r, 1, 0.4), t, 1.8);
    add(w, iron(r, { base: 66 * vary(r, 0.12), top: 2900, tau: 0.13, sec: 0.8, n: 110, rough: 0.007 }), t, 1.6);
    // 割れた板が落ち、残った熱で割れ続ける
    add(w, crackle(r, 1, 6, () => 0.65), t + 0.16, 0.5);
    add(w, rubble(r, 1.6, 0.4, 1.7), t + 0.05, 0.7);
    return level(drive(weigh(w, 0.65, 0.7), 1.6), 0.95);
  } },
  zap: { label: '放電（バチバチ）', group: '術', takes: 6, echo: 0.55, make: (r) => {
    const w = wave(0.98);
    // 高圧の火花が、爆ぜるように飛び、
    add(w, crack(0.0009), 0, 1.8);
    add(w, blast(0.008), 0, 2);
    add(w, explosion(r, 0.5, 1, 0), 0, 0.9);
    add(w, bite(r, 2100, 0.03), 0, 3);
    add(w, boom(112, 36, 0.11), 0, 1.8);
    // 太い弧が、荒々しく波打ちながら走る
    add(w, drive(arcing(r, 0.75, (t) => 1.2 * Math.exp(-t / 0.2)), 2.4), 0.004, 1.6);
    add(w, drive(shape(growl(r, 0.7, () => 100, (t) => 2300 * Math.exp(-t / 0.16) + 350, 1), (t) => Math.min(1, t / 0.003) * Math.exp(-t / 0.17)), 2.2), 0.002, 1.1);
    return level(drive(weigh(w, 0.65, 0.8), 1.8), 0.92);
  } },
  engage: { label: 'スキルを使う（下に敷く音）', group: '術', takes: 3, echo: 0.6, make: (r) => {
    const w = wave(1.3);
    // 器官の錠が外れ、力が機体の芯を通って抜ける
    add(w, iron(r, { base: 84 * vary(r, 0.1), top: 2200, tau: 0.06, sec: 0.4, rough: 0.006 }), 0, 1);
    add(w, blast(0.007), 0.012, 1.2);
    add(w, boom(84, 36, 0.14), 0.012, 1.6);
    add(w, shape(growl(r, 1, (t) => 58 + 46 * Math.exp(-(((t - 0.12) / 0.09) ** 2)), (t) => 240 + 1300 * Math.exp(-(((t - 0.11) / 0.08) ** 2))), swell(0.09, 0.05, 0.22)), 0, 1.5);
    add(w, bite(r, 800, 0.03), 0.012, 1.6);
    return level(drive(weigh(w, 0.5, 0.95), 1.5), 0.7);
  } },
  crushHit: { label: '重力が当たる', group: '当たる', takes: 4, echo: 0.6, make: (r) => {
    const w = wave(1.5);
    // 内側へひしゃげる
    add(w, blast(0.013), 0, 2.2);
    add(w, boom(110, 27, 0.2), 0, 2.4);
    add(w, iron(r, { base: 52 * vary(r, 0.15), top: 1900, tau: 0.18, sec: 1, n: 90, rough: 0.012 }), 0, 1.6);
    add(w, crush(r, 0.5, 66 * vary(r, 0.15)), 0.02, 1.1);
    add(w, shape(growl(r, 0.6, (t) => 62 - 30 * t, () => 420), (t) => Math.exp(-t / 0.16)), 0, 0.9);
    add(w, bite(r, 950, 0.035), 0, 3);
    return level(drive(weigh(w, 0.5, 0.95), 1.6), 0.72);
  } },
  scorch: { label: '炎が当たる', group: '当たる', takes: 4, echo: 0.4, make: (r) => {
    const w = wave(1.2);
    // 熱の塊がぶつかり、鉄が焼ける
    add(w, blast(0.01), 0, 2);
    add(w, boom(104, 36, 0.12), 0, 1.9);
    add(w, filter(decay(noise(0.5, r), 0.075), 'lp', (t) => 2600 * Math.exp(-t / 0.06) + 260), 0, 2.4);
    add(w, iron(r, { base: 70 * vary(r, 0.15), top: 1900, tau: 0.1, sec: 0.6, rough: 0.009 }), 0, 1.1);
    add(w, shape(filter(noise(1, r), 'bp', 1500, 0.5), (t) => Math.min(1, t / 0.06) * Math.exp(-t / 0.2)), 0.03, 0.4);
    add(w, bite(r, 1300, 0.05), 0, 4);
    return level(drive(weigh(w, 0.5, 0.95), 1.5), 0.8);
  } },
  iceCrack: { label: '氷が急に温まる（きしんで割れる）', group: '術', takes: 5, echo: 0.5, make: (r) => {
    const w = wave(1.6);
    // 内と外の温度が合わず、厚い氷がミシミシと鳴ってから、バギッと裂ける
    add(w, creak(r, 0.22, 60, 150), 0, 0.55);
    add(w, fracture(r, 1), 0.17, 1.2);
    add(w, boom(140, 48, 0.05), 0.17, 0.9);
    add(w, crackle(r, 0.8, 7, (t) => 0.75 - 0.4 * t), 0.22, 0.7);
    return level(drive(w, 1.2), 0.75);
  } },
  iceHit: { label: '氷が当たる（氷塊が砕ける）', group: '当たる', takes: 5, echo: 0.55, make: (r) => {
    const w = wave(1.8);
    // 車ほどの氷の塊が、装甲に激突して砕ける
    add(w, blast(0.012), 0, 2.1);
    add(w, boom(104, 32, 0.12), 0, 1.6);
    add(w, fracture(r, 1, 0.42), 0, 3.6);
    add(w, iron(r, { base: 72 * vary(r, 0.15), top: 1900, tau: 0.09, sec: 0.5, n: 80, rough: 0.009 }), 0, 0.8);
    // 粉になった氷が噴き出す
    add(w, shape(filter(noise(0.7, r), 'bp', (t) => 2400 * Math.exp(-t / 0.3) + 500, 0.45), (t) => Math.min(1, t / 0.008) * Math.exp(-t / 0.1)), 0, 1.1);
    // 大きな塊が落ちて、また割れる
    for (let i = 0; i < 5; i++) {
      const t = 0.14 + 0.62 * (i / 5) * vary(r, 0.35);
      add(w, fracture(r, 0.45 + r() * 0.4), t, 0.7 * Math.exp(-i / 3));
      add(w, boom(150, 62, 0.025), t, 0.5 * Math.exp(-i / 3));
    }
    return level(drive(weigh(w, 0.7, 0.6), 1.4), 0.88);
  } },
  jolt: { label: '雷が当たる（衝撃→通電→溶ける）', group: '当たる', takes: 5, echo: 0.65, make: (r) => {
    const w = wave(2.05);
    // 1. 衝撃。鉄の巨体が内側から弾ける
    add(w, crack(0.0014), 0, 2);
    add(w, blast(0.017), 0, 2.8);
    add(w, explosion(r, 1.6, 2.1), 0, 1.4);
    add(w, bite(r, 1900, 0.04), 0, 3.2);
    add(w, boom(98, 25, 0.26), 0, 2.8);
    add(w, iron(r, { base: 58 * vary(r, 0.15), top: 2700, tau: 0.15, sec: 0.9, n: 110, rough: 0.009 }), 0, 1.7);
    add(w, crush(r, 0.4, 78), 0.02, 0.9);
    // 2. 大電流が走る。骨組みを伝って暴れ、途切れては戻る
    const run = filter(noise(0.9, r), 'lp', 11);
    const flow = (t: number) => Math.min(1, t / 0.03) * Math.exp(-t / 0.24) * Math.min(1.5, 0.5 + 16 * Math.abs(run[Math.min(run.length - 1, Math.floor(t * RATE))]));
    add(w, drive(arcing(r, 0.85, flow), 2.6), 0.05, 2.6);
    add(w, drive(shape(growl(r, 0.85, () => 100, (t) => 2400 * Math.exp(-t / 0.3) + 350, 1), flow), 2.2), 0.05, 1.7);
    // 3. 当たった所が溶けて、煮え立つ
    add(w, sizzle(r, 1.6, 0.34), 0.42, 0.75);
    return level(drive(weigh(w, 0.65, 0.85), 1.4), 1);
  } },
  collapse: { label: '建物が崩れる', group: '壊れる', takes: 3, echo: 0.9, make: (r) => {
    const w = wave(4);
    // 柱が折れ、床が重なって落ち、瓦礫になる
    add(w, crush(r, 0.7, 60), 0, 0.9);
    for (const [t, g] of [[0.12, 0.8], [0.42, 1], [0.7, 1.1], [1.05, 0.8]]) {
      add(w, blast(0.016), t * vary(r, 0.12), 1.5 * g);
      add(w, boom(82, 26, 0.2), t, 1.9 * g);
      add(w, filter(decay(noise(0.5, r), 0.11), 'lp', 850), t, 1.7 * g);
    }
    add(w, rubble(r, 2.6, 0.9, 3), 0.1, 2);
    add(w, rubble(r, 3.4, 1.1, 1.3), 0.35, 1.1);
    add(w, shape(filter(brown(3.8, r), 'lp', 150), swell(0.35, 0.7, 0.7)), 0, 2.2);
    return level(drive(weigh(w, 0.75, 0.6), 1.3), 0.95);
  } },
  brace: { label: '踏みしめる、光の壁を張る', group: '術', takes: 3, echo: 0.5, make: (r) => {
    const w = wave(1.3);
    // 重い板が次々と噛み合い、力がみなぎる
    for (const [t, g] of [[0, 0.8], [0.07, 0.7], [0.16, 1]]) {
      add(w, iron(r, { base: 70 * vary(r, 0.15), top: 2400, tau: 0.09, sec: 0.5, n: 80, rough: 0.007 }), t, g);
      add(w, boom(105, 42, 0.08), t, g * 1.3);
    }
    add(w, shape(growl(r, 1, (t) => 52 + 30 * Math.min(1, t / 0.3), (t) => 260 + 900 * Math.exp(-(((t - 0.22) / 0.12) ** 2))), swell(0.18, 0.12, 0.25)), 0.02, 1.4);
    return level(drive(weigh(w, 0.6, 0.8), 1.5), 0.82);
  } },
  release: { label: '倍返し', group: '術', takes: 3, echo: 1, make: (r) => {
    const w = wave(2.8);
    // 溜めた力が一瞬しぼんでから、地面ごと弾ける
    add(w, shape(growl(r, 0.14, (t) => 60 + 700 * t, () => 1100), (t) => (t / 0.12) ** 2 * (t < 0.12 ? 1 : 0)), 0, 0.8);
    add(w, blast(0.026), 0.12, 2.8);
    add(w, explosion(r, 2, 2.6, 0), 0.12, 1.4);
    add(w, boom(92, 23, 0.4), 0.12, 2.8);
    add(w, iron(r, { base: 40, top: 2200, tau: 0.28, sec: 1.4, n: 110, rough: 0.012 }), 0.12, 1.5);
    add(w, bite(r, 1100, 0.06), 0.12, 2.6);
    add(w, rubble(r, 2.2, 0.55, 2.2), 0.16, 0.9);
    return level(drive(weigh(w, 0.6, 0.85), 1.6), 0.95);
  } },
  tinker: { label: '細工（早業、看破、はがし、足絡め）', group: '術', takes: 4, echo: 0.35, make: (r) => {
    const w = wave(1);
    // 小さな機械が素早く組み替わる、乾いた作動音の連なり
    let t = 0;
    for (let i = 0; i < 7; i++) {
      add(w, iron(r, { base: 190 + r() * 240, top: 3600, tau: 0.022, sec: 0.16, n: 46, rough: 0.0028 }), t, 0.55 + 0.4 * r());
      add(w, boom(190, 82, 0.022), t, 0.6);
      t += 0.028 + r() * 0.035;
    }
    add(w, iron(r, { base: 88, top: 2300, tau: 0.09, sec: 0.5, n: 70, rough: 0.006 }), t + 0.03, 1.3);
    add(w, boom(112, 46, 0.09), t + 0.03, 1.5);
    add(w, shape(filter(noise(0.4, r), 'bp', 1700, 0.8), (u) => Math.min(1, u / 0.02) * Math.exp(-u / 0.07)), t + 0.04, 0.5);
    return level(drive(weigh(w, 0.75, 0.6), 1.4), 0.78);
  } },
  burst: { label: '溜めが弾ける', group: '術', takes: 3, echo: 1, make: (r) => {
    const w = add(wave(2.8), explosion(r, 1.5, 2.4));
    add(w, iron(r, { base: 42, top: 3000, tau: 0.26, sec: 1.4, n: 90, rough: 0.01 }), 0, 0.8);
    add(w, crush(r, 0.5, 70), 0.02, 0.5);
    add(w, rubble(r, 2.2, 0.6, 2), 0.05, 0.6);
    return level(drive(w, 1.3), 1);
  } },
  pick: { label: '素材を拾う', group: '操作', takes: 6, echo: 0, make: (r) => {
    const w = wave(0.045);
    add(w, filter(decay(noise(0.03, r), 0.0035), 'bp', 3000 * vary(r, 0.2), 0.9), 0, 1.4);
    add(w, iron(r, { base: 900 * vary(r, 0.2), top: 6000, tau: 0.006, sec: 0.04, n: 20, rough: 0.001 }), 0, 0.5);
    return level(w, 0.5);
  } },
  pickPart: { label: '部品・武器を拾う', group: '操作', takes: 3, echo: 0.05, make: (r) => {
    // 手応えのある、がちゃ
    const w = wave(0.34);
    add(w, iron(r, { base: 150, top: 3800, tau: 0.035, sec: 0.25, n: 50, rough: 0.003 }), 0.05, 1.1);
    add(w, boom(130, 62, 0.035), 0.05, 0.9);
    add(w, iron(r, { base: 240, top: 5200, tau: 0.02, sec: 0.16, n: 40, rough: 0.002 }), 0.135 * vary(r, 0.1), 0.7);
    add(w, filter(decay(noise(0.03, r), 0.004), 'bp', 2400, 0.8), 0, 1.2);
    add(w, iron(r, { base: 420, top: 5500, tau: 0.016, sec: 0.1, n: 36, rough: 0.0015 }), 0.034, 0.9);
    add(w, boom(190, 120, 0.014), 0.034, 0.5);
    return level(w, 0.6);
  } },
  jackpot: { label: 'ICチップが出た', group: '操作', takes: 1, echo: 0.55, make: (r) => {
    // キュピーン。素早く駆け上がり、澄んだ高い音が長く光る
    const w = wave(2.2);
    add(w, swoop(1250, 4150, 0.1), 0, 0.55);
    add(w, gleam(2637, 0.34), 0.095, 0.5);
    add(w, gleam(3951, 0.3), 0.098, 0.42);
    add(w, gleam(5274, 0.2), 0.15, 0.22);
    for (let i = 0; i < 9; i++) add(w, gleam([3951, 4699, 5274, 6272, 7902][Math.floor(r() * 5)], 0.05 + r() * 0.05), 0.2 + i * 0.062 + r() * 0.03, 0.1 * Math.exp(-i / 6));
    add(w, boom(120, 60, 0.05), 0.095, 0.35);
    return level(w, 0.8);
  } },
  hammer: { label: '強化で打つ（カン）', group: '操作', takes: 3, echo: 0.3, make: (r) => strike(r) },
  forgeUp: { label: '強化に成功', group: '操作', takes: 1, echo: 0.5, make: (r) => forged(r) },
  better: { label: '高%装備出現', group: '操作', takes: 1, echo: 0.55, make: (r) => {
    // ピ、ピ、ピーン。レア（jackpot）と同じ澄んだ光の音で、駆け上がる代わりに3段のぼる。緑の輪が重なる間（0.13秒ごと）に合わせる
    const w = wave(2.4);
    add(w, boom(150, 62, 0.07), 0, 0.7);
    add(w, gleam(1319, 0.13), 0, 0.62);
    add(w, gleam(1976, 0.14), 0.13, 0.62);
    add(w, swoop(1900, 3000, 0.06), 0.2, 0.3);
    add(w, gleam(2637, 0.42), 0.26, 0.62);
    add(w, gleam(1319, 0.34), 0.26, 0.26);
    add(w, gleam(3951, 0.3), 0.262, 0.3);
    add(w, boom(130, 60, 0.06), 0.26, 0.45);
    // 光の粒が、下から上へのぼっていく
    for (let i = 0; i < 12; i++) add(w, gleam([2637, 3322, 3951, 5274, 6645, 7902][Math.floor(i / 2)], 0.06 + r() * 0.05), 0.34 + i * 0.055 + r() * 0.015, 0.13 * Math.exp(-i / 9));
    return level(drive(level(w, 1), 1.5), 0.72);
  } },
  forgeStay: { label: '強化に失敗（そのまま）', group: '操作', takes: 1, echo: 0.2, make: (r) => {
    // 鈍くこもった一打ち。響かずに止まり、熱が抜ける
    const w = wave(0.9);
    add(w, boom(120, 62, 0.07), 0, 1.2);
    add(w, iron(r, { base: 95, top: 900, tau: 0.05, sec: 0.35, n: 40, rough: 0.012 }), 0, 1.2);
    add(w, shape(filter(noise(0.7, r), 'bp', 1800, 0.6), (t) => Math.min(1, t / 0.05) * Math.exp(-t / 0.16)), 0.06, 0.35);
    return level(drive(w, 1.2), 0.75);
  } },
  forgeDown: { label: '強化に失敗（下がる）', group: '操作', takes: 1, echo: 0.4, make: (r) => {
    // 鋼にひびが走り、割れた欠片が落ちる
    const w = wave(1.6);
    add(w, fracture(r, 0.9), 0, 1.4);
    add(w, blast(0.005), 0.01, 1.2);
    add(w, clang(r, 260, 0.16, 0.8), 0.01, 0.8);
    add(w, boom(105, 36, 0.16), 0.01, 1.3);
    add(w, rubble(r, 1.2, 0.35, 1.1), 0.12, 0.7);
    return level(drive(w, 1.25), 0.9);
  } },
  glint: { label: '部品が出た', group: '操作', takes: 2, echo: 0.3, make: (r) => {
    const w = wave(0.7);
    for (const [hz, tau, g] of [[1568, 0.09, 0.6], [2349, 0.07, 0.45], [4186 * vary(r, 0.01), 0.04, 0.25]]) add(w, wave(tau * 6).map((_, i) => Math.sin((i / RATE) * hz * 6.2832) * Math.exp(-i / RATE / tau) * Math.min(1, i / 60)), 0, g);
    add(w, iron(r, { base: 320, top: 5000, tau: 0.03, sec: 0.25, n: 36, rough: 0.002 }), 0, 0.4);
    return level(w, 0.55);
  } },
  latch: { label: '装備を付け替える', group: '操作', takes: 4, echo: 0, make: (r) => {
    // かちゃ。差し込んで、留め具が掛かる
    const w = wave(0.3);
    add(w, filter(decay(noise(0.04, r), 0.005), 'bp', 1900, 0.8), 0, 1);
    add(w, iron(r, { base: 330, top: 5000, tau: 0.014, sec: 0.12, n: 40, rough: 0.002 }), 0, 0.7);
    const t = 0.078 * vary(r, 0.12);
    add(w, filter(decay(noise(0.03, r), 0.003), 'bp', 3300, 0.8), t, 1.1);
    add(w, iron(r, { base: 260, top: 6500, tau: 0.024, sec: 0.2, n: 50, rough: 0.0012 }), t, 1);
    add(w, boom(165, 90, 0.02), t, 0.7);
    return level(w, 0.7);
  } },
} satisfies Record<string, Recipe>;
export const RECIPES = { ...BASE, ...ARM_SOUNDS, ...FOE_SOUNDS, ...STORY_SOUNDS, ...KANADE_SOUNDS, ...MIKABOSHI_SOUNDS };
export type SoundId = keyof typeof RECIPES;
export const SOUND_IDS = Object.keys(RECIPES) as SoundId[];

/** 開けた荒野の反響。遠くの建物から返るまばらな響きと、薄い余韻 */
export function outdoors(r: Rng): [Wave, Wave] {
  const side = () => {
    const w = wave(2.6);
    for (const [t, g, hz] of [[0.09, 0.32, 3200], [0.17, 0.26, 2500], [0.31, 0.3, 1700], [0.46, 0.2, 1300], [0.72, 0.17, 950], [1.05, 0.1, 700]] as const) {
      add(w, filter(decay(noise(0.12, r), 0.02, 0.004), 'lp', hz), t * vary(r, 0.12), g * 1.6);
    }
    add(w, shape(filter(noise(2.5, r), 'lp', (t) => 2400 * Math.exp(-t / 0.55) + 180), (t) => Math.min(1, t / 0.06) * Math.exp(-t / 0.55)), 0.02, 0.2);
    return level(w, 0.5);
  };
  return [side(), side()];
}

/** すぐ近くの地面と機体からの跳ね返り。乾いた合成音に、その場の空気を足す */
export function nearby(r: Rng): [Wave, Wave] {
  const side = () => {
    const w = wave(0.16);
    for (let i = 0; i < 26; i++) {
      const t = 0.004 + r() ** 1.5 * 0.11;
      add(w, filter(decay(noise(0.006, r), 0.0012), 'lp', 5200 * Math.exp(-t / 0.07) + 500), t, (r() < 0.5 ? -1 : 1) * Math.exp(-t / 0.04));
    }
    // 反響の強さは、音量をそろえるため全体の力で決める
    const e = Math.sqrt(w.reduce((a, v) => a + v * v, 0));
    return w.map((v) => (v / e) * 0.7);
  };
  return [side(), side()];
}
