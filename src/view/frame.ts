import * as THREE from 'three';
import type { Body, Slot } from '../core/inventory';
import type { Hold } from './hold';
import { cable, disc, flip, join, loft, move, paint, pair, rod, shell, skin, slab, type Cut, type Scheme, type Tone, type V } from './sculpt';

export type Side = 'L' | 'R';
export type Limb = 'shoulder' | 'forearm' | 'hand' | 'grip' | 'thigh' | 'shin' | 'foot' | 'toe';
export type Joint = 'pelvis' | 'skirt' | 'chest' | 'head' | `${Limb}${Side}`;
const LIMBS: Limb[] = ['shoulder', 'forearm', 'hand', 'grip', 'thigh', 'shin', 'foot', 'toe'];
const JOINTS: Joint[] = ['pelvis', 'skirt', 'chest', 'head', ...LIMBS.flatMap((l): Joint[] => [`${l}L`, `${l}R`])];
/** 布のように、組んだあとも毎コマ形の変わる装備 */
export interface Live {
  mesh: THREE.Mesh;
  /** 噴かすと開く物か。格納庫で、付けた時に1度開いて見せる */
  opens?: boolean;
  /** 体の根元。ここの動きを風として受ける */
  root: THREE.Object3D;
  /** 立っているときの形に落ち着かせる */
  settle(): void;
  step(dt: number, thrust: boolean): void;
}
export interface LiveParts { at: Joints; S: Shape; scheme: Scheme; material: THREE.MeshToonMaterial; /** 一緒に付けている装備の場所 */ worn: Set<Slot>; /** 背の布があるかと、その開き具合。肩の布が避けるのに使う */ share: { back: boolean; open: number } }
export type FrameChoice = Pick<Body, 'head' | 'build' | 'arms' | 'legs'>;

/** 関節ごとに部品を集める入れ物。左右は x が正の側を作り、右へ写す */
export class Rig {
  readonly geo = {} as Record<Joint, THREE.BufferGeometry[]>;
  readonly lights: { joint: Joint; p: V; s: V; q?: THREE.Quaternion; color?: string }[] = [];
  /** 毎コマ形の変わる装備。関節につないでから作る */
  readonly live: { joint: Joint; slot?: Slot; make: (p: LiveParts) => Live }[] = [];
  /** 噴射の出る所と、銃口。銃口は grip から見た位置 */
  readonly nozzles: { joint: Joint; p: V }[] = [];
  readonly hold: Record<Side, Hold> = { L: 'mount', R: 'mount' };
  /** 剣を振ったあとに残る筋。省くと鋼の色 */
  trail?: 'silver';
  readonly muzzles: Record<Side, V> = { L: [0, 0, 1], R: [0, 0, 1] };
  /** 装備が素体の部品を置き換えるとき、元の部品を外すための名札 */
  readonly named = new Map<string, { joint: Joint; list: THREE.BufferGeometry[] }>();

  constructor() {
    for (const j of JOINTS) this.geo[j] = [];
  }
  /** いままでに足した部品のうち、印の無い物をその装備の物とする */
  own(slot: Slot) {
    for (const j of JOINTS) for (const g of this.geo[j]) if (!g.userData.seen) g.userData.slot = slot;
    for (const l of this.live) l.slot ??= slot;
    this.see();
  }
  see() {
    for (const j of JOINTS) for (const g of this.geo[j]) g.userData.seen = true;
  }
  add(j: Joint, ...g: THREE.BufferGeometry[]) {
    this.geo[j].push(...g);
  }
  /** 左右の同じ関節へ、写しを付ける */
  both(j: Limb, ...g: THREE.BufferGeometry[]) {
    this.geo[`${j}L`].push(...g);
    this.geo[`${j}R`].push(...g.map(flip));
  }
  glow(joint: Joint, p: V, s: V) {
    this.lights.push({ joint, p, s });
  }
  /** a から b へ伸びる細い光の筋 */
  streak(joint: Joint, a: V, b: V, w: number, color?: string) {
    const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const l = d.length();
    this.lights.push({ joint, p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], s: [w, l, w], q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), color });
  }
  jet(joint: Joint, p: V) {
    this.nozzles.push({ joint, p }, { joint, p: [-p[0], p[1], p[2]] });
  }
  name(key: string, joint: Joint, ...list: THREE.BufferGeometry[]) {
    this.named.set(key, { joint, list });
    this.add(joint, ...list);
  }
  drop(key: string) {
    const n = this.named.get(key);
    this.named.delete(key);
    if (n) this.geo[n.joint] = this.geo[n.joint].filter((g) => !n.list.includes(g));
  }
}

export interface Shape { W: number; H: number; limb: number; shoulder: number; hip: number; thigh: number; shin: number; upper: number; fore: number }
const SHAPES: Record<FrameChoice['build'], Shape> = {
  slim: { W: 0.86, H: 1.02, limb: 0.84, shoulder: 0.98, hip: 0.44, thigh: 2.05, shin: 2.25, upper: 1.3, fore: 1.3 },
  middle: { W: 1, H: 1, limb: 1, shoulder: 1.16, hip: 0.52, thigh: 1.95, shin: 2.1, upper: 1.28, fore: 1.28 },
  heavy: { W: 1.26, H: 1, limb: 1.26, shoulder: 1.46, hip: 0.66, thigh: 1.75, shin: 1.85, upper: 1.25, fore: 1.3 },
};

