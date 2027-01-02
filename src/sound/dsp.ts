/** 波形を作る道具。ブラウザの機能を使わないので、テストや検査もできる */
export const RATE = 44100;
export type Wave = Float32Array;
export type Rng = () => number;
export const wave = (sec: number): Wave => new Float32Array(Math.max(1, Math.round(sec * RATE)));
const TAU = Math.PI * 2;

export const add = (out: Wave, src: Wave, at = 0, gain = 1): Wave => {
  const o = Math.max(0, Math.round(at * RATE));
  const n = Math.min(src.length, out.length - o);
  for (let i = 0; i < n; i++) out[o + i] += src[i] * gain;
  return out;
};
export const noise = (sec: number, r: Rng): Wave => wave(sec).map(() => r() * 2 - 1);
/** 低い音ほど強い雑音。遠雷や地鳴りの元 */
export const brown = (sec: number, r: Rng): Wave => {
  let v = 0;
  return wave(sec).map(() => (v = v * 0.996 + (r() * 2 - 1) * 0.09));
};
/** 音量の形を掛ける。f は秒から倍率を返す */
export const shape = (w: Wave, f: (t: number) => number): Wave => {
  for (let i = 0; i < w.length; i++) w[i] *= f(i / RATE);
  return w;
};
export const decay = (w: Wave, tau: number, attack = 0.0004) => shape(w, (t) => Math.min(1, t / attack) * Math.exp(-t / tau));

type Kind = 'lp' | 'hp' | 'bp';
/** 通す高さを時間で動かせるフィルター */
export function filter(w: Wave, kind: Kind, hz: number | ((t: number) => number), q = 0.707): Wave {
  let a = 0;
  let b = 0;
  for (let i = 0; i < w.length; i++) {
    const f = typeof hz === 'number' ? hz : hz(i / RATE);
    const g = Math.tan((Math.PI * Math.min(f, RATE * 0.45)) / RATE);
    const k = 1 / q;
    const h = 1 / (1 + g * (g + k));
    const v3 = w[i] - b;
    const v1 = h * a + g * h * v3;
    const v2 = b + g * h * a + g * g * h * v3;
    a = 2 * v1 - a;
    b = 2 * v2 - b;
    w[i] = kind === 'lp' ? v2 : kind === 'bp' ? v1 * k : w[i] - k * v1 - v2;
  }
  return w;
}

/** 爆風の圧力。一瞬で立ち上がり、下がりすぎてから戻る */
export const blast = (sec: number, len = sec * 7): Wave => wave(len).map((_, i) => {
  const x = i / RATE / sec;
  return (1 - x) * Math.exp(-1.1 * x) * (x < 6 ? 1 : Math.exp(-(x - 6) * 3));
});
/** 音より速い弾が残す、N字の衝撃波 */
export const crack = (sec: number): Wave => wave(sec).map((_, i, w) => 1 - (2 * i) / w.length);

/** 高さが滑り落ちる低い響き。胸に来る成分 */
export const boom = (from: number, to: number, tau: number, sec = tau * 5): Wave => {
  let p = 0;
  return wave(sec).map((_, i) => {
    const t = i / RATE;
    p += (TAU * (to + (from - to) * Math.exp(-t / (tau * 0.35)))) / RATE;
    return Math.sin(p) * Math.exp(-t / tau) * Math.min(1, t / 0.002) * Math.min(1, (sec - t) / (sec * 0.25));
  });
};

/** 金属の鳴り。板や筒は、倍音がきれいに並ばない。modes は [高さ, 余韻, 強さ] */
export function ring(modes: [number, number, number][], sec: number, r: Rng, spread = 0.06): Wave {
  const out = wave(sec);
  for (const [hz, tau, amp] of modes) {
    const w = (TAU * hz * (1 + (r() * 2 - 1) * spread)) / RATE;
    // わずかにずれた2つを重ね、うなりを作る
    const w2 = w * (1 + 0.0015 + r() * 0.004);
    const p = r() * 1.2;
    const c = Math.exp(-1 / (tau * RATE));
    let a = amp;
    for (let i = 0; i < out.length && a > 1e-4; i++) {
      out[i] += (Math.sin(w * i + p) + 0.6 * Math.sin(w2 * i)) * a * Math.min(1, i / 8);
      a *= c;
    }
  }
  return out;
}
/** 板の大きさから鳴りの並びを作る。base が低いほど大きく厚い */
export const plate = (base: number, tau: number, n = 9): [number, number, number][] =>
  [1, 1.59, 2.14, 2.3, 2.92, 3.5, 4.06, 4.6, 5.42, 6.21, 7.3, 8.7].slice(0, n).map((k, i) => [base * k, tau / (1 + i * 0.42), 0.8 / (1 + i * 0.35)]);

