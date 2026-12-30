import * as THREE from 'three';
import type { Slot } from '../../core/inventory';
import type { MechSpec } from '../../core/look';
import { damp, wrapAngle } from '../../core/math';
import type { Rig, Shape } from '../frame';
import type { Mech } from '../mechModel';
import type { Motion } from '../mechMotion';
import { cable, disc, join, loft, move, nozzle, pair, rod, shell, slab, type Tone } from '../sculpt';
import { armor, axle, box } from '../shapes';
import { bar, lay, layShell, spring, Titan } from './titan';

/** 履帯。転輪の半径、前後の転輪の間、履板の数（転輪1周ぶん）。履板の間隔は転輪に合わせる */
const WHEEL = 0.62;
const SPAN = 2.1;
const TEETH = 12;
const PITCH = (WHEEL * Math.PI * 2) / TEETH;
const AXLE = WHEEL + 0.12;
/** 履帯の置き場所。左前、右前、左後、右後 */
const PODS = [[2.5, 2.8], [-2.5, 2.8], [2.5, -2.8], [-2.5, -2.8]];
/** 胴の中心の高さ */
const H = 2.85;
/** 履帯の大きさの倍率。胴を大きく見せるため、少し縮める */
const POD = 0.86;
/** 地響きを立てる間隔（m） */
const RUMBLE = 4;

/** 扉の開き具合を知らせる受け皿 */
export interface Hatch { t: number; time: number }
export interface Works { hatch?: Hatch; stacks: THREE.Object3D[]; doors: THREE.Object3D }
export const worksOf = (m: Mech) => m.root.userData.works as Works;

/** 歯車。厚みは x の向き */
const gear = (tone: Tone, r: number, thick: number, n: number) => join([
  disc(tone, r * 0.86, thick), disc('dark', r * 0.5, thick * 1.12, 'x', 'metal'), disc('metal', r * 0.2, thick * 1.5),
  ...Array.from({ length: n }, (_, i) => move(slab(tone, [[-0.13 * r, 0], [0.13 * r, 0], [0.08 * r, 0.26 * r], [-0.08 * r, 0.26 * r]], thick * 0.86, [0, 0], 0.02), -thick * 0.43, 0, 0, 0, Math.PI / 2).translate(0, r * 0.8, 0).rotateX((i / n) * Math.PI * 2)),
]);

function pod(t: Titan, side: number) {
  const g = new THREE.Group();
  const half = SPAN / 2;
  const pad = (y: number, z: number) => join([bar('dark', 1.24, 0.13, PITCH * 0.86).translate(0, y, z), bar('metal', 1.3, 0.09, PITCH * 0.3).translate(0, y + Math.sign(y) * 0.06, z)]);
  // 上下の直線は櫛のように滑らせ、両端は履板の付いた輪として回す
  const run = (y: number) => t.solid('legs', g, ...Array.from({ length: Math.round(SPAN / PITCH) }, (_, i) => pad(y, -half + (i + 0.5) * PITCH)));
  const low = run(-WHEEL);
  const high = run(WHEEL);
  low.position.y = high.position.y = AXLE;
  const wheels = [-half, half].map((z) => {
    const w = t.solid('legs', g, disc('frame', WHEEL * 0.93, 1.05, 'x', 'metal'), disc('metal', 0.22, 1.42), ...Array.from({ length: 5 }, (_, i) => move(disc('dark', 0.11, 1.1), 0, 0.36, 0).rotateX((i / 5) * Math.PI * 2)), ...Array.from({ length: TEETH }, (_, i) => pad(WHEEL, 0).rotateX((i / TEETH) * Math.PI * 2)));
    w.position.set(0, AXLE, z);
    return w;
  });
  t.solid('legs', g, ...[-0.52, 0, 0.52].map((z) => move(disc('frame', 0.36, 1.16, 'x', 'metal'), 0, 0.5, z)), bar('frame', 0.8, 0.62, SPAN).translate(0, AXLE, 0),
    // 胴を支える首
    loft('frame', [{ y: AXLE + 0.4, w: 0.9, f: 0.5 }, { y: 1.75, w: 0.7, f: 0.38 }, { y: 2.4, w: 0.8, f: 0.42 }]), ...pair(rod('metal', [0.5, AXLE + 0.5, 0.5], [0.36, 2.3, 0.2], 0.09, 0.09, 0.16)));
  t.plate('legs', g, [side * 0.7, AXLE + 0.1, 0], move(slab('main', [[-1.35, 0.36], [-0.95, 0.72], [0.95, 0.72], [1.35, 0.36], [1.2, -0.12], [0.55, -0.36], [-0.55, -0.36], [-1.2, -0.12]], 0.14, [0.02, 0.05]), side * 0.68, AXLE + 0.12, 0, 0, side * Math.PI / 2));
  t.plate('legs', g, [0, AXLE + 0.95, 0], lay('main', [{ y: -1.62, w: 1.3, f: 0.32, b: 0.02, e: 6 }, { y: -1.1, w: 1.4, f: 0.06, b: 0.16, e: 6 }, { y: 1.1, w: 1.4, f: 0.06, b: 0.16, e: 6 }, { y: 1.62, w: 1.3, f: 0.32, b: 0.02, e: 6 }]).translate(0, AXLE + 0.86, 0));
  t.plate('legs', g, [side * 0.84, AXLE + 0.28, 0], move(slab('sub', [[-0.5, 0.2], [0.5, 0.2], [0.36, -0.22], [-0.36, -0.22]], 0.07), side * 0.82, AXLE + 0.3, 0, 0, side * Math.PI / 2));
  return { g, low, high, wheels, dist: 0, turn: 0 };
}

