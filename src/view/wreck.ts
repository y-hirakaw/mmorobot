import * as THREE from 'three';
import { makeRng } from '../core/math';
import type { Block } from '../core/world';
import { armor, box, paint } from './shapes';

const IRON = '#6a655d';
const PAINT = '#8a7c5c';
const RUST = '#8c4a2b';
const DARK = '#2a2624';

/** 倒れた巨砲。砲身を横たえ、左に砲尾、右に砲口がある。上の面の高さを、足場の高さにそろえる */
export function wreck(b: Block): THREE.BufferGeometry[] {
  const rng = makeRng(31);
  const g: THREE.BufferGeometry[] = [];
  const at = (k: number) => b.x - b.hx + k * b.hx * 2;
  /** 砲身の一節。a から c（0〜1）まで、太さ r。sink だけ上の面から下げる */
  const pipe = (color: string, a: number, c: number, r: number, r2 = r, sink = 0, open = false) => {
    const len = at(c) - at(a);
    const k = new THREE.CylinderGeometry(r2, r, len, 18, 1, open).rotateZ(-Math.PI / 2);
    g.push(paint(k.translate((at(a) + at(c)) / 2, b.h - Math.max(r, r2) - sink, b.z), color, 0.2));
  };
  // 砲尾。角ばった塊に、開いたままの尾栓
  g.push(armor(PAINT, 11, b.h, b.hz * 2, at(0.12), b.h / 2, b.z, 0.92, 0.94), box(DARK, 0.6, 4.6, 5, at(0.12) - 5.4, 4.6, b.z), armor(IRON, 1.4, 5.6, 6, at(0) - 1.2, 3.2, b.z + 4.4, 0.9, 0.9));
  for (const z of [-1, 1]) g.push(box(RUST, 8, 0.5, 0.3, at(0.12), 6.4, b.z + z * 4.5), box(DARK, 5, 1.6, 0.3, at(0.12), 3.2, b.z + z * 4.5));
  pipe(IRON, 0.2, 0.5, 4.2);
  for (const k of [0.25, 0.34, 0.43]) pipe(RUST, k, k + 0.02, 4.32, 4.32, -0.12);
  // 継ぎ目が裂け、先の節が少し落ちている
  pipe(DARK, 0.49, 0.54, 3.1, 3.1, 0.6);
  pipe(PAINT, 0.53, 0.92, 3.7, 3.4);
  pipe(RUST, 0.57, 0.59, 3.85, 3.85, -0.15);
  pipe(IRON, 0.91, 1, 4.0, 4.1, -0.5);
  pipe(DARK, 0.985, 1.002, 2.5, 2.5, 1.1);
  // 折れた支えと、砲身の下に寄った瓦礫
  for (const [k, z, h, tilt] of [[0.3, 6.5, 10, 0.5], [0.36, -6.8, 7, -0.7], [0.47, 6.2, 5, 1.1]] as const) g.push(box(IRON, 1.3, h, 1.5).rotateX(tilt).rotateZ(0.3).translate(at(k), h * 0.34, b.z + z));
  for (let i = 0; i < 46; i++) {
    const s = 0.8 + rng() ** 2 * 3.4;
    g.push(armor([IRON, RUST, PAINT, '#5b5146'][i % 4], s * 1.6, s, s * 1.2, 0, 0, 0, 0.5 + rng() * 0.4, 0.7).rotateY(rng() * 6).translate(at(0.16 + rng() * 0.84), s * 0.3, b.z + (rng() - 0.5) * (i % 3 ? 9 : 17)));
  }
  return g;
}