/** 細かな音の粒をばらまく。破片や火のはぜる音。rate は秒から毎秒の粒数を返す */
export function scatter(sec: number, r: Rng, rate: (t: number) => number, grain: (t: number) => Wave, gain: (t: number) => number = () => 1): Wave {
  const out = wave(sec);
  let t = 0;
  while (t < sec) {
    const k = rate(t);
    t += k > 0 ? -Math.log(1 - r()) / k : 0.02;
    if (t < sec && k > 0) add(out, grain(t), t, gain(t) * (0.3 + r() ** 2));
  }
  return out;
}

/** 音割れの手前まで詰めて、近くで鳴ったときの圧を出す */
export const drive = (w: Wave, k: number): Wave => w.map((v) => Math.tanh(v * k));
export function level(w: Wave, peak: number): Wave {
  let m = 0;
  for (const v of w) m = Math.max(m, Math.abs(v));
  const g = peak / (m || 1);
  // 終わりを切ったときの雑音を防ぐ
  const f = Math.min(400, w.length >> 2);
  for (let i = 0; i < w.length; i++) w[i] *= g * Math.min(1, (w.length - 1 - i) / f);
  return w;
}
/** 最初と最後をつないで、切れ目なく繰り返せるようにする */
export function loop(w: Wave, fade: number): Wave {
  const f = Math.round(fade * RATE);
  const out = w.slice(0, w.length - f);
  for (let i = 0; i < f; i++) {
    const k = i / f;
    out[i] = w[i] * Math.sqrt(k) + w[w.length - f + i] * Math.sqrt(1 - k);
  }
  return out;
}

/** 低音に倍音を添える。低い音の出ないスマホの小さなスピーカーでも、重さが伝わる。良いイヤホンで軽くならないよう、元の低音は残す */
export function weigh(w: Wave, keep = 0.95, harm = 0.4): Wave {
  const low = filter(w.slice(), 'lp', 125);
  const up = filter(low.map((v) => Math.tanh(v * 3.2) + 0.35 * Math.abs(v)), 'bp', 260, 0.5);
  return w.map((v, i) => v - low[i] * (1 - keep) + up[i] * harm);
}

/** 高さをまとめて下げる。k が 0.85 なら、少し低く、少し長くなる */
export function lower(w: Wave, k: number): Wave {
  return new Float32Array(Math.floor((w.length - 1) / k)).map((_, i) => {
    const x = i * k;
    const j = Math.floor(x);
    return w[j] + (w[j + 1] - w[j]) * (x - j);
  });
}

/**
 * 波形を、別のサンプルレートへ作り替える。長さ（秒）と高さは変わらない。
 * 直線でつなぐと高い音が削れるので、前後の点に sinc の重みを掛けて足す。下げるときは、入りきらない高さを先に落とす
 */
export function resample(w: Wave, to: number, from = RATE): Wave {
  if (to === from) return w.slice();
  const step = from / to;
  const cut = Math.min(1, to / from);
  const reach = Math.ceil(12 / cut);
  const gcd = (a: number, b: number): number => (b >= 1 ? gcd(b, a % b) : a);
  // 点と点のあいだの位置は、決まった数を繰り返す（48000 なら160通り）。重みは位置ごとに1度だけ作る
  const steps = Number.isInteger(to) ? Math.min(1024, to / gcd(from, to)) : 1024;
  const size = reach * 2;
  const table = new Float32Array((steps + 1) * size);
  for (let p = 0; p <= steps; p++) for (let k = 0; k < size; k++) {
    const x = k - reach + 1 - p / steps;
    const s = Math.PI * x * cut;
    table[p * size + k] = Math.abs(x) >= reach ? 0 : cut * (s ? Math.sin(s) / s : 1) * (0.5 + 0.5 * Math.cos((Math.PI * x) / reach));
  }
  const out = new Float32Array(Math.max(1, Math.round(w.length / step)));
  for (let i = 0; i < out.length; i++) {
    const x = i * step;
    const n = Math.floor(x);
    const row = Math.round((x - n) * steps) * size;
    const first = n - reach + 1;
    let v = 0;
    for (let k = Math.max(0, -first), end = Math.min(size, w.length - first); k < end; k++) v += w[first + k] * table[row + k];
    out[i] = v;
  }
  return out;
}

