import { clamp } from '../core/math';

/**
 * 人の歩きと走り。関節の角度は、歩行と走行の計測でよく見る形を写した表から取り、
 * 地面に着いている間は、足が滑らない位置へ脚を曲げ直す。角度はどれも X 軸まわりで、前へ振ると負、足先が下がると正
 */
type Points = [number, number][];
/** 一周してつながる、なめらかな曲線。[周期の中の時刻 0〜1, 値] */
function loop(points: Points) {
  const n = points.length;
  const at = (i: number): [number, number] => {
    const k = Math.floor(i / n);
    const [t, v] = points[i - k * n];
    return [t + k, v];
  };
  return (t: number) => {
    const u = t - Math.floor(t);
    let i = n - 1;
    while (i > 0 && points[i][0] > u) i--;
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const w = c[0] - b[0];
    const s = (u - b[0]) / w;
    const m0 = ((c[1] - a[1]) / (c[0] - a[0])) * w;
    const m1 = ((d[1] - b[1]) / (d[0] - b[0])) * w;
    const [s2, s3] = [s * s, s * s * s];
    return (2 * s3 - 3 * s2 + 1) * b[1] + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * c[1] + (s3 - s2) * m1;
  };
}
/** 表は度で書く。時刻 0 が、足が前で地面に着く瞬間。toe は、つま先が離れる時刻 */
interface Style { toe: number; hip: (t: number) => number; knee: (t: number) => number; foot: (t: number) => number }
const WALK: Style = {
  toe: 0.62,
  hip: loop([[0, 27], [0.12, 22], [0.3, 4], [0.5, -13], [0.62, -7], [0.76, 20], [0.88, 30]]),
  knee: loop([[0, 5], [0.12, 17], [0.34, 6], [0.5, 12], [0.62, 40], [0.73, 62], [0.88, 24]]),
  foot: loop([[0, -18], [0.09, 0], [0.36, 0], [0.5, 22], [0.62, 58], [0.75, 38], [0.9, -8]]),
};
const RUN: Style = {
  toe: 0.35,
  hip: loop([[0, 38], [0.15, 20], [0.35, -14], [0.46, -12], [0.64, 30], [0.79, 62], [0.92, 50]]),
  knee: loop([[0, 20], [0.15, 42], [0.35, 18], [0.5, 78], [0.63, 112], [0.77, 92], [0.92, 32]]),
  foot: loop([[0, -4], [0.07, 0], [0.18, 4], [0.35, 58], [0.5, 96], [0.63, 100], [0.8, 34], [0.93, 0]]),
};
const RAD = Math.PI / 180;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const soft = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
/** 足首から、つま先の付け根まで（m）。かかとが上がるとき、ここを軸に回る */
const TOE = 0.11;

export interface Leg { thigh: number; knee: number; foot: number }
export interface Stride {
  /** 1秒に何周するか。左右1歩ずつで1周 */
  rate: number;
  /** 足が地面に着いている割合 */
  stance: number;
  /** 着いている間に、体が進む距離 */
  reach: number;
  run: number;
}

/** 速さ（m/秒）から、歩幅と足の運びを決める。脚の届く距離より長くは地面に着けない */
export function strideOf(speed: number, leg: number): Stride {
  const run = soft((speed - 2.2) / 1.4);
  const steps = mix(speed / (0.34 + 0.17 * speed), 2.65 + 0.19 * Math.max(0, speed - 3), run);
  const rate = Math.max(0.35, steps / 2);
  const most = leg * mix(0.86, 1.04, run);
  const stance = Math.min(mix(0.62, 0.36, run), (most * rate) / Math.max(0.3, speed));
  return { rate, stance, reach: (speed * stance) / rate, run };
}

/** 腰の高さ。低いのは片足で踏みしめたとき、高いのは走って両足が離れたとき */
export function hipAt(phase: number, s: Stride, leg: number, sole: number): number {
  const mid = Math.cos((phase - s.stance / 2) * Math.PI * 4);
  const walk = leg * 0.972 + mid * 0.012;
  const run = leg * 0.925 - mid * (0.028 + 0.012 * clamp(1 - s.stance * 2.4, 0, 1));
  return mix(walk, run, s.run) + sole;
}

/** その瞬間の片脚の形。phase 0 で足が前に着く。hip は腰の高さ */
export function legAt(phase: number, s: Stride, hip: number, thigh: number, shin: number, sole: number): Leg {
  const t = phase - Math.floor(phase);
  const down = t < s.stance;
  /** 腰から見た足首の位置 [前後, 上下] と、足の傾き */
  const table = (st: Style, u: number): [number, number, number] => {
    const h = st.hip(u) * RAD;
    const k = h - st.knee(u) * RAD;
    return [thigh * Math.sin(h) + shin * Math.sin(k), -thigh * Math.cos(h) - shin * Math.cos(k), st.foot(u) * RAD];
  };
  const both = (u: number): [number, number, number] => {
    const a = table(WALK, down ? u * WALK.toe : WALK.toe + u * (1 - WALK.toe));
    const b = table(RUN, down ? u * RUN.toe : RUN.toe + u * (1 - RUN.toe));
    return [mix(a[0], b[0], s.run), mix(a[1], b[1], s.run), mix(a[2], b[2], s.run)];
  };
  /** 地面に着いている足首の位置。体が進む分だけ、まっすぐ後ろへ流れる */
  const ground = (u: number, tilt: number): [number, number] => {
    const up = Math.max(0, tilt);
    const heel = Math.max(0, -tilt);
    return [s.reach * (mix(0.47, 0.4, s.run) - u) + TOE * (1 - Math.cos(up)), sole - hip + TOE * Math.sin(up) + 0.05 * Math.sin(heel)];
  };
  let z: number;
  let y: number;
  let tilt: number;
  if (down) {
    const u = t / s.stance;
    tilt = both(u)[2];
    [z, y] = ground(u, tilt);
  } else {
    // 浮いている間は表の形をなぞり、両端だけを地面の位置へ寄せる
    const u = (t - s.stance) / (1 - s.stance);
    const [az, ay, at] = both(u);
    const [a0, b0, t0] = both(0);
    const [a1, b1, t1] = both(1 - 1e-6);
    const [g0, h0] = ground(1, t0);
    const [g1, h1] = ground(0, t1);
    const k = soft(u);
    z = az + mix(g0 - a0, g1 - a1, k);
    y = ay + mix(h0 - b0, h1 - b1, k);
    tilt = at;
    // 足先が地面をこすらない高さを保つ
    y = Math.max(y, sole - hip + TOE * Math.sin(Math.max(0, tilt)) + 0.02 * Math.sin(u * Math.PI));
  }
  // 2本の骨で、その位置へ届かせる
  const d = clamp(Math.hypot(z, y), Math.abs(thigh - shin) + 0.02, thigh + shin - 0.003);
  const way = Math.atan2(-z, -y);
  const a = way - Math.acos(clamp((thigh * thigh + d * d - shin * shin) / (2 * thigh * d), -1, 1));
  const k = Math.PI - Math.acos(clamp((thigh * thigh + shin * shin - d * d) / (2 * thigh * shin), -1, 1));
  return { thigh: a, knee: k, foot: tilt - a - k };
}
