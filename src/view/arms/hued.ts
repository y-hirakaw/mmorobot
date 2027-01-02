import * as THREE from 'three';
import type { Rig, Shape } from '../frame';
import { held, stolenArm } from '../held';
import { cable, disc, facets, flip, join, loft, move, rod, shell, slab, type Tone, type V } from '../sculpt';
import { piece, working } from './work';

/**
 * 攻撃の仕組みは今ある武器と同じで、形と光の色（weapon.hue）だけが違う武器。作った理由は docs/memo/hues.md。
 * 撮るときは npm run shot -- loot hues
 */
type G = THREE.BufferGeometry;
const both = (g: G) => join([g, flip(g.clone().rotateY(Math.PI))]);
const leaf = (tone: Tone, pts: [number, number][], thick: number, edge = 0.035) => both(slab(tone, pts, thick, [0, 0], edge));
/** 刃物の向き。+x が刃、+y が切っ先 */
const edgeOn = (g: G) => g.rotateY(-Math.PI / 2).rotateX(Math.PI / 2);
/** 銃の向き。+y が銃口、+z が下 */
const gunOn = (g: G) => g.rotateX(Math.PI / 2);
const ring = (n: number, from = 0) => Array.from({ length: n }, (_, i) => from + (i / n) * Math.PI * 2);

/** 輪や、輪の一部。XY平面に置き、厚みは z。角を落とす。n を 6 にすると六角の輪 */
function band(tone: Tone, r0: number, r1: number, t: number, n = 24, a0 = 0, a1 = Math.PI * 2, face: Tone = tone): G {
  const c = Math.min(0.05, (r1 - r0) * 0.25, t * 0.25);
  const full = a1 - a0 > Math.PI * 1.999;
  const at = (r: number, i: number, z: number): V => [Math.cos(a0 + ((a1 - a0) * i) / n) * r, Math.sin(a0 + ((a1 - a0) * i) / n) * r, z];
  const h = t / 2;
  const sides: V[][] = [];
  const faces: V[][] = [];
  const lips: V[][] = [];
  const quad = (to: V[][], a: V, b: V, d: V, e: V) => to.push([a, b, d], [a, d, e]);
  for (let i = 0; i < n; i++) {
    const j = i + 1;
    quad(faces, at(r0 + c, i, h), at(r1 - c, i, h), at(r1 - c, j, h), at(r0 + c, j, h));
    quad(faces, at(r0 + c, j, -h), at(r1 - c, j, -h), at(r1 - c, i, -h), at(r0 + c, i, -h));
    quad(sides, at(r1, i, c - h), at(r1, j, c - h), at(r1, j, h - c), at(r1, i, h - c));
    quad(sides, at(r0, j, c - h), at(r0, i, c - h), at(r0, i, h - c), at(r0, j, h - c));
    quad(lips, at(r1 - c, i, h), at(r1, i, h - c), at(r1, j, h - c), at(r1 - c, j, h));
    quad(lips, at(r1, i, c - h), at(r1 - c, i, -h), at(r1 - c, j, -h), at(r1, j, c - h));
    quad(lips, at(r0, i, h - c), at(r0 + c, i, h), at(r0 + c, j, h), at(r0, j, h - c));
    quad(lips, at(r0 + c, i, -h), at(r0, i, c - h), at(r0, j, c - h), at(r0 + c, j, -h));
  }
  if (!full) {
    quad(sides, at(r0, 0, -h), at(r1, 0, -h), at(r1, 0, h), at(r0, 0, h));
    quad(sides, at(r1, n, -h), at(r0, n, -h), at(r0, n, h), at(r1, n, h));
  }
  return join([facets(face, faces), facets(tone, sides, () => 0.78), facets(tone, lips, () => 1.16)]);
}
/** 柄。巻き、締め輪、石突き */
const haft = (from: number, to: number, w = 0.16) => [
  loft('dark', [{ y: from, w, f: w / 2 }, { y: to, w: w * 1.15, f: w * 0.58 }], 10),
  ...[0.2, 0.45, 0.7].map((k) => disc('frame', w * 0.68, 0.09, 'y').translate(0, from + (to - from) * k, 0)),
  loft('metal', [{ y: from - 0.24, w: w * 1.3, f: w * 0.65, e: 4 }, { y: from, w: w * 1.7, f: w * 0.85, e: 4 }], 10),
];