/**
 * 厚い鉄の塊がぶつかる音。澄んだ音を並べると鉄琴になるので、
 * 近い高さの響きを何十も詰め、ざらついた接触の雑音で叩く。高い響きほど早く詰まる。
 * base は一番低い響き、top は一番高い響き、tau は低い響きの余韻
 */
export function iron(r: Rng, o: { base: number; top: number; tau: number; sec: number; n?: number; rough?: number }): Wave {
  const { base, top, tau, sec, n = 70, rough = 0.005 } = o;
  // 当たりは1回ではなく、面のあちこちが数ミリ秒の間に次々と触れる
  const strike = wave(Math.min(sec, 0.07));
  for (let k = 0; k < 7; k++) add(strike, decay(noise(rough * 5, r), rough * (0.5 + r()), 0.0002), k ? r() ** 2 * 0.045 : 0, k ? 0.15 + r() * 0.5 : 1);
  const out = wave(sec);
  for (let m = 0; m < n; m++) {
    // 板の響きは低いほうに寄りつつ、不規則に散らばる
    const hz = base * (top / base) ** (((m + r()) / n) ** 0.75);
    const t = tau * (base / hz) ** 0.5 * (0.6 + r() * 0.7);
    const c = Math.exp(-1 / (t * RATE));
    const a1 = 2 * c * Math.cos((TAU * hz) / RATE);
    const a2 = -c * c;
    const g = ((0.6 + r() * 0.6) * (r() < 0.5 ? -1 : 1) * Math.min(1, hz / (base * 2.2)) ** 0.8 * hz) / RATE;
    let y1 = 0;
    let y2 = 0;
    const end = Math.min(out.length, Math.round((t * 8 + 0.07) * RATE));
    for (let i = 0; i < end; i++) {
      const y = a1 * y1 + a2 * y2 + (i < strike.length ? strike[i] : 0) * g;
      out[i] += y;
      y2 = y1;
      y1 = y;
    }
  }
  return add(level(out, 1), filter(strike, 'lp', top), 0, 0.45);
}

/**
 * 鋼を打ったときの「カーン」。澄ませると鉄琴になるので、近い高さをいくつも重ねて濁らせ、高い響きから先に消す。
 * base は響きの中心、tau は余韻
 */
/**
 * 鋼を金床の上で打つ「カーン」。hz は芯の高さ、tau は余韻（秒）、hit は打つ強さ、edge は硬さ（高い響きの量）。
 * 木や鉄琴の音は、芯だけが残って高い響きがすぐ消える。鋼は高い響きが長く残るので、上の3つも芯に続いて伸ばす。
 * 使う響きは鉄の棒と同じ並び（1、2.76、5.4、8.93倍）だけで、半音ほどの近い高さは混ぜない。混ぜると濁って、不協和音になる。
 * 同じ響きを2本、わずかにずらして重ね、鋼の震えを作る。ずれは1秒に数回のうなりになる幅で、濁りには聞こえない
 */
export function anvil(r: Rng, hz: number, tau: number, hit = 1, edge = 1): Wave {
  const w = wave(tau * 6);
  for (const [k, t, amp] of [[1, 1, 0.8], [2.76, 0.72, 0.85 * edge], [5.4, 0.42, 0.6 * edge * hit], [8.93, 0.2, 0.34 * edge * hit]]) {
    if (hz * k > RATE * 0.45) continue;
    const beat = 2.2 + k * 0.9;
    for (const q of [-0.5, 0.5]) add(w, wave(tau * t * 6).map((_, i) => Math.sin((TAU * (hz * k + q * beat) * i) / RATE) * Math.min(1, i / 9) * Math.exp(-i / RATE / (tau * t))), 0, amp * (q > 0 ? 0.62 : 0.38));
  }
  // 槌が当たった瞬間の、硬くて短い接触
  add(w, level(filter(decay(noise(0.02, r), 0.0022), 'hp', 3200), 1.1 * hit));
  return add(w, level(filter(decay(noise(0.03, r), 0.005), 'bp', 5200, 0.7), 0.5 * hit));
}

