import type * as THREE from 'three';

export interface Thin { at: Float32Array; index: Uint32Array }
/** 同じ型の敵は同じ形の部品を持つので、一度粗くした形を使い回す */
const shelf = new Map<string, Thin>();
const KEEP = 900;

/**
 * 形を升目へ寄せて粗くする。同じ升に入った頂点は1つになり、つぶれた面は消える。
 * 升の数は縦、横、奥でそれぞれ割り切れるように決め、升ごとに中心からいちばん遠い点を残すので、薄い板も細い棒も消えない
 */
export function thin(geo: THREE.BufferGeometry, grid: number): Thin {
  const p = geo.getAttribute('position');
  const a = p.array as Float32Array;
  const n = p.count;
  const from = geo.index;
  const marks = Array.from({ length: 12 }, (_, i) => a[Math.floor(((i + 0.5) / 12) * n * 3)].toFixed(4));
  const name = `${n}:${from?.count ?? 0}:${grid.toFixed(3)}:${marks}`;
  const had = shelf.get(name);
  if (had) return had;
  geo.boundingBox ?? geo.computeBoundingBox();
  const { min, max } = geo.boundingBox!;
  const low = [min.x, min.y, min.z];
  const size = [max.x - min.x, max.y - min.y, max.z - min.z];
  const cells = size.map((s) => Math.max(1, Math.round(s / grid)));
  const step = size.map((s, k) => cells[k] / (s || 1));
  const mid = low.map((v, k) => v + size[k] / 2);
  const seen = new Map<number, number>();
  const to = new Uint32Array(n);
  const at: number[] = [];
  const best: number[] = [];
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]];
    const key = Math.round((x - low[0]) * step[0]) + 4096 * (Math.round((y - low[1]) * step[1]) + 4096 * Math.round((z - low[2]) * step[2]));
    let c = seen.get(key);
    if (c === undefined) {
      seen.set(key, (c = best.length));
      best.push(-1);
      at.push(0, 0, 0);
    }
    to[i] = c;
    const far = (x - mid[0]) ** 2 + (y - mid[1]) ** 2 + (z - mid[2]) ** 2;
    if (far > best[c]) {
      best[c] = far;
      at[c * 3] = x;
      at[c * 3 + 1] = y;
      at[c * 3 + 2] = z;
    }
  }
  const index: number[] = [];
  const faces = new Set<number>();
  const m = from?.count ?? n;
  const many = best.length;
  for (let i = 0; i < m; i += 3) {
    const t = [0, 1, 2].map((k) => to[from ? from.getX(i + k) : i + k]);
    if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
    // 影は両面から落とすので、同じ3点の面は、向きが違っても1枚でよい
    const s = [...t].sort((u, v) => u - v);
    const key = (s[0] * many + s[1]) * many + s[2];
    if (faces.has(key)) continue;
    faces.add(key);
    index.push(...t);
  }
  const out = { at: new Float32Array(at), index: new Uint32Array(index) };
  if (shelf.size > KEEP) shelf.clear();
  shelf.set(name, out);
  return out;
}
