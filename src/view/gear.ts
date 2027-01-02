import { JETS, JET_ROOT } from './jets';
import type * as THREE from 'three';
import { cable, disc, flip, join, loft, move, nozzle, pair, retint, rod, shell, slab, along, type Tint, type V } from './sculpt';
import type { Slot } from '../core/inventory';
import { ARMS } from './arms/shapes';
import { HUED } from './arms/hued';
import { FINERY } from './finery';
import { FOE_GEAR } from './foes';
import { bit, ring, ringAt, side, slabs, vane } from './organs';
import type { Rig, Shape } from './frame';
import { held, stolenArm } from './held';

/** 重ねた細い板。甲冑の袖や草摺の作り */
const lames = (n: number, w: (i: number) => number, h: number, thick: number, drop: number, out: number) =>
  join(Array.from({ length: n }, (_, i) => {
    const a = w(i);
    const b = w(i + 1);
    return move(slab(i % 3 === 1 ? 'sub' : 'main', [[-a / 2, h / 2], [a / 2, h / 2], [b / 2, -h / 2], [b * 0.18, -h * 0.62], [-b * 0.18, -h * 0.62], [-b / 2, -h / 2]], thick, [0.55 / Math.max(0.3, a), 0]), 0, -i * drop, i * out);
  }));

/** 表裏のある刃。slab を背中合わせに貼る */
const leaf = (tone: Parameters<typeof slab>[0], pts: [number, number][], thick: number) => {
  const g = slab(tone, pts, thick);
  return join([g, flip(g.clone().rotateY(Math.PI))]);
};


