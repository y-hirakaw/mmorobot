import * as THREE from 'three';
import type { Rig, Shape } from '../frame';
import { facets, loft, move, rod, disc, type V } from '../sculpt';

/**
 * 継ぎ白磁の胴。丸い壺を1つ、そのまま胸にかぶせた形。
 * 面は1つだけにして段も継ぎ目も付けず、割れた跡の金継ぎと、失くしたかけらの穴だけで見せる
 */

/** 壺の断面。高さ、幅の半分、前、後ろ。間はなめらかにつなぐ */
const PROFILE: [number, number, number, number][] = [[-0.04, 0.3, 0.33, 0.28], [0.12, 0.45, 0.52, 0.36], [0.38, 0.69, 0.84, 0.45], [0.68, 0.81, 0.95, 0.5], [0.92, 0.74, 0.78, 0.47], [1.06, 0.53, 0.52, 0.41], [1.15, 0.41, 0.38, 0.36]];
const curve = new THREE.CatmullRomCurve3(PROFILE.map(([y, w, f]) => new THREE.Vector3(w, y, f)));
const backs = new THREE.CatmullRomCurve3(PROFILE.map(([y, , , b]) => new THREE.Vector3(b, y, 0)));
/** 壺の面の点。a は正面から左への角度、v は下から上（0〜1）。out は面から離す幅 */
const on = (W: number) => (a: number, v: number, out = 0): V => {
  const c = curve.getPoint(v);
  const z = Math.cos(a);
  return [Math.sin(a) * (c.x * W + out), c.y, z * ((z > 0 ? c.z : backs.getPoint(v).x) + out)];
};

type P = [number, number];
/** 失くしたかけら。左の脇腹から前へ。角度と高さで書き、左回りに並べた出っ張った形 */
const SHARD: P[] = [[0.34, 0.5], [0.56, 0.25], [1.06, 0.2], [1.3, 0.42], [0.86, 0.62]];
/** 割れ目。かけらの角から走って、枝分かれする */
const CRACKS: P[][] = [
  [[0.34, 0.5], [0.12, 0.58], [-0.14, 0.55], [-0.36, 0.68], [-0.66, 0.72], [-0.84, 0.88], [-1.2, 0.97]],
  [[-0.14, 0.55], [-0.28, 0.38], [-0.22, 0.24], [-0.4, 0.03]],
  [[0.86, 0.62], [0.76, 0.76], [0.52, 0.86], [0.5, 1]],
  [[-0.66, 0.72], [-0.98, 0.56], [-1.44, 0.5], [-1.9, 0.6]],
  [[1.3, 0.42], [1.7, 0.5], [2.1, 0.44], [2.36, 0.62], [2.8, 0.7], [3.3, 0.78], [3.78, 0.72], [4.2, 0.82]],
  [[2.36, 0.62], [2.5, 0.82], [2.46, 1]],
];

/** 三角形から、出っ張った多角形の中を切り取って除く */
function outside(tri: P[], hole: P[]): P[][] {
  const kept: P[][] = [];
  let rest = tri;
  for (let i = 0; i < hole.length && rest.length > 2; i++) {
    const [a, b] = [hole[i], hole[(i + 1) % hole.length]];
    const side = (p: P) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const part = (sign: number) => rest.flatMap((p, k): P[] => {
      const q = rest[(k + 1) % rest.length];
      const [s, t] = [side(p) * sign, side(q) * sign];
      const cut: P[] = s * t < 0 ? [[p[0] + ((q[0] - p[0]) * s) / (s - t), p[1] + ((q[1] - p[1]) * s) / (s - t)]] : [];
      return s >= 0 ? [p, ...cut] : cut;
    });
    const out = part(-1);
    if (out.length > 2) kept.push(out);
    rest = part(1);
  }
  return kept.flatMap((g) => g.slice(2).map((p, k) => [g[0], g[k + 1], p]));
}

