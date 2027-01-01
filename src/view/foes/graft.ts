import type { Rig, Shape } from '../frame';
import { held } from '../held';
import { cable, disc, join, loft, move, pair, rod, shell, slab, type V } from '../sculpt';
import { armor, box } from '../shapes';

/** 縦に立てた板。両面に同じ形を出す */
const leaf = (tone: Parameters<typeof slab>[0], pts: [number, number][], thick: number) => join([slab(tone, pts, thick / 2), slab(tone, pts.map(([x, y]): [number, number] => [-x, y]), thick / 2).rotateY(Math.PI)]);

export const gear = {
  armR: {
    // 継ぎ太刀。折れた刃を3枚、当て板とびょうで継ぐ。幅も色もそろわず、先は折れたまま
    graftBlade: (r: Rig, S: Shape) => {
      held(r, S, 'R', join([
        leaf('frame', [[-0.34, 0.15], [0.2, 0.15], [0.26, 2.3], [-0.36, 2.2]], 0.15),
        leaf('metal', [[0.16, 0.2], [0.42, 0.4], [0.5, 2.35], [0.22, 2.3]], 0.05),
        leaf('loot', [[-0.4, 1.95], [0.3, 2.1], [0.36, 4.3], [-0.3, 4.15]], 0.13),
        leaf('metal', [[0.26, 2.15], [0.56, 2.3], [0.54, 4.35], [0.32, 4.3]], 0.05),
        leaf('metal', [[-0.26, 3.9], [0.44, 4.0], [0.5, 5.6], [0.16, 6.35], [0.06, 5.7], [-0.22, 5.9]], 0.1),
        ...[2.15, 4.1].flatMap((y) => [
          leaf('lootMark', [[-0.46, y - 0.24], [0.3, y - 0.16], [0.3, y + 0.2], [-0.46, y + 0.12]], 0.24),
          ...[-0.3, 0.12].map((x) => disc('dark', 0.055, 0.3, 'z').translate(x, y, 0)),
        ]),
        loft('dark', [{ y: -0.06, w: 0.7, f: 0.2, e: 5 }, { y: 0.16, w: 0.6, f: 0.17, e: 5 }], 14),
        loft('dark', [{ y: -1.3, w: 0.15, f: 0.08 }, { y: 0, w: 0.17, f: 0.09 }], 10), disc('accent', 0.12, 0.12, 'y').translate(0, -1.25, 0),
      ]).rotateY(-Math.PI / 2).rotateX(Math.PI / 2), 0, 0.42, 5.6);
      r.hold.R = 'sword';
    },
  },
  armL: {
    // 蹴り砲。太く短い砲身に、反動を受け止める筒と大きな口
    kickCannon: (r: Rig, S: Shape) => {
      held(r, S, 'L', join([
        shell('sub', [{ y: -0.9, w: 0.46, f: 0.28, b: 0.3, e: 4 }, { y: -0.3, w: 0.66, f: 0.36, b: 0.42, e: 4 }, { y: 0.5, w: 0.62, f: 0.34, b: 0.4, e: 4 }, { y: 0.56, w: 0.5, f: 0.28, b: 0.3, e: 4, c: 'dark' }], 16),
        loft('frame', [{ y: 0.5, w: 0.5, f: 0.25, e: 2 }, { y: 1.3, w: 0.46, f: 0.23, e: 2 }, { y: 1.33, w: 0.66, f: 0.33, e: 3, c: 'metal' }, { y: 1.55, w: 0.66, f: 0.33, e: 3, c: 'metal' }, { y: 1.58, w: 0.52, f: 0.26, e: 2, c: 'dark' }, { y: 1.68, w: 0.52, f: 0.26, e: 2, c: 'dark' }, { y: 1.72, w: 0.78, f: 0.39, e: 3, c: 'metal' }, { y: 2.05, w: 0.86, f: 0.43, e: 3, c: 'metal' }, { y: 2.06, w: 0.56, f: 0.28, e: 2, c: 'dark' }], 16),
        ...pair(join([move(disc('metal', 0.08, 1.5, 'y'), 0.3, 0.55, -0.3), move(disc('accent', 0.12, 0.3, 'y'), 0.3, 0.1, -0.3)])),
        move(slab('accent', [[-0.16, 0.3], [0.16, 0.24], [0.16, -0.26], [-0.16, -0.32]], 0.04), 0.34, -0.05, 0, 0, Math.PI / 2),
      ]).rotateX(Math.PI / 2).scale(1.08, 1.08, 1.08), 0.4, 0.1, 2.3);
    },
  },
  head: {
    // 頭は失われている。首の付け根に、見張りの目だけを柱で立てる
    stalk: (r: Rig) => {
      r.geo.head = [];
      r.lights.splice(0, r.lights.length, ...r.lights.filter((l) => l.joint !== 'head'));
      const a: V = [0.1, 0.5, 0.02];
      r.add('head', loft('dark', [{ y: -0.14, w: 0.44, f: 0.24 }, { y: 0.04, w: 0.36, f: 0.2 }]), rod('metal', [-0.05, 0, 0], a, 0.07), rod('frame', [0.14, 0, -0.08], [0.16, 0.4, -0.06], 0.04),
        move(disc('sub', 0.19, 0.42, 'z'), a[0], a[1], 0.04), move(disc('metal', 0.215, 0.08, 'z'), a[0], a[1], 0.22),
        cable('accent', [-0.16, 0, -0.1], [0.04, 0.46, -0.16], [-0.2, 0.1, -0.1], 0.035));
      r.glow('head', [a[0], a[1], 0.27], [0.24, 0.24, 0.03]);
    },
  },
  shoulder: {
    // 左だけに大きな肩、右は骨組みに帯を巻いただけ。別々の機体から来た
    oddShoulder: (r: Rig, S: Shape) => {
      r.drop('padL');
      r.drop('padR');
      const L = S.limb;
      r.add('shoulderL', move(shell('sub', [{ y: -0.7, w: 0.9 * L, f: 0.56, b: 0.52, e: 4 }, { y: -0.2, w: 1.0 * L, f: 0.64, b: 0.6, e: 4 }, { y: 0.34, w: 0.78 * L, f: 0.5, b: 0.46, e: 4 }, { y: 0.52, w: 0.4 * L, f: 0.26, b: 0.24, e: 4 }], 18), 0.3, 0.05, 0, 0, 0, 0.14),
        move(slab('accent', [[-0.34, 0.1], [0.34, 0.16], [0.34, -0.04], [-0.34, -0.1]], 0.05), 0.8 * L, -0.1, 0, 0, Math.PI / 2, 0.1));
      r.add('shoulderR', ...[0.1, -0.32, -0.66].map((y) => move(disc('accent', 0.25 * L, 0.14, 'y', 'metal'), 0, y, 0)), move(slab('main', [[-0.24, 0.3], [0.2, 0.36], [0.26, -0.3], [-0.14, -0.44]], 0.07), -0.34 * L, 0, 0, 0, -Math.PI / 2, 0.1));
    },
  },
  back: {
    // 弾の入った太鼓。右の背から、砲へ帯でつながる
    shellDrum: (r: Rig, S: Shape) => {
      const q = S.W;
      r.drop('backPack');
      r.add('chest', loft('frame', [{ y: -0.3, w: 0.9 * q, f: 0.16 }, { y: 0.9, w: 1.0 * q, f: 0.18 }]).translate(0, 0.1, -0.72),
        move(disc('sub', 0.62, 0.7, 'x', 'metal'), 0.2 * q, 0.7, -1.15), move(disc('accent', 0.64, 0.12, 'x'), 0.2 * q, 0.7, -1.15),
        ...[0, 1, 2].map((i) => move(disc('metal', 0.15, 0.86, 'x'), 0.2 * q, 0.7 + Math.sin(i * 2.1) * 0.34, -1.15 + Math.cos(i * 2.1) * 0.34)),
        cable('dark', [0.55 * q, 0.5, -1.1], [0.95 * q, 0.5, -0.2], [0.5, -0.5, -0.3], 0.13),
        ...pair(rod('metal', [0.35 * q, 0.0, -0.7], [0.5 * q, -0.5, -1.05], 0.1, 0.16)));
      r.nozzles.length = 0;
      r.jet('chest', [0.5 * q, -0.55, -1.1]);
    },
  },
};

/** 継ぎ金。当て板をびょうで留めた、幅の違う鉄 */
export const mat = ([a, b, c]: string[]) => [
  armor(a, 1.7, 0.26, 0.9, -0.3, 0, 0, 0.94), armor(b, 1.3, 0.24, 0.7, 0.6, 0.2, 0.06, 0.92),
  ...[-0.05, 0.35].flatMap((x) => [-0.2, 0.25].map((z) => box(c, 0.16, 0.14, 0.16, x, 0.38, z))),
];