// ---- 1 剣。検め手の物差し。目盛りの付いた長い尺に、寸法を挟む顎が2つ ----
function caliper(r: Rig, S: Shape) {
  const ticks = Array.from({ length: 11 }, (_, i) => {
    const y = 2.1 + i * 0.28;
    const l = i % 5 === 0 ? 0.3 : 0.16;
    return leaf('lootMark', [[-0.43, y], [-0.43 + l, y], [-0.43 + l, y + 0.07], [-0.43, y + 0.07]], 0.135, 0.02);
  });
  held(r, S, 'R', edgeOn(join([
    // 尺の身と、刃の側の鋼
    leaf('loot', [[-0.46, 0.5], [0.06, 0.5], [0.06, 5.1], [-0.06, 5.3], [-0.46, 5.3]], 0.11),
    leaf('metal', [[0.02, 1.9], [0.3, 2.05], [0.34, 4.75], [0.02, 5.1]], 0.05),
    leaf('dark', [[-0.02, 0.9], [0.1, 0.9], [0.1, 5.0], [-0.02, 5.0]], 0.085),
    ...ticks,
    // 先の固定の顎。刃の側へかぎになり、切っ先は斜めに落とす
    leaf('loot', [[-0.5, 4.95], [0.1, 4.95], [0.3, 5.2], [0.98, 5.02], [0.86, 5.5], [0.2, 6.3], [-0.5, 5.75]], 0.17, 0.05),
    leaf('metal', [[0.28, 5.16], [1.06, 4.94], [1.0, 5.2], [0.3, 5.36]], 0.1),
    disc('metal', 0.13, 0.46, 'z', 'dark').translate(-0.2, 5.4, 0),
    // 尺の上を滑る顎。つばを兼ねる
    shell('loot', [{ y: 0.72, w: 0.94, f: 0.3, e: 6, x: -0.16 }, { y: 1.5, w: 0.94, f: 0.3, e: 6, x: -0.16 }], 16),
    leaf('loot', [[0.2, 0.78], [0.86, 1.06], [1.2, 1.74], [0.66, 1.56], [0.2, 1.5]], 0.17, 0.05),
    leaf('metal', [[0.66, 1.5], [1.24, 1.72], [1.28, 1.88], [0.66, 1.68]], 0.1),
    disc('metal', 0.2, 0.84, 'z', 'dark').translate(-0.18, 1.1, 0),
    disc('lootMark', 0.12, 0.92, 'z', 'metal').translate(-0.18, 1.1, 0),
    // 送りねじ。峰の外に平行に通す
    rod('metal', [-0.66, 0.9, 0], [-0.66, 5.1, 0], 0.045), ...[1.1, 5.1].map((y) => disc('frame', 0.12, 0.2, 'y').translate(-0.66, y, 0)), rod('frame', [-0.66, 5.1, 0], [-0.4, 5.1, 0], 0.07),
    ...haft(-1.25, 0.6),
  ])), 0, 0.42, 5.8);
  r.streak('gripR', [0.2, -0.06, 2.4], [0.2, -0.06, 5.0], 0.05, '#ffffff');
  r.streak('gripR', [-0.2, -0.06, 2.4], [-0.2, -0.06, 5.0], 0.05, '#ffffff');
  r.hold.R = 'sword';
}