/** 素体。骨組みが見えていて、最低限の外装だけを持つ */
export function buildFrame(r: Rig, c: FrameChoice): Shape {
  const S = SHAPES[c.build];
  const { W } = S;
  const L = S.limb;

  // 骨盤
  r.add('pelvis', loft('frame', [{ y: -0.36, w: 0.34 * W, f: 0.2 }, { y: -0.12, w: 0.62 * W, f: 0.32 }, { y: 0.14, w: 0.72 * W, f: 0.34 }, { y: 0.24, w: 0.5 * W, f: 0.26 }]));
  r.name('axle', 'pelvis', move(disc('metal', 0.23 * L, S.hip * 2 + 0.24), 0, -0.05, 0));
  r.name('frontPlate', 'pelvis', move(slab('main', [[-0.17, 0.2], [0.17, 0.2], [0.2, 0.02], [0.08, -0.42], [-0.08, -0.42], [-0.2, 0.02]], 0.09), 0, 0.02, 0.32, -0.12));
  r.name('rump', 'pelvis', move(slab('sub', [[-0.24, 0.16], [0.24, 0.16], [0.16, -0.3], [-0.16, -0.3]], 0.1), 0, 0.02, -0.32, 0.12, Math.PI));
  // 腹。重なった背骨と、体をひねるための軸
  for (let i = 0; i < 4; i++) r.add('pelvis', loft(i % 2 ? 'frame' : 'dark', [{ y: 0.24 + i * 0.15, w: (0.5 - i * 0.01) * W, f: 0.25 }, { y: 0.28 + i * 0.15, w: 0.56 * W, f: 0.29 }, { y: 0.35 + i * 0.15, w: 0.56 * W, f: 0.29 }, { y: 0.39 + i * 0.15, w: 0.5 * W, f: 0.25 }], 14));
  r.add('pelvis', ...pair(rod('metal', [0.3 * W, 0.12, 0.12], [0.42 * W, 0.98, 0.16], 0.035, 0.035, 0.06)), ...pair(cable('dark', [0.2 * W, 0.1, -0.28], [0.3 * W, 1.0, -0.3], [0.08, 0, -0.14])));

  // 胸。前へ張り出し、腰へ向けて絞る
  r.name('chestShell', 'chest',
    loft('main', [
      { y: 0.02, w: 0.62 * W, f: 0.34, b: 0.3, c: 'dark' }, { y: 0.12, w: 0.86 * W, f: 0.5, b: 0.36, k: 0.06 }, { y: 0.42, w: 1.22 * W, f: 0.66, b: 0.42, k: 0.16, e: 3.6 },
      { y: 0.45, w: 1.18 * W, f: 0.63, b: 0.4, k: 0.15, e: 3.6, c: 'dark' }, { y: 0.48, w: 1.24 * W, f: 0.66, b: 0.42, k: 0.16, e: 3.6 }, { y: 0.78, w: 1.42 * W, f: 0.6, b: 0.46, k: 0.1, e: 3.8 }, { y: 1.02, w: 1.3 * W, f: 0.4, b: 0.42, e: 3.6 }, { y: 1.12, w: 0.86 * W, f: 0.26, b: 0.3, c: 'dark' },
    ], 18),
    move(slab('sub', [[-0.15, 0.24], [0.15, 0.24], [0.19, -0.02], [0.09, -0.24], [-0.09, -0.24], [-0.19, -0.02]], 0.07), 0, 0.42, 0.74, 0.1),
    move(slab('dark', [[-0.1, 0.035], [0.1, 0.035], [0.075, -0.035], [-0.075, -0.035]], 0.03), 0, 0.53, 0.82, 0.1),
    ...pair(join([0, 1, 2].map((i) => move(slab('dark', [[-0.13, 0.02], [0.13, 0.03], [0.13, -0.02], [-0.13, -0.02]], 0.05), 0.4 * W, 0.86 - i * 0.075, 0.53 + i * 0.035, 0.42, 0.32)))),
  );
  r.add('chest', loft('frame', [{ y: 1.06, w: 0.5, f: 0.24 }, { y: 1.26, w: 0.36, f: 0.18 }]), ...pair(rod('metal', [0.12, 1.08, 0.12], [0.08, 1.34, 0.06], 0.025, 0.025, 0.045)));
  r.add('chest', ...pair(move(disc('metal', 0.2 * L, 0.5), S.shoulder - 0.42, 0.82, 0)), ...pair(loft('frame', [{ y: 0.62, w: 0.4, f: 0.24, x: S.shoulder - 0.5 }, { y: 1.0, w: 0.34, f: 0.2, x: S.shoulder - 0.52 }])));
  // 胸の中身。装甲に穴が開くと見える
  r.add('chest', loft('frame', [{ y: 0.06, w: 0.5 * W, f: 0.26 }, { y: 0.5, w: 0.72 * W, f: 0.36, b: 0.28 }, { y: 0.98, w: 0.8 * W, f: 0.3 }]), ...[0.24, 0.42, 0.6, 0.78].map((y) => loft('metal', [{ y, w: (0.72 + y * 0.28) * W, f: 0.38, b: 0.3 }, { y: y + 0.06, w: (0.72 + y * 0.28) * W, f: 0.38, b: 0.3 }])), ...pair(cable('accent', [0.2 * W, 0.2, 0.36], [0.34 * W, 0.9, 0.34], [0.05, 0, 0.1], 0.03)));
  // 首を囲む襟
  r.add('chest', ...pair(move(slab('main', [[-0.16, -0.14], [0.16, -0.14], [0.13, 0.13], [-0.1, 0.19]], 0.07, [0.6, 0]), 0.3 * W, 1.13, 0.08, 0, Math.PI / 2 - 0.35, 0.12)), move(slab('sub', [[-0.24, -0.12], [0.24, -0.12], [0.2, 0.17], [-0.2, 0.17]], 0.08, [0.9, 0]), 0, 1.13, -0.24, 0.1, Math.PI));
  // 背中。噴射器を受ける台座
  r.add('chest', move(loft('frame', [{ y: -0.34, w: 0.5 * W, f: 0.12 }, { y: 0.3, w: 0.74 * W, f: 0.16 }, { y: 0.42, w: 0.6 * W, f: 0.1 }]), 0, 0.58, -0.44), ...pair(move(slab('sub', [[-0.13, 0.26], [0.13, 0.3], [0.15, -0.24], [-0.09, -0.3]], 0.08), 0.24 * W, 0.6, -0.56, 0, Math.PI)));
  r.name('backPack', 'chest', ...pair(nozzle0([0.2 * W, 0.34, -0.56], 0.12)));
  r.jet('chest', [0.2 * W, 0.0, -0.56]);

  arms(r, c.arms, S);
  legs(r, c.legs, S);
  feet(r, c.legs, S);
  head(r, c.head, c.build === 'heavy' ? 1.08 : 1);
  return S;
}