/** 装備の形。付けると素体に部品を足し、必要なら元の部品を外す */
export const GEAR: Record<Slot, Record<string, (r: Rig, S: Shape) => void>> = {
  head: {
    cowl: (r) => {
      const side: [number, number][] = [[-0.34, 0.42], [-0.05, 0.56], [0.27, 0.4], [0.2, 0.08], [0.02, -0.3], [-0.3, -0.24]];
      r.add('head', ...pair(move(slab('sub', side, 0.05, [0.4, 0.3]), 0.235, 0.24, -0.06, 0, Math.PI / 2 - 0.16, 0.05)), move(slab('sub', [[-0.24, 0.42], [0.24, 0.42], [0.31, -0.1], [0.2, -0.46], [-0.2, -0.46], [-0.31, -0.1]], 0.05, [0.9, 0.2]), 0, 0.26, -0.33, 0.1, Math.PI), move(slab('main', [[-0.2, 0.0], [0.2, 0.0], [0.25, 0.5], [0, 0.62], [-0.25, 0.5]], 0.05, [1.4, 0]), 0, 0.63, -0.34, Math.PI / 2 + 0.12, 0, 0));
    },
    helm: (r) => {
      r.add('head', shell('sub', [{ y: 0.3, w: 0.54, f: 0.33, b: 0.36 }, { y: 0.46, w: 0.48, f: 0.26, b: 0.33 }, { y: 0.62, w: 0.24, f: 0.1, b: 0.18 }], 18), move(slab('main', [[-0.27, 0.02], [-0.1, 0.07], [0.1, 0.07], [0.27, 0.02], [0.2, -0.05], [-0.2, -0.05]], 0.13, [1.3, 0]), 0, 0.34, 0.24, -0.35));
      for (let i = 0; i < 3; i++) r.add('head', move(slab('main', [[-0.26 - i * 0.04, 0.09], [0.26 + i * 0.04, 0.09], [0.3 + i * 0.05, -0.09], [-0.3 - i * 0.05, -0.09]], 0.04, [1.1, 0]), 0, 0.28 - i * 0.12, -0.31 - i * 0.06, 0.28, Math.PI));
      // 左だけに立つ一本角と、右の折れた付け根
      r.add('head', move(slab('accent', [[-0.04, 0], [0.08, 0.02], [0.24, 0.4], [0.2, 1.05], [0.08, 0.5]], 0.05), 0.12, 0.4, 0.3, -0.22, 0.2), move(slab('metal', [[-0.05, 0], [0.05, 0], [0.03, 0.13], [-0.05, 0.08]], 0.06), -0.17, 0.42, 0.3, -0.22, -0.2));
    },
    sensor: (r) => {
      r.add('head', move(loft('sub', [{ y: -0.3, w: 0.15, f: 0.09 }, { y: 0.22, w: 0.2, f: 0.12 }, { y: 0.34, w: 0.12, f: 0.07 }]), 0.31, 0.32, 0.02, Math.PI / 2), move(disc('metal', 0.085, 0.12, 'z'), 0.31, 0.32, 0.36), rod('metal', [0.32, 0.4, -0.1], [0.42, 1.25, -0.42], 0.018, 0.008), rod('metal', [0.3, 0.4, -0.16], [0.33, 0.95, -0.48], 0.014, 0.008), rod('frame', [0.16, 0.34, -0.05], [0.3, 0.33, -0.05], 0.05));
      r.glow('head', [0.31, 0.32, 0.425], [0.09, 0.09, 0.02]);
    },
    reel: (r) => {
      // 首の後ろに線の巻取機、頭の後ろに受け口
      const drum = [disc('sub', 0.26, 0.5, 'x', 'metal'), ...pair(move(disc('accent', 0.29, 0.06, 'x'), 0.2, 0, 0))];
      r.add('chest', move(join(drum), 0, 1.2, -0.52), ...pair(rod('metal', [0.3, 0.9, -0.4], [0.28, 1.22, -0.52], 0.05)), rod('frame', [0, 1.4, -0.6], [0, 1.95, -0.95], 0.03), move(disc('metal', 0.1, 0.06, 'x'), 0, 1.98, -0.96));
      r.add('head', move(slab('sub', [[-0.13, 0], [0.13, 0], [0.1, 0.2], [-0.1, 0.2]], 0.06), 0, 0.42, -0.24, 0.3, Math.PI));
    },
  },
  shoulder: {
    // カスミの織り手が作る物は、布のように垂れ、光る糸で縁取る
    veil: (r) => {
      const hang = (g: THREE.BufferGeometry, out: number) => move(g, 0.4 + out, 0.24, 0, 0, Math.PI / 2, 0.16 + out * 0.4);
      const under: [number, number][] = [[-0.5, 0.2], [0.5, 0.2], [0.66, -0.95], [0.2, -1.5], [-0.12, -1.2], [-0.62, -1.3]];
      const over: [number, number][] = [[-0.44, 0.26], [0.44, 0.26], [0.56, -0.5], [0.05, -0.92], [-0.5, -0.56]];
      r.both('shoulder', hang(slab('sub', under, 0.05, [0.34, 0.04]), 0), hang(slab('main', over, 0.06, [0.34, 0.06], 0.05), 0.09), move(shell('main', [{ y: -0.06, w: 0.6, f: 0.48 }, { y: 0.14, w: 0.5, f: 0.4 }, { y: 0.26, w: 0.26, f: 0.2 }]), 0.2, 0.22, 0, 0, 0, -0.16), move(disc('accent', 0.15, 0.1, 'x', 'metal'), 0.56, 0.26, 0));
      for (const [j, s] of [['shoulderL', 1], ['shoulderR', -1]] as const) {
        r.streak(j, [0.66 * s, -0.22, 0.5], [0.72 * s, -0.62, 0.04], 0.045);
        r.streak(j, [0.72 * s, -0.62, -0.04], [0.66 * s, -0.28, -0.46], 0.045);
      }
    },
    lames: (r) => {
      const g = move(lames(5, (i) => 0.72 + i * 0.07, 0.36, 0.055, 0.25, 0.045), 0.42, 0.3, 0, 0, Math.PI / 2, 0.12);
      const top = move(shell('main', [{ y: -0.08, w: 0.56, f: 0.46 }, { y: 0.14, w: 0.5, f: 0.4 }, { y: 0.28, w: 0.28, f: 0.22 }]), 0.18, 0.2, 0, 0, 0, 0.2);
      r.both('shoulder', g, top, rod('accent', [0.47, 0.42, -0.2], [0.47, 0.42, 0.2], 0.035));
    },
    wing: (r) => {
      const pts: [number, number][] = [[-0.42, -0.32], [-0.52, 0.12], [-0.3, 0.62], [0.12, 0.92], [0.46, 0.4], [0.42, -0.16], [0.06, -0.52]];
      r.both('shoulder', move(slab('main', pts, 0.13, [0.22, 0.12], 0.05), 0.4, 0.22, -0.04, 0, Math.PI / 2, -0.22), move(slab('sub', pts.map(([x, y]) => [x * 0.62, y * 0.62]), 0.07, [0.3, 0.12]), 0.55, 0.22, -0.04, 0, Math.PI / 2, -0.22), move(disc('metal', 0.16, 0.3), 0.3, 0.1, 0), move(slab('accent', [[-0.03, 0.34], [0.03, 0.36], [0.03, -0.2], [-0.03, -0.22]], 0.03), 0.62, 0.2, 0.1, 0, Math.PI / 2, -0.22));
    },
    jet: (r) => {
      r.both('shoulder', move(shell('main', [{ y: -0.52, w: 0.5, f: 0.36, b: 0.3 }, { y: -0.1, w: 0.62, f: 0.42, b: 0.38 }, { y: -0.07, w: 0.58, f: 0.4, b: 0.36, c: 'dark' }, { y: -0.04, w: 0.62, f: 0.42, b: 0.38 }, { y: 0.44, w: 0.4, f: 0.24, b: 0.26, k: 0.1 }], 18), 0.36, 0.22, -0.02, 0.32, 0, -0.16), nozzle([0.36, -0.24, -0.2], [0.05, -0.32, -0.16], 0.17), nozzle([0.42, 0.14, -0.38], [0.04, -0.06, -0.26], 0.12), move(slab('accent', [[-0.16, 0.05], [0.16, 0.05], [0.16, -0.05], [-0.16, -0.05]], 0.03), 0.68, 0.3, 0.02, 0, Math.PI / 2, -0.16), cable('dark', [0.1, -0.1, -0.2], [0.3, 0.1, -0.36], [0, -0.16, -0.1]));
    },
    shield: (r, S) => {
      const pts: [number, number][] = [[-0.46, 0.95], [0.1, 1.2], [0.56, 0.82], [0.6, -0.4], [0.2, -1.45], [-0.14, -1.5], [-0.54, -0.5]];
      const x = 0.5 * S.limb;
      const hang = (g: THREE.BufferGeometry, out: number) => move(g, x + out, -0.3, 0, 0, Math.PI / 2, 0.02);
      r.add('shoulderL', hang(slab('main', pts, 0.13, [0.3, 0.05], 0.05), 0), hang(slab('sub', pts.map(([a, b]) => [a * 0.6, b * 0.68]), 0.06, [0.3, 0.05]), 0.13), hang(slab('accent', [[-0.06, 0.6], [0.06, 0.62], [0.06, -0.6], [-0.06, -0.62]], 0.04), 0.19), rod('metal', [0.1, 0.1, 0], [x, 0.1, 0], 0.09), rod('metal', [0.1, -0.5, 0], [x, -0.5, 0], 0.07));
      r.add('shoulderR', move(shell('sub', [{ y: -0.1, w: 0.5, f: 0.42 }, { y: 0.2, w: 0.42, f: 0.34 }, { y: 0.34, w: 0.24, f: 0.2 }]), -0.18, 0.16, 0, 0, 0, -0.18));
    },
  },
  chest: {
    robe: (r, S) => {
      const W = S.W;
      // 前に垂れる布を2枚重ね、両脇へ細い帯を流す
      r.add('chest', move(slab('sub', [[-0.4 * W, 0.62], [0.4 * W, 0.62], [0.5 * W, -0.2], [0.24 * W, -0.95], [-0.24 * W, -0.95], [-0.5 * W, -0.2]], 0.05, [0.32, 0.12]), 0, 0.62, 0.72, 0.06), move(slab('main', [[-0.26 * W, 0.62], [0.26 * W, 0.62], [0.3 * W, -0.1], [0, -0.66], [-0.3 * W, -0.1]], 0.06, [0.4, 0.12], 0.05), 0, 0.68, 0.82, 0.06));
      r.add('chest', shell('main', [{ y: 1.12, w: 0.92 * W, f: 0.5, b: 0.44 }, { y: 1.26, w: 0.84 * W, f: 0.48, b: 0.44 }, { y: 1.46, w: 0.98 * W, f: 0.56, b: 0.52 }], 18), ...pair(move(slab('sub', [[-0.12, 0.5], [0.12, 0.5], [0.16, -0.8], [0, -1.05], [-0.14, -0.7]], 0.05), 0.62 * W, 0.62, 0.46, 0.02, 0.6)), move(disc('metal', 0.17, 0.08, 'z', 'accent'), 0, 0.98, 0.9));
      r.glow('chest', [0, 0.98, 0.96], [0.13, 0.13, 0.04]);
      for (const s of [-1, 1]) r.streak('chest', [0.22 * W * s, 0.52, 0.93], [0.03 * s, 0.1, 0.98], 0.045);
    },
    prow: (r, S) => {
      const W = S.W;
      r.add('chest', shell('main', [{ y: 0.1, w: 0.98 * W, f: 0.62, b: 0.3, k: 0.16 }, { y: 0.5, w: 1.42 * W, f: 0.8, b: 0.3, k: 0.3, e: 4 }, { y: 0.54, w: 1.38 * W, f: 0.77, b: 0.3, k: 0.28, e: 4, c: 'dark' }, { y: 0.58, w: 1.42 * W, f: 0.79, b: 0.3, k: 0.28, e: 4 }, { y: 1.02, w: 1.5 * W, f: 0.6, b: 0.3, k: 0.1, e: 4 }], 20));
      r.add('chest', ...pair(move(slab('sub', [[-0.2, 0.17], [0.22, 0.22], [0.24, -0.08], [-0.12, -0.2]], 0.07), 0.38 * W, 0.78, 0.74, -0.2, 0.36)), move(slab('accent', [[-0.07, 0.2], [0.07, 0.2], [0.045, -0.22], [-0.045, -0.22]], 0.05), 0, 0.36, 1.0, 0.28), ...pair(move(slab('main', [[-0.12, 0.2], [0.16, 0.26], [0.2, -0.04], [-0.12, -0.06]], 0.06), 0.24 * W, 1.2, 0.26, -0.3, 0.3)));
    },
    harness: (r, S) => {
      const W = S.W;
      const a: V = [0.52 * W, 1.0, 0.42];
      const b: V = [-0.46 * W, 0.12, 0.6];
      for (let i = 0; i < 11; i++) {
        const t = i / 10;
        const x = a[0] + (b[0] - a[0]) * t;
        const y = a[1] + (b[1] - a[1]) * t;
        const z = 0.56 + 0.28 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.14));
        r.add('chest', along(loft('metal', [{ y: -0.11, w: 0.07, f: 0.035, e: 2 }, { y: 0.05, w: 0.07, f: 0.035, e: 2, c: 'accent' }, { y: 0.13, w: 0.02, f: 0.01, e: 2 }], 8), [x - 0.09, y - 0.11, z], [x + 0.06, y + 0.08, z]));
      }
      r.add('chest', move(loft('sub', [{ y: -0.2, w: 0.3, f: 0.17 }, { y: 0.16, w: 0.34, f: 0.19 }, { y: 0.2, w: 0.26, f: 0.14 }]), -0.5 * W, 0.02, 0.36), ...pair(cable('dark', [0.2, 0.2, 0.5], [0.5 * W, 0.7, 0.44], [0.12, -0.08, 0.12], 0.03)));
    },
    mantle: (r, S) => {
      const W = S.W;
      r.add('chest', ...pair(move(slab('sub', [[-0.3, 0.24], [0.2, 0.42], [0.36, -0.12], [0.14, -0.5], [-0.22, -0.34]], 0.06, [0.3, 0.2]), 0.4 * W, 0.7, 0.62, -0.16, 0.42)), ...pair(move(slab('main', [[-0.2, -0.2], [0.14, -0.3], [0.26, 0.24], [0.05, 0.46], [-0.18, 0.3]], 0.05, [0.7, 0]), 0.36 * W, 1.32, 0.08, -0.1, 0.95, 0.12)), move(slab('main', [[-0.36 * W, -0.26], [0.36 * W, -0.26], [0.44 * W, 0.3], [0.2, 0.5], [-0.2, 0.5], [-0.44 * W, 0.3]], 0.05, [0.5, 0]), 0, 1.28, -0.36, 0.14, Math.PI));
      r.add('chest', move(disc('accent', 0.075, 0.08, 'z', 'metal'), 0.0, 0.86, 0.68));
    },
  },
  waist: {
    tails: (r, S) => {
      // 途中で折れる長い板を、横から後ろへ重ねる
      const q = S.W;
      // [向き, 幅, 長さ, 外への張り出し]。長さと重なりをずらし、1枚ずつの板に見せる
      ([[1.0, 0.5, 1.15, 0.06], [1.5, 0.62, 1.5, 0], [2.05, 0.66, 1.25, 0.09], [2.62, 0.6, 1.75, 0.02]] as const).forEach(([a, w, l, out], i) => {
        const tone = i % 2 ? 'sub' : 'main';
        const up = move(slab(tone, [[-w * 0.34, 0], [w * 0.34, 0], [w * 0.46, -1.15], [-w * 0.46, -1.15]], 0.07, [0.3, 0.03]), 0, 0, 0, -0.3 - i * 0.06);
        const y = -1.08 * Math.cos(0.3 + i * 0.06);
        const z = 1.08 * Math.sin(0.3 + i * 0.06) + 0.03;
        const fall = (g: THREE.BufferGeometry, dy = 0, dz = 0) => move(g, 0, y + dy, z + dz, -0.2);
        const low = fall(slab(tone, [[-w * 0.48, 0.05], [w * 0.48, 0.05], [w * 0.52, -l * 0.6], [w * 0.1, -l], [-w * 0.12, -l * 0.94], [-w * 0.5, -l * 0.55]], 0.06, [0.3, 0.02]));
        const rib = fall(slab('accent', [[-0.03, -0.1], [0.03, -0.1], [0.02, -l * 0.62], [-0.02, -l * 0.62]], 0.03), 0, 0.05);
        const pin = move(disc('metal', 0.07, w * 0.9, 'x'), 0, y, z + 0.01);
        const g = join([up, low, rib, pin]).rotateY(a).translate(Math.sin(a) * (0.46 + out) * q, 0.12, Math.cos(a) * (0.34 + out));
        r.add('skirt', g, flip(g));
      });
      r.add('pelvis', loft('accent', [{ y: 0.1, w: 0.86 * q, f: 0.42 }, { y: 0.2, w: 0.9 * q, f: 0.44 }, { y: 0.28, w: 0.84 * q, f: 0.41 }], 18), move(slab('metal', [[-0.1, 0.09], [0.1, 0.09], [0.07, -0.09], [-0.07, -0.09]], 0.05), 0, 0.18, 0.42));
    },
    skirt: (r, S) => {
      const q = S.W;
      for (const [a, n] of [[0.42, 4], [1.45, 4], [2.6, 4]]) {
        const g = move(lames(n, (i) => 0.5 + i * 0.05, 0.27, 0.045, 0.19, 0.035), 0, 0, 0, -0.16).rotateY(a).translate(Math.sin(a) * 0.5 * q, 0.02, Math.cos(a) * 0.4);
        r.add('pelvis', g, flip(g));
      }
      r.add('pelvis', loft('sub', [{ y: 0.06, w: 0.9 * q, f: 0.44 }, { y: 0.24, w: 0.86 * q, f: 0.42 }], 18));
    },
    pods: (r, S) => {
      const q = S.W;
      r.add('pelvis', ...pair(move(join([shell('sub', [{ y: -0.42, w: 0.3, f: 0.3 }, { y: 0.0, w: 0.36, f: 0.36 }, { y: 0.24, w: 0.28, f: 0.28 }]), move(slab('accent', [[-0.12, 0.03], [0.12, 0.03], [0.12, -0.03], [-0.12, -0.03]], 0.03), 0.18, -0.06, 0, 0, Math.PI / 2), move(disc('metal', 0.07, 0.42, 'y'), 0, 0.06, -0.38)]), 0.66 * q, -0.08, -0.1, 0, 0, 0.12)));
    },
  },
  back: {
    core: (r, S) => {
      const q = S.W;
      const at = (a: number, R: number): [number, number] => [Math.sin(a) * R, 0.72 + Math.cos(a) * R];
      // 糸を巻いた輪。外の輪は切れ目を入れ、間から光る芯を見せる
      const arc = Array.from({ length: 9 }, (_, i) => (i / 9) * Math.PI * 2);
      r.add('chest', move(shell('sub', [{ y: -0.4, w: 0.5 * q, f: 0.2, e: 5 }, { y: 0.4, w: 0.62 * q, f: 0.24, e: 5 }], 14), 0, 0.62, -0.76), move(disc('dark', 0.46, 0.2, 'z', 'metal'), 0, 0.72, -1.04), move(disc('main', 0.3, 0.34, 'z', 'accent'), 0, 0.72, -1.08), ...arc.map((a) => move(slab(arc.indexOf(a) % 3 ? 'main' : 'accent', [[-0.17, 0.09], [0.17, 0.09], [0.13, -0.09], [-0.13, -0.09]], 0.16), ...at(a, 0.62), -1.1, 0, 0, -a)));
      r.add('chest', ...pair(cable('accent', [0.5 * q, 1.2, -1.05], [0.4 * q, 1.3, -0.5], [0.12, 0.2, 0], 0.045)), ...pair(cable('metal', [0.44 * q, 0.24, -1.05], [0.4 * q, 0.1, -0.5], [0.16, -0.16, 0], 0.04)));
      r.glow('chest', [0, 0.72, -1.28], [0.17, 0.17, 0.05]);
      for (const k of [0, 1, 2]) {
        const [a, b] = [at((k / 3) * Math.PI * 2 + 0.35, 0.44), at((k / 3) * Math.PI * 2 + 1.5, 0.44)];
        r.streak('chest', [a[0], a[1], -1.18], [b[0], b[1], -1.18], 0.05);
      }
    },
    reservoir: (r, S) => {
      const q = S.W;
      // 太い槽を左右に斜めに背負い、締め金と細い窓を付ける
      const tank = () => shell('main', [{ y: -0.86, w: 0.26, f: 0.13, e: 2, c: 'dark' }, { y: -0.72, w: 0.46, f: 0.23, e: 2 }, { y: -0.3, w: 0.5, f: 0.25, e: 2 }, { y: -0.27, w: 0.55, f: 0.28, e: 2, c: 'metal' }, { y: -0.16, w: 0.55, f: 0.28, e: 2, c: 'metal' }, { y: -0.13, w: 0.5, f: 0.25, e: 2 }, { y: 0.62, w: 0.5, f: 0.25, e: 2 }, { y: 0.8, w: 0.36, f: 0.18, e: 2 }, { y: 0.92, w: 0.2, f: 0.1, e: 2, c: 'dark' }], 16);
      r.add('chest', move(shell('sub', [{ y: -0.4, w: 0.5 * q, f: 0.2, e: 5 }, { y: 0.4, w: 0.62 * q, f: 0.24, e: 5 }], 14), 0, 0.62, -0.78), ...pair(move(tank(), 0.36 * q, 0.62, -1.12, 0.12, 0, -0.16)), ...pair(cable('accent', [0.4 * q, 1.45, -1.0], [0.3 * q, 0.9, -0.72], [0, 0.18, 0], 0.045)));
      for (const s of [-1, 1]) r.streak('chest', [0.35 * q * s, 0.62, -1.4], [0.42 * q * s, 1.16, -1.34], 0.08);
    },
    cooler: (r, S) => {
      const q = S.W;
      // 左右に開いた放熱板の束
      const fin = (i: number) => slab(i % 2 ? 'metal' : 'sub', [[-0.24, -0.62], [0.2, -0.5], [0.34, 0.52], [-0.12, 0.72], [-0.3, 0.3]], 0.05);
      r.add('chest', move(shell('main', [{ y: -0.5, w: 0.62 * q, f: 0.24, e: 5 }, { y: 0.3, w: 0.78 * q, f: 0.28, e: 5 }, { y: 0.52, w: 0.6 * q, f: 0.2, e: 5 }], 16), 0, 0.6, -0.78), ...[0, 1, 2, 3].flatMap((i) => pair(move(fin(i), (0.36 + i * 0.13) * q, 0.72 + i * 0.05, -1.16, 0, Math.PI / 2 - 0.35 - i * 0.12, 0.06))), ...pair(cable('accent', [0.24 * q, 0.3, -0.9], [0.6 * q, 0.4, -1.1], [0, -0.22, -0.1], 0.045)));
      r.glow('chest', [0, 0.72, -1.08], [0.34 * q, 0.07, 0.04]);
    },
    boosters: (r, S) => {
      r.drop('backPack');
      r.nozzles.length = 0;
      r.jet('chest', [0.4 * S.W, -0.3, -1.02]);
      r.add('chest', ...pair(join([move(shell('main', [{ y: -0.66, w: 0.4, f: 0.24, b: 0.3 }, { y: -0.16, w: 0.5, f: 0.26, b: 0.4 }, { y: -0.13, w: 0.46, f: 0.24, b: 0.37, c: 'dark' }, { y: -0.1, w: 0.5, f: 0.26, b: 0.4 }, { y: 0.52, w: 0.34, f: 0.2, b: 0.22, k: 0 }], 18), 0.36 * S.W, 0.72, -0.82, 0.16, 0, -0.08), nozzle([0.37 * S.W, 0.14, -0.86], [0.04, -0.42, -0.16], 0.2), move(slab('sub', [[-0.12, 0.3], [0.12, 0.36], [0.14, -0.2], [-0.1, -0.26]], 0.05), 0.36 * S.W, 0.82, -1.18, 0.16, Math.PI)])));
      r.add('chest', ...pair(along(slab('sub', [[-0.12, -0.9], [0.14, -0.7], [0.1, 0.7], [-0.02, 1.0], [-0.1, 0.6]], 0.05), [0.55 * S.W, 0.6, -0.95], [1.35 * S.W, 1.25, -1.6])));
    },
    feeder: (r, S) => {
      const q = S.W;
      const holes = Array.from({ length: 6 }, (_, i) => move(disc('dark', 0.09, 0.54, 'z'), Math.sin((i * Math.PI) / 3) * 0.35, Math.cos((i * Math.PI) / 3) * 0.35, 0));
      r.add('chest', move(join([disc('sub', 0.52, 0.5, 'z'), move(disc('metal', 0.56, 0.1, 'z'), 0, 0, -0.12), disc('accent', 0.2, 0.62, 'z', 'metal'), ...holes]), -0.1 * q, 0.86, -0.98), move(loft('main', [{ y: -0.3, w: 0.9 * q, f: 0.2 }, { y: 0.16, w: 1.0 * q, f: 0.24 }, { y: 0.24, w: 0.86 * q, f: 0.18 }]), 0, 0.3, -0.72));
      r.add('chest', ...pair(rod('metal', [0.44 * q, 0.2, -0.7], [0.4 * q, 1.5, -0.9], 0.04)), rod('metal', [-0.4 * q, 1.5, -0.9], [0.4 * q, 1.5, -0.9], 0.04));
      // 左腕へ渡る給弾帯
      for (let i = 0; i < 12; i++) {
        const t = i / 11;
        const link = loft(i % 2 ? 'metal' : 'accent', [{ y: -0.05, w: 0.2, f: 0.05, e: 5 }, { y: 0.05, w: 0.2, f: 0.05, e: 5 }], 8);
        r.add('chest', move(link, 0.3 * q + t * 0.75 * q, 1.1 - t * t, -0.95 - Math.sin(t * Math.PI) * 0.12 + t * 0.5, 0.2, 0, -0.5 - t));
      }
    },
    rack: (r, S) => {
      const q = S.W;
      const f: [V, V][] = [[[0.5 * q, -0.1, -0.7], [0.5 * q, 1.9, -0.8]], [[0.5 * q, -0.1, -1.3], [0.5 * q, 1.7, -1.4]], [[0.5 * q, -0.1, -0.7], [0.5 * q, -0.1, -1.3]], [[0.5 * q, 1.0, -0.75], [0.5 * q, 1.0, -1.35]]];
      r.add('chest', ...f.flatMap(([a, b]) => pair(rod('metal', a, b, 0.035))), ...[-0.1, 1.0].flatMap((y) => [rod('metal', [-0.5 * q, y, -0.72], [0.5 * q, y, -0.72], 0.03), rod('metal', [-0.5 * q, y, -1.34], [0.5 * q, y, -1.34], 0.03)]));
      const crate = (c: 'main' | 'sub' | 'accent' | 'frame', w: number, h: number, d: number) => join([loft(c, [{ y: -h / 2, w: w * 0.95, f: (d / 2) * 0.95, e: 9 }, { y: -h * 0.42, w, f: d / 2, e: 9 }, { y: -0.02, w, f: d / 2, e: 9, c: 'dark' }, { y: 0.02, w, f: d / 2, e: 9 }, { y: h * 0.42, w, f: d / 2, e: 9 }, { y: h / 2, w: w * 0.95, f: (d / 2) * 0.95, e: 9 }], 20)]);
      r.add('chest', move(crate('sub', 0.52 * q, 0.6, 0.56), -0.24 * q, 0.24, -1.03), move(crate('accent', 0.4 * q, 0.44, 0.5), 0.27 * q, 0.16, -1.03), move(crate('main', 0.44 * q, 0.34, 0.5), 0.24 * q, 0.58, -1.03), move(crate('frame', 0.86 * q, 0.5, 0.52), 0, 1.3, -1.06), move(loft('sub', [{ y: -0.6 * q, w: 0.34, f: 0.17, e: 2 }, { y: 0.6 * q, w: 0.34, f: 0.17, e: 2 }]), 0, 1.76, -1.06, 0, 0, Math.PI / 2), ...[-0.34, 0.34].map((x) => move(disc('dark', 0.18, 0.06), x * q, 1.76, -1.06)));
    },
  },
  // 触媒。タイプの器官に重ねて付ける
  focus: {
    twin: (r) => {
      bit(r, [1.45, 1.35, -1.55], 0.24, 0.6);
      bit(r, [0.45, 2.85, -1.8], 0.2, -0.2);
    },
    lens: (r) => {
      bit(r, [1.2, 2.75, -1.55], 0.36, 0.15, 'metal');
      r.streak('chest', [1.2, 2.45, -1.5], [0.5, 1.2, -1.0], 0.03);
    },
    hook: (r) => {
      for (const [x, y] of [[1.55, 1.5], [-1.65, 1.2]] as const) {
        bit(r, [x, y, -1.5], 0.22, x > 0 ? 0.5 : -0.5);
        r.add('chest', move(slab('metal', [[-0.05, 0], [0.12, 0.02], [0.3, -0.35], [0.12, -0.75], [0.14, -0.4]], 0.06), x, y - 0.12, -1.4, 0, x > 0 ? 0.5 : -0.5), move(slab('metal', [[-0.12, 0.02], [0.05, 0], [-0.14, -0.4], [-0.12, -0.75], [-0.3, -0.35]], 0.06), x, y - 0.12, -1.4, 0, x > 0 ? 0.5 : -0.5));
      }
    },
    slab: (r) => slabs(r, 0.78, 0.42, 1.5, -1.2),
    spread: (r) => slabs(r, 0.62, 0.95, 0.1, -0.95),
    ram: (r) => slabs(r, 0.7, 0.3, 0.05, 0.35),
    heavy: (r) => {
      ring(r, 1.05, 8, 0.1, 0, 'metal');
      const z = ringAt(r);
      // 輪から吊るした錘
      for (const a of [-2.3, -0.8, 0.8, 2.3]) {
        const x = Math.sin(a) * 1.5;
        const y = 1.35 + Math.cos(a) * 1.5;
        r.add('chest', rod('metal', [x, y, z - 0.1], [x * 1.08, y - 0.5, z - 0.2], 0.03), move(shell('frame', [{ y: -0.32, w: 0.42, f: 0.21, e: 4 }, { y: 0.12, w: 0.34, f: 0.17, e: 4 }, { y: 0.2, w: 0.18, f: 0.09, e: 4, c: 'metal' }], 14), x * 1.08, y - 0.62, z - 0.2));
      }
    },
    wide: (r) => ring(r, 2.15, 21, 0.07, 7, 'metal'),
    echo: (r) => {
      ring(r, 1.5, 15, 0.08, 5, 'metal', 1.05);
    },
    heat: (r) => {
      side(r, 'hot', [0.26, 1.15, -0.8], [0.5, 2.65, -2.0], 0.3);
      side(r, 'hot', [0.4, 0.4, -0.78], [1.4, 0.55, -1.75], 0.22);
    },
    frost: (r) => {
      side(r, 'cold', [0.24, 1.15, -0.8], [0.42, 2.85, -1.85], 0.28);
      side(r, 'cold', [0.42, 0.9, -0.8], [1.75, 2.0, -1.7], 0.2);
    },
    crack: (r) => {
      // 背骨の上に打つ、赤と青の楔
      r.add('chest', move(slab('metal', [[-0.2, -0.7], [0.2, -0.7], [0.26, 0.5], [0, 1.15], [-0.26, 0.5]], 0.16), 0, 1.35, -1.3, -0.5, Math.PI));
      r.streak('chest', [-0.13, 0.9, -1.22], [-0.05, 2.2, -1.95], 0.08, '#ff6a2a');
      r.streak('chest', [0.13, 0.9, -1.22], [0.05, 2.2, -1.95], 0.08, '#a8efff');
    },
    fork: (r) => {
      vane(r, [0.4, 0.55, -0.78], [1.62, 0.95, -1.95], 0.2);
      vane(r, [0.42, 0.35, -0.76], [1.6, 0.25, -1.7], 0.16);
    },
    long: (r) => vane(r, [0.3, 1.1, -0.95], [0.5, 3.35, -2.3], 0.24, 'metal'),
    store: (r) => {
      const can = join([loft('frame', [{ y: -0.42, w: 0.34, f: 0.17, e: 2 }, { y: 0.34, w: 0.34, f: 0.17, e: 2 }, { y: 0.37, w: 0.26, f: 0.13, e: 2, c: 'metal' }, { y: 0.46, w: 0.24, f: 0.12, e: 2, c: 'dark' }], 14), move(disc('metal', 0.19, 0.06, 'y'), 0, -0.2, 0), move(disc('metal', 0.19, 0.06, 'y'), 0, 0.16, 0)]);
      r.add('chest', ...pair(move(can.clone(), 0.3, 0.5, -1.14, -0.25, 0, -0.1)), ...pair(move(can.clone(), 0.68, 0.62, -1.02, -0.3, 0, -0.3)));
      for (const q of [-1, 1]) r.streak('chest', [0.3 * q, 0.42, -1.33], [0.31 * q, 0.62, -1.37], 0.06);
    },
  },
  legs: {
    greave: (r, S) => {
      const L = S.limb;
      const K = S.shin;
      // 足元へ広がる厚い前板と、くるぶしの外板
      const front = (tone: 'main' | 'sub', k: number, thick: number): THREE.BufferGeometry => slab(tone, [[-0.2, 0.5], [0, 0.6], [0.2, 0.5], [0.3, -0.3], [0.38, -0.95], [-0.38, -0.95], [-0.3, -0.3]].map(([x, y]) => [x * L * k, y * K * 0.55 * (k < 1 ? 0.8 : 1)]), thick, [0.9 / L, 0.02]);
      r.both('shin', move(front('main', 1, 0.12), 0, -K * 0.4, 0.36 * L, -0.07), move(front('sub', 0.45, 0.06), 0, -K * 0.4, 0.36 * L + 0.11, -0.07), move(slab('main', [[-0.3, 0.3], [0.26, 0.36], [0.36, -0.36], [-0.36, -0.36]].map(([x, y]) => [x * L, y * K * 0.5]), 0.09), 0.36 * L, -K * 0.74, 0, 0, Math.PI / 2, 0.06));
    },
    heel: (r, S) => {
      const L = S.limb;
      const K = S.shin;
      r.both('shin', move(shell('sub', [{ y: -K * 0.3, w: 0.36 * L, f: 0.1, b: 0.34 }, { y: 0.0, w: 0.46 * L, f: 0.12, b: 0.44 }, { y: K * 0.2, w: 0.3 * L, f: 0.08, b: 0.2 }], 16), 0, -K * 0.46, -0.42 * L, 0.12), nozzle([0, -K * 0.7, -0.62 * L], [0, -0.3, -0.16], 0.17 * L), ...[-1, 1].map((q) => move(slab('accent', [[-0.03, 0.26], [0.03, 0.3], [0.03, -0.26], [-0.03, -0.22]], 0.03), q * 0.24 * L, -K * 0.42, -0.62 * L, 0, (q * Math.PI) / 2)));
    },
    stolen: (r, S) => {
      const L = S.limb;
      const K = S.shin;
      r.both('shin', shell('loot', [{ y: -K * 0.94, w: 1.12 * L, f: 0.6 * L, b: 0.62 * L, e: 4 }, { y: -K * 0.6, w: 1.0 * L, f: 0.52 * L, b: 0.56 * L, e: 4 }, { y: -K * 0.575, w: 0.93 * L, f: 0.48 * L, b: 0.52 * L, e: 4, c: 'dark' }, { y: -K * 0.55, w: 1.0 * L, f: 0.52 * L, b: 0.56 * L, e: 4 }, { y: -K * 0.04, w: 0.78 * L, f: 0.44 * L, b: 0.42 * L, e: 4 }], 18));
      r.both('shin', move(slab('lootMark', [[-0.2, 0.34], [0.2, 0.34], [0.13, -0.42], [-0.13, -0.42]], 0.07), 0, -K * 0.42, 0.5 * L, -0.08), ...pair(rod('metal', [0.44 * L, -K * 0.1, 0], [0.56 * L, -K * 0.84, 0], 0.07)));
    },
  },
  armR: {
    wand: (r, S) => {
      held(r, S, 'R', join([
        rod('dark', [0, 0, -1.5], [0, 0, 1.5], 0.07, 0.055), ...[-1.1, -0.35, 0.5].map((z) => move(disc('metal', 0.11, 0.08, 'z'), 0, 0, z)),
        // 先の二股が、弾の生まれる所を挟む
        ...pair(rod('metal', [0.03, 0, 1.4], [0.24, 0, 1.75], 0.05, 0.05)), ...pair(rod('main', [0.24, 0, 1.75], [0.12, 0, 2.5], 0.07, 0.015)),
        move(disc('accent', 0.13, 0.16, 'z', 'metal'), 0, 0, 1.36),
      ]), 0, 0.5, 2.3);
      r.streak('gripR', [0, 0, 2.05], [0, 0, 2.55], 0.13);
    },
    jamWand: (r, S) => {
      held(r, S, 'R', join([
        rod('loot', [0, 0, -1.6], [0, 0, 1.6], 0.09, 0.07), ...[-1.2, -0.4, 0.5, 1.2].map((z) => move(disc('lootMark', 0.14, 0.09, 'z'), 0, 0, z)),
        // もぎ取ったアンテナを、扇のように束ねる
        ...[-0.9, -0.45, 0, 0.45, 0.9].flatMap((a) => [rod('metal', [0, 0, 1.55], [Math.sin(a) * 1.05, 0, 1.55 + Math.cos(a) * 1.15], 0.045, 0.02), move(disc('loot', 0.1, 0.05, 'z'), Math.sin(a) * 0.8, 0, 1.55 + Math.cos(a) * 0.88)]),
      ]), 0, 0.5, 2.4);
      r.streak('gripR', [0, 0, 2.2], [0, 0, 2.9], 0.09);
    },
    rifle: (r, S) => {
    held(r, S, 'R', join([
      loft('frame', [{ y: -0.7, w: 0.14, f: 0.2, b: 0.12, e: 5 }, { y: -0.3, w: 0.18, f: 0.16, b: 0.2, e: 5 }, { y: 0.62, w: 0.2, f: 0.16, b: 0.2, e: 5 }, { y: 0.72, w: 0.13, f: 0.09, e: 4 }], 16),
      shell('main', [{ y: 0.1, w: 0.26, f: 0.1, b: 0.25, e: 5 }, { y: 0.78, w: 0.24, f: 0.08, b: 0.22, e: 5 }, { y: 1.2, w: 0.18, f: 0.07, b: 0.14, e: 5 }], 16),
      loft('metal', [{ y: 1.1, w: 0.11, f: 0.055, e: 2 }, { y: 2.0, w: 0.1, f: 0.05, e: 2, c: 'dark' }, { y: 2.03, w: 0.17, f: 0.085, e: 3 }, { y: 2.32, w: 0.15, f: 0.075, e: 3 }], 12),
      move(slab('sub', [[-0.12, 0], [0.12, 0], [0.2, 0.52], [-0.04, 0.52]], 0.1), 0.05, 0.36, 0.13, Math.PI / 2, 0, 0),
      move(disc('metal', 0.055, 0.5, 'y'), 0, 0.3, -0.29), move(disc('dark', 0.075, 0.08, 'y'), 0, 0.56, -0.29),
      move(slab('accent', [[-0.03, 0.2], [0.03, 0.2], [0.03, -0.2], [-0.03, -0.2]], 0.02), -0.13, 0.52, -0.08, 0, -Math.PI / 2),
    ]).rotateX(Math.PI / 2).scale(1.12, 1.12, 1.12), 0.24, 0.12, 2.6);
    },
    sword: (r, S) => {
    held(r, S, 'R', join([
      // 刀身。背は厚く、刃の側だけ明るい地金にする
      leaf('metal', [[-0.24, 0.15], [0.12, 0.15], [0.12, 5.0], [-0.02, 5.75], [-0.2, 5.1]], 0.09),
      leaf('main', [[0.1, 0.2], [0.3, 0.42], [0.31, 4.8], [-0.01, 5.85], [0.1, 5.0]], 0.05),
      move(leaf('accent', [[-0.1, 0.4], [0.0, 0.4], [0.0, 2.1], [-0.1, 2.3]], 0.11), 0, 0, 0),
      // つばと柄
      loft('frame', [{ y: -0.02, w: 0.86, f: 0.13, e: 4 }, { y: 0.2, w: 0.6, f: 0.13, e: 4 }], 12),
      loft('dark', [{ y: -1.05, w: 0.14, f: 0.07 }, { y: 0, w: 0.16, f: 0.08 }], 10), loft('metal', [{ y: -1.25, w: 0.2, f: 0.1, e: 3 }, { y: -1.02, w: 0.24, f: 0.12, e: 3 }], 10),
    ]).rotateY(-Math.PI / 2).rotateX(Math.PI / 2), 0, 0.42, 5.6);
    r.hold.R = 'sword';
    },
    great: (r, S) => {
      // 刃は +x、峰は -x。長さは長剣の2倍、幅は3倍。峰に4つの加速器を並べる
      held(r, S, 'R', join([
        leaf('frame', [[-0.72, 0.7], [0.42, 0.7], [0.55, 8.7], [-0.05, 10.0], [-0.66, 9.0]], 0.2),
        leaf('metal', [[0.4, 1.0], [0.9, 1.7], [0.98, 8.8], [-0.12, 10.9], [-0.05, 9.9], [0.52, 8.6]], 0.08),
        leaf('main', [[-0.5, 1.5], [0.24, 1.5], [0.32, 4.2], [0.02, 4.7], [-0.5, 4.7]], 0.3),
        leaf('sub', [[-0.5, 5.0], [0.0, 5.0], [0.34, 5.5], [0.4, 8.3], [-0.08, 9.1], [-0.5, 8.5]], 0.27),
        leaf('accent', [[-0.34, 5.4], [-0.2, 5.4], [-0.2, 8.0], [-0.34, 8.0]], 0.33),
        // 加速器の背骨と、噴き出し口
        move(shell('main', [{ y: 1.9, w: 0.34, f: 0.2, e: 4 }, { y: 2.3, w: 0.52, f: 0.3, e: 4 }, { y: 8.3, w: 0.44, f: 0.25, e: 4 }, { y: 8.9, w: 0.22, f: 0.12, e: 4 }], 12), -0.82, 0, 0),
        // 噴き出し口は半分を峰に埋め、覆いから口だけを出す
        ...JETS.flatMap((y) => [
          nozzle([JET_ROOT, y, 0], [-1, 0, 0], 0.32),
          along(loft('main', [{ y: -0.3, w: 1.15, f: 0.3, e: 4 }, { y: 0.1, w: 1.0, f: 0.38, e: 4 }, { y: 0.3, w: 0.84, f: 0.38, e: 4 }, { y: 0.31, w: 0.7, f: 0.34, e: 4, c: 'dark' }], 12), [-0.9, y, 0], [-1.0, y, 0]),
        ]),
        cable('accent', [-0.62, 1.1, 0.2], [-0.8, 2.4, 0.28], [-0.3, 0, 0.14], 0.07), cable('accent', [-0.62, 1.1, -0.2], [-0.8, 2.4, -0.28], [-0.3, 0, -0.14], 0.07),
        // つばを兼ねた、燃料の胴
        move(disc('metal', 0.62, 0.62, 'z', 'dark'), -0.05, 0.75, 0), move(disc('accent', 0.34, 0.72, 'z', 'metal'), -0.05, 0.75, 0),
        loft('frame', [{ y: -0.08, w: 1.7, f: 0.24, e: 5 }, { y: 0.26, w: 1.3, f: 0.26, e: 5 }], 12),
        loft('dark', [{ y: -2.35, w: 0.17, f: 0.09 }, { y: 0, w: 0.2, f: 0.1 }], 10), ...[-0.25, -0.95, -1.35, -2.0].map((y) => disc('metal', 0.13, 0.08, 'y').translate(0, y, 0)),
        loft('metal', [{ y: -2.7, w: 0.3, f: 0.15, e: 3 }, { y: -2.3, w: 0.38, f: 0.19, e: 3 }], 10),
      ]).rotateY(-Math.PI / 2).rotateX(Math.PI / 2), 0, 0.6, 9);
      r.hold.R = 'great';
    },
    smg: (r, S) => {
    held(r, S, 'R', join([
      loft('loot', [{ y: -0.5, w: 0.3, f: 0.2, b: 0.24, e: 5 }, { y: 0.3, w: 0.36, f: 0.24, b: 0.28, e: 5 }, { y: 0.33, w: 0.32, f: 0.22, b: 0.25, e: 5, c: 'dark' }, { y: 0.36, w: 0.36, f: 0.24, b: 0.28, e: 5 }, { y: 0.72, w: 0.26, f: 0.16, e: 5 }], 16),
      ...pair(loft('metal', [{ y: 0.6, w: 0.11, f: 0.055, e: 2, x: 0.09 }, { y: 1.3, w: 0.1, f: 0.05, e: 2, x: 0.09, c: 'dark' }, { y: 1.33, w: 0.14, f: 0.07, e: 2, x: 0.09 }, { y: 1.5, w: 0.13, f: 0.065, e: 2, x: 0.09 }], 10)),
      move(disc('lootMark', 0.3, 0.3, 'x', 'metal'), 0, 0.12, 0.44), move(slab('frame', [[-0.05, -0.3], [0.05, -0.3], [0.05, 0.3], [-0.05, 0.3]], 0.05), 0, 0.2, -0.36),
    ]).rotateX(Math.PI / 2), 0.3, 0.3, 1.55);
    },
    missile: (r, S) => {
    stolenArm(r, S, 'R');
    const g = [
      shell('loot', [{ y: -0.6, w: 0.9, f: 0.5, e: 5 }, { y: 0.1, w: 1.06, f: 0.58, e: 5 }, { y: 0.14, w: 1.0, f: 0.55, e: 5, c: 'dark' }, { y: 0.18, w: 1.06, f: 0.58, e: 5 }, { y: 0.72, w: 1.02, f: 0.55, e: 5 }], 20),
      move(slab('lootMark', [[-0.44, 0.07], [0.44, 0.07], [0.44, -0.07], [-0.44, -0.07]], 0.03), 0, 0.42, -0.57, 0, Math.PI),
    ];
    for (const x of [-0.27, 0.27]) for (const z of [-0.25, 0.25]) {
      g.push(move(loft('metal', [{ y: 0.6, w: 0.42, f: 0.21, e: 2 }, { y: 0.84, w: 0.42, f: 0.21, e: 2, c: 'dark' }, { y: 0.845, w: 0.3, f: 0.15, e: 2, c: 'dark' }], 12), x, 0, z));
      g.push(move(loft('lootMark', [{ y: 0.7, w: 0.24, f: 0.12, e: 2 }, { y: 0.98, w: 0.05, f: 0.025, e: 2 }], 10), x, 0, z));
    }
    r.add('gripR', join(g).rotateX(Math.PI / 2));
    r.muzzles.R = [0, 0, 1.0];
    },
  },
  armL: {
    tower: (r, S) => {
      const F = S.fore;
      const pts: [number, number][] = [[-0.62, 1.5], [0, 1.78], [0.62, 1.5], [0.78, 0.5], [0.68, -1.2], [0.3, -1.85], [-0.3, -1.85], [-0.68, -1.2], [-0.78, 0.5]];
      const at = (g: THREE.BufferGeometry, out: number) => move(g, 0.62 + out, -F * 0.62, 0.1, 0, Math.PI / 2 - 0.16, 0);
      r.add('forearmL', at(slab('main', pts, 0.18, [0.24, 0.03], 0.06), 0), at(slab('sub', pts.map(([x, y]) => [x * 0.66, y * 0.7]), 0.08, [0.24, 0.03]), 0.16), at(slab('accent', [[-0.07, 1.1], [0.07, 1.1], [0.07, -1.25], [-0.07, -1.25]], 0.05), 0.25), rod('metal', [0.1, -F * 0.3, 0], [0.62, -F * 0.3, 0.05], 0.09), rod('metal', [0.1, -F * 0.85, 0], [0.62, -F * 0.85, 0.05], 0.09));
    },
    beam: (r, S) => {
      // 普段はたたまれた六角の発生器。光の壁は、受けた瞬間だけ view/shieldView.ts が張る
      const y = -S.fore * 0.6;
      const hex = (k: number, q = 1): [number, number][] => [[0, k * 1.12], [k * 0.86 * q, k * 0.56], [k * 0.86 * q, -k * 0.56], [0, -k * 1.12], [-k * 0.86 * q, -k * 0.56], [-k * 0.86 * q, k * 0.56]];
      const at = (g: THREE.BufferGeometry, out: number, h = 0, z = 0) => move(g, out, y + h, 0.04 + z, 0, Math.PI / 2, 0);
      r.add('forearmL', at(slab('dark', hex(0.62), 0.12, [0.1, 0.1]), 0.36), at(slab('metal', hex(0.34), 0.1), 0.5), rod('metal', [0.08, y + 0.3, 0.04], [0.4, y + 0.2, 0.04], 0.07), rod('metal', [0.08, y - 0.3, 0.04], [0.4, y - 0.2, 0.04], 0.07));
      // 縁を囲む6枚の羽根。開いて光を張る
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        r.add('forearmL', at(slab(i % 3 === 1 ? 'sub' : 'main', ([[-0.24, 0.42], [0.24, 0.42], [0.32, 0.66], [0, 0.86], [-0.32, 0.66]] as [number, number][]).map(([u, v]): [number, number] => [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)]), 0.09, [0.12, 0.1], 0.03), 0.44));
      }
      const rim = hex(0.2);
      rim.forEach(([z, h], i) => {
        const [z2, h2] = rim[(i + 1) % 6];
        r.streak('forearmL', [0.63, y + h, 0.04 + z], [0.63, y + h2, 0.04 + z2], 0.06);
      });
    },
    conduit: (r, S) => conduit(r, S, 1),
    greatConduit: (r, S) => conduit(r, S, 1.5),
    axe: (r, S) => {
    const blade = (k: number) => join([
      leaf('loot', [[0.1, 0.42], [0.62, 0.62], [1.12, 1.12], [1.32, 0.2], [1.12, -0.95], [0.62, -0.5], [0.1, -0.36]].map(([x, y]): [number, number] => [x * k, y * k]), 0.15),
      leaf('metal', [[1.1, 1.16], [1.24, 1.2], [1.52, 0.2], [1.24, -1.05], [1.1, -1.0], [1.3, 0.2]].map(([x, y]): [number, number] => [x * k, y * k]), 0.06),
    ]);
    held(r, S, 'L', join([
      loft('frame', [{ y: -2.0, w: 0.17, f: 0.085 }, { y: 4.4, w: 0.19, f: 0.095 }], 10),
      ...[-1.0, 0.7, 1.9].map((y) => move(loft('dark', [{ y: -0.16, w: 0.26, f: 0.13, e: 3 }, { y: 0.16, w: 0.26, f: 0.13, e: 3 }], 10), 0, y, 0)),
      loft('metal', [{ y: 3.25, w: 0.42, f: 0.24, e: 4 }, { y: 4.55, w: 0.42, f: 0.24, e: 4 }], 12),
      move(blade(1.25), 0.05, 3.9, 0),
      // 反対側は、釣り合いを取る噴射器
      move(nozzle([-0.75, 3.9, 0], [-1, 0, 0], 0.27), 0, 0, 0), move(loft('sub', [{ y: 0.1, w: 0.5, f: 0.24, e: 4 }, { y: 0.72, w: 0.4, f: 0.2, e: 4 }], 12), 0, 3.9, 0, 0, 0, Math.PI / 2),
      move(slab('lootMark', [[-0.2, 0.1], [0.2, 0.1], [0.12, -0.1], [-0.12, -0.1]], 0.5), 0, 4.2, 0),
    ]).rotateY(-Math.PI / 2).rotateX(Math.PI / 2), 0, 0.1, 4.2);
    r.hold.L = 'axe';
    },
    cannon: (r, S) => {
    held(r, S, 'L', join([
      shell('sub', [{ y: -0.6, w: 0.34, f: 0.22, b: 0.26, e: 4 }, { y: -0.1, w: 0.44, f: 0.26, b: 0.32, e: 4 }, { y: 0.5, w: 0.42, f: 0.24, b: 0.3, e: 4 }], 16),
      loft('frame', [{ y: 0.4, w: 0.34, f: 0.17, e: 2 }, { y: 0.9, w: 0.32, f: 0.16, e: 2 }, { y: 0.93, w: 0.26, f: 0.13, e: 2, c: 'metal' }, { y: 1.45, w: 0.25, f: 0.125, e: 2, c: 'dark' }, { y: 1.48, w: 0.36, f: 0.18, e: 3 }, { y: 1.8, w: 0.34, f: 0.17, e: 3, c: 'dark' }, { y: 1.82, w: 0.2, f: 0.1, e: 2, c: 'dark' }], 14),
      move(disc('metal', 0.07, 0.9, 'y'), 0, 0.5, -0.32), move(slab('accent', [[-0.03, 0.18], [0.03, 0.18], [0.03, -0.18], [-0.03, -0.18]], 0.02), 0.22, 0.1, -0.04, 0, Math.PI / 2), move(disc('frame', 0.2, 0.36, 'x'), 0.02, -0.12, 0.26),
    ]).rotateX(Math.PI / 2).scale(1.1, 1.1, 1.1), 0.36, 0.1, 2.05);
    },
    howitzer: (r, S) => {
    stolenArm(r, S, 'L');
    r.add('gripL', howitzer(1));
    r.muzzles.L = [0, 0, 2.7];
    },
    colossus: (r, S) => {
    stolenArm(r, S, 'L', 1.22);
    r.hold.L = 'huge';
    r.add('gripL', howitzer(1.42), ...pair(move(slab('lootMark', [[-0.7, 0.4], [0.4, 0.5], [0.9, 0], [0.4, -0.5], [-0.7, -0.4]], 0.1), 0.6, 0, 0.5, 0, Math.PI / 2)));
    r.muzzles.L = [0, 0, 3.8];
    },
  },
};

