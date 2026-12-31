import type { Rig, Shape } from '../frame';
import { held } from '../held';
import { cable, disc, join, loft, move, pair, rod, shell, slab } from '../sculpt';
import { armor, axle, box } from '../shapes';

/** 縦に立てた刃 */
const leaf = (tone: Parameters<typeof slab>[0], pts: [number, number][], thick: number) => join([slab(tone, pts, thick / 2), slab(tone, pts.map(([x, y]): [number, number] => [-x, y]), thick / 2).rotateY(Math.PI)]);

export const gear = {
  armR: {
    // 長刀。反りのある黒い刀身に、焼けた刃だけが明るい
    nodachi: (r: Rig, S: Shape) => {
      held(r, S, 'R', join([
        leaf('frame', [[-0.2, 0.1], [0.08, 0.1], [0.12, 2.6], [0.02, 5.0], [-0.34, 7.2], [-0.3, 5.0], [-0.17, 2.6]], 0.11),
        leaf('metal', [[0.06, 0.3], [0.2, 0.4], [0.25, 2.6], [0.14, 5.0], [-0.36, 7.5], [0.0, 5.0], [0.1, 2.6]], 0.05),
        // つばは四角く、柄は長い
        loft('dark', [{ y: -0.06, w: 0.62, f: 0.22, e: 6 }, { y: 0.12, w: 0.54, f: 0.19, e: 6 }], 14),
        loft('sub', [{ y: -1.75, w: 0.15, f: 0.08 }, { y: 0, w: 0.17, f: 0.09 }], 10), ...[-1.4, -1.0, -0.6].map((y) => disc('metal', 0.1, 0.07, 'y').translate(0, y, 0)),
      ]).rotateY(-Math.PI / 2).rotateX(Math.PI / 2), 0, 0.42, 5.6);
      r.hold.R = 'sword';
    },
  },
  back: {
    // 足りない力を外から足す筒。太さも長さもそろわず、管を後から継いでいる
    tanks: (r: Rig, S: Shape) => {
      const q = S.W;
      r.drop('backPack');
      r.nozzles.length = 0;
      r.jet('chest', [0.34 * q, -0.4, -1.1]);
      const tank = (x: number, y: number, h: number, w: number, tilt: number) => move(join([
        shell('main', [{ y: 0, w: w * 0.8, f: w * 0.4, e: 2.4 }, { y: 0.16, w, f: w / 2, e: 2.4 }, { y: h - 0.2, w, f: w / 2, e: 2.4 }, { y: h, w: w * 0.7, f: w * 0.35, e: 2.4 }], 16),
        ...[0.28, 0.7].map((k) => disc('accent', w * 0.53, 0.09, 'y', 'metal').translate(0, h * k, 0)), disc('metal', w * 0.2, 0.3, 'y').translate(0, h + 0.1, 0),
      ]), x, y, -1.05, 0.2, 0, tilt);
      r.add('chest', loft('frame', [{ y: -0.4, w: 0.9 * q, f: 0.16 }, { y: 1.0, w: 1.05 * q, f: 0.2 }]).translate(0, 0.2, -0.76),
        tank(0.62 * q, -0.3, 2.5, 0.62, -0.2), tank(0.1 * q, 0, 1.7, 0.5, -0.03), tank(-0.42 * q, -0.4, 2.1, 0.56, 0.16),
        cable('accent', [0.8 * q, 2.1, -1.4], [0.45 * q, 0.9, 0.35], [0.5, 0.5, 0], 0.07), cable('sub', [-0.6 * q, 1.7, -1.3], [-0.45 * q, 0.7, 0.4], [-0.5, 0.4, 0], 0.07), cable('metal', [0.1, 1.8, -1.3], [0.62 * q, -0.1, -1.2], [0, -0.3, -0.7], 0.05),
        ...pair(rod('metal', [0.3 * q, 0.1, -0.7], [0.55 * q, 1.3, -1.2], 0.05)));
      r.streak('chest', [0.79 * q, 0.35, -1.44], [0.98 * q, 1.35, -1.28], 0.1);
      r.streak('chest', [-0.52 * q, 0.2, -1.42], [-0.66 * q, 1.0, -1.26], 0.08);
    },
  },
};

/** 封印管。力を詰めた筒を、別の筒と継いである */
export const mat = ([a, b, c]: string[]) => [
  axle(a, 0.5, 1.6, 0, 0, 0), axle(b, 0.56, 0.24, -0.4, 0, 0), axle(b, 0.56, 0.24, 0.4, 0, 0), axle(c, 0.24, 0.5, 1.0, 0, 0),
  armor(a, 0.7, 0.4, 0.7, 0, 0.55, 0, 0.8), box(c, 0.2, 0.5, 0.2, 0.2, 0.85, 0),
];