/** 腕。肩当てと武器は装備で替わるので、二の腕、前腕、手で違いを出す。関節の位置はどれも同じ */
function arms(r: Rig, kind: FrameChoice['arms'], S: Shape) {
  const L = S.limb;
  const U = S.upper;
  const F = S.fore;
  const both = (name: 'fore', g: THREE.BufferGeometry) => {
    r.name(`${name}L`, 'forearmL', g);
    r.name(`${name}R`, 'forearmR', flip(g));
  };
  // どの腕にも通る骨と関節
  r.both('shoulder', disc('frame', 0.25 * L, 0.34), loft('frame', [{ y: -U, w: 0.24 * L, f: 0.13 * L }, { y: -0.1, w: 0.3 * L, f: 0.16 * L }]));
  r.both('shoulder', move(disc('metal', (kind === 'bare' ? 0.21 : 0.17) * L, (kind === 'bare' ? 0.42 : 0.36) * L), 0, -U, 0));
  const pad = join([move(shell('main', [{ y: -0.3, w: 0.44 * L, f: 0.36 * L, b: 0.34 * L }, { y: 0.02, w: 0.54 * L, f: 0.42 * L, b: 0.4 * L }, { y: 0.26, w: 0.36 * L, f: 0.26 * L }]), 0.16, 0.08, 0, 0, 0, 0.16), move(slab('sub', [[-0.1, 0.12], [0.1, 0.12], [0.1, -0.16], [-0.1, -0.16]], 0.04), 0.4 * L, 0.08, 0, 0, Math.PI / 2, 0)]);
  r.name('padL', 'shoulderL', pad);
  r.name('padR', 'shoulderR', flip(pad));

  if (kind === 'gauntlet') {
    // 二の腕まで覆い、手首へ向けて大きく広がる籠手。拳も厚い
    r.both('shoulder', move(shell('main', [{ y: -U * 0.8, w: 0.5 * L, f: 0.29 * L, b: 0.27 * L, e: 4 }, { y: -U * 0.5, w: 0.56 * L, f: 0.32 * L, b: 0.3 * L, e: 4 }, { y: -U * 0.47, w: 0.51 * L, f: 0.29 * L, b: 0.27 * L, e: 4, c: 'dark' }, { y: -U * 0.44, w: 0.56 * L, f: 0.32 * L, b: 0.3 * L, e: 4 }, { y: -0.18, w: 0.48 * L, f: 0.27 * L, e: 4 }]), 0.03, 0, 0));
    r.both('forearm', loft('frame', [{ y: -F, w: 0.24 * L, f: 0.13 * L }, { y: 0, w: 0.26 * L, f: 0.14 * L }]));
    both('fore', join([
      shell('main', [{ y: -F * 0.98, w: 0.86 * L, f: 0.44 * L, b: 0.48 * L, k: 0.06 * L, e: 4 }, { y: -F * 0.72, w: 0.86 * L, f: 0.44 * L, b: 0.5 * L, k: 0.06 * L, e: 4 }, { y: -F * 0.69, w: 0.77 * L, f: 0.39 * L, b: 0.45 * L, k: 0.05 * L, e: 4, c: 'dark' }, { y: -F * 0.66, w: 0.82 * L, f: 0.42 * L, b: 0.47 * L, k: 0.05 * L, e: 4 }, { y: -F * 0.3, w: 0.56 * L, f: 0.3 * L, b: 0.33 * L, e: 4 }, { y: -F * 0.08, w: 0.46 * L, f: 0.25 * L, b: 0.27 * L, e: 4 }], 16),
      // 外側に重ねた厚板。肘より上へ張り出す
      move(slab('sub', [[-0.2 * L, 0.5 * F], [0.12 * L, 0.42 * F], [0.24 * L, -0.4 * F], [0, -0.52 * F], [-0.24 * L, -0.4 * F]], 0.12, [0.5, 0]), 0.42 * L, -F * 0.45, -0.02, 0, Math.PI / 2, 0),
      ...[0.2, 0.36].map((k) => move(disc('metal', 0.045 * L, 0.05), 0.52 * L, -F * k, 0)),
    ]));
    r.both('hand', ...fist(L * 1.2));
  } else if (kind === 'bare') {
    // 装甲を付けず、2本の骨と油圧の筒と配線を見せる
    r.both('shoulder', rod('metal', [0.15 * L, -0.24, 0.1 * L], [0.13 * L, -U * 0.92, 0.1 * L], 0.045 * L, 0.045 * L, 0.085 * L), rod('metal', [0.02, -0.24, -0.17 * L], [0.02, -U * 0.92, -0.14 * L], 0.04 * L, 0.04 * L, 0.075 * L), cable('accent', [-0.1 * L, -0.2, 0.12 * L], [-0.06 * L, -U * 0.96, 0.14 * L], [-0.05, 0, 0.1], 0.03 * L));
    r.both('shoulder', loft('sub', [{ y: -U * 0.62, w: 0.36 * L, f: 0.2 * L }, { y: -U * 0.46, w: 0.36 * L, f: 0.2 * L }]));
    both('fore', join([
      rod('frame', [0.12 * L, 0, 0], [0.09 * L, -F, 0], 0.085 * L), rod('frame', [-0.12 * L, 0, 0], [-0.09 * L, -F, 0], 0.075 * L),
      rod('metal', [0, -0.1, -0.16 * L], [0, -F * 0.86, -0.13 * L], 0.045 * L, 0.045 * L, 0.09 * L),
      loft('metal', [{ y: -F * 0.34, w: 0.42 * L, f: 0.15 * L }, { y: -F * 0.26, w: 0.42 * L, f: 0.15 * L }]), loft('sub', [{ y: -F * 0.98, w: 0.38 * L, f: 0.17 * L }, { y: -F * 0.8, w: 0.42 * L, f: 0.19 * L }]),
      cable('accent', [0.16 * L, -0.06, 0.12 * L], [0.1 * L, -F * 0.86, 0.15 * L], [0.1, 0, 0.08], 0.03 * L),
    ]));
    r.both('hand', ...fist(L));
  } else if (kind === 'claw') {
    // 肘から後ろへ伸びる刃と、長く曲がった爪
    r.both('shoulder', move(shell('main', [{ y: -U * 0.8, w: 0.3 * L, f: 0.18 * L, b: 0.17 * L }, { y: -0.36, w: 0.42 * L, f: 0.24 * L, b: 0.22 * L }, { y: -0.18, w: 0.38 * L, f: 0.21 * L }]), 0.02, 0, 0));
    r.both('forearm', loft('frame', [{ y: -F, w: 0.2 * L, f: 0.11 * L }, { y: 0, w: 0.24 * L, f: 0.13 * L }]));
    both('fore', join([
      shell('main', [{ y: -F * 0.94, w: 0.32 * L, f: 0.19 * L, b: 0.17 * L }, { y: -F * 0.5, w: 0.4 * L, f: 0.23 * L, b: 0.25 * L }, { y: -F * 0.1, w: 0.46 * L, f: 0.24 * L, b: 0.32 * L }]),
      // 薄い板を前後に向けて立てる。手首の外から、肘の後ろへ
      move(slab('sub', [[-0.12 * L, -F * 0.42], [0.1 * L, -F * 0.46], [0.24 * L, F * 0.1], [0.66 * L, F * 0.86], [0.12 * L, F * 0.42]], 0.07), 0.2 * L, -F * 0.5, -0.06 * L, 0, Math.PI / 2, 0),
    ]));
    r.both('hand', loft('frame', [{ y: -0.26 * L, w: 0.26 * L, f: 0.09 * L }, { y: 0, w: 0.2 * L, f: 0.1 * L }]), move(slab('main', [[-0.13, 0.1], [0.13, 0.1], [0.15, -0.12], [-0.15, -0.12]].map(([x, y]): [number, number] => [x * L, y * L]), 0.05), 0, -0.13 * L, 0.09 * L));
    const claw = (x: number, l: number) => [rod('metal', [x, -0.24 * L, 0], [x * 1.25, -(0.24 + l * 0.55) * L, 0.12 * L], 0.042 * L), rod('dark', [x * 1.25, -(0.24 + l * 0.55) * L, 0.12 * L], [x * 1.1, -(0.24 + l) * L, 0.36 * L], 0.042 * L, 0.006 * L)];
    r.both('hand', ...claw(-0.1 * L, 0.46), ...claw(0, 0.52), ...claw(0.1 * L, 0.46), rod('metal', [-0.13 * L, -0.08 * L, 0.02], [-0.24 * L, -0.26 * L, 0.12 * L], 0.04 * L), rod('dark', [-0.24 * L, -0.26 * L, 0.12 * L], [-0.16 * L, -0.46 * L, 0.32 * L], 0.04 * L, 0.006 * L));
  } else {
    r.both('shoulder', move(shell('main', [{ y: -U * 0.74, w: 0.36 * L, f: 0.21 * L, b: 0.2 * L }, { y: -0.34, w: 0.46 * L, f: 0.26 * L, b: 0.25 * L }, { y: -0.18, w: 0.42 * L, f: 0.23 * L }]), 0.02, 0, 0));
    r.both('forearm', loft('frame', [{ y: -F, w: 0.2 * L, f: 0.1 * L }, { y: 0, w: 0.24 * L, f: 0.13 * L }]));
    both('fore', join([
    shell('main', [{ y: -F * 0.9, w: 0.42 * L, f: 0.23 * L, b: 0.26 * L }, { y: -F * 0.62, w: 0.5 * L, f: 0.25 * L, b: 0.32 * L }, { y: -F * 0.59, w: 0.47 * L, f: 0.23 * L, b: 0.3 * L, c: 'dark' }, { y: -F * 0.56, w: 0.5 * L, f: 0.25 * L, b: 0.32 * L }, { y: -F * 0.2, w: 0.38 * L, f: 0.2 * L, b: 0.22 * L }]),
    move(slab('sub', [[-0.07, 0.24], [0.07, 0.24], [0.09, -0.26], [-0.09, -0.26]], 0.05), 0.23 * L, -F * 0.58, 0, 0, Math.PI / 2, 0),
  ]));
    r.both('hand', ...fist(L));
  }
}