export function carrierBody(spec: MechSpec): Mech {
  const t = new Titan(spec, '#c4552a', '#9a978c');
  const { core, head, armR, armL, legs } = t.parts;
  core.add(head, armR, armL);
  const ember = new THREE.MeshBasicMaterial({ color: spec.colors.glow });

  // 車台と炉。側面の切り欠きから火の色がのぞく
  t.solid('core', core,
    lay('frame', [{ y: -4.1, w: 3.2, f: 0.95, b: 0.9, e: 5 }, { y: 3.7, w: 3.4, f: 0.95, b: 0.9, e: 5 }], 18), ...PODS.filter((_, i) => i % 2 === 0).map(([, z]) => move(disc('frame', 0.42, 5.2, 'x', 'metal'), 0, -0.65, z)),
    ...pair(join([-3.2, -1.2, 0.8].map((z) => cable('dark', [1.75, 0.75, z], [1.8, 0.7, z + 1.5], [0.35, -0.75, 0], 0.09)))));
  for (const q of [-1, 1]) for (let i = 0; i < 4; i++) t.lamp(core, [q * 1.77, -0.32, -1.35 + i * 0.62], [0.1, 0.5, 0.26], ember);
  // 胴の外装。前へ低く、後ろへ高い
  t.plate('core', core, [0, 0.8, 2.9], layShell('main', [{ y: 1.7, w: 4.3, f: 0.1, b: 1.42, e: 6 }, { y: 3.0, w: 4.1, f: 0.3, b: 1.2, e: 6 }, { y: 3.05, w: 3.9, f: 0.25, b: 1.1, e: 6, c: 'dark' }, { y: 3.12, w: 4.1, f: 0.3, b: 1.18, e: 6 }, { y: 4.35, w: 3.3, f: 0.5, b: 0.45, e: 5 }], 22));
  t.plate('core', core, [0, 0.8, 0.4], layShell('main', [{ y: -0.95, w: 4.2, f: -0.25, b: 1.5, e: 6 }, { y: 1.62, w: 4.35, f: -0.25, b: 1.5, e: 6 }], 22));
  t.plate('core', core, [0, 1, -2.7], layShell('main', [{ y: -4.45, w: 3.7, f: 0.4, b: 1.2, e: 6 }, { y: -4.1, w: 4.3, f: 0.6, b: 1.6, e: 6 }, { y: -1.05, w: 4.35, f: -0.1, b: 1.6, e: 6 }], 22));
  // 舷側に並ぶ当て板。大きさと間をずらす
  for (const [z, w, tone] of [[-3.5, 1.0, 'sub'], [-2.2, 1.3, 'main'], [3.0, 1.1, 'sub']] as const) t.plate('core', core, [0, 0.5, z], ...pair(move(slab(tone, [[-w / 2, 0.55], [w / 2, 0.62], [w / 2 + 0.06, -0.5], [-w / 2 + 0.1, -0.66]], 0.13), 2.13, 0.62, z, 0, Math.PI / 2, 0.02)));
  // 瓦礫を押しのける排土板
  t.solid('core', core, ...pair(rod('metal', [1.2, -0.6, 3.4], [1.3, -0.9, 4.7], 0.13, 0.13, 0.22)));
  t.plate('core', core, [0, -0.7, 4.8], ...pair(move(slab('sub', [[-1.35, 0.75], [1.35, 0.6], [1.5, -0.75], [-1.35, -1.0]], 0.2, [0.05, 0.22]), 1.25, -0.95, 4.72, 0.06, 0.32)), ...pair(join([0.35, 0.95, 1.55, 2.15].map((x) => move(slab('metal', [[-0.17, 0.3], [0.17, 0.3], [0.1, -0.3], [-0.1, -0.3]], 0.12), x, -1.75, 5.12 - x * 0.34, -0.25, 0.32)))));
  // 煙突。高さをそろえない
  const stacks: THREE.Object3D[] = [];
  for (const [x, z, r, h] of [[-1.55, 1.05, 0.3, 3.1], [-1.6, 0.25, 0.36, 3.9], [-1.5, -0.6, 0.26, 2.7], [-0.95, 0.55, 0.22, 2.3]]) {
    t.solid('core', core, move(loft('frame', [{ y: 0, w: r * 2.6, f: r * 1.3, e: 2 }, { y: 0.5, w: r * 2.1, f: r * 1.05, e: 2 }, { y: h - 0.5, w: r * 1.8, f: r * 0.9, e: 2 }, { y: h - 0.46, w: r * 2.3, f: r * 1.15, e: 2, c: 'accent' }, { y: h - 0.12, w: r * 2.3, f: r * 1.15, e: 2, c: 'metal' }, { y: h, w: r * 2.1, f: r * 1.05, e: 2, c: 'dark' }], 14), x, 1.2, z), ...[0.36, 0.62].map((k) => move(disc('metal', r * 1.05, 0.1, 'y'), x, 1.2 + h * k, z)));
    const top = new THREE.Object3D();
    top.position.set(x, 1.3 + h, z);
    core.add(top);
    stacks.push(top);
  }
  // 横腹でむき出しに回る大歯車と、押し引きする棒
  const gears = [-1, 1].flatMap((q) => [[1.15, 0.2, 0.95, 14], [-0.28, 0.66, 0.62, 9]].map(([z, y, r, n], i) => {
    const m = t.solid('core', core, gear(i ? 'metal' : 'accent', r, 0.24, n));
    m.position.set(q * (2.24 + i * 0.03), y, z);
    return { m, rate: (i ? -14 / 9 : 1) * q };
  }));
  // 正面の口。歯の付いた2本の輪が、瓦礫を炉へ巻き込む
  const jaws = [0.72, 0.08].map((y, i) => {
    const m = t.solid('core', core, disc('frame', 0.27, 2.75, 'x', 'metal'), ...Array.from({ length: 21 }, (_, n) => move(slab('metal', [[-0.12, 0], [0.12, 0], [0.02, 0.3]], 0.1), (n % 7) * 0.42 - 1.26, 0.22, -0.05).rotateX((n / 3) * Math.PI * 2 * 0.37)));
    m.position.set(0, y, 4.42);
    return { m, rate: i ? -1 : 1 };
  });
  t.lamp(core, [0, 0.4, 4.3], [2.5, 0.5, 0.1], ember);
  // 尻の排気口。格子の奥で炉が燃える
  t.lamp(core, [0, 0.45, -4.43], [2.2, 0.75, 0.08], ember);
  t.solid('core', core, ...Array.from({ length: 9 }, (_, i) => bar('dark', 0.13, 1.05, 0.12).translate(-1.12 + i * 0.28, 0.45, -4.5)), bar('metal', 2.6, 0.1, 0.16).translate(0, 0.45, -4.54));
  // 窓の列と梯子。大きさの目安になる細かな物
  for (const q of [-1, 1]) {
    for (let i = 0; i < 6; i++) t.lamp(core, [q * 1.66, 1.98, -3.75 + i * 0.34], [0.08, 0.1, 0.17]);
    for (let i = 0; i < 3; i++) t.lamp(core, [q * 1.66, 2.28, -3.75 + i * 0.68], [0.08, 0.1, 0.17]);
  }
  t.solid('core', core, ...pair(join([rod('metal', [2.22, -0.2, -3.02], [1.74, 2.55, -3.02], 0.03), rod('metal', [2.22, -0.2, -2.78], [1.74, 2.55, -2.78], 0.03), ...Array.from({ length: 9 }, (_, i) => rod('metal', [2.2 - i * 0.053, 0.1 + i * 0.29, -3.02], [2.2 - i * 0.053, 0.1 + i * 0.29, -2.78], 0.02))])),
    // 炉から煙突へ上がる太い管と、甲板の換気筒
    ...[0, 1, 2].map((i) => cable('metal', [-0.5 + i * 0.3, 1.35, 0.95 - i * 0.1], [-1.45, 1.75 + i * 0.3, 0.85 - i * 0.6], [0.1, 0.75, 0], 0.11)),
    ...[[0.45, 1.5], [0.85, 1.25], [0.5, 0.95]].map(([x, z]) => join([loft('metal', [{ y: 1.35, w: 0.22, f: 0.11, e: 2 }, { y: 1.95, w: 0.22, f: 0.11, e: 2 }], 10).translate(x, 0, z), loft('sub', [{ y: 1.9, w: 0.42, f: 0.21, e: 2 }, { y: 2.02, w: 0.36, f: 0.18, e: 2 }, { y: 2.12, w: 0.12, f: 0.06, e: 2 }], 10).translate(x, 0, z)])),
    // 右舷の起重機。先に鉤を垂らす
    move(disc('metal', 0.3, 0.3, 'y'), 1.55, 1.5, 3.05), rod('accent', [1.55, 1.6, 3.05], [1.75, 3.3, 3.5], 0.11, 0.08, 0.16), rod('accent', [1.75, 3.3, 3.5], [1.55, 3.0, 5.3], 0.08, 0.05), rod('metal', [1.6, 2.2, 3.2], [1.68, 3.15, 4.3], 0.045), rod('dark', [1.55, 3.0, 5.3], [1.55, 1.9, 5.3], 0.02), move(slab('metal', [[-0.12, 0.16], [0.12, 0.16], [0.1, -0.16], [-0.04, -0.06]], 0.08), 1.55, 1.8, 5.27));
  // 甲板の手すりと配管、群れの格納庫の枠
  t.solid('core', core,
    ...pair(rod('metal', [1.95, 2.0, 1.2], [1.95, 2.0, 3.0], 0.035)), ...[1.2, 1.8, 2.4, 3.0].flatMap((z) => pair(rod('metal', [1.95, 1.3, z], [1.95, 2.0, z], 0.03))),
    ...pair(cable('accent', [1.2, 1.5, 0.9], [1.5, 1.6, -0.8], [0, 0.35, 0], 0.09)),
    lay('sub', [{ y: -4.2, w: 3.3, f: -1.2, b: 2.6, e: 7 }, { y: -0.75, w: 3.3, f: -1.2, b: 2.6, e: 7 }], 20), bar('dark', 2.7, 0.1, 3.0).translate(0, 2.62, -2.45));
  for (const z of [-3.4, -2.5, -1.6]) t.lamp(core, [0, 2.68, z], [2.2, 0.06, 0.18], ember);
  for (const x of [-0.75, 0.75]) for (const z of [-3.3, -2.45, -1.6]) t.solid('core', core, move(shell('loot', [{ y: 0, w: 0.72, f: 0.34, e: 3 }, { y: 0.3, w: 0.5, f: 0.24, e: 3 }]), x, 2.62, z));

  // 背の扉。左右へ跳ね上がる
  armL.position.set(0, 2.72, -2.45);
  const leaves = [-1, 1].map((q) => {
    const hinge = new THREE.Group();
    hinge.position.set(q * 1.6, 0, 0);
    armL.add(hinge);
    // 縁の高い一枚板に、斜めの筋と把手
    const g = join([
      move(slab('main', [[-1.75, 0.0], [1.75, 0.0], [1.75, 1.25], [1.45, 1.56], [-1.45, 1.56], [-1.75, 1.25]], 0.24, [0, 0.12]), 0, 0, 0, 0, 0, 0),
      ...[-1.05, 0, 1.05].map((x) => move(slab('sub', [[-0.16, 0.12], [0.16, 0.12], [0.16, 1.32], [-0.16, 1.32]], 0.1, [0, 0.1]), x, 0, 0.22)),
      move(disc('metal', 0.14, 3.3, 'x'), 0, 0.02, 0.06),
    ]).rotateX(-Math.PI / 2).rotateY((q * Math.PI) / 2);
    t.solid('armL', hinge, g);
    t.solid('armL', hinge, rod('metal', [-q * 0.2, -0.1, 0.9], [-q * 0.9, 0.06, 0.9], 0.06), rod('metal', [-q * 0.2, -0.1, -0.9], [-q * 0.9, 0.06, -0.9], 0.06));
    return { hinge, q };
  });

  // 管制塔。窓に灯りがともり、皿が回る
  head.position.set(1.3, 1.4, 0.2);
  t.solid('head', head, loft('frame', [{ y: -0.1, w: 0.9, f: 0.5 }, { y: 1.3, w: 0.66, f: 0.36 }]), loft('dark', [{ y: 1.2, w: 1.1, f: 0.6, b: 0.55, e: 5 }, { y: 2.1, w: 1.2, f: 0.68, b: 0.55, e: 5 }]), rod('metal', [-0.2, 2.2, -0.2], [-0.24, 3.8, -0.3], 0.04, 0.02), ...[0.2, 0.6, 1.0].map((y) => move(bar('metal', 0.5, 0.05, 0.06), 0, y, 0.52)));
  t.plate('head', head, [0, 2.2, 0], loft('main', [{ y: 1.98, w: 1.42, f: 0.86, b: 0.62, e: 5 }, { y: 2.16, w: 1.46, f: 0.9, b: 0.64, e: 5 }, { y: 2.42, w: 0.96, f: 0.5, b: 0.42, e: 5 }], 16));
  t.plate('head', head, [0, 1.3, 0], shell('main', [{ y: 0.9, w: 1.1, f: 0.6, b: 0.56, e: 5 }, { y: 1.5, w: 1.3, f: 0.72, b: 0.62, e: 5 }], 16));
  t.lamp(head, [0, 1.75, 0.63], [0.94, 0.24, 0.1]);
  for (const q of [-1, 1]) t.lamp(head, [q * 0.6, 1.75, 0.1], [0.08, 0.22, 0.6]);
  const dish = new THREE.Group();
  dish.position.set(0.2, 2.45, -0.1);
  head.add(dish);
  t.solid('head', dish, rod('metal', [0, 0, 0], [0, 0.4, 0], 0.06), move(slab('sub', [[-0.75, 0.18], [0.75, 0.18], [0.6, -0.2], [-0.6, -0.2]], 0.07, [-0.35, 0]), 0, 0.5, 0.05));

  // 甲板の砲塔
  armR.position.set(-0.5, 1.75, 2.5);
  armR.rotation.order = 'YXZ';
  t.solid('core', core, move(disc('metal', 0.95, 0.3, 'y'), -0.5, 1.42, 2.5));
  t.solid('armR', armR, loft('frame', [{ y: -0.3, w: 1.5, f: 0.75, e: 2 }, { y: 0.1, w: 1.4, f: 0.7, e: 2 }]), ...pair(lay('dark', [{ y: 0.4, w: 0.3, f: 0.15, e: 2 }, { y: 2.1, w: 0.24, f: 0.12, e: 2 }, { y: 2.13, w: 0.36, f: 0.18, e: 3, c: 'metal' }, { y: 2.5, w: 0.36, f: 0.18, e: 3, c: 'metal' }], 12).translate(0.27, 0.28, 0)), move(disc('metal', 0.34, 1.1), 0, 0.28, 0.6));
  t.plate('armR', armR, [0, 0.3, 0], layShell('sub', [{ y: -1.0, w: 1.3, f: 0.2, b: 0.4, e: 5 }, { y: -0.2, w: 1.7, f: 0.3, b: 0.62, e: 5 }, { y: 0.55, w: 1.5, f: 0.26, b: 0.5, e: 5 }, { y: 0.95, w: 1.0, f: 0.14, b: 0.28, e: 5 }]).translate(0, 0.25, 0));
  t.lamp(armR, [0.55, 0.62, 0.62], [0.2, 0.14, 0.1]);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.28, 2.6);
  armR.add(muzzle);

  const pods = PODS.map(([x, z]) => {
    const p = pod(t, Math.sign(x));
    p.g.position.set(x, 0, z);
    p.g.scale.setScalar(POD);
    legs.add(p.g);
    return p;
  });
  const none = () => ({ shin: new THREE.Group(), foot: new THREE.Group() });
  t.upper.position.y = H;

  let ground = 0;
  let beats = 0;
  let sag = 0;
  let open = 0;
  let was: number | null = null;
  const m = t.mech({
    legL: { thigh: pods[0].g, ...none() }, legR: { thigh: pods[1].g, ...none() }, limbs: [pods[2].g, pods[3].g],
    muzzleR: muzzle, muzzleL: armL, foot: new THREE.Vector3(),
    stumps: { armR: [-0.5, 1.5, 2.5], armL: [0, 2.7, -2.4], head: [1.3, 1.5, 0.2], legs: [2.2, 1.9, 2.8] },
    walk: (_: Mech, s: Motion, dt: number) => {
      const k = m.root.scale.x;
      m.root.rotation.x = m.root.rotation.z = 0;
      const { yaw } = { yaw: m.root.rotation.y };
      const spin = was === null || dt <= 0 ? 0 : wrapAngle(yaw - was) / dt;
      was = yaw;
      let rolled = 0;
      pods.forEach((p, i) => {
        if (p.g.parent !== legs) return;
        // その履帯の場所が動く向きへ、履帯ごと首を振る。旋回の分も足すので滑らない
        const [x, z] = PODS[i];
        const vx = -s.right / k + spin * z;
        const vz = s.forward / k - spin * x;
        const v = Math.hypot(vx, vz);
        let go = v;
        if (v > 0.08) {
          let to = Math.atan2(vx, vz);
          if (Math.abs(wrapAngle(to - p.turn)) > Math.PI / 2) {
            to = wrapAngle(to + Math.PI);
            go = -v;
          }
          p.turn += wrapAngle(to - p.turn) * damp(4, dt);
        }
        p.dist += ((go * dt) / POD) * (s.grounded ? 1 : 0);
        rolled = Math.max(rolled, v * dt);
        p.g.rotation.y = p.turn;
        const shift = ((p.dist % PITCH) + PITCH) % PITCH;
        p.low.position.z = -shift + PITCH / 2;
        p.high.position.z = shift - PITCH / 2;
        for (const w of p.wheels) w.rotation.x = p.dist / WHEEL;
        p.g.position.y = s.grounded ? 0 : -0.3;
      });
      ground += rolled * k;
      m.breath += dt;
      const lost = pods[0].g.parent === legs ? 0 : 1;
      sag += (lost - sag) * damp(3, dt);
      const shake = Math.min(1, (rolled * k) / Math.max(1e-4, dt * 5));
      const y = H - spring(m, dt) * 0.35 - sag * 0.5 + Math.sin(m.breath * 23) * 0.012 * (0.5 + shake);
      m.upper.position.y = y;
      core.rotation.set(sag * 0.1 + Math.sin(m.breath * 2.1) * 0.005 * shake, 0, -sag * 0.11 + Math.sin(m.breath * 1.7) * 0.006 * shake);

      const works = worksOf(m);
      const { hatch } = works;
      if (hatch && (hatch.t += dt) > hatch.time + 0.9) works.hatch = undefined;
      const wide = works.hatch ? 1 : 0;
      open += (wide - open) * damp(wide ? 3.2 : 4.5, dt);
      for (const { hinge, q } of leaves) hinge.rotation.z = -q * open * 1.95;
      for (const g of gears) g.m.rotation.x += dt * g.rate * (0.5 + open * 5);
      for (const j of jaws) j.m.rotation.x += dt * j.rate * (0.8 + shake * 2 + open * 3);
      dish.rotation.y += dt * 1.3;
      ember.color.set(m.spec.colors.glow).multiplyScalar(0.72 + 0.16 * Math.sin(m.breath * 5) + open * 0.3);
      const turn = s.bearing ?? 0;
      armR.rotation.y += wrapAngle(turn - armR.rotation.y) * damp(4, dt);
      armR.rotation.x = -s.pitch;
      armR.rotation.z = armL.rotation.x = armL.rotation.z = head.rotation.x = head.rotation.z = 0;
      if (ground < RUMBLE) return false;
      ground = 0;
      pods[beats++ % 4].g.getWorldPosition(m.foot!);
      return true;
    },
  });
  m.root.userData.works = { stacks, doors: armL } satisfies Works;
  return m;
}

