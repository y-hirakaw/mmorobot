import type { PilotType } from '../core/arts';
import type { Rig, Shape } from './frame';
import { along, join, move, pair, slab, type V } from './sculpt';

/**
 * スキルを出す器官。タイプごとに決まっていて、装備を替えても付いたまま残る。
 * 遠くからでも何使いか分かるよう、機体の外へはみ出す形にし、灯の色もタイプの色にそろえる
 */
/** 背中に浮かぶ輪の中心 */
const RING = { y: 1.35, z: -1.85 };
/** 切れ目のある輪。lit 個おきに灯を入れる */
export function ring(r: Rig, R: number, n: number, wide: number, lit: number, tone: 'main' | 'sub' | 'accent' | 'metal' | 'dark', tilt = 0) {
  const at = (x: number, h: number): [number, number, number] => [x, RING.y + h * Math.cos(tilt), RING.z + h * Math.sin(tilt)];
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
  bulwark: () => {},
  tuner: () => {},
};