/** 手。指を2節に分ける */
function fist(L: number): THREE.BufferGeometry[] {
  const hand: THREE.BufferGeometry[] = [loft('frame', [{ y: -0.27 * L, w: 0.25 * L, f: 0.09 * L }, { y: 0, w: 0.2 * L, f: 0.1 * L }]), move(slab('sub', [[-0.09, 0.07], [0.09, 0.07], [0.1, -0.09], [-0.1, -0.09]], 0.03), 0, -0.14 * L, 0.085 * L)];
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.068 * L;
    hand.push(rod('metal', [x, -0.26 * L, 0], [x, -0.42 * L, 0.09 * L], 0.032 * L), rod('dark', [x, -0.42 * L, 0.09 * L], [x, -0.46 * L, 0.25 * L], 0.028 * L, 0.02 * L));
  }
  hand.push(rod('metal', [-0.13 * L, -0.1 * L, 0.03], [-0.2 * L, -0.26 * L, 0.13 * L], 0.036 * L), rod('dark', [-0.2 * L, -0.26 * L, 0.13 * L], [-0.13 * L, -0.36 * L, 0.24 * L], 0.03 * L, 0.022 * L));
  return hand;
}

const nozzle0 = (p: V, q: number) => join([loft('dark', [{ y: -0.3, w: q * 2.4, f: q * 1.2, e: 2 }, { y: -0.27, w: q * 2.4, f: q * 1.2, e: 2, c: 'metal' }, { y: -0.2, w: q * 2, f: q, e: 2, c: 'frame' }, { y: 0.1, w: q * 1.6, f: q * 0.8, e: 2 }])]).translate(...p);

