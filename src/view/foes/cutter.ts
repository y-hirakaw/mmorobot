import type { Rig, Shape } from '../frame';
import { held } from '../held';
import { disc, flip, join, loft, move, nozzle, pair, slab, type Tone } from '../sculpt';
import { JETS, JET_ROOT } from '../jets';
import { armor, box } from '../shapes';

/** 縦に立てた板。両面に同じ形を出す */
const leaf = (tone: Tone, pts: [number, number][], thick: number) => join([slab(tone, pts, thick / 2), slab(tone, pts.map(([x, y]): [number, number] => [-x, y]), thick / 2).rotateY(Math.PI)]);
/** 同じ寸法の薄い板を、同じ間で並べた束。n 枚が x に並ぶ */
const fins = (n: number, w: number, h: number, d: number, tone: Tone = 'main') => join(Array.from({ length: n }, (_, i) => move(slab(tone, [[-d / 2, h / 2], [d / 2, h / 2], [d / 2, -h / 2], [-d / 2, -h / 2]], w * 0.34), (i - (n - 1) / 2) * w, 0, 0, 0, Math.PI / 2)));

/** 裁ち刃。土地に並ぶ板と同じ、四角く薄い1枚。峰に同じ噴き口が4つ並び、刃先だけが焼けている */
const shear = (long: boolean) => {
  const k = long ? 1 : 0.68;
  return join([
    leaf('frame', [[-0.5, 0.2], [0.34, 0.2], [0.34, 9.6 * k], [-0.5, 9.6 * k]], 0.16),
    leaf('main', [[-0.44, 0.9], [0.1, 0.9], [0.1, 9.3 * k], [-0.44, 9.3 * k]], 0.24),
    // 刃先は先で四角く落ちる。とがらせない
    leaf('sub', [[0.3, 0.9], [0.62, 1.2], [0.62, 9.9 * k], [-0.5, 9.9 * k], [-0.5, 9.5 * k], [0.3, 9.5 * k]], 0.07),
    leaf('accent', [[0.56, 1.3], [0.66, 1.3], [0.66, 9.9 * k], [0.56, 9.9 * k]], 0.09),
    ...JETS.filter((y) => long || y < 6.5).flatMap((y) => [nozzle([JET_ROOT, y, 0], [-1, 0, 0], long ? 0.3 : 0.2), leaf('dark', [[-0.4, y - 0.5], [-0.2, y - 0.5], [-0.2, y + 0.5], [-0.4, y + 0.5]], 0.27)]),
  ]);
};

