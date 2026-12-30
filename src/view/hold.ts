import * as THREE from 'three';
import type { Joints, Shape, Side } from './frame';
import type { V } from './sculpt';

/** 武器の持ち方。gun は銃床を肩に寄せる、cannon は脇に抱える、mount は腕そのものが武器、huge は下ろすと地面に届くほど長い腕、sword と axe は休めで肩に担ぐ */
export type Hold = 'gun' | 'cannon' | 'mount' | 'huge' | 'sword' | 'axe';
interface Stance {
  /** 肩から見たこぶしの位置。x は外側が + */
  fist: V;
  /** ひじを逃がす向き。x は外側が + */
  elbow: V;
  /** 銃口の下がりと、内側への振り（ラジアン） */
  down: number;
  inward: number;
}
/** 構えたときと、腕を体の横へ下ろしたとき */
const STANCES: Record<Hold, { aim: Stance; rest: Stance }> = {
  gun: {
    aim: { fist: [0.16, -0.42, 1.2], elbow: [1, -0.6, -0.25], down: 0, inward: 0 },
    rest: { fist: [0.26, -2.42, 0.42], elbow: [0.5, 0, -1], down: 1.05, inward: 0.12 },
  },
  cannon: {
    aim: { fist: [0.42, -0.95, 1.0], elbow: [0.6, -0.2, -1], down: 0, inward: 0 },
    rest: { fist: [0.36, -2.4, 0.4], elbow: [0.5, 0, -1], down: 1.0, inward: 0.05 },
  },
  mount: {
    aim: { fist: [0.05, -1.2, 1.3], elbow: [0.3, -0.4, -1], down: 0, inward: 0 },
    rest: { fist: [0.34, -2.36, 0.72], elbow: [0.5, 0, -1], down: 0.98, inward: 0.05 },
  },
  huge: {
    aim: { fist: [0.05, -1.2, 1.3], elbow: [0.3, -0.4, -1], down: 0, inward: 0 },
    rest: { fist: [0.36, -2.12, 1.1], elbow: [0.5, 0, -1], down: 0.66, inward: 0.05 },
  },
  sword: {
    aim: { fist: [0.1, -1.25, 1.35], elbow: [0.8, -0.3, -1], down: -0.5, inward: 0.25 },
    rest: { fist: [0.42, -0.85, 0.85], elbow: [0.4, -1, -0.3], down: -2.35, inward: 0 },
  },
  axe: {
    aim: { fist: [0.3, -0.7, 1.25], elbow: [0.6, -0.8, -0.5], down: -1.25, inward: -0.1 },
    rest: { fist: [0.45, -0.75, 0.85], elbow: [0.4, -1, -0.3], down: -2.3, inward: 0 },
  },
};

/** 斬る動き。溜め、途中、振り切りの3つの腕。縮地と近接武器で使う */
export type MoveId = 'rise' | 'fall' | 'wide' | 'chop';
const RISE: Stance[] = [
  { fist: [-0.85, -1.45, 0.8], elbow: [1, -0.2, 0.5], down: 0, inward: 0 },
  { fist: [0.1, -0.6, 2.6], elbow: [0.6, -1, 0], down: 0, inward: 0 },
  { fist: [2.2, 1.0, 0.9], elbow: [0.2, -1, -0.3], down: 0, inward: 0 },
];
const MOVES: Record<MoveId, Stance[]> = {
  // 内側の腰から、外側の上へ
  rise: RISE,
  fall: [...RISE].reverse(),
  wide: [
    { fist: [-0.95, -0.75, 0.8], elbow: [1, 0, 0.5], down: 0, inward: 0 },
    { fist: [0.1, -0.55, 2.6], elbow: [1, -0.4, 0], down: 0, inward: 0 },
    { fist: [2.35, -0.5, 0.5], elbow: [0.2, -0.6, -1], down: 0, inward: 0 },
  ],
  // 頭の上から、足元へ
  chop: [
    { fist: [0.35, 2.35, -0.55], elbow: [0.7, 0.2, 1], down: 0, inward: 0 },
    { fist: [-0.1, 1.0, 2.45], elbow: [1, -0.4, 0], down: 0, inward: 0 },
    { fist: [-0.3, -1.5, 2.0], elbow: [1, -0.2, -0.2], down: 0, inward: 0 },
  ],
};

/** 武器を腕に沿わせる向きと、刃を振る側へ向けるための軸まわりの角度 */
const ALONG = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const Z = new THREE.Vector3(0, 0, 1);
const EDGE: Record<MoveId, number> = { rise: 2.1, fall: -1.05, wide: 1.57, chop: 0 };