export function clang(r: Rng, base: number, tau: number, sec = tau * 5): Wave {
  const modes = [0.56, 1, 1.09, 1.47, 1.83, 2.21, 2.64, 3.32, 4.18, 5.4].map((k, i): [number, number, number] => [base * k, tau / (0.75 + 0.42 * i), [0.35, 1, 0.75, 0.8, 0.55, 0.6, 0.4, 0.3, 0.2, 0.12][i]]);
  const w = level(filter(ring(modes, sec, r, 0.03), 'lp', (t) => 7500 * Math.exp(-t / (tau * 0.7)) + base * 2.4), 1);
  // 打った瞬間の、硬い接触。響きより大きくすると、音量をそろえたときに響きが埋もれる
  return add(w, level(filter(decay(noise(0.02, r), 0.003), 'bp', base * 3.4, 0.6), 0.5));
}

/**
 * 太いワイヤーが鋼の縁をこすって走る「ギャリリッ」。撚り目が縁を1つ越えるたびに、板とワイヤーが鳴る。
 * 目の数は毎秒 from から to へ上がり、終わりで少し落ちる。base と top は板の鳴りの範囲、tau はその余韻、grit はざらつき
 */
export function scrape(r: Rng, o: { sec: number; from: number; to: number; base: number; top: number; tau: number; grit: number }): Wave {
  const { sec, from, to, base, top, tau, grit } = o;
  const len = sec + tau * 6;
  const push = (t: number) => Math.min(1, t / 0.006) * (t < sec * 0.55 ? 1 : Math.max(0, 1 - (t - sec * 0.55) / (sec * 0.45)) ** 1.5);
  const hit = wave(len);
  // 撚り目が越える1回ずつの当たり。間隔も強さもそろえない。そろえると、ブザーの音になる
  let t = 0;
  while (t < sec) {
    const k = t / sec;
    const rate = (from + (to - from) * Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.5)) * (k > 0.8 ? 1 - (k - 0.8) * 1.6 : 1);
    const g = push(t) * (0.35 + r() * 0.9);
    add(hit, decay(noise(0.004, r), 0.0005 + r() * 0.0009, 0.00005), t, g);
    // ときどき引っかかって、強く跳ねる
    if (r() < 0.12) add(hit, decay(noise(0.01, r), 0.002, 0.00005), t, g * 1.4);
    t += (0.6 + r() * 0.8) / rate;
  }
  add(hit, shape(noise(sec, r), push), 0, 0.09 * grit);
  // 板とワイヤーの鳴り。低い響きほど長く残す
  const out = wave(len);
  const n = 46;
  for (let m = 0; m < n; m++) {
    const hz = base * (top / base) ** ((m + r()) / n);
    const c = Math.exp(-1 / (tau * (base / hz) ** 0.45 * (0.6 + r() * 0.8) * RATE));
    const a1 = 2 * c * Math.cos((TAU * hz) / RATE);
    const a2 = -c * c;
    const g = (((r() < 0.5 ? -1 : 1) * (0.5 + r()) * hz) / RATE) * (hz / base) ** 0.12;
    let y1 = 0;
    let y2 = 0;
    for (let i = 0; i < out.length; i++) {
      const y = a1 * y1 + a2 * y2 + hit[i] * g;
      out[i] += y;
      y2 = y1;
      y1 = y;
    }
  }
  return add(level(out, 1), level(filter(hit, 'bp', top * 0.8, 0.6), 1), 0, 0.22 * grit);
}

/** 岩やコンクリートが砕けて崩れる音。響かず、低くこもった大小の粒が重なる */
export function rubble(r: Rng, sec: number, tau: number, big: number): Wave {
  const out = scatter(sec, r, (t) => 150 * Math.exp(-t / tau) + 3, () => {
    const s = r() ** 2.2;
    const hz = (1700 - 1350 * s) / big ** 0.4;
    const g = filter(decay(noise(0.03 + 0.09 * s, r), 0.004 + 0.02 * s, 0.0008), 'bp', hz * (0.7 + r() * 0.6), 0.9);
    return add(g, boom(hz * 0.4, hz * 0.22, 0.008 + 0.018 * s, g.length / RATE), 0, 0.5 * s);
  }, (t) => Math.exp(-t / (tau * 1.8)));
  return level(out, 1);
}

