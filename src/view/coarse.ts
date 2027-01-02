import * as THREE from 'three';
import { moldOf } from './afterimage';
import type { Mech } from './mechModel';

/** 粗くした機体。solid は体の頂点の数で、その後ろに刃の跡の分が続く */
export interface Coarse {
  count: number;
  solid: number;
  index: THREE.BufferAttribute;
  /** いまの関節の向きで、頂点の位置と明るさ（-1〜1）を計算する。back は、世界から足元を基準にした向きへ直す行列 */
  bake: (root: THREE.Object3D, back: THREE.Matrix4, at: Float32Array, shade: Float32Array) => void;
}
/** 左後ろの上からの光 */
const LIGHT = new THREE.Vector3(-0.25, 0.85, 0.45).normalize();

/** 升目の大きさを決めて、頂点を寄せる */
function gather(geo: THREE.BufferGeometry, parts: number, grid: number) {
  const p = geo.getAttribute('position');
  const q = geo.getAttribute('normal');
  const own = geo.getAttribute('skinIndex');
  const boxes = Array.from({ length: parts }, () => new THREE.Box3());
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) boxes[own.getX(i)].expandByPoint(v.fromBufferAttribute(p, i));
  const size = boxes.map((b) => b.getSize(new THREE.Vector3()));
  const mid = boxes.map((b) => b.getCenter(new THREE.Vector3()));
  const cells = new Map<string, number>();
  const best: number[] = [];
  const part: number[] = [];
  const rest: number[] = [];
  const nor: number[] = [];
  const to = new Int32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const k = own.getX(i);
    v.fromBufferAttribute(p, i);
    const snap = (a: 'x' | 'y' | 'z') => Math.round(((v[a] - boxes[k].min[a]) / (size[k][a] || 1)) * Math.max(1, Math.round(size[k][a] / grid)));
    const key = `${k}:${snap('x')}:${snap('y')}:${snap('z')}`;
    let c = cells.get(key);
    if (c === undefined) {
      cells.set(key, (c = part.length));
      part.push(k);
      best.push(-1);
      rest.push(0, 0, 0);
      nor.push(0, 0, 0);
    }
    to[i] = c;
    const far = v.distanceToSquared(mid[k]);
    if (far > best[c]) {
      best[c] = far;
      v.toArray(rest, c * 3);
    }
    nor[c * 3] += q.getX(i);
    nor[c * 3 + 1] += q.getY(i);
    nor[c * 3 + 2] += q.getZ(i);
  }
  for (let i = 0; i < part.length; i++) v.fromArray(nor, i * 3).normalize().toArray(nor, i * 3);
  const index: number[] = [];
  const seen = new Set<string>();
  const from = geo.index!;
  for (let i = 0; i < from.count; i += 3) {
    const t = [to[from.getX(i)], to[from.getX(i + 1)], to[from.getX(i + 2)]];
    if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
    // 両面を描くので、同じ3点の面は向きが違っても1枚でよい
    const key = [...t].sort((a, b) => a - b).join();
    if (seen.has(key)) continue;
    seen.add(key);
    index.push(...t);
  }
  return { rest, nor, part, index };
}

/**
 * 機体の面を、部品ごとに升目へ寄せて most 枚より少なくする。同じ升に入った頂点は1つになり、つぶれた面は消える。
 * 升の数は部品の縦、横、奥でそれぞれ割り切れるように決め、升ごとに中心からいちばん遠い点を残す。太さと輪郭が先まで残り、刃も細らない
 */
export function coarse(mech: Mech, most: number, trail: number): Coarse {
  const { geo, parts } = moldOf(mech);
  // 枚数は升目の大きさでなめらかに変わらないので、細かい方から少しずつ広げて探す
  let grid = 0.25;
  let body = gather(geo, parts.length, grid);
  while (body.index.length / 3 > most - (trail - 1) * 4 && grid < 4) body = gather(geo, parts.length, (grid *= 1.06));
  geo.dispose();
  const { rest, nor, part, index } = body;
  const solid = part.length;
  // 刃の跡。裏からも見えるよう、両面を張る
  for (let i = 0; i < trail - 1; i++) {
    const a = solid + i * 2;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const count = solid + trail * 2;
  const mats = parts.map(() => new THREE.Matrix4());
  return {
    count, solid,
    index: count > 65535 ? new THREE.Uint32BufferAttribute(index, 1) : new THREE.Uint16BufferAttribute(index, 1),
    bake(root, back, at, shade) {
      parts.forEach((k, i) => {
        // 壊れて外れた装備は写さない
        let o: THREE.Object3D | null = k.o;
        while (o && o !== root) o = o.visible ? o.parent : null;
        if (o) mats[i].multiplyMatrices(back, k.o.matrixWorld);
        else mats[i].makeScale(0, 0, 0);
      });
      for (let i = 0, j = 0; i < solid; i++, j += 3) {
        const e = mats[part[i]].elements;
        const [x, y, z] = [rest[j], rest[j + 1], rest[j + 2]];
        at[j] = e[0] * x + e[4] * y + e[8] * z + e[12];
        at[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        at[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        const [a, b, c] = [nor[j], nor[j + 1], nor[j + 2]];
        // 大きさの倍率の分だけ、向きの長さを戻す
        const size = Math.hypot(e[0], e[1], e[2]) || 1;
        shade[i] = ((e[0] * a + e[4] * b + e[8] * c) * LIGHT.x + (e[1] * a + e[5] * b + e[9] * c) * LIGHT.y + (e[2] * a + e[6] * b + e[10] * c) * LIGHT.z) / size;
      }
    },
  };
}