/** 左腕に巻き、手のひらの先へ抜ける魔導の管。k は太さ */
function conduit(r: Rig, S: Shape, k: number) {
  const tone = k > 1.2 ? 'loot' : 'main';
  const mark = k > 1.2 ? 'lootMark' : 'accent';
  const F = S.fore;
  r.add('forearmL', ...[0.2, 0.48, 0.76].map((t) => move(shell(t === 0.48 ? mark : tone, [{ y: -0.1 * k, w: 0.62 * k, f: 0.31 * k, e: 3 }, { y: 0.1 * k, w: 0.56 * k, f: 0.28 * k, e: 3 }], 14), 0, -F * t, 0)), ...pair(cable('dark', [0.3 * k, -F * 0.05, -0.1], [0.32 * k, -F * 0.95, -0.05], [0.14 * k, 0, -0.1], 0.06 * k)));
  r.add('gripL', loft('dark', [{ y: -0.16, w: 0.3, f: 0.15 }, { y: 0.12, w: 0.3, f: 0.15 }]), join([
    loft(tone, [{ y: -0.1, w: 0.5 * k, f: 0.25 * k, e: 2.4 }, { y: 0.45, w: 0.62 * k, f: 0.31 * k, e: 2.4 }, { y: 0.48, w: 0.52 * k, f: 0.26 * k, e: 2.4, c: 'dark' }, { y: 0.56, w: 0.5 * k, f: 0.25 * k, e: 2.4, c: 'dark' }], 16),
    ...[0, 1, 2].map((i) => move(rod('metal', [0.3 * k, 0.3, 0], [0.2 * k, 1.05 * k, 0], 0.07 * k, 0.02), 0, 0, 0).rotateY((i / 3) * Math.PI * 2)),
  ]).rotateX(Math.PI / 2));
  r.hold.L = 'cannon';
  r.muzzles.L = [0, 0, 1.1 * k];
  r.streak('gripL', [0, 0, 0.55], [0, 0, 0.95 * k], 0.2 * k);
}