/** 自分自身を少し遅らせて重ねる。遅れが動くと、通り過ぎる噴流の「シュゴーッ」といううねりになる */
export function comb(w: Wave, delay: (t: number) => number, gain: number): Wave {
  return w.map((v, i) => {
    const x = i - delay(i / RATE) * RATE;
    if (x < 1) return v;
    const j = Math.floor(x);
    return v + gain * (w[j] + (w[j + 1] - w[j]) * (x - j));
  });
}

/** 回る機械のうなり。きれいに並ばない倍音を揺らし、同じ高さの風切り音を重ねる */
export function turbine(r: Rng, sec: number, hz: (t: number) => number, breath = 0.8): Wave {
  const out = wave(sec);
  const drift = filter(noise(sec, r), 'lp', 7);
  for (const [k, a] of [[1, 1], [1.503, 0.5], [2.01, 0.55], [3.02, 0.3], [4.47, 0.2], [7.1, 0.1]] as const) {
    let p = r() * 6;
    const lean = 1 + (r() - 0.5) * 0.01;
    const rough = filter(noise(sec, r), 'lp', 60);
    for (let i = 0; i < out.length; i++) {
      p += (TAU * hz(i / RATE) * k * lean * (1 + 0.5 * drift[i])) / RATE;
      out[i] += Math.sin(p + 5 * rough[i]) * a * (0.7 + 6 * rough[i]);
    }
  }
  const air = filter(noise(sec, r), 'bp', (t) => 200 + hz(t) * 3.2, 0.9);
  return add(level(out, 0.6), air, 0, breath);
}

/**
 * 腹に響く、うねる唸り。少しずつ高さのずれた太い波を重ね、明るさを動かす。
 * 雑音だけでは「シュー」と軽くなる所に、芯を通す。hz は高さ、bright はこもり具合
 */
export function growl(r: Rng, sec: number, hz: (t: number) => number, bright: (t: number) => number, rough = 0.5): Wave {
  const out = wave(sec);
  const shake = filter(noise(sec, r), 'lp', 32);
  for (const [k, a] of [[0.5, 0.9], [0.996, 1], [1.007, 1], [1.498, 0.45], [2.013, 0.35]]) {
    let p = r();
    for (let i = 0; i < out.length; i++) {
      p += (hz(i / RATE) * k * (1 + rough * 0.5 * shake[i])) / RATE;
      const x = p % 1;
      out[i] += (x * 2 - 1 + 0.6 * Math.sin(TAU * x)) * a * (1 + rough * 6 * shake[i]);
    }
  }
  return level(filter(filter(out, 'lp', bright, 1.1), 'lp', bright, 0.7), 1);
}

/**
 * 氷が裂ける音。大小の割れが無数に、短い間に続けて起きる。音程のある響きを足すと、ガラスや効果音らしく
 * 軽くなるので、雑音の粒だけで作る。size 0 が薄い氷の「ピシ」、1 が人の背より厚い氷の「バギッ」
 */
export function fracture(r: Rng, size: number, sec = 0.03 + 0.22 * size): Wave {
  const out = wave(sec + 0.12);
  const grains = scatter(sec, r, (t) => 2600 * Math.exp(-t / (sec * 0.3)) + 90, () => {
    const big = r() ** 5;
    return decay(noise(0.002 + 0.02 * big, r), 0.00025 + 0.004 * big * (0.4 + size), 0.00004).map((v) => v * (0.12 + big * 1.6));
  }, (t) => Math.exp(-t / (sec * 0.45)));
  add(out, filter(grains.slice(), 'bp', 1750 - 950 * size, 0.5), 0, 2.4);
  add(out, filter(grains, 'lp', 6000 - 2500 * size), 0, 0.4);
  add(out, filter(crack(0.0003 + 0.0012 * size), 'lp', 7000), 0, 0.9);
  // 塊が動く、詰まった低い「ゴッ」
  add(out, filter(decay(noise(0.12, r), 0.006 + 0.022 * size, 0.0006), 'lp', 620 - 330 * size, 0.8), 0, 2.4 * size);
  return level(out, 1);
}