// ---- 2 重い武器。船の錨に長い柄を付けた ----
function anchor(r: Rig, S: Shape) {
  const fluke = (q: number, k: number) => join([
    // 厚い爪板。根元から、柄のほうへ折り返して開く
    leaf('loot', [[0.16, 0.34], [0.72, 0.5], [1.5, -0.55], [1.62, -1.62], [1.02, -1.1], [0.52, -0.4], [0.16, -0.3]].map(([x, y]): [number, number] => [x * k * q, y * k]), 0.24, 0.07),
    leaf('metal', [[1.44, -0.5], [1.58, -0.42], [1.78, -1.78], [1.6, -1.72]].map(([x, y]): [number, number] => [x * k * q, y * k]), 0.09),
    leaf('frame', [[0.3, 0.26], [0.62, 0.34], [1.2, -0.5], [1.0, -0.66], [0.62, -0.2]].map(([x, y]): [number, number] => [x * k * q, y * k]), 0.31, 0.05),
    disc('metal', 0.1, 0.74, 'z', 'dark').translate(0.62 * k * q, 0.06 * k, 0),
  ]);
  const link = (y: number, turn: number) => band('metal', 0.1, 0.2, 0.11, 10).scale(0.8, 1.35, 1).rotateY(turn).translate(0, y, 0);
  held(r, S, 'L', edgeOn(join([
    // 角ばった幹。手元へ細る
    loft('frame', [{ y: -2.0, w: 0.2, f: 0.1 }, { y: 1.0, w: 0.22, f: 0.11 }], 10),
    loft('loot', [{ y: 1.0, w: 0.3, f: 0.15, e: 7 }, { y: 1.1, w: 0.4, f: 0.2, e: 7 }, { y: 4.3, w: 0.56, f: 0.26, e: 7 }], 12),
    ...[1.5, 2.2, 2.9].map((y) => loft('lootMark', [{ y: y - 0.07, w: 0.5, f: 0.24, e: 7 }, { y: y + 0.07, w: 0.52, f: 0.25, e: 7 }], 12)),
    // 王冠。爪を受ける重い台と、軸
    shell('loot', [{ y: 3.9, w: 0.9, f: 0.4, e: 6 }, { y: 4.5, w: 1.5, f: 0.5, e: 6 }, { y: 4.84, w: 1.2, f: 0.42, e: 6 }], 16),
    disc('metal', 0.26, 1.16, 'z', 'dark').translate(0, 4.36, 0), disc('lootMark', 0.15, 1.24, 'z', 'metal').translate(0, 4.36, 0),
    fluke(1, 1.06).translate(0.24, 4.3, 0), fluke(-1, 0.82).translate(-0.22, 4.34, 0),
    ...[-1.15, -0.35, 0.45].map((y) => disc('dark', 0.15, 0.3, 'y').translate(0, y, 0)),
    // 石突きの輪と、切れた鎖
    band('metal', 0.18, 0.32, 0.16, 14).translate(0, -2.3, 0), link(-2.68, 1.57), link(-3.02, 0), link(-3.36, 1.57),
  ])), 0, 0.1, 4.2);
  r.streak('gripL', [0.33, -1.0, 4.35], [0.33, -1.5, 3.3], 0.07, '#f0b4dc');
  r.streak('gripL', [-0.33, -1.0, 4.35], [-0.33, -1.5, 3.3], 0.07, '#f0b4dc');
  r.hold.L = 'axe';
}

// ---- 3 爪。解体の鋸を3枚並べた腕 ----
const SAW = { r: 0.98, gap: 0.4, z: 1.35, teeth: 11 };
function saws(r: Rig, S: Shape) {
  stolenArm(r, S, 'R', 0.92);
  const plate = (x: number, pts: [number, number][], tone: Tone, t: number) => leaf(tone, pts, t, 0.05).rotateY(Math.PI / 2).translate(x, 0, 0);
  r.add('gripR', join([
    // 鋸を抱える台と、軸を両側から受ける腕
    shell('loot', [{ y: -0.6, w: 1.0, f: 0.42, b: 0.44, e: 6 }, { y: -0.1, w: 1.24, f: 0.5, b: 0.56, e: 6 }, { y: 0.34, w: 1.2, f: 0.4, b: 0.54, e: 6 }], 16).rotateX(Math.PI / 2),
    ...[-0.66, 0.66].map((x) => plate(x, [[0.3, 0.42], [-0.5, 0.34], [-1.5, 0.2], [-1.62, 0], [-1.5, -0.2], [-0.5, -0.42], [0.3, -0.46]], 'loot', 0.07)),
    disc('metal', 0.2, 1.72, 'x', 'dark').translate(0, 0, SAW.z), disc('lootMark', 0.13, 1.82, 'x', 'metal').translate(0, 0, SAW.z),
    // 上と後ろを覆う、刃よけ。下と前は開ける
    ...[-SAW.gap, 0, SAW.gap].map((x) => band('loot', SAW.r * 0.78, SAW.r * 1.16, 0.2, 9, Math.PI * 0.52, Math.PI * 1.06, 'lootMark').rotateY(-Math.PI / 2).translate(x, 0, SAW.z)),
    rod('frame', [-0.6, 1.0, SAW.z - 0.3], [0.6, 1.0, SAW.z - 0.3], 0.09), rod('frame', [-0.6, 0.4, 0.45], [0.6, 0.4, 0.45], 0.1),
    ...[-0.34, 0.34].map((x) => cable('dark', [x, 0.4, -0.5], [x, 0.9, SAW.z - 0.55], [0, 0.4, 0], 0.06)),
  ]));
  working(r, 'gripR', (p) => {
    const pts: [number, number][] = Array.from({ length: SAW.teeth }, (_, i) => {
      // 輪郭は、歯の中も歯から歯へも、同じ向きに回す。逆戻りすると面が重なって格子の模様が出る
      const a = -(i / SAW.teeth) * Math.PI * 2;
      const w = (Math.PI * 2) / SAW.teeth;
      // 歯の前は切り立ち、後ろはなだらかに落ちる
      return [[1.0, 0], [0.97, 0.3], [0.84, 0.62], [0.8, 0.86]].map(([k, t]): [number, number] => [Math.cos(a - t * w) * k * SAW.r, Math.sin(a - t * w) * k * SAW.r]);
    }).flat();
    const o = piece(p, 'crimson', [-SAW.gap, 0, SAW.gap].flatMap((x) => [
      leaf('metal', pts, 0.05, 0.03).rotateY(-Math.PI / 2).translate(x, 0, 0),
      ...ring(4).map((a) => disc('dark', 0.11, 0.13, 'x').translate(x, Math.cos(a) * 0.52, Math.sin(a) * 0.52)),
      disc('frame', 0.34, 0.2, 'x').translate(x, 0, 0),
    ]));
    o.position.set(0, 0, SAW.z);
    return { mesh: o, work: (d) => void o.rotateX(d.dt * 7) };
  });
  for (const x of [-SAW.gap, 0, SAW.gap]) r.streak('gripR', [x, 1.13, SAW.z - 0.25], [x, 0.76, SAW.z - 0.84], 0.07, '#ff1fa8');
  r.hold.R = 'mount';
  r.trail = 'claw';
  r.muzzles.R = [0, 0, 2.3];
}