/** 奪った大砲。太い砲身の上に、反動を受ける筒を載せる */
const howitzer = (k: number) =>
  join([
    shell('loot', [{ y: -0.7, w: 0.76, f: 0.42, e: 4 }, { y: 0, w: 0.92, f: 0.5, e: 4 }, { y: 0.04, w: 0.86, f: 0.47, e: 4, c: 'dark' }, { y: 0.08, w: 0.92, f: 0.5, e: 4 }, { y: 0.7, w: 0.7, f: 0.38, e: 4 }], 18),
    loft('metal', [{ y: 0.6, w: 0.5, f: 0.25, e: 2 }, { y: 1.3, w: 0.44, f: 0.22, e: 2 }, { y: 1.34, w: 0.36, f: 0.18, e: 2 }, { y: 2.1, w: 0.34, f: 0.17, e: 2, c: 'dark' }, { y: 2.14, w: 0.5, f: 0.25, e: 3, c: 'lootMark' }, { y: 2.3, w: 0.52, f: 0.26, e: 3, c: 'dark' }, { y: 2.34, w: 0.5, f: 0.25, e: 3, c: 'metal' }, { y: 2.6, w: 0.46, f: 0.23, e: 3, c: 'dark' }, { y: 2.62, w: 0.28, f: 0.14, e: 2, c: 'dark' }], 14),
    ...pair(move(disc('frame', 0.09, 1.5, 'y'), 0.2, 0.9, -0.36)),
  ]).rotateX(Math.PI / 2).scale(k, k, k);