function legs(r: Rig, kind: FrameChoice['legs'], S: Shape) {
  const L = S.limb * (kind === 'pillar' ? 1.24 : 1);
  const T = S.thigh;
  const K = S.shin;
  // もも。股から膝まで、ほぼ同じ太さで下りる
  const hip = disc('frame', 0.27 * L, 0.36 * L);
  r.name('hipL', 'thighL', hip);
  r.name('hipR', 'thighR', flip(hip));
  r.both('thigh', loft('frame', [{ y: -T, w: 0.34 * L, f: 0.2 * L }, { y: -0.1, w: 0.36 * L, f: 0.21 * L }]), rod('metal', [0.02, -0.3, -0.24 * L], [0.02, -T * 0.92, -0.2 * L], 0.035, 0.035, 0.06));
  r.both('thigh', shell('main', [
    { y: -T * 0.86, w: 0.54 * L, f: 0.33 * L, b: 0.2 * L, k: 0.04, e: 4 }, { y: -T * 0.47, w: 0.58 * L, f: 0.35 * L, b: 0.25 * L, k: 0.05, e: 4 }, { y: -T * 0.45, w: 0.54 * L, f: 0.32 * L, b: 0.23 * L, k: 0.05, e: 4, c: 'dark' }, { y: -T * 0.43, w: 0.58 * L, f: 0.35 * L, b: 0.25 * L, k: 0.05, e: 4 }, { y: -T * 0.12, w: 0.6 * L, f: 0.34 * L, b: 0.28 * L, e: 4 },
  ], 16), move(slab('sub', [[-0.12, 0.3], [0.12, 0.34], [0.12, -0.3], [-0.08, -0.4]], 0.05), 0.29 * L, -T * 0.4, 0.02, 0, Math.PI / 2, 0));
  // 膝
  r.both('shin', disc('metal', 0.24 * L, 0.5 * L), move(slab('main', [[-0.18 * L, 0.2], [0.18 * L, 0.2], [0.23 * L, -0.02], [0.13 * L, -0.3], [-0.13 * L, -0.3], [-0.23 * L, -0.02]], 0.12, [0.7, 0.4]), 0, 0.03, 0.25 * L));
  if (kind === 'reverse') {
    // 逆関節。すねが後ろへ引け、足の甲が長く前へ伸びる
    const A = K * 0.72;
    r.both('shin', loft('frame', [{ y: -A, w: 0.32 * L, f: 0.18 * L }, { y: 0, w: 0.32 * L, f: 0.19 * L }]), shell('main', [{ y: -A * 0.88, w: 0.52 * L, f: 0.26 * L, b: 0.3 * L, e: 4 }, { y: -A * 0.4, w: 0.54 * L, f: 0.27 * L, b: 0.36 * L, e: 4 }, { y: -A * 0.12, w: 0.5 * L, f: 0.26 * L, b: 0.32 * L, e: 4 }], 16));
    r.both('shin', rod('metal', [0, -A * 0.2, -0.36 * L], [0, -A * 0.96, -0.34 * L], 0.045, 0.045, 0.08), move(disc('metal', 0.23 * L, 0.5 * L), 0, -A, 0));
    r.both('foot', loft('frame', [{ y: -K * 0.62, w: 0.3 * L, f: 0.17 * L }, { y: 0, w: 0.3 * L, f: 0.17 * L }]), shell('sub', [{ y: -K * 0.6, w: 0.56 * L, f: 0.3 * L, b: 0.28 * L, e: 4 }, { y: -K * 0.12, w: 0.44 * L, f: 0.24 * L, b: 0.22 * L, e: 4 }]));
    return;
  }
  // すね。膝から足元へ向かって太くなり、裾が足首を覆う
  const q = kind === 'pillar' ? 1.12 : 1;
  const cut = (y: number, w: number, f: number, b: number): Cut => ({ y: -K * y, w: w * L * q, f: f * L, b: b * L, k: 0.05 * L, e: 4 });
  r.both('shin', loft('frame', [{ y: -K, w: 0.4 * L, f: 0.22 * L }, { y: 0, w: 0.32 * L, f: 0.19 * L }]));
  const shin = join([shell('main', [
    cut(0.95, 0.76, 0.4, 0.42), cut(0.74, 0.68, 0.34, 0.38), { ...cut(0.725, 0.63, 0.31, 0.35), c: 'dark' }, cut(0.71, 0.67, 0.335, 0.375), cut(0.4, 0.6, 0.31, 0.35), cut(0.12, 0.54, 0.3, 0.31),
  ], 18), move(slab('sub', [[-0.12, 0.42], [0.1, 0.42], [0.18, -0.62], [-0.18, -0.62]], 0.05), 0.31 * L * q, -K * 0.42, -0.03, 0, Math.PI / 2, 0.05), ...[0, 1, 2].map((i) => move(slab('dark', [[-0.13, 0.02], [0.13, 0.02], [0.13, -0.02], [-0.13, -0.02]], 0.04), 0, -K * (0.46 + i * 0.06), -0.36 * L, 0, Math.PI))]);
  r.name('shinL', 'shinL', shin);
  r.name('shinR', 'shinR', flip(shin));
}