// ---- 4 長銃。起重機の腕の中に銃身を通した ----
function boomRifle(r: Rig, S: Shape) {
  const [y0, y1, a0, a1] = [0.75, 4.5, 0.34, 0.13];
  const wide = (y: number) => a0 + ((a1 - a0) * (y - y0)) / (y1 - y0);
  const at = (y: number, i: number): V => [(i % 2 ? 1 : -1) * wide(y), y, (i < 2 ? -1 : 1) * wide(y) * 1.15 - 0.05];
  const n = 5;
  // 先へ行くほど間を詰める
  const cuts = Array.from({ length: n + 1 }, (_, i) => y0 + (y1 - y0) * (1 - (1 - i / n) ** 1.25));
  const faces: [number, number][] = [[0, 1], [1, 3], [3, 2], [2, 0]];
  held(r, S, 'R', gunOn(join([
    // 4本の主材と、斜めの筋。太さは遠くでも消えない値にする
    ...[0, 1, 2, 3].map((i) => rod('loot', at(y0 - 0.1, i), at(y1, i), 0.065, 0.055)),
    ...cuts.slice(0, n).flatMap((y, k) => faces.map(([a, b], f) => ((k + f) % 2 ? rod('loot', at(y, a), at(cuts[k + 1], b), 0.042) : rod('loot', at(y, b), at(cuts[k + 1], a), 0.042)))),
    ...cuts.slice(1, n).map((y) => loft('lootMark', [{ y: y - 0.05, w: wide(y) * 2.3, f: wide(y) * 1.3, e: 9 }, { y: y + 0.05, w: wide(y) * 2.3, f: wide(y) * 1.3, e: 9 }], 12).translate(0, 0, -0.05)),
    // 中を通る銃身と、先の重い口
    loft('metal', [{ y: 0.3, w: 0.2, f: 0.1, e: 2 }, { y: 5.0, w: 0.15, f: 0.075, e: 2 }], 10).translate(0, 0, -0.05),
    shell('loot', [{ y: 4.3, w: 0.36, f: 0.2, e: 6 }, { y: 4.72, w: 0.42, f: 0.23, e: 6 }, { y: 4.76, w: 0.36, f: 0.2, e: 6, c: 'dark' }, { y: 4.84, w: 0.42, f: 0.23, e: 6 }, { y: 5.14, w: 0.34, f: 0.19, e: 6 }], 14).translate(0, 0, -0.05),
    // 機関部。根元の四角い台、上に巻き上げの胴、後ろに釣り合いの錘
    shell('loot', [{ y: -0.5, w: 0.5, f: 0.34, b: 0.3, e: 7 }, { y: 0.66, w: 0.74, f: 0.44, b: 0.42, e: 7 }, { y: 0.86, w: 0.7, f: 0.4, b: 0.4, e: 7 }], 16),
    disc('metal', 0.27, 0.62, 'x', 'dark').translate(0, 0.3, -0.5), ...[-0.26, 0.26].map((x) => disc('lootMark', 0.34, 0.09, 'x', 'metal').translate(x, 0.3, -0.5)),
    rod('metal', [0.0, 0.3, -0.72], [0.0, 2.2, -0.34], 0.035), rod('metal', [0, 2.2, -0.34], [0, 2.2, -0.1], 0.07),
    shell('frame', [{ y: -1.16, w: 0.56, f: 0.4, b: 0.3, e: 7 }, { y: -0.6, w: 0.6, f: 0.42, b: 0.32, e: 7 }], 14), ...[-1.02, -0.88, -0.74].map((y) => loft('dark', [{ y: y - 0.025, w: 0.63, f: 0.44, b: 0.34, e: 7 }, { y: y + 0.025, w: 0.63, f: 0.44, b: 0.34, e: 7 }], 14)),
  ])), 0.3, 0.12, 5.1);
  r.streak('gripR', [0, 0.35, 1.3], [0, 0.35, 4.3], 0.16, '#ffffff');
  r.hold.R = 'long';
}