/** ひとつの裂け目が走ると、続けて周りも割れる。静かな間をはさんで、不規則に起きる */
export function crackle(r: Rng, sec: number, runs: number, size: (t: number) => number): Wave {
  const out = wave(sec + 0.4);
  for (let i = 0; i < runs; i++) {
    let t = i ? sec * r() ** 1.4 : 0;
    const n = 1 + Math.floor(r() * 5);
    let g = 0.25 + 0.75 * r() ** 1.6;
    for (let k = 0; k < n; k++) {
      add(out, fracture(r, Math.min(1, size(t) * (0.35 + r() * 0.85))), t, g);
      t += 0.012 + r() ** 2 * 0.09;
      g *= 0.5 + r() * 0.6;
    }
  }
  return out;
}

/**
 * 隙間を抜ける突風の「ヒュオー」。高さは hz が決め、雑音を細く絞って鳴らす。
 * 笛のように澄ませず、息の成分と揺れを残す
 */
export function howl(r: Rng, sec: number, hz: (t: number) => number): Wave {
  const shake = filter(noise(sec, r), 'lp', 7);
  const at = (t: number) => shake[Math.min(shake.length - 1, Math.floor(t * RATE))];
  const lean = (k: number) => (t: number) => hz(t) * k * (1 + Math.max(-0.12, Math.min(0.12, 3.2 * at(t))));
  const out = wave(sec);
  for (const [k, q, a] of [[1, 13, 1], [1.04, 7, 0.6], [2.03, 11, 0.3], [0.5, 2.5, 0.55]]) add(out, level(filter(noise(sec, r), 'bp', lean(k), q), 1), 0, a);
  return level(shape(out, (t) => 0.75 + 7 * Math.abs(at(t))), 1);
}

/** 重い物が、引っかかっては滑る「ギ、ギギギ、ミシッ」。圧されて動く氷や鉄のきしみ */
export function creak(r: Rng, sec: number, from: number, to: number): Wave {
  const out = wave(sec + 0.06);
  for (let t = 0; t < sec;) {
    const k = t / sec;
    const hz = from * (to / from) ** k * (0.75 + r() * 0.5);
    add(out, decay(noise(0.02, r), 0.0016 + r() * 0.002, 0.0002), t, (0.35 + r() * 0.65) * Math.sin(Math.PI * Math.min(1, k + 0.12)) ** 0.7);
    t += 1 / hz;
  }
  return level(add(filter(out.slice(), 'bp', 420, 1.1), filter(out, 'bp', 1150, 0.9), 0, 0.5), 1);
}

/** 吹きすさぶ風。細い隙間で鳴る高さが、ゆっくりさまよう */
export function gale(r: Rng, sec: number, hz: number): Wave {
  const out = wave(sec);
  for (const [k, q, a] of [[0.4, 0.6, 1.6], [1, 1.5, 1], [1.7, 1.9, 0.5], [3.4, 0.8, 0.3]]) {
    const wander = filter(noise(sec, r), 'lp', 2.2);
    const gust = filter(noise(sec, r), 'lp', 5);
    const w = filter(noise(sec, r), 'bp', (t) => hz * k * Math.exp(Math.max(-0.7, Math.min(0.7, 22 * wander[Math.min(wander.length - 1, Math.floor(t * RATE))]))), q);
    add(out, shape(w, (t) => 0.35 + 14 * Math.abs(gust[Math.min(gust.length - 1, Math.floor(t * RATE))])), 0, a);
  }
  return level(out, 1);
}

/**
 * 雷鳴。稲妻は折れ曲がりながら空へ伸び、どの節も同時に破裂する。近い節の衝撃波から順に届くので、
 * 「バリバリッ、ドォン、ゴロゴロ」と続く。near は落ちた所までの距離（m）
 */
