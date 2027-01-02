import type { PilotType, UpperId } from '../core/arts';
import type { Rig, Shape } from './frame';
import { along, join, move, pair, slab, type V } from './sculpt';

/**
 * スキルを出す器官。タイプごとに決まっていて、装備を替えても付いたまま残る。
 * 遠くからでも何使いか分かるよう、機体の外へはみ出す形にし、灯の色もタイプの色にそろえる
 */
/** 背中に浮かぶ輪の中心 */
const RING = { y: 1.35, z: -1.85 };
export const ringAt = (r: Rig, tilt = 0) => RING.z - (r.live.some((l) => l.slot !== 'waist' && !l.slot?.startsWith('arm')) ? (tilt ? 1.3 : 0.8) : 0);
/** 切れ目のある輪。lit 個おきに灯を入れる */
export function ring(r: Rig, R: number, n: number, wide: number, lit: number, tone: 'main' | 'sub' | 'accent' | 'metal' | 'dark', tilt = 0) {
  // 背や肩の布を付けている間は、布が輪を突き抜けないよう、後ろへ離す
  const z = ringAt(r, tilt);
  const at = (x: number, h: number): [number, number, number] => [x, RING.y + h * Math.cos(tilt), z + h * Math.sin(tilt)];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const p = at(Math.sin(a) * R, Math.cos(a) * R);
    if (lit && i % lit === lit >> 1) {
      const w = ((Math.PI * 2 * R) / n) * 0.34;
      const t = [Math.cos(a) * w, -Math.sin(a) * w * Math.cos(tilt), -Math.sin(a) * w * Math.sin(tilt)];
      r.streak('chest', [p[0] - t[0], p[1] - t[1], p[2] - t[2]], [p[0] + t[0], p[1] + t[1], p[2] + t[2]], 0.09);
      continue;
    }
    const w = ((Math.PI * 2 * R) / n) * 0.4;
    r.add('chest', slab(tone, [[-w, wide], [w, wide], [w * 0.82, -wide], [-w * 0.82, -wide]], 0.14).rotateZ(-a).rotateX(tilt).translate(...p));
  }
}

/** 途中までの輪を、光の節だけで描く。a0 から a1 まで（度。0 が真上、機体の左が正） */
function arc(r: Rig, R: number, n: number, a0: number, a1: number, wide: number) {
  const z = ringAt(r) - 0.12;
  for (let i = 0; i < n; i++) {
    const a = ((a0 + ((a1 - a0) * (i + 0.5)) / n) * Math.PI) / 180;
    const w = ((((a1 - a0) * Math.PI) / 180) * R * 0.34) / n;
    const [x, y] = [Math.sin(a) * R, RING.y + Math.cos(a) * R];
    r.streak('chest', [x - Math.cos(a) * w, y + Math.sin(a) * w, z], [x + Math.cos(a) * w, y - Math.sin(a) * w, z], wide);
  }
}

/** 左右一対の細長い板。根元が太く、先へ向けて鋭くなる */
export function vane(r: Rig, a: V, b: V, w: number, tone: 'dark' | 'metal' = 'dark') {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(d[0], d[1], d[2]);
  const on = (t: number): V => [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t];
  const pts: [number, number][] = [[-w * 0.35, -l / 2], [w * 0.55, -l * 0.42], [w * 0.5, l * 0.12], [w * 0.12, l / 2], [-w * 0.1, l * 0.42], [-w * 0.55, -l * 0.1]];
  r.add('chest', ...pair(along(join([slab(tone, pts, 0.07), move(slab('metal', pts.map(([x, y]) => [x * 0.5, y * 0.55 - l * 0.18]), 0.05), 0, 0, 0.05)]), a, b)));
  // 光は先のほうだけ。根元まで光らせると、棒が光って見える
  const [p, q] = [on(0.42), on(0.96)];
  r.streak('chest', p, q, 0.045);
  r.streak('chest', [-p[0], p[1], p[2]], [-q[0], q[1], q[2]], 0.045);
}

