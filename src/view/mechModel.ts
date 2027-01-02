import * as THREE from 'three';
import type { MechSpec } from '../core/look';
import type { Slot } from '../core/inventory';
import type { Arm } from './hold';
import { hurtable, markPlate } from './wounds';
import { FOE_BODIES } from './foes';
import { buildRider } from './machine';
import type { Motion } from './mechMotion';
import { armor, axle, box, solid, toon, tube } from './shapes';

export type PartId = 'core' | 'head' | 'armR' | 'armL' | 'legs';

interface Leg {
  thigh: THREE.Group;
  shin: THREE.Group;
  foot: THREE.Group;
  toe?: THREE.Group;
}

/** 脚の長さと曲げ方。bend は歩きの動きに足す角度 */
export interface Gait {
  thigh: number;
  shin: number;
  /** 逆関節の、足首から足先まで */
  meta: number;
  sole: number;
  /** 股から上半身の付け根まで */
  rise: number;
  bend: { thigh: number; shin: number; foot: number };
}

export interface Mech {
  root: THREE.Group;
  /** 脚の向き。上半身とは別に回る */
  lower: THREE.Group;
  upper: THREE.Group;
  parts: Record<PartId, THREE.Group>;
  /** 傷むと剥がれ落ちる外装。先頭から順に落とす */
  plates: Record<PartId, THREE.Mesh[]>;
  materials: Record<PartId, THREE.MeshToonMaterial>;
  glow: THREE.MeshBasicMaterial;
  legR: Leg;
  legL: Leg;
  muzzleR: THREE.Object3D;
  muzzleL: THREE.Object3D;
  nozzles: THREE.Object3D[];
  spec: MechSpec;
  gait: Gait;
  /** 壊れると外れる装備 */
  gear?: Partial<Record<Slot, THREE.Mesh[]>>;
  /** 走るとなびく裾 */
  skirt?: THREE.Group;
  /** 布の揺れ。自機の装備だけが持つ */
  sway?: (dt: number, thrust: boolean) => void;
  /** 右手の剣の残像を、鋼の色から替える */
  trail?: 'silver' | 'claw';
  /** 2本脚でない体の動かし方。足が地面についた瞬間に true を返す */
  walk?: (m: Mech, s: Motion, dt: number) => boolean;
  /** 組み立てた直後に1回だけ呼ぶ。初めから付いている部位で、形が変わる体のため */
  begin?: (has: (p: PartId) => boolean) => void;
  /** 脚が壊れたあとの姿勢も walk が決める */
  kneels?: boolean;
  /** 壊れた断面を付ける所。省くと2本脚の体に合わせた場所 */
  stumps?: Partial<Record<PartId, [number, number, number]>>;
  /** 断面の大きさ。体の細い機体では小さくする */
  stumpSize?: Partial<Record<PartId, number>>;
  /** 爆発で飛ばす、ほかの手足 */
  limbs?: THREE.Object3D[];
  /** 最後に地面を踏んだ所。脚の広い体で、土煙を足元から上げる */
  foot?: THREE.Vector3;
  /** 休めと構えを行き来する腕。無ければ肩を上下に振るだけ */
  arms?: Record<'L' | 'R', Arm>;
  aim: number;
  phase: number;
  crouch: number;
  crouchVel: number;
  recoilR: number;
  recoilL: number;
  /** 立ち止まっている度合い（0〜1）と、息をする揺れの位相 */
  still: number;
  breath: number;
}