export function vessel(r: Rig, S: Shape) {
  const at = on(S.W);
  const [nu, nv] = [44, 22];
  const flat: P[][] = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const [a, b] = [-Math.PI + (i / nu) * Math.PI * 2, -Math.PI + ((i + 1) / nu) * Math.PI * 2];
    const [c, d] = [j / nv, (j + 1) / nv];
    for (const t of [[[a, c], [b, c], [b, d]], [[a, c], [b, d], [a, d]]] as P[][]) {
      const near = t.some(([x]) => x > 0 && x < 1.6);
      flat.push(...(near ? outside(t, SHARD) : [t]));
    }
  }
  r.drop('chestShell');
  // すそへ向けて、釉薬の陰を少し落とす
  const glaze = ([, y]: V) => Math.min(1, 0.8 + Math.max(0, y) * 0.5);
  const skin = facets('main', flat.map((t) => t.map(([a, v]) => at(a, v))), glaze, 1);
  // 厚みの裏側。穴の奥に見える
  const inner = facets('dark', flat.map((t) => [t[0], t[2], t[1]].map(([a, v]) => at(a, v, -0.07))));
  // 穴は、縁から奥までふさいだくぼみにする。壁を立てるだけでは、横から見たときに壁の脇から噴射の光が透ける
  const core: P = [SHARD.reduce((n, p) => n + p[0], 0) / SHARD.length, SHARD.reduce((n, p) => n + p[1], 0) / SHARD.length];
  const deep = (p: P, k: number, out: number) => at(core[0] + (p[0] - core[0]) * k, core[1] + (p[1] - core[1]) * k, out);
  const RIM = 8;
  const edge = SHARD.flatMap((p, i) => Array.from({ length: RIM }, (_, k): P => { const q = SHARD[(i + 1) % SHARD.length]; return [p[0] + ((q[0] - p[0]) * k) / RIM, p[1] + ((q[1] - p[1]) * k) / RIM]; }));
  const DEPTH = -0.26;
  const pit = facets('dark', edge.flatMap((p, i) => {
    const q = edge[(i + 1) % edge.length];
    const [a, b, c, d] = [deep(p, 1.06, -0.01), deep(q, 1.06, -0.01), deep(q, 1.06, DEPTH), deep(p, 1.06, DEPTH)];
    return [[a, b, c], [a, c, d], [deep(core, 1, DEPTH), d, c]];
  }));
  // くぼみの中に、骨組みを3本見せる
  const bars = [0.3, 0.4, 0.5].map((v) => [0.48, 0.7, 0.92, 1.12].slice(0, v > 0.45 ? 3 : 4)).flatMap((list, i) => list.slice(1).map((a, k) => rod('metal', at(list[k], 0.3 + i * 0.1, DEPTH + 0.05), at(a, 0.3 + i * 0.1, DEPTH + 0.05), 0.04)));
  r.add('chest', skin, inner, pit, ...bars);
  // 金継ぎ。角と枝分かれでは、漆がたまって太くなる
  const line = (pts: P[], w: number, closed = false) => {
    const list = closed ? [...pts, pts[0]] : pts;
    list.slice(1).forEach((q, i) => {
      const p = list[i];
      const n = Math.max(2, Math.ceil(Math.hypot((q[0] - p[0]) * 0.8, q[1] - p[1]) / 0.1));
      const point = (k: number) => at(p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n, 0.004);
      for (let k = 0; k < n; k++) r.add('chest', rod('accent', point(k), point(k + 1), w * (k ? 0.85 : 1.15), w * (k === n - 1 ? 1.15 : 0.85)));
    });
  };
  line(SHARD, 0.042, true);
  CRACKS.forEach((c, i) => line(c, i ? 0.03 : 0.038));
  // 壺の口と底は、黒い漆の輪で受ける。白い面を1つに絞る
  const W = S.W;
  r.add('chest',
    loft('dark', [{ y: 1.1, w: 0.9 * W, f: 0.42, b: 0.4, e: 2 }, { y: 1.18, w: 0.94 * W, f: 0.44, b: 0.42, e: 2 }, { y: 1.24, w: 0.8 * W, f: 0.37, b: 0.37, e: 2 }], 24, 1),
    loft('dark', [{ y: -0.08, w: 0.62 * W, f: 0.36, b: 0.3, e: 2 }, { y: 0.0, w: 0.72 * W, f: 0.41, b: 0.34, e: 2 }, { y: 0.07, w: 0.7 * W, f: 0.4, b: 0.33, e: 2 }], 24, 1),
    move(disc('accent', 0.07, 0.06, 'z'), 0, 1.17, 0.45));
}
