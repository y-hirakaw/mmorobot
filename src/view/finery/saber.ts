import type { Rig, Shape } from '../frame';
import { held } from '../held';
import { facets, join, loft, rod, type V } from '../sculpt';

/** 銀の細剣。刃の長さ、反りの深さ、根元の幅、峰の厚み */
const BLADE = { from: 0.1, to: 5.95, bow: 0.5, wide: 0.36, thick: 0.065 };

/** 反った刃。峰から稜線まではくすんだ銀、稜線から刃までは白く研いだ面 */
function blade() {
  const N = 22;
  const rows = Array.from({ length: N + 1 }, (_, i) => {
    const t = i / N;
    const y = BLADE.from + (BLADE.to - BLADE.from) * t;
    // 両端を柄の線に乗せ、真ん中を刃の側へふくらませる。残像は柄からまっすぐ先へ出るので、切っ先がずれない
    const x = BLADE.bow * Math.sin(Math.PI * t ** 0.85);
    const tip = Math.max(0, (t - 0.84) / 0.16);
    const w = BLADE.wide * (1 - 0.35 * t);
    const edge = x + w * (0.5 - tip ** 1.6);
    const back = x - w * 0.5;
    const ridge = back + (edge - back) * 0.38;
    const d = BLADE.thick * (1 - 0.3 * t) * (1 - tip ** 3);
    return { y, back, ridge, edge, d };
  });
  const sides = (a: 'back' | 'ridge', b: 'ridge' | 'edge'): V[][] => rows.slice(1).flatMap((q, i) => [1, -1].flatMap((s) => {
    const p = rows[i];
    const z = (k: string, r: typeof q) => s * (k === 'ridge' ? r.d : k === 'back' ? r.d * 0.5 : 0);
    const [A, B, C, D]: V[] = [[p[a], p.y, z(a, p)], [p[b], p.y, z(b, p)], [q[b], q.y, z(b, q)], [q[a], q.y, z(a, q)]];
    return s > 0 ? [[A, B, C], [A, C, D]] : [[A, C, B], [A, D, C]];
  }));
  const spine: V[][] = rows.slice(1).flatMap((q, i) => {
    const p = rows[i];
    const [A, B, C, D]: V[] = [[p.back, p.y, p.d * 0.5], [p.back, p.y, -p.d * 0.5], [q.back, q.y, -q.d * 0.5], [q.back, q.y, q.d * 0.5]];
    return [[A, C, B], [A, D, C]];
  });
  return [facets('main', [...sides('back', 'ridge'), ...spine], undefined, 0.3), facets('accent', sides('ridge', 'edge'), undefined, 0.3)];
}

/** 曲がった銀の帯。点ごとに太さを変える */
const band = (pts: [number, number, number][]) => pts.slice(1).map(([x, y, w], i) => rod('main', [pts[i][0], pts[i][1], 0], [x, y, 0], pts[i][2], w));

export function saber(r: Rig, S: Shape) {
  held(r, S, 'R', join([
    ...blade(),
    // つばは、つるのように巻いた1本の帯。刃の側は柄頭まで回って拳を覆い、峰の側は刃に沿って跳ねる
    ...band([[0.06, -1.16, 0.036], [0.34, -1.08, 0.05], [0.56, -0.76, 0.061], [0.6, -0.36, 0.065], [0.44, -0.02, 0.072], [0.12, 0.1, 0.079], [-0.22, 0.1, 0.072], [-0.46, 0.24, 0.054], [-0.52, 0.5, 0.036], [-0.4, 0.68, 0.014]]),
    loft('main', [{ y: -0.02, w: 0.34, f: 0.11, e: 2 }, { y: 0.12, w: 0.4, f: 0.13, e: 2 }, { y: 0.3, w: 0.24, f: 0.09, e: 2 }], 14, 1),
    // 黒い柄に、白い糸を3か所だけ巻く
    loft('dark', [{ y: -1.1, w: 0.13, f: 0.065, e: 2 }, { y: -0.5, w: 0.16, f: 0.08, e: 2 }, { y: 0, w: 0.14, f: 0.07, e: 2 }], 10, 1),
    ...[-0.24, -0.56, -0.88].map((y) => loft('accent', [{ y: y - 0.04, w: 0.19, f: 0.095, e: 2 }, { y: y + 0.04, w: 0.19, f: 0.095, e: 2 }], 10, 1)),
    loft('main', [{ y: -1.3, w: 0.08, f: 0.04, e: 2 }, { y: -1.2, w: 0.22, f: 0.11, e: 2 }, { y: -1.06, w: 0.16, f: 0.08, e: 2 }], 12, 1),
  ]).rotateY(-Math.PI / 2).rotateX(Math.PI / 2), 0, 0.42, 5.8);
  r.hold.R = 'sword';
  r.trail = 'silver';
}