// ---- 5 ミサイル。腕を通した六角の枠に、発射口を2つずつ ----
function hexRack(r: Rig, S: Shape) {
  const [L, F] = [S.limb, S.fore];
  r.drop('foreR');
  r.geo.handR = [];
  r.add('forearmR', ...[loft('dark', [{ y: -F, w: 0.42, f: 0.23 }, { y: 0.1, w: 0.34, f: 0.22 }]),
    shell('loot', [{ y: -F * 0.96, w: 0.6 * L, f: 0.34 * L, e: 6 }, { y: -F * 0.14, w: 0.48 * L, f: 0.28 * L, e: 6 }], 16), disc('metal', 0.22, 0.58)].map(flip));
  const R = 1.02;
  const mid = R * Math.cos(Math.PI / 6);
  r.add('gripR', join([
    // 六角の枠を前後に2枚。間に筒を挟む
    ...[-0.28, 0.5].map((z) => band('frame', R * 0.72, R * 1.24, 0.2, 6).translate(0, 0, z)),
    ...ring(6, Math.PI / 6).flatMap((a, i) => [
      // 辺ごとの装甲と、筒2本
      shell(i % 3 === 1 ? 'lootMark' : 'loot', [{ y: -0.42, w: 0.94, f: 0.12, b: 0.1, e: 7 }, { y: -0.1, w: 1.04, f: 0.2, b: 0.1, e: 7 }, { y: 0.44, w: 1.04, f: 0.18, b: 0.1, e: 7 }, { y: 0.62, w: 0.9, f: 0.1, b: 0.1, e: 7 }], 14).rotateX(Math.PI / 2).rotateZ(Math.PI).translate(0, mid + 0.17, 0),
      ...[-0.25, 0.25].flatMap((x) => [
        loft('metal', [{ y: -0.72, w: 0.36, f: 0.18, e: 2, c: 'dark' }, { y: -0.7, w: 0.4, f: 0.2, e: 2 }, { y: -0.5, w: 0.3, f: 0.15, e: 2 }, { y: 0.6, w: 0.36, f: 0.18, e: 2 }, { y: 0.64, w: 0.44, f: 0.22, e: 6, c: 'loot' }, { y: 0.86, w: 0.44, f: 0.22, e: 6, c: 'loot' }, { y: 0.88, w: 0.3, f: 0.15, e: 2, c: 'dark' }], 12),
        loft('frame', [{ y: 0.84, w: 0.2, f: 0.1, e: 2 }, { y: 0.892, w: 0.14, f: 0.07, e: 2 }], 10),
      ].map((g) => g.rotateX(Math.PI / 2).translate(x, mid - 0.02, 0))),
    ].map((g) => g.rotateZ(a - Math.PI / 6))),
    // 腕につなぐ3本の梁と、回る軸
    ...ring(3, Math.PI / 2).map((a) => rod('loot', [0, 0, 0.1], [Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.1], 0.13, 0.1)),
    disc('metal', 0.34, 0.9, 'z', 'dark').translate(0, 0, 0), disc('lootMark', 0.2, 1.1, 'z', 'metal').translate(0, 0, 0.04),
  ]));
  for (const a of ring(3, Math.PI / 2)) r.streak('gripR', [Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0.24], [Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.22], 0.07, '#2fd0dc');
  r.muzzles.R = [0, 0.3, 1.1];
}