/** 足先。すねの裾より幅のある、平たく大きな足で重さを受ける */
function feet(r: Rig, kind: FrameChoice['legs'], S: Shape) {
  const L = S.limb * (kind === 'pillar' ? 1.24 : 1);
  const w = L * (kind === 'pillar' ? 1.2 : 1);
  // 前後に寝かせた断面。y がつま先の向き、f が下、b が上の厚み
  const lay = (tone: Tone, cuts: Cut[]) => move(loft(tone, cuts.map((c) => ({ ...c, y: c.y * L, w: c.w * w, f: c.f * L, b: (c.b ?? c.f) * L })), 16).rotateX(Math.PI / 2), 0, -0.2 * L, 0);
  const foot = join([lay('frame', [{ y: -0.56, w: 0.5, f: 0.1, b: 0.04, e: 5 }, { y: -0.42, w: 0.66, f: 0.13, b: 0.04, e: 5 }, { y: 0.55, w: 0.78, f: 0.13, b: 0.03, e: 5 }, { y: 0.98, w: 0.54, f: 0.1, b: 0.02, e: 5 }]), lay('main', [{ y: -0.5, w: 0.44, f: 0.01, b: 0.14, e: 4 }, { y: -0.36, w: 0.58, f: 0.01, b: 0.26, e: 4 }, { y: 0.2, w: 0.64, f: 0.01, b: 0.27, e: 4 }, { y: 0.42, w: 0.68, f: 0.01, b: 0.17, e: 4 }, { y: 0.45, w: 0.62, f: 0.01, b: 0.13, e: 4, c: 'dark' }, { y: 0.48, w: 0.68, f: 0.01, b: 0.15, e: 4 }, { y: 0.9, w: 0.5, f: 0.01, b: 0.06, e: 4 }])]);
  r.name('footL', 'toeL', foot);
  r.name('footR', 'toeR', flip(foot));
  // 足首と、甲を引く軸
  r.both('toe', disc('metal', 0.18 * L, 0.5 * w), loft('frame', [{ y: -0.05 * L, w: 0.42 * L, f: 0.24 * L }, { y: 0.16 * L, w: 0.34 * L, f: 0.19 * L }]));
}