export const gear = {
  armR: {
    /** 持ち帰って握れるよう、柄を付けた短い物 */
    shear: (r: Rig, S: Shape) => {
      held(r, S, 'R', join([shear(false), loft('dark', [{ y: -1.3, w: 0.16, f: 0.08 }, { y: 0.1, w: 0.18, f: 0.09 }], 10), loft('metal', [{ y: -0.05, w: 1.0, f: 0.16, e: 6 }, { y: 0.2, w: 0.9, f: 0.16, e: 6 }], 12)]).rotateY(-Math.PI / 2).rotateX(Math.PI / 2), 0, 0.42, 5.6);
      // 焼けた刃先は、塗りに関わらず土地の熱の色のまま
      r.streak('gripR', [0, -0.62, 1.4], [0, -0.62, 7.1], 0.1, '#ff6a2c');
      r.hold.R = 'sword';
    },
    /** 裁ち手の右腕。握る手は無く、ひじから先がそのまま刃になる */
    shearArm: (r: Rig, S: Shape) => {
      r.drop('foreR');
      r.geo.handR = [];
      const F = S.fore;
      r.add('forearmR', loft('frame', [{ y: -F, w: 0.5, f: 0.3, e: 5 }, { y: 0.1, w: 0.4, f: 0.24, e: 5 }]), ...[0.3, 0.55, 0.8].map((k) => move(slab(k === 0.55 ? 'accent' : 'dark', [[-0.46, 0.14], [0.46, 0.14], [0.46, -0.14], [-0.46, -0.14]], 0.72), 0, -F * k, -0.34)));
      r.add('gripR', join([shear(true), loft('dark', [{ y: -0.7, w: 0.7, f: 0.34, e: 6 }, { y: 1.0, w: 1.0, f: 0.3, e: 6 }], 14), ...[-0.4, 0, 0.4].map((y) => loft('frame', [{ y, w: 0.96, f: 0.4, e: 6 }, { y: y + 0.16, w: 0.96, f: 0.4, e: 6 }], 14))]).rotateY(-Math.PI / 2).rotateX(Math.PI / 2));
      r.hold.R = 'great';
      r.muzzles.R = [0, 0, 9];
    },
  },
  armL: {
    // 板を重ねた腕の中に畳んだ、四角い光の銃。2枚の板の間を光が走る
    foldRay: (r: Rig, S: Shape) => {
      r.drop('foreL');
      r.geo.handL = [];
      const F = S.fore;
      r.add('forearmL', loft('frame', [{ y: -F, w: 0.44, f: 0.26, e: 5 }, { y: 0.1, w: 0.36, f: 0.22, e: 5 }]), ...[0.2, 0.45, 0.7].map((k) => move(slab('main', [[-0.38, 0.11], [0.38, 0.11], [0.38, -0.11], [-0.38, -0.11]], 0.6), 0, -F * k, -0.28)));
      r.add('gripL', join([
        loft('frame', [{ y: -0.9, w: 0.56, f: 0.3, e: 6 }, { y: 0.7, w: 0.62, f: 0.34, e: 6 }, { y: 0.74, w: 0.4, f: 0.22, e: 6, c: 'dark' }], 14),
        ...pair(move(slab('sub', [[-0.34, 1.2], [0.34, 1.2], [0.34, -1.2], [-0.34, -1.2]], 0.12), 0.22, 1.2, -0.06, 0, Math.PI / 2)),
        ...pair(move(slab('dark', [[-0.4, 0.16], [0.4, 0.16], [0.4, -0.16], [-0.4, -0.16]], 0.2), 0.24, 2.3, -0.1, 0, Math.PI / 2)),
        ...[0.2, 0.8, 1.4, 2.0].map((y) => move(slab('accent', [[-0.16, 0.07], [0.16, 0.07], [0.16, -0.07], [-0.16, -0.07]], 0.12), 0, y, 0.24)),
      ]).rotateX(Math.PI / 2));
      r.streak('gripL', [0, 0, 0.9], [0, 0, 2.6], 0.16, '#ff6a2c');
      r.hold.L = 'cannon';
      r.muzzles.L = [0, 0, 2.6];
    },
  },
  head: {
    // 測りの板。顔は無く、四角い1枚に縦の溝が1本あるだけ。前にも後ろにも同じ板が付く
    gauge: (r: Rig) => {
      r.geo.head = [];
      r.lights.splice(0, r.lights.length, ...r.lights.filter((l) => l.joint !== 'head'));
      r.add('head', loft('dark', [{ y: -0.16, w: 0.3, f: 0.18, e: 5 }, { y: 0.1, w: 0.3, f: 0.18, e: 5 }]),
        ...[0, Math.PI].map((a) => join([...pair(slab('main', [[0.07, 0.95], [0.44, 0.95], [0.44, 0.0], [0.07, 0.0]], 0.1)), slab('dark', [[-0.1, 0.9], [0.1, 0.9], [0.1, 0.05], [-0.1, 0.05]], 0.05)]).translate(0, 0, 0.24).rotateY(a)),
        loft('frame', [{ y: 0.04, w: 0.7, f: 0.2, e: 6 }, { y: 0.9, w: 0.7, f: 0.2, e: 6 }], 12));
      for (const z of [0.3, -0.3]) r.glow('head', [0, 0.48, z], [0.09, 0.66, 0.04]);
    },
  },
  shoulder: {
    /** 左右で同じ、立てた板の束 */
    evenPlate: (r: Rig, S: Shape) => {
      r.drop('padL');
      r.drop('padR');
      const g = join([fins(4, 0.24, 1.15, 1.0), loft('frame', [{ y: -0.12, w: 1.0, f: 0.16, e: 6 }, { y: 0.12, w: 1.0, f: 0.16, e: 6 }], 12)]);
      r.add('shoulderL', move(g, 0.36 * S.limb, 0.26, 0));
      r.add('shoulderR', flip(move(g.clone(), 0.36 * S.limb, 0.26, 0)));
    },
  },
  chest: {
    /** 胸も背も、同じ寸法の板を横に重ねただけ */
    evenChest: (r: Rig, S: Shape) => {
      r.drop('chestShell');
      const q = S.W;
      for (const s of [1, -1]) for (const y of [0.16, 0.42, 0.68, 0.94]) r.add('chest', move(slab(y === 0.16 || y === 0.68 ? 'sub' : 'main', [[-0.66 * q, 0.1], [0.66 * q, 0.1], [0.66 * q, -0.1], [-0.66 * q, -0.1]], 0.16), 0, y, s * 0.42, 0, s < 0 ? Math.PI : 0));
      for (const z of [0.56, -0.56]) r.glow('chest', [0, 0.55, z], [0.1, 0.9, 0.04]);
    },
  },
  legs: {
    /** すねは板2枚。足先も四角い */
    evenShin: (r: Rig, S: Shape) => {
      for (const k of ['shinL', 'shinR']) r.drop(k);
      r.both('shin', ...[0.3, -0.3].map((z) => move(slab('main', [[-0.26, 0.2], [0.26, 0.2], [0.26, -S.shin * 0.86], [-0.26, -S.shin * 0.86]], 0.1), 0, 0, z, 0, z < 0 ? Math.PI : 0)), loft('frame', [{ y: -S.shin * 0.9, w: 0.3, f: 0.2, e: 5 }, { y: 0.1, w: 0.34, f: 0.22, e: 5 }]), move(disc('metal', 0.2, 0.5), 0, 0, 0));
    },
  },
  back: {
    /** 熱を捨てる板の束。土地の板と同じ向きにそろう */
    fins: (r: Rig, S: Shape) => {
      r.drop('backPack');
      r.nozzles.length = 0;
      r.jet('chest', [0.3 * S.W, 0.1, -0.9]);
      r.add('chest', move(fins(7, 0.2, 1.9, 0.8, 'sub'), 0, 0.9, -0.95), loft('frame', [{ y: 0.1, w: 1.3, f: 0.1, e: 6 }, { y: 0.34, w: 1.3, f: 0.1, e: 6 }], 12).translate(0, 0.4, -0.7));
    },
  },
};

/** 裁ち屑。同じ幅に切りそろえた板の、短い切れ端 */
export const mat = ([a, b, c]: string[]) => [
  ...[0, 1, 2, 3].map((i) => armor(i % 2 ? b : a, 1.5, 0.1, 0.5, (i % 2) * 0.16 - 0.08, 0.1 + i * 0.16, (i - 1.5) * 0.14, 0.96)),
  box(c, 1.52, 0.05, 0.08, 0, 0.72, 0.3),
];