export interface ArmPose { shoulder: THREE.Quaternion; elbow: number; grip: THREE.Quaternion }
export interface Arm { shoulder: THREE.Group; fore: THREE.Group; grip: THREE.Group; aim: ArmPose; rest: ArmPose; moves: Record<MoveId, { arms: ArmPose[]; grip: THREE.Quaternion }> }

/** 前腕の付け根から、握ったこぶしの中心まで */
export const reachOf = (S: Shape) => S.fore + 0.16 * S.limb;

/** こぶしの位置から、肩とひじの角度を逆算する */
function solve(S: Shape, side: Side, s: Stance): ArmPose {
  const out = side === 'L' ? 1 : -1;
  const up = S.upper;
  const lo = reachOf(S);
  const k = (up + lo) / 2.75; // 腕の長さに合わせる
  const goal = new THREE.Vector3(s.fist[0] * out, s.fist[1], s.fist[2]).multiplyScalar(k);
  const d = THREE.MathUtils.clamp(goal.length(), Math.abs(up - lo) + 0.05, (up + lo) * 0.995);
  const dir = goal.normalize();
  const pole = new THREE.Vector3(s.elbow[0] * out, s.elbow[1], s.elbow[2]);
  pole.addScaledVector(dir, -pole.dot(dir)).normalize();
  const cos = (up * up + d * d - lo * lo) / (2 * up * d);
  const bone = dir.clone().multiplyScalar(cos).addScaledVector(pole, Math.sqrt(Math.max(0, 1 - cos * cos)));
  const fore = dir.clone().multiplyScalar(d).addScaledVector(bone, -up).normalize();
  const y = bone.clone().negate();
  const z = fore.clone().addScaledVector(y, -fore.dot(y)).normalize();
  const shoulder = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z));
  const elbow = -bone.angleTo(fore);
  const hand = shoulder.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), elbow));
  const face = new THREE.Quaternion().setFromEuler(new THREE.Euler(s.down, -s.inward * out, 0, 'YXZ'));
  return { shoulder, elbow, grip: hand.invert().multiply(face) };
}

export function armOf(S: Shape, at: Joints, side: Side, hold: Hold): Arm {
  at[`grip${side}`].position.set(0, S.fore - reachOf(S), 0);
  const s = STANCES[hold];
  return { shoulder: at[`shoulder${side}`], fore: at[`forearm${side}`], grip: at[`grip${side}`], aim: solve(S, side, s.aim), rest: solve(S, side, s.rest), moves: Object.fromEntries(Object.entries(MOVES).map(([k, m]) => [k, { arms: m.map((c) => solve(S, side, c)), grip: ALONG.clone().multiply(new THREE.Quaternion().setFromAxisAngle(Z, EDGE[k as MoveId] * (side === 'L' ? 1 : -1))) }])) as Arm['moves'] };
}

const tilt = new THREE.Quaternion();
const X = new THREE.Vector3(1, 0, 0);
/** k が 0 で休め、1 で構え。turn は肩から上下に振る角度 */
export function poseArm(a: Arm, k: number, turn = 0) {
  a.shoulder.quaternion.slerpQuaternions(a.rest.shoulder, a.aim.shoulder, k).premultiply(tilt.setFromAxisAngle(X, turn));
  a.fore.rotation.set(THREE.MathUtils.lerp(a.rest.elbow, a.aim.elbow, k), 0, 0);
  a.grip.quaternion.slerpQuaternions(a.rest.grip, a.aim.grip, k);
}

const turned = new THREE.Quaternion();
export const grabArm = (a: Arm): ArmPose => ({ shoulder: a.shoulder.quaternion.clone(), elbow: a.fore.rotation.x, grip: a.grip.quaternion.clone() });
/** 斬る途中の腕にする。k が 0 で溜め、1 で振り切り。w はいまの姿勢に混ぜる割合。武器は腕に沿わせる */
export function poseMove(a: Arm, move: MoveId, k: number, w: number) {
  const { arms: cut, grip } = a.moves[move];
  const i = k < 0.5 ? 0 : 1;
  const t = k * 2 - i;
  a.shoulder.quaternion.slerp(turned.slerpQuaternions(cut[i].shoulder, cut[i + 1].shoulder, t), w);
  a.fore.rotation.x += (THREE.MathUtils.lerp(cut[i].elbow, cut[i + 1].elbow, t) - a.fore.rotation.x) * w;
  a.grip.quaternion.slerp(grip, w);
}