function head(r: Rig, kind: FrameChoice['head'], q: number) {
  const s = (v: number) => v * q;
  r.add('head', loft('frame', [{ y: -0.12, w: s(0.24), f: s(0.13) }, { y: 0.08, w: s(0.3), f: s(0.17) }]));
  if (kind === 'visor') {
    // 横一線の目。頬当てで顔をはさむ
    r.add('head', loft('main', [{ y: 0.22, w: s(0.4), f: s(0.26), b: s(0.27) }, { y: 0.36, w: s(0.42), f: s(0.25), b: s(0.3) }, { y: 0.5, w: s(0.32), f: s(0.15), b: s(0.24) }, { y: 0.55, w: s(0.16), f: 0.05, b: s(0.14) }], 16));
    r.add('head', loft('dark', [{ y: 0.1, w: s(0.3), f: s(0.2), b: s(0.2) }, { y: 0.24, w: s(0.36), f: s(0.23), b: s(0.25) }], 16), ...pair(move(slab('main', [[-0.09, 0.09], [0.1, 0.11], [0.12, -0.02], [0.02, -0.15], [-0.05, -0.12]], 0.05), s(0.17), 0.14, s(0.04), 0, Math.PI / 2 - 0.25)), move(slab('sub', [[-0.06, 0.08], [0.06, 0.08], [0.035, -0.1], [-0.035, -0.1]], 0.05), 0, 0.08, s(0.18), 0.2));
    r.glow('head', [0, 0.205, s(0.235)], [s(0.3), 0.045, 0.03]);
  } else if (kind === 'twin') {
    // つり上がった2つの目と、前へ尖った顎
    r.add('head', loft('main', [{ y: 0.24, w: s(0.38), f: s(0.24), b: s(0.28), k: 0.05 }, { y: 0.4, w: s(0.36), f: s(0.2), b: s(0.3), k: 0.05 }, { y: 0.54, w: s(0.2), f: s(0.06), b: s(0.24) }], 16), loft('sub', [{ y: 0.0, w: s(0.14), f: s(0.24), b: 0.05, k: 0.04 }, { y: 0.14, w: s(0.28), f: s(0.24), b: s(0.16), k: 0.04 }, { y: 0.17, w: s(0.3), f: s(0.2), b: s(0.16), c: 'dark' }, { y: 0.25, w: s(0.34), f: s(0.2), b: s(0.22), c: 'dark' }], 16));
    r.add('head', ...pair(move(slab('main', [[-0.16, 0.05], [0.12, 0.09], [0.16, -0.02], [-0.1, -0.07]], 0.05), s(0.18), 0.26, -s(0.06), 0, Math.PI / 2)), move(slab('accent', [[-0.03, 0.02], [0.03, 0.02], [0.02, 0.34], [-0.02, 0.34]], 0.05), 0, 0.42, s(0.16), -0.75));
    r.glow('head', [s(0.085), 0.215, s(0.215)], [0.1, 0.035, 0.03]);
    r.glow('head', [-s(0.085), 0.215, s(0.215)], [0.1, 0.035, 0.03]);
  } else if (kind === 'mask') {
    // 目の穴だけを開けた一枚の面
    r.add('head', loft('frame', [{ y: 0.05, w: s(0.34), f: s(0.16), b: s(0.26) }, { y: 0.4, w: s(0.38), f: s(0.16), b: s(0.3) }, { y: 0.54, w: s(0.22), f: s(0.06), b: s(0.2) }], 16));
    r.add('head', move(slab('main', [[-0.2, 0.3], [-0.08, 0.38], [0.08, 0.38], [0.2, 0.3], [0.19, 0.02], [0.09, -0.24], [-0.09, -0.24], [-0.19, 0.02]].map(([x, y]) => [s(x), s(y)]), 0.09, [2.4, 0.5]), 0, 0.2, s(0.17)), ...[0, 1, 2].flatMap((i) => pair(move(slab('dark', [[-0.035, 0.01], [0.035, 0.01], [0.035, -0.01], [-0.035, -0.01]], 0.02), s(0.055), 0.08 - i * 0.045, s(0.25)))));
    r.glow('head', [0, s(0.3), s(0.255)], [0.05, 0.15, 0.03]);
  } else {
    // 大きさの違うレンズを寄せた観測用の頭
    r.add('head', loft('main', [{ y: 0.06, w: s(0.34), f: s(0.16), b: s(0.3) }, { y: 0.24, w: s(0.44), f: s(0.2), b: s(0.36) }, { y: 0.42, w: s(0.38), f: s(0.17), b: s(0.34) }, { y: 0.48, w: s(0.24), f: s(0.1), b: s(0.24) }], 16));
    for (const [x, y, R] of [[-0.07, 0.29, 0.105], [0.11, 0.33, 0.062], [0.1, 0.19, 0.05]]) {
      r.add('head', move(disc('metal', s(R), 0.16, 'z'), s(x), y, s(0.22)));
      r.glow('head', [s(x), y, s(0.305)], [s(R) * 1.05, s(R) * 1.05, 0.02]);
    }
    r.add('head', ...pair(move(slab('sub', [[-0.14, 0.1], [0.08, 0.12], [0.1, -0.08], [-0.12, -0.1]], 0.05), s(0.21), 0.26, -s(0.1), 0, Math.PI / 2)), rod('metal', [s(0.2), 0.36, -s(0.16)], [s(0.26), 0.86, -s(0.26)], 0.014, 0.008));
  }
}