// ---- 6 盾。炉の投げ込み口の扉。受けると、のぞき窓の奥から光の壁が出る ----
function furnaceDoor(r: Rig, S: Shape) {
  const F = S.fore;
  // 縦に長い板。ちょうつがいの側はまっすぐ、締める側の角だけを大きく落とす
  const panel: [number, number][] = [[-1.0, 1.7], [0.5, 1.7], [1.06, 1.12], [1.06, -1.2], [0.56, -1.95], [-0.72, -1.95], [-1.0, -1.66]];
  // 腕を前へ構えたときに縦長に立つよう、面の中で4分の1だけ回す。締め棒の先は前を向く
  const at = (g: G, out: number) => move(g.rotateZ(-Math.PI / 2), 0.6 + out, -F * 0.72, 0.1, 0, Math.PI / 2 - 0.16, 0);
  const box = (tone: Tone, x0: number, x1: number, y: number, h: number, t: number) => slab(tone, [[x0, y + h], [x1, y + h], [x1, y - h], [x0, y - h]], t, [0, 0], 0.04);
  const bars: [number, number, number][] = [[1.05, -0.66, 1.42], [-0.12, -0.8, 1.58], [-1.3, -0.66, 1.36]];
  r.add('forearmL',
    at(both(slab('loot', panel, 0.14, [0, 0], 0.08)), 0.1),
    // 縁を残して1段高くした中板と、裏の骨
    at(slab('frame', panel.map(([x, y]): [number, number] => [x * 0.8, y * 0.84]), 0.13, [0, 0], 0.05), 0.24),
    at(slab('loot', [[-0.5, 0.62], [0.52, 0.62], [0.52, 0.28], [-0.5, 0.28]], 0.2, [0, 0], 0.05), 0.3), at(slab('loot', [[-0.5, -0.5], [0.52, -0.5], [0.52, -0.92], [-0.5, -0.92]], 0.2, [0, 0], 0.05), 0.3),
    // 横へ突き通す3本の締め棒。縁の外まで先が出て、受け金で押さえる
    ...bars.flatMap(([y, x0, x1]) => [
      at(box('metal', x0, x1, y, 0.12, 0.17), 0.36),
      at(box('loot', 0.66, 0.98, y, 0.24, 0.3), 0.3), at(box('lootMark', -0.62, -0.38, y, 0.19, 0.27), 0.32),
    ]),
    // 3本を一度に動かす縦の棒と、取っ手
    at(box('frame', 0.02, 0.2, -0.12, 1.5, 0.1), 0.5), ...bars.map(([y]) => at(disc('metal', 0.17, 0.26, 'z', 'dark').translate(0.11, y, 0), 0.6)),
    at(rod('lootMark', [0.11, -0.12, 0], [-0.3, -0.52, 0.16], 0.08, 0.07), 0.66), at(disc('dark', 0.11, 0.34, 'z').translate(-0.32, -0.54, 0.2), 0.66),
    // ちょうつがい
    ...[1.1, -1.2].map((y) => at(disc('metal', 0.23, 0.72, 'y', 'dark').translate(-1.1, y, 0.06), 0.14)), ...[1.1, -1.2].map((y) => at(box('loot', -1.1, -0.66, y, 0.26, 0.12), 0.22)),
    rod('metal', [0.1, -F * 0.3, 0], [0.66, -F * 0.3, 0.05], 0.12), rod('metal', [0.1, -F * 0.85, 0], [0.66, -F * 0.85, 0.05], 0.12));
  // のぞき窓。中板の2枚の庇の下に細く光る
  const put = (x: number, y: number): V => {
    const v = new THREE.Vector3(y, -x, 0.4).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2 - 0.16);
    return [v.x + 0.6, v.y - F * 0.72, v.z + 0.1];
  };
  for (const y of [0.15, -0.39]) r.streak('forearmL', put(-0.62, y), put(0.66, y), 0.055, '#00c870');
}

export const HUED = { armR: { caliper, saws, boomRifle, hexRack }, armL: { anchor, furnaceDoor } };
