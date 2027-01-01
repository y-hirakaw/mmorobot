import type { Rig, Shape } from '../frame';
import type * as THREE from 'three';
import { along, disc, flip, join, move, nozzle, pair, shell, slab, type V } from '../sculpt';
import { armor, axle } from '../shapes';

/** 薄い羽の板。根元 a から先 b へ。表は黄色、縁に暗い芯、真ん中に細い光 */
const vane = (a: V, b: V, w: number, turn = 0) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const pts = (k: number, m: number): [number, number][] => [[-w * 0.32 * k, -l * 0.5 * m], [w * 0.3 * k, -l * 0.5 * m], [w * 0.62 * k, -l * 0.1], [w * 0.5 * k, l * 0.26 * m], [-w * 0.06 * k, l * 0.5 * m], [-w * 0.42 * k, l * 0.02]];
  const face = (g: THREE.BufferGeometry) => join([g, flip(g.clone().rotateY(Math.PI))]);
  return along(join([face(slab('dark', pts(1, 1), 0.05)), face(slab('sub', pts(0.84, 0.94), 0.1)), face(slab('accent', [[-0.03, -l * 0.34], [0.03, -l * 0.34], [0.02, l * 0.3], [-0.02, l * 0.3]], 0.13))]).rotateY(turn), a, b);
};

export const gear = {
  head: {
    // 後ろへ流れる2本の長い耳。ここで機械の音を聴く
    ears: (r: Rig) => {
      r.add('head',
        ...pair(vane([0.34, 0.42, -0.06], [0.72, 1.62, -1.3], 0.42, 0.5)), ...pair(vane([0.36, 0.2, -0.16], [0.66, 0.5, -1.25], 0.26, 0.5)),
        ...pair(move(disc('metal', 0.17, 0.16, 'x', 'accent'), 0.36, 0.34, 0)),
        // 額から頭の後ろへ通る1枚
        move(slab('sub', [[-0.2, -0.16], [0.2, -0.16], [0.16, 0.2], [0, 0.5], [-0.16, 0.2]], 0.09, [0.5, 0.2]), 0, 0.5, 0.32, -0.62),
      );
    },
  },
  shoulder: {
    // 左の肩から、扇のように開く5枚の羽。右は丸い当て板だけで、左右の重さがそろわない
    fan: (r: Rig, S: Shape) => {
      const x = 0.5 * S.limb;
      const root: V = [x + 0.12, 0.34, -0.3];
      r.add('shoulderL',
        move(shell('main', [{ y: -0.24, w: 0.66, f: 0.5 }, { y: 0.14, w: 0.62, f: 0.46 }, { y: 0.36, w: 0.34, f: 0.26 }]), 0.22, 0.16, 0, 0, 0, -0.14),
        move(disc('metal', 0.26, 0.34, 'x', 'accent'), x + 0.1, 0.32, -0.3),
        ...([[1.18, 2.5, 0.6], [0.72, 2.95, 0.66], [0.24, 2.75, 0.62], [-0.26, 2.2, 0.54], [-0.78, 1.65, 0.44]] as const).map(([up, l, w], i) => vane(root, [root[0] + 0.5 + i * 0.12, root[1] + Math.sin(up) * l, root[2] - Math.cos(up) * l * 0.8], w, 1.15)),
      );
      r.glow('shoulderL', [x + 0.3, 0.32, -0.3], [0.03, 0.2, 0.2]);
      r.add('shoulderR',
        move(shell('sub', [{ y: -0.34, w: 0.78, f: 0.56 }, { y: 0.06, w: 0.78, f: 0.54 }, { y: 0.32, w: 0.5, f: 0.36 }, { y: 0.42, w: 0.2, f: 0.16 }], 20), -0.3 * S.limb, 0.14, 0, 0, 0, 0.2),
        move(slab('dark', [[-0.3, 0.1], [0.3, 0.1], [0.26, -0.02], [-0.26, -0.02]], 0.05), -0.3 * S.limb - 0.38, -0.02, 0, 0, -Math.PI / 2, 0.1),
      );
    },
  },
  chest: {
    // 胸の前で合わさる、とがった黄色の襟
    lapel: (r: Rig, S: Shape) => {
      const q = S.W;
      r.add('chest',
        ...pair(move(slab('sub', [[0.02, -0.34], [0.3, -0.1], [0.66, 0.34], [0.6, 0.62], [0.24, 0.5], [0.04, 0.12]].map(([a, b]) => [a * q, b] as [number, number]), 0.12, [0.35, 0.06]), 0, 0.72, 0.62, -0.1)),
        move(slab('accent', [[-0.05, 0.16], [0.05, 0.16], [0.03, -0.3], [-0.03, -0.3]], 0.06), 0, 0.62, 0.78, -0.1),
        ...pair(along(slab('sub', [[-0.12, -0.4], [0.14, -0.4], [0.16, 0.14], [0.02, 0.46], [-0.1, 0.2]], 0.07), [0.34 * q, 1.0, 0.34], [0.5 * q, 1.72, 0.02])),
      );
    },
  },
  waist: {
    // 腰の両脇へ跳ねる板と、後ろの細い2枚
    flare: (r: Rig, S: Shape) => {
      const q = S.W;
      r.add('skirt',
        ...pair(vane([0.52 * q, 0.02, 0.02], [0.98 * q, -1.5, -0.34], 0.72, 1.2)),
        ...pair(vane([0.24 * q, 0.0, -0.36], [0.44 * q, -1.7, -1.0], 0.42, 0.1)),
      );
    },
  },
  legs: {
    // ひざ下で広がる長靴。かかとが高い
    boots: (r: Rig, S: Shape) => {
      const L = S.limb;
      const K = S.shin;
      r.both('shin',
        shell('sub', [{ y: -K * 0.98, w: 0.96 * L, f: 0.56 * L, b: 0.5 * L, k: 0.1 }, { y: -K * 0.62, w: 0.8 * L, f: 0.42 * L, b: 0.48 * L, k: 0.08 }, { y: -K * 0.24, w: 0.66 * L, f: 0.38 * L, b: 0.36 * L, k: 0.06 }, { y: K * 0.02, w: 0.5 * L, f: 0.36 * L, b: 0.2 * L }], 20),
        move(slab('dark', [[-0.07, 0.5], [0.07, 0.5], [0.12, -0.6], [-0.12, -0.6]].map(([a, b]) => [a * L, b * K * 0.6] as [number, number]), 0.06), 0, -K * 0.5, 0.45 * L, -0.08),
        move(slab('sub', [[-0.2, -0.16], [0.2, -0.16], [0.24, 0.1], [0, 0.44], [-0.24, 0.1]].map(([a, b]) => [a * L, b] as [number, number]), 0.12, [0.5, 0.1]), 0, K * 0.06, 0.38 * L, -0.16),
        nozzle([0, -K * 0.7, -0.5 * L], [0, -0.34, -0.16], 0.16 * L),
      );
    },
  },
};

/** 集音板。浅い皿に芯が立つ */
export const mat = ([a, b, c]: string[]) => [axle(a, 0.9, 0.2, 0, 0, 0), axle(b, 0.66, 0.26, 0.04, 0, 0), axle(c, 0.14, 0.8, 0.3, 0, 0), armor(b, 0.4, 0.5, 0.4, -0.3, -0.5, 0, 0.8)];