/** 背負う仕事場と、履帯を巻いた胸の装甲 */
export const carrierGear: Partial<Record<Slot, Record<string, (r: Rig, S: Shape) => void>>> = {
  back: {
    workshop: (r, S) => {
      const q = S.W;
      r.add('chest',
        // 角の丸い大きな箱。蓋と底を別の色で挟む
        move(shell('main', [{ y: -0.75, w: 1.15 * q, f: 0.42, e: 5 }, { y: -0.5, w: 1.4 * q, f: 0.52, e: 5 }, { y: 0.22, w: 1.46 * q, f: 0.54, e: 5 }, { y: 0.25, w: 1.36 * q, f: 0.5, e: 5, c: 'dark' }, { y: 0.31, w: 1.5 * q, f: 0.56, e: 5, c: 'sub' }, { y: 0.75, w: 1.4 * q, f: 0.5, e: 5, c: 'sub' }, { y: 0.92, w: 1.0 * q, f: 0.36, e: 5 }], 22), 0, 0.72, -1.18),
        // 横腹で回る歯車
        ...pair(move(gear('metal', 0.36, 0.13, 10), 0.77 * q, 0.6, -1.2)), ...pair(move(gear('accent', 0.21, 0.13, 7), 0.77 * q, 1.02, -1.42)),
        // 背面の作業口と、積み荷を締める帯
        move(slab('sub', [[-0.42 * q, 0.34], [0.42 * q, 0.34], [0.5 * q, -0.28], [-0.5 * q, -0.28]], 0.08), 0, 0.52, -1.7, 0, Math.PI),
        ...[-0.26, 0, 0.26].map((x) => move(slab('dark', [[-0.07, 0.2], [0.07, 0.2], [0.07, -0.18], [-0.07, -0.18]], 0.05), x * q, 0.52, -1.77, 0, Math.PI)),
        // 上に寝かせた丸めた布と、曲がった排気筒
        move(loft('accent', [{ y: -0.62 * q, w: 0.36, f: 0.18, e: 2 }, { y: 0.62 * q, w: 0.36, f: 0.18, e: 2 }]), 0, 1.8, -1.2, 0, 0, Math.PI / 2), ...[-0.36, 0.36].map((x) => move(disc('dark', 0.195, 0.07), x * q, 1.8, -1.2)),
        nozzle([-0.55 * q, 1.55, -1.5], [-0.16, 0.75, -0.2], 0.12));
      // 右肩の上へ折りたたんだ起重機の腕
      r.add('chest', move(disc('metal', 0.15, 0.3), 0.6 * q, 1.72, -1.15), rod('metal', [0.6 * q, 1.72, -1.15], [0.86 * q, 2.75, -1.35], 0.08, 0.06, 0.12), move(disc('metal', 0.1, 0.24), 0.86 * q, 2.75, -1.35), rod('accent', [0.86 * q, 2.75, -1.35], [0.8 * q, 2.35, -0.2], 0.07, 0.05), rod('dark', [0.8 * q, 2.35, -0.2], [0.8 * q, 1.95, -0.2], 0.02), move(slab('metal', [[-0.08, 0.1], [0.08, 0.1], [0.05, -0.14], [-0.02, -0.06]], 0.05), 0.8 * q, 1.86, -0.22));
      r.streak('chest', [-0.4 * q, 0.93, -1.76], [0.4 * q, 0.93, -1.76], 0.06, '#ffa23c');
    },
  },
  chest: {
    track: (r, S) => {
      const W = S.W;
      // 胸板の上に、履板を横向きに何枚も巻き付ける
      r.add('chest', shell('frame', [{ y: 0.02, w: 1.02 * W, f: 0.6, b: 0.32, e: 4, k: 0.1 }, { y: 0.5, w: 1.44 * W, f: 0.76, b: 0.36, e: 4.4, k: 0.16 }, { y: 1.04, w: 1.52 * W, f: 0.6, b: 0.34, e: 4.4, k: 0.06 }, { y: 1.14, w: 1.2 * W, f: 0.42, b: 0.3, e: 4 }], 20));
      for (let i = 0; i < 4; i++) {
        const y = 0.16 + i * 0.27;
        const w = (0.47 + Math.sin(((i + 1) / 5) * Math.PI) * 0.22) * W;
        const z = 0.7 + Math.sin(((i + 0.8) / 4.4) * Math.PI) * 0.26;
        const tilt = 0.34 - i * 0.22;
        // 1枚ごとに、両端の太いつなぎ目と、中央に立つ歯がある
        r.add('chest', move(slab(i % 2 ? 'main' : 'sub', [[-w, 0.09], [-w * 0.55, 0.12], [w * 0.55, 0.12], [w, 0.09], [w * 0.97, -0.09], [w * 0.5, -0.12], [-w * 0.5, -0.12], [-w * 0.97, -0.09]], 0.16, [0.42 / W, 0], 0.03), 0, y, z, tilt), move(slab('accent', [[-0.07, 0.1], [0.07, 0.1], [0.045, -0.1], [-0.045, -0.1]], 0.12), 0, y, z + 0.15, tilt), ...pair(move(disc('metal', 0.085, 0.2, 'x', 'dark'), w * 0.62, y, z - 0.06 * w)));
      }
      // 肩へ掛かる帯と、首を守る縁
      r.add('chest', ...pair(move(slab('main', [[-0.17, -0.34], [0.17, -0.34], [0.2, 0.3], [-0.1, 0.42]], 0.1, [0.4, 0.5]), 0.5 * W, 1.24, 0.24, -0.9, 0.14)), move(slab('sub', [[-0.4 * W, -0.1], [0.4 * W, -0.1], [0.32 * W, 0.18], [-0.32 * W, 0.18]], 0.09, [0.7, 0]), 0, 1.26, 0.46, -0.35));
    },
  },
};

/** 太い歯の歯車に、欠けと軸穴 */
export const carrierMat = ([a, b, c]: string[]) => [
  axle(a, 0.78, 0.42), axle(b, 0.5, 0.5), axle(c, 0.26, 0.62),
  ...Array.from({ length: 9 }, (_, i) => (i === 2 ? box(b, 0.36, 0.12, 0.26, 0, 0.78, 0, 0.7) : armor(a, 0.42, 0.34, 0.3, 0, 0.88, 0, 0.75)).rotateX((i / 9) * Math.PI * 2)),
].map((g) => g.rotateX(0.2).rotateY(-0.1));