export function thunderclap(r: Rng, sec: number, near: number): Wave {
  const bands = [wave(sec), wave(sec), wave(sec), wave(sec)];
  const first = near / 340;
  const channel = (x: number, y: number, z: number, steps: number, gain: number, lean: number) => {
    let [dx, dz] = [(r() - 0.5) * lean, (r() - 0.5) * lean];
    for (let i = 0; i < steps && z < 2600; i++) {
      // 数メートルごとに向きを変える
      if (r() < 0.22) [dx, dz] = [dx * 0.4 + (r() - 0.5) * 2.4, dz * 0.4 + (r() - 0.5) * 2.4];
      const l = 1.5 + z * 0.004;
      x += dx * l; y += dz * l; z += l;
      const d = Math.hypot(x, y, z);
      const at = Math.round((d / 340 - first) * RATE);
      if (at < 0 || at >= sec * RATE) continue;
      // 境目をぼかし、音色が急に変わらないようにする
      const far = d * (0.6 + r() * 0.8);
      const b = far < near * 1.8 ? 0 : far < near * 5 ? 1 : far < 480 ? 2 : 3;
      bands[b][at] += gain * (0.4 + r()) * (near / d) ** 1.12;
      if (gain > 0.5 && r() < 0.012) channel(x, y, z, 160, gain * 0.4, 2.5);
    }
  };
  channel(near, 0, 0, 3000, 1, 0.8);
  const out = wave(sec);
  // 遠い節ほど衝撃波が伸びて、低く丸くなる
  bands.forEach((b, i) => {
    const n = crack([0.0009, 0.0022, 0.0055, 0.013][i]);
    const w = wave(sec);
    for (let k = 0; k < b.length; k++) if (b[k]) for (let j = 0; j < n.length && k + j < w.length; j++) w[k + j] += n[j] * b[k];
    add(out, filter(w, 'lp', [12000, 5000, 1300, 330][i]), 0, [1, 0.8, 0.7, 0.75][i]);
  });
  // 折れ曲がりの具合で、遠くの轟きは寄せては返す
  const peal = filter(noise(sec, r), 'lp', 2.6);
  return level(shape(out, (t) => (t < 0.12 ? 1 : 1 - Math.min(1, (t - 0.12) / 0.3) * 0.5 + Math.min(1.5, 34 * Math.abs(peal[Math.min(peal.length - 1, Math.floor(t * RATE))])))), 1);
}

/**
 * 電気の火花が続けて飛ぶ「バチバチ、ジジジ」。交流の山ごとに空気が破れるので、毎秒100回の粒が並ぶ。
 * 粒は強さも間も不ぞろいで、ときどき途切れる。on は秒から放電の強さを返す
 */
export function arcing(r: Rng, sec: number, on: (t: number) => number): Wave {
  const out = wave(sec);
  const hold = filter(noise(sec, r), 'lp', 18);
  for (let t = 0; t < sec; t += (1 / 100) * (0.82 + r() * 0.36)) {
    const g = on(t);
    // 弧が切れている間は、鳴らない
    if (g < 0.01 || hold[Math.floor(t * RATE)] < -0.012) continue;
    const n = 1 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const w = wave(0.009);
      add(w, crack(0.00012 + r() * 0.0002), 0, 1.2);
      add(w, filter(decay(noise(0.009, r), 0.0007 + r() * 0.0016, 0.00005), 'bp', 1800 + r() * 4200, 0.6), 0, 1.5);
      add(out, w, t + r() * 0.004, g * (0.25 + r() ** 2));
    }
  }
  return out;
}

/** 熱で鉄が溶けて泡立つ「ジュッ」。細かく弾けながら静まる */
export function sizzle(r: Rng, sec: number, tau: number): Wave {
  const boil = filter(noise(sec, r), 'lp', 70);
  const w = shape(filter(noise(sec, r), 'bp', (t) => 5200 * Math.exp(-t / (tau * 2.5)) + 1500, 0.6), (t) => Math.min(1, t / 0.05) * Math.exp(-t / tau) * (0.3 + 11 * Math.abs(boil[Math.min(boil.length - 1, Math.floor(t * RATE))])));
  return add(w, scatter(sec, r, (t) => 120 * Math.exp(-t / tau), () => boom(700 + r() * 900, 1500 + r() * 1500, 0.004, 0.02), (t) => Math.exp(-t / tau)), 0, 0.3);
}

/** 1 の間隔で、音のない所から滑らかに立ち上げて下ろす */
export const swell = (up: number, hold: number, down: number) => (t: number) =>
  t < up ? (t / up) ** 2 : t < up + hold ? 1 : Math.exp(-(t - up - hold) / down);