/** 片側だけの板。hot は機体の右で縁が赤く、cold は左で角ばった結晶になる */
export function side(r: Rig, kind: 'hot' | 'cold', a: V, b: V, w: number) {
  const s = kind === 'hot' ? -1 : 1;
  const [p, q]: [V, V] = [[a[0] * s, a[1], a[2]], [b[0] * s, b[1], b[2]]];
  const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
  const on = (t: number, dx = 0): V => [p[0] + (q[0] - p[0]) * t + dx, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  if (kind === 'hot') {
    const pts: [number, number][] = [[-w * 0.5, -l / 2], [w * 0.5, -l / 2], [w * 0.62, l * 0.3], [w * 0.2, l / 2], [-w * 0.62, l * 0.36]];
    r.add('chest', along(slab('dark', pts, 0.09), p, q));
    for (const t of [0.45, 0.62, 0.79]) r.streak('chest', on(t, -w * 0.32), on(t + 0.09, w * 0.32), 0.07, '#ff6a2a');
  } else {
    const pts: [number, number][] = [[-w * 0.3, -l / 2], [w * 0.3, -l / 2], [w * 0.55, l * 0.08], [0, l / 2], [-w * 0.55, l * 0.02]];
    r.add('chest', along(slab('metal', pts, 0.1), p, q));
    r.streak('chest', on(0.35), on(0.98), 0.07, '#a8efff');
  }
}

/** 浮いている厚い板。k は大きさ、out は外への張り出し */
export function slabs(r: Rig, k: number, out: number, y = 0.35, z = -1.35) {
  const pts: [number, number][] = ([[-0.32, 0.95], [0.18, 1.12], [0.42, 0.7], [0.42, -0.55], [0.12, -1.15], [-0.36, -0.9]] as [number, number][]).map(([a, b]) => [a * k, b * k]);
  const x = 1.25 + out;
  r.add('chest', ...pair(move(slab('dark', pts, 0.24, [0.12, 0.05], 0.05), x, y, z, 0, Math.PI / 2 + 0.7, 0)), ...pair(move(slab('metal', pts.map(([a, b]) => [a * 0.62, b * 0.66]), 0.1, [0.12, 0.05]), x + 0.13, y, z - 0.12, 0, Math.PI / 2 + 0.7, 0)));
  for (const s of [-1, 1]) {
    r.streak('chest', [s * (x + 0.24), y - 0.62 * k, z - 0.2], [s * (x + 0.24), y + 0.7 * k, z - 0.2], 0.08);
    r.streak('chest', [s * (x + 0.02), y + 0.95 * k, z + 0.12], [s * (x + 0.3), y + 0.75 * k, z - 0.3], 0.06);
  }
}
/** 小さな子機。角ばった胴に、目が1つ */
export function bit(r: Rig, p: V, k: number, turn: number, tone: 'dark' | 'metal' = 'dark') {
  const body: [number, number][] = [[-0.9, 0.35], [-0.3, 0.8], [0.5, 0.8], [1.1, 0.1], [0.5, -0.6], [-0.6, -0.6]];
  r.add('chest', move(slab(tone, body.map(([a, b]) => [a * k, b * k]), k * 1.1, [0.2, 0.2], 0.03), p[0], p[1], p[2], 0.1, turn, 0.12), move(slab('metal', [[-k * 1.5, k * 0.2], [-k * 0.3, k * 0.35], [-k * 0.3, -k * 0.1]], 0.04), p[0], p[1] + k * 0.4, p[2] - k * 0.3, 0, turn, 0.4));
  r.glow('chest', [p[0] + Math.sin(turn) * k * 0.75, p[1] + k * 0.1, p[2] + Math.cos(turn) * k * 0.75], [k * 0.5, k * 0.5, 0.06]);
}

export const ORGANS: Record<PilotType, (r: Rig, S: Shape) => void> = {
  // 背中に浮かぶ輪。どこにもつながっていない
  gravity: (r) => ring(r, 1.5, 15, 0.12, 5, 'dark'),
  // 背中から後ろへ流れる、黒い放電板。縁の筋だけが光る
  thunder: (r) => {
    vane(r, [0.26, 0.95, -0.72], [0.62, 2.25, -1.95], 0.3);
    vane(r, [0.34, 0.75, -0.76], [1.18, 1.6, -2.05], 0.24);
  },
  // 右は赤熱した排気板、左は霜の結晶。左右で温度が違う
  thermal: (r) => {
    side(r, 'hot', [0.3, 0.95, -0.74], [0.85, 2.0, -1.9], 0.32);
    side(r, 'hot', [0.38, 0.7, -0.78], [1.3, 1.25, -1.95], 0.26);
    side(r, 'cold', [0.3, 0.95, -0.74], [0.8, 2.1, -1.75], 0.3);
    side(r, 'cold', [0.38, 0.75, -0.78], [1.35, 1.5, -1.8], 0.22);
    side(r, 'cold', [0.36, 0.5, -0.78], [1.1, 0.75, -1.75], 0.18);
  },
  // 腰の左右に浮く、分厚い盾の板。割れ目から光が漏れる
  bulwark: (r) => slabs(r, 1, 0),
  // 背中の後ろに並ぶ3つの子機。大きさも向きもそろわない
  tuner: (r) => {
    bit(r, [0.95, 2.05, -1.5], 0.26, 0.3);
    bit(r, [-1.15, 1.75, -1.6], 0.22, -0.5);
    bit(r, [-0.35, 2.55, -1.75], 0.18, 0.1);
  },
};
/** 上位タイプになると、元の器官の外側に光が足される。狩り場で後ろから見ても、なる前と見分けが付く */
export const UPPER_ORGANS: Record<UpperId, (r: Rig, S: Shape) => void> = {
  // 黒い輪の外に、もう1本、光だけの輪
  mikaboshi: (r) => arc(r, 1.95, 16, 0, 360, 0.11),
  // 左右へ2重に広がる、音の波のような弧
  kanade: (r) => {
    for (const s of [1, -1]) for (const [R, n, w] of [[1.75, 5, 0.17], [2.25, 6, 0.14]] as const) arc(r, R, n, s * 26, s * 104, w);
  },
};