export type Joints = Record<Joint, THREE.Group>;
/** 逆関節は、ももを前へ、すねを後ろへ折り、足の甲を立てる */
export const BENT = { thigh: -0.75, shin: 1.15, foot: -0.32, meta: 0.62 };

/** 関節をつないで1体にする。姿勢は付けない */
export function link(r: Rig, S: Shape, legs: FrameChoice['legs'], scheme: Scheme): { root: THREE.Group; at: Joints; material: THREE.MeshToonMaterial; gear: Partial<Record<Slot, THREE.Mesh[]>>; live: Live[] } {
  const material = skin();
  const glow = new THREE.MeshBasicMaterial({ color: scheme.glow });
  const at = {} as Joints;
  const gear: Partial<Record<Slot, THREE.Mesh[]>> = {};
  for (const j of JOINTS) {
    at[j] = new THREE.Group();
    at[j].rotation.order = 'YXZ';
    const body = r.geo[j].filter((g) => !g.userData.slot);
    if (body.length) at[j].add(paint(body, scheme, material));
    // 外れる装備は、素体と分けておく
    for (const s of new Set(r.geo[j].map((g) => g.userData.slot as Slot | undefined))) {
      if (!s) continue;
      const m = paint(r.geo[j].filter((g) => g.userData.slot === s), scheme, material);
      at[j].add(m);
      (gear[s] ??= []).push(m);
    }
  }
  for (const l of r.lights) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...l.s), l.color ? new THREE.MeshBasicMaterial({ color: l.color }) : glow);
    m.position.set(...l.p);
    if (l.q) m.quaternion.copy(l.q);
    at[l.joint].add(m);
  }
  const root = new THREE.Group();
  root.add(at.pelvis);
  at.pelvis.add(at.chest, at.skirt);
  at.chest.position.set(0, RISE, 0);
  at.chest.add(at.head, at.shoulderL, at.shoulderR);
  at.head.position.set(0, 1.27, 0.05);
  for (const q of ['L', 'R'] as const) {
    const s = q === 'L' ? 1 : -1;
    at[`shoulder${q}`].position.set(s * S.shoulder * 0.86, 0.82, 0);
    at[`shoulder${q}`].add(at[`forearm${q}`]);
    at[`forearm${q}`].position.set(0, -S.upper, 0);
    at[`forearm${q}`].add(at[`hand${q}`]);
    at[`hand${q}`].position.set(0, -S.fore, 0);
    at[`hand${q}`].add(at[`grip${q}`]);
    at.pelvis.add(at[`thigh${q}`]);
    at[`thigh${q}`].position.set(s * S.hip, -0.05, 0);
    at[`thigh${q}`].add(at[`shin${q}`]);
    at[`shin${q}`].position.set(0, -S.thigh, 0);
    at[`shin${q}`].add(at[`foot${q}`]);
    at[`foot${q}`].position.set(0, -shinOf(S, legs), 0);
    at[`foot${q}`].add(at[`toe${q}`]);
    at[`toe${q}`].position.set(0, -metaOf(S, legs), 0);
  }
  const worn = new Set(JOINTS.flatMap((j) => r.geo[j].map((g) => g.userData.slot as Slot)));
  const share = { back: r.live.some((l) => l.slot === 'back'), open: 0 };
  const live = r.live.map(({ joint, slot, make }) => {
    const l = make({ at, S, scheme, material, worn, share });
    at[joint].add(l.mesh);
    if (slot) (gear[slot] ??= []).push(l.mesh);
    l.root = root;
    return l;
  });
  settle(root, live);
  return { root, at, material, gear, live };
}
/** いまの姿勢で、布を垂らし直す */
export function settle(root: THREE.Object3D, live: Live[]) {
  if (!live.length) return;
  root.updateMatrixWorld(true);
  for (const l of live) l.settle();
}
/** 腰から胸までの高さ */
export const RISE = 0.86;
export const shinOf = (S: Shape, k: FrameChoice['legs']) => S.shin * (k === 'reverse' ? 0.72 : 1);
/** 逆関節の、足首から足先までの長さ */
export const metaOf = (S: Shape, k: FrameChoice['legs']) => (k === 'reverse' ? S.shin * BENT.meta : 0);
/** 足首から足裏まで */
export const soleOf = (S: Shape, k: FrameChoice['legs']) => 0.33 * S.limb * (k === 'pillar' ? 1.24 : 1);