/** 数値だけから機体を組む。右手側は -X、正面は +Z */
export function buildMech(spec: MechSpec): Mech {
  if (spec.wear) return buildRider(spec);
  if (spec.shape) return FOE_BODIES[spec.shape](spec);
  const { main, sub, frame, dark } = spec.colors;
  const ids: PartId[] = ['core', 'head', 'armR', 'armL', 'legs'];
  const materials = Object.fromEntries(ids.map((id) => [id, hurtable(toon(), 'toon')])) as Mech['materials'];
  const plates = Object.fromEntries(ids.map((id) => [id, [] as THREE.Mesh[]])) as Mech['plates'];
  const glow = new THREE.MeshBasicMaterial({ color: spec.colors.glow });
  const root = new THREE.Group();
  const lower = new THREE.Group();
  const upper = new THREE.Group();
  root.add(lower, upper);

  const plate = (part: PartId, parent: THREE.Object3D, x: number, y: number, z: number, geos: THREE.BufferGeometry[]) => {
    const m = solid(geos, materials[part]);
    markPlate(m.geometry);
    m.position.set(x, y, z);
    parent.add(m);
    plates[part].push(m);
  };
  const lamp = (parent: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glow);
    m.position.set(x, y, z);
    parent.add(m);
  };

  // 脚
  const legs = new THREE.Group();
  lower.add(legs);
  const L = spec.legLength;
  const W = spec.legWidth;
  legs.position.y = L;
  legs.add(solid([
    box(frame, spec.hipWidth * 2, 0.7, 1.1, 0, 0, 0),
    box(sub, spec.hipWidth * 0.9, 0.9, 0.5, 0, -0.1, 0.65, 0.8),
  ], materials.legs));
  // 腰の前後を覆う板
  for (const f of [-1, 1]) {
    const w = spec.hipWidth;
    plate('legs', legs, 0, -0.25, f * 0.85, [-0.62, 0.62].flatMap((k) => [
      armor(main, w * 0.95, 1.25, 0.34, w * k, 0, 0, 0.8),
      box(sub, w * 0.5, 0.22, 0.4, w * k, -0.32, f * 0.02),
    ]));
  }
  const makeLeg = (side: number): Leg => {
    const thigh = new THREE.Group();
    thigh.position.x = side * spec.hipWidth;
    const half = L * 0.5;
    thigh.add(solid([
      axle(dark, W * 0.42, W * 1.15),
      box(frame, W * 0.6, half, W * 0.65, 0, -half / 2, 0),
    ], materials.legs));
    plate('legs', thigh, side * W * 0.12, -half * 0.45, 0.1, [armor(main, W, half * 0.85, W * 1.15, 0, 0, 0, 1.12, 1.1)]);
    const shin = new THREE.Group();
    shin.position.y = -half;
    shin.add(solid([
      axle(dark, W * 0.45, W * 1.1),
      box(frame, W * 0.55, half * 0.9, W * 0.6, 0, -half * 0.45, 0),
    ], materials.legs));
    plate('legs', shin, 0, -half * 0.42, 0.16, [
      armor(main, W * 1.25, half * 0.85, W * 1.2, 0, 0, 0, 0.8, 0.8),
      box(sub, W * 0.7, half * 0.28, 0.25, 0, half * 0.42, W * 0.5, 0.7),
      ...[0, 1, 2].map((i) => box(dark, W * 0.62, 0.07, 0.1, 0, -half * (0.02 + i * 0.1), W * 0.55)),
      box(dark, 0.1, half * 0.5, W * 0.4, side * W * 0.62, 0, -0.05),
    ]);
    const foot = new THREE.Group();
    foot.position.y = -half * 0.86;
    foot.add(solid([
      box(frame, W * 1.25, half * 0.2, spec.footLength, 0, -half * 0.04, 0.3, 0.8, 0.7, -0.15),
      box(sub, W * 0.9, half * 0.14, 0.6, 0, half * 0.02, 0.3 + spec.footLength * 0.36, 0.7),
    ], materials.legs));
    shin.add(foot);
    thigh.add(shin);
    legs.add(thigh);
    return { thigh, shin, foot };
  };
  const legR = makeLeg(-1);
  const legL = makeLeg(1);

  // 胴
  const [tw, th, td] = spec.torso;
  const core = new THREE.Group();
  upper.position.y = L + 0.35;
  upper.add(core);
  core.add(solid([
    box(frame, tw * 0.6, th * 0.5, td * 0.7, 0, th * 0.2, 0),
    box(dark, tw * 0.9, th * 0.75, td * 0.8, 0, th * 0.62, 0),
    ...(spec.armR === 'none' && spec.armL === 'none' ? [] : [axle(frame, 0.42, spec.shoulderWidth * 2, 0, th * 0.78, 0)]),
  ], materials.core));
  plate('core', core, 0, th * 0.68, td * 0.42, [
    armor(main, tw, th * 0.72, td * 0.55, 0, 0, 0, 0.72, 0.6, -0.25),
    box(sub, tw * 0.34, th * 0.3, 0.3, 0, -th * 0.12, td * 0.27, 0.8),
    ...[-1, 1].flatMap((k) => [0, 1, 2].map((i) => box(dark, tw * 0.2, 0.08, 0.16, k * tw * 0.3, -th * (0.02 + i * 0.08), td * 0.26))),
  ]);
  plate('core', core, tw * 0.42, th * 0.62, -0.1, [armor(main, tw * 0.3, th * 0.8, td * 0.8, 0, 0, 0, 0.7, 0.8)]);
  plate('core', core, -tw * 0.42, th * 0.62, -0.1, [armor(main, tw * 0.3, th * 0.8, td * 0.8, 0, 0, 0, 0.7, 0.8)]);

  // 背中
  const nozzles: THREE.Object3D[] = [];
  const back: THREE.BufferGeometry[] = [box(frame, tw * 0.8, th * 0.7, 0.8, 0, th * 0.66, -td * 0.55)];
  for (const s of spec.back === 'none' ? [] : [-1, 1]) {
    if (spec.back === 'boosters') {
      back.push(armor(main, 0.85, 1.7, 1.1, s * 0.85, th * 0.75, -td * 0.85, 0.8));
      back.push(tube(dark, 0.46, 0.7, s * 0.85, th * 0.34, -td * 0.98, 0.3), tube(sub, 0.5, 0.16, s * 0.85, th * 0.34, -td * 1.1));
      back.push(box(dark, 0.5, 0.08, 0.12, s * 0.85, th * 0.95, -td * 1.12), box(dark, 0.5, 0.08, 0.12, s * 0.85, th * 0.85, -td * 1.14));
      back.push(box(frame, 0.16, 1.1, 0.16, s * 0.28, th * 0.75, -td * 0.98));
    } else {
      back.push(box(sub, 0.7, 2.4, 0.8, s * 1.0, th * 0.95, -td * 0.75, 0.5));
      back.push(tube(dark, 0.4, 0.6, s * 0.7, th * 0.3, -td * 0.8, 0.3));
    }
    const n = new THREE.Object3D();
    n.position.set(s * 0.85, th * 0.32, -td * 1.15);
    core.add(n);
    nozzles.push(n);
  }
  if (spec.back === 'fins') back.push(box(dark, 0.09, 3.6, 0.09, 0.4, th + 1.6, -td * 0.6));
  core.add(solid(back, materials.core));

  // 頭
  const head = new THREE.Group();
  const H = spec.headSize;
  head.position.set(0, th * 1.02, 0.15);
  if (H > 0) head.add(solid([
    box(dark, H * 0.55, H * 0.4, H * 0.6, 0, 0.05, 0),
    box(frame, H * 0.95, H * 0.7, H * 1.1, 0, H * 0.45, 0, 0.8),
  ], materials.head));
  if (H > 0) plate('head', head, 0, H * 0.78, -0.05, [
    armor(main, H * 1.2, H * 0.5, H * 1.35, 0, 0, 0, 0.65, 0.7, -0.08),
    box(sub, 0.12, H * 0.7, H * 0.6, 0, H * 0.4, -0.05, 1, 0.4, -0.2),
  ]);
  if (H > 0) lamp(head, H * 0.75, H * 0.16, 0.1, 0, H * 0.42, H * 0.56);
  else lamp(core, tw * 0.3, tw * 0.13, 0.3, 0, th * 0.86, td * 0.52);
  if (spec.antenna) {
    head.add(solid([
      box(frame, 1.1, 0.7, 1.1, 0, 0.2, -0.4, 0.7),
      box(dark, 0.3, 4.4, 0.3, 0, 2.4, -0.4, 0.6),
      box(sub, 2.8, 0.16, 0.22, 0, 2.4, -0.4),
      box(sub, 2.1, 0.16, 0.22, 0, 3.2, -0.4),
      box(sub, 1.4, 0.16, 0.22, 0, 4.0, -0.4),
    ], materials.head));
    plate('head', head, 0, 1.5, 0.1, [armor(main, 1.7, 1.4, 0.35, 0, 0, 0, 0.7)]);
    lamp(head, 0.45, 0.45, 0.45, 0, 4.8, -0.4);
  }
  upper.add(head);

  // 腕
  const makeArm = (id: 'armR' | 'armL', side: number, weapon: string) => {
    const arm = new THREE.Group();
    arm.position.set(side * spec.shoulderWidth, th * 0.8, 0);
    if (weapon === 'none') {
      upper.add(arm);
      return { arm, muzzle: arm as THREE.Object3D };
    }
    const S = spec.shoulderSize;
    const A = spec.armWidth;
    const up = spec.armLength * 0.45;
    const fore = spec.armLength * 0.55;
    const mat = materials[id];
    const geos = [
      axle(dark, 0.5, S * 0.9),
      box(frame, A * 0.7, up, A * 0.7, side * 0.15, -up / 2, 0),
      axle(dark, A * 0.45, A * 1.05, side * 0.15, -up, 0),
      box(frame, A * 0.7, A * 0.7, fore, side * 0.15, -up, fore * 0.45),
    ];
    const muzzle = new THREE.Object3D();
    const gx = side * 0.2;
    const gy = -up - 0.15;
    if (weapon === 'smg') {
      geos.push(box(dark, 0.7, 0.8, 1.9, gx, gy, fore + 0.6), box(sub, 0.75, 0.3, 0.9, gx, gy + 0.45, fore + 0.4));
      for (const o of [-0.17, 0.17]) geos.push(tube(frame, 0.12, 1.5, gx + o, gy + 0.05, fore + 2.2));
      muzzle.position.set(gx, gy, fore + 3);
    } else if (weapon === 'rifle') {
      geos.push(armor(dark, 0.55, 0.75, 2.6, gx, gy, fore + 0.9), tube(frame, 0.16, 2.2, gx, gy + 0.1, fore + 3.1), tube(dark, 0.24, 0.5, gx, gy + 0.1, fore + 4));
      geos.push(box(frame, 0.2, 0.25, 0.9, gx, gy + 0.5, fore + 0.8), box(sub, 0.58, 0.12, 0.3, gx, gy + 0.12, fore + 1.9));
      geos.push(box(sub, 0.4, 0.9, 0.5, gx, gy - 0.65, fore + 0.9));
      muzzle.position.set(gx, gy + 0.1, fore + 4.2);
    } else if (weapon === 'cannon') {
      geos.push(tube(dark, 0.52, 0.45, gx, gy, fore + 3.1), box(sub, 1.05, 0.14, 0.4, gx, gy + 0.3, fore + 0.9), armor(dark, 1.0, 1.0, 1.9, gx, gy, fore + 0.5), tube(frame, 0.36, 2.0, gx, gy, fore + 2.3, 0.42));
      muzzle.position.set(gx, gy, fore + 3.4);
    } else if (weapon === 'howitzer') {
      for (const o of [-0.45, 0.45]) geos.push(box(frame, 0.3, 0.3, 2.4, gx + o, gy + 0.75, fore + 1.6));
      geos.push(armor(dark, 1.4, 1.5, 2.6, gx, gy, fore + 0.4), tube(frame, 0.5, 3.6, gx, gy, fore + 3.1, 0.42));
      geos.push(tube(sub, 0.68, 0.8, gx, gy, fore + 4.7));
      muzzle.position.set(gx, gy, fore + 5.2);
    } else {
      geos.push(armor(dark, 1.8, 1.7, 2.1, gx, gy, fore + 0.2), box(sub, 1.5, 0.12, 0.35, gx, gy + 0.82, fore + 0.6));
      for (const a of [-0.45, 0.45]) for (const b of [-0.4, 0.4]) geos.push(tube(sub, 0.3, 0.3, gx + a, gy + b, fore + 1.3));
      muzzle.position.set(gx, gy, fore + 1.6);
    }
    arm.add(solid(geos, mat), muzzle);
    plate(id, arm, side * S * 0.25, 0.25, 0, [
      armor(main, S, S * 0.95, S * 1.25, 0, 0, 0, 0.78, 0.82),
      box(sub, S * 0.35, S * 0.5, S * 0.7, side * S * 0.42, -0.05, 0, 0.8),
      ...[-1, 1].flatMap((f) => [0.12, 0.26].map((v) => box(dark, S * 0.5, 0.08, 0.1, 0, -S * v, f * S * 0.6))),
    ]);
    plate(id, arm, side * 0.2, -up + 0.1, fore * 0.35, [
      armor(main, A * 1.25, A * 1.1, fore * 0.85, 0, 0, 0, 0.85),
      box(sub, A * 1.3, 0.14, 0.22, 0, 0.05, fore * 0.26),
      box(dark, 0.06, A * 0.6, fore * 0.5, side * A * 0.6, 0, 0),
    ]);
    upper.add(arm);
    return { arm, muzzle };
  };
  const R = makeArm('armR', -1, spec.armR);
  const Lf = makeArm('armL', 1, spec.armL);

  return {
    root, lower, upper,
    parts: { core, head, armR: R.arm, armL: Lf.arm, legs },
    plates, materials, glow, legR, legL,
    muzzleR: R.muzzle, muzzleL: Lf.muzzle, nozzles,
    spec, aim: 1, gait: { thigh: L / 2, shin: L / 2, meta: 0, sole: 0.05, rise: 0.35, bend: { thigh: 0, shin: 0, foot: 0 } }, phase: 0, crouch: 0, crouchVel: 0, recoilR: 0, recoilL: 0, still: 1, breath: 0,
  };
}