for (const list of [...FOE_GEAR, FINERY, ARMS, HUED]) for (const [slot, shapes] of Object.entries(list) as [Slot, Record<string, (r: Rig, S: Shape) => void>][]) Object.assign(GEAR[slot], shapes);

/** 装備の名前の @ より後ろは塗り。同じ形でも、どの敵から取った物かを色で見分ける */
export const gearBase = (gear: string) => gear.split('@')[0];
/** 塗りと一緒に大きくする形。[関節の名前の頭, 横, 縦, 前後]。手に持つ物は、握りを残して最後に足した形だけを伸ばす */
const GROW: Record<string, [string, number, number, number]> = {
  'claw@leader': ['grip', 1.3, 1.3, 1.03],
  'longRifle@leader': ['grip', 1.08, 1.08, 1.32],
  'graftBlade@leader': ['grip', 1.7, 1.45, 1.12],
  'ward@leader': ['shoulder', 1.22, 1.24, 1.22],
  'greave@strong': ['shin', 1.12, 1, 1.14],
};
/** 塩の結晶。どれも同じ向きの立方体で、根元が埋まる */
const crystals = (at: [number, number, number, number, number?][]) => at.map(([x, y, z, s, teal]) => loft(teal ? 'sub' : 'main', [{ y: -s / 2, w: s, f: s / 2, e: 14 }, { y: s * 0.3, w: s, f: s / 2, e: 14, ...(teal ? { c: 'accent' as const } : {}) }, { y: s / 2, w: s, f: s / 2, e: 14 }], 12).translate(x, y, z));
/** 塗りのほかに足す形 */
const EXTRA: Record<string, (r: Rig, S: Shape) => void> = {
  'lames@salt': (r) => r.both('shoulder', ...crystals([[0.42, 0.72, 0.02, 0.62, 1], [0.78, 0.6, -0.26, 0.44], [0.74, 0.56, 0.3, 0.36, 1], [0.16, 0.86, -0.26, 0.34], [0.98, 0.26, 0.04, 0.38, 1], [0.94, -0.08, -0.2, 0.26]])),
  // 切った梁を2本、肩に重ねて留める。切り口のHの形だけを黄色く塗る
  'lames@haul': (r) => r.both('shoulder', ...[[0.56, 0.86, 0.06, 1.15, 1], [0.94, 0.4, -0.06, 0.85, 0.8]].flatMap(([x, y, z, l, k]) => {
    const h = (tone: 'metal' | 'accent', len: number, grow: number, at: number) => {
      const flat = (w: number): [number, number][] => [[-len / 2, w], [len / 2, w], [len / 2, -w], [-len / 2, -w]];
      const side = (g: THREE.BufferGeometry) => g.rotateY(Math.PI / 2).translate(x, y, z + at);
      return [...[-1, 1].map((q) => side(slab(tone, flat((0.25 + grow) * k), (0.09 + grow) * k).rotateX(Math.PI / 2).translate(0, q * 0.2 * k, 0))), side(slab(tone, flat(0.18 * k), (0.09 + grow) * k))];
    };
    return [...h('metal', l, 0, 0), ...[-1, 1].flatMap((q) => h('accent', 0.07, 0.012, (q * l) / 2))];
  })),
  // 草摺の板の束ごとに、荷締めの帯を縦に掛けて金具で留める
  'skirt@haul': (r, S) => {
    for (const a of [0.42, 1.45, 2.6]) {
      const g = move(join([
        slab('accent', [[-0.08, 0.06], [0.08, 0.06], [0.1, -0.98], [-0.1, -0.98]], 0.05).translate(0, 0, 0.13),
        slab('metal', [[-0.17, 0.13], [0.17, 0.13], [0.17, -0.13], [-0.17, -0.13]], 0.09).translate(0, -0.42, 0.15),
        slab('dark', [[-0.09, 0.06], [0.09, 0.06], [0.09, -0.06], [-0.09, -0.06]], 0.03).translate(0, -0.42, 0.24),
      ]), 0, 0, 0, -0.16).rotateY(a).translate(Math.sin(a) * 0.5 * S.W, 0.02, Math.cos(a) * 0.4);
      r.add('pelvis', g, flip(g));
    }
  },
  'tails@salt': (r, S) => {
    // 裾の先ほど大きく育つ
    for (const [a, y, k] of [[1.1, -1.5, 1], [1.7, -1.75, 1.25], [2.5, -1.65, 1.15], [1.5, -0.3, 0.7], [2.3, -0.2, 0.7]]) {
      const out = y < -1 ? 0.42 : 0.12;
      const at = crystals([[0, 0, 0, 0.5 * k, 1], [0.27 * k, 0.26, 0.04, 0.34 * k], [-0.25 * k, 0.16, 0.06, 0.28 * k, 1]]).map((g) => g.translate(Math.sin(a) * (0.5 + out) * S.W, y, Math.cos(a) * (0.4 + out)));
      r.add('skirt', ...at, ...at.map((g) => flip(g)));
    }
  },
  // 1枚めの外へ、もう1束
  'cooler@strong': (r, S) => r.add('chest', ...[0, 1, 2].flatMap((i) => pair(move(slab(i % 2 ? 'metal' : 'sub', [[-0.24, -0.7], [0.2, -0.56], [0.36, 0.64], [-0.12, 0.9], [-0.3, 0.4]], 0.05), (0.3 + i * 0.16) * S.W, 0.95 + i * 0.07, -1.62, 0, Math.PI / 2 - 0.2 - i * 0.14, 0.08))), move(loft('frame', [{ y: -0.3, w: 0.34, f: 0.3 }, { y: 0.3, w: 0.4, f: 0.34 }]), 0, 0.8, -1.3)),
};
export function wear(r: Rig, S: Shape, slot: Slot, gear: string) {
  const [shape, tint] = gear.split('@') as [string, Tint?];
  const before = new Set(Object.values(r.geo).flat());
  (GEAR[slot][gear] ?? GEAR[slot][shape])?.(r, S);
  EXTRA[gear]?.(r, S);
  const big = GROW[gear];
  if (big) for (const [j, list] of Object.entries(r.geo)) if (j.startsWith(big[0])) {
    const added = list.filter((g) => !before.has(g));
    for (const g of big[0] === 'grip' ? added.slice(-1) : added) g.scale(big[1], big[2], big[3]);
  }
  if (big?.[0] === 'grip' && r.hold.R === 'long') r.muzzles.R[2] *= big[3];
  if (tint) for (const g of Object.values(r.geo).flat()) if (!before.has(g)) retint(g, tint);
}
