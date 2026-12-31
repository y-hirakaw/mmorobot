import * as THREE from 'three';
import type { Joints, Shape, Side } from './frame';
import type { V } from './sculpt';

/** 武器の持ち方。gun は銃床を肩に寄せる、cannon は脇に抱える、mount は腕そのものが武器、huge は下ろすと地面に届くほど長い腕、sword と axe は休めで肩に担ぐ、long は長い銃身を空へ向けて立てる、great は両手で持つ */
export type Hold = 'gun' | 'cannon' | 'mount' | 'huge' | 'sword' | 'axe' | 'long' | 'great';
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
  great: {
    aim: { fist: [-0.35, -0.95, 1.25], elbow: [1, -0.5, -0.4], down: -1.28, inward: -0.4 },
    rest: { fist: [-0.05, -0.75, 0.95], elbow: [0.8, -1, -0.2], down: -2.05, inward: -0.12 },
  },
  long: {
    aim: { fist: [0.16, -0.42, 1.2], elbow: [1, -0.6, -0.25], down: 0, inward: 0 },
    rest: { fist: [0.3, -1.55, 0.95], elbow: [0.5, -0.6, -1], down: -1.2, inward: 0.1 },
  },
  axe: {
    aim: { fist: [0.3, -0.7, 1.25], elbow: [0.6, -0.8, -0.5], down: -1.25, inward: -0.1 },
    rest: { fist: [0.45, -0.75, 0.85], elbow: [0.4, -1, -0.3], down: -2.3, inward: 0 },
  },
};

export interface ArmPose { shoulder: THREE.Quaternion; elbow: number; grip: THREE.Quaternion }
export interface Arm {
  shoulder: THREE.Group;
  fore: THREE.Group;
  grip: THREE.Group;
  aim: ArmPose;
  rest: ArmPose;
  hold: Hold;
  /** こぶしの位置を書くときの、長さの単位 */
  unit: number;
  /** こぶしの位置、ひじを逃がす向き、武器の姿勢（どれも胸から見た向き）から、腕の形を求める */
  reach: (fist: THREE.Vector3, elbow: THREE.Vector3, weapon: THREE.Quaternion) => ArmPose;
}

/** 前腕の付け根から、握ったこぶしの中心まで */
export const reachOf = (S: Shape) => S.fore + 0.16 * S.limb;

/** こぶしの位置から、肩とひじの角度を逆算する */
function solve(S: Shape, side: Side, s: Stance): ArmPose {
  const out = side === 'L' ? 1 : -1;
  const face = new THREE.Quaternion().setFromEuler(new THREE.Euler(s.down, -s.inward * out, 0, 'YXZ'));
  return reach(S, new THREE.Vector3(s.fist[0] * out, s.fist[1], s.fist[2]), new THREE.Vector3(s.elbow[0] * out, s.elbow[1], s.elbow[2]), face);
}
function reach(S: Shape, fist: THREE.Vector3, elbowTo: THREE.Vector3, face: THREE.Quaternion): ArmPose {
  const up = S.upper;
  const lo = reachOf(S);
  const k = (up + lo) / 2.75; // 腕の長さに合わせる
  const goal = fist.clone().multiplyScalar(k);
  const d = THREE.MathUtils.clamp(goal.length(), Math.abs(up - lo) + 0.05, (up + lo) * 0.995);
  const dir = goal.normalize();
  const pole = elbowTo.clone();
  pole.addScaledVector(dir, -pole.dot(dir)).normalize();
  const cos = (up * up + d * d - lo * lo) / (2 * up * d);
  const bone = dir.clone().multiplyScalar(cos).addScaledVector(pole, Math.sqrt(Math.max(0, 1 - cos * cos)));
  const fore = dir.clone().multiplyScalar(d).addScaledVector(bone, -up).normalize();
  const y = bone.clone().negate();
  const z = fore.clone().addScaledVector(y, -fore.dot(y)).normalize();
  const shoulder = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z));
  const elbow = -bone.angleTo(fore);
  const hand = shoulder.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), elbow));
  return { shoulder, elbow, grip: hand.invert().multiply(face) };
}

export function armOf(S: Shape, at: Joints, side: Side, hold: Hold): Arm {
  at[`grip${side}`].position.set(0, S.fore - reachOf(S), 0);
  const s = STANCES[hold];
  return { shoulder: at[`shoulder${side}`], fore: at[`forearm${side}`], grip: at[`grip${side}`], aim: solve(S, side, s.aim), rest: solve(S, side, s.rest), hold, unit: (S.upper + reachOf(S)) / 2.75, reach: (fist, elbow, weapon) => reach(S, fist, elbow, weapon) };
}

const tilt = new THREE.Quaternion();
const X = new THREE.Vector3(1, 0, 0);
/** k が 0 で休め、1 で構え。turn は肩から上下に振る角度 */
export function poseArm(a: Arm, k: number, turn = 0) {
  a.shoulder.quaternion.slerpQuaternions(a.rest.shoulder, a.aim.shoulder, k).premultiply(tilt.setFromAxisAngle(X, turn));
  a.fore.rotation.set(THREE.MathUtils.lerp(a.rest.elbow, a.aim.elbow, k), 0, 0);
  a.grip.quaternion.slerpQuaternions(a.rest.grip, a.aim.grip, k);
}

/** いまの腕に、別の形を w の割合で混ぜる */
export function blendArm(a: Arm, p: ArmPose, w: number) {
  a.shoulder.quaternion.slerp(p.shoulder, w);
  a.fore.rotation.x += (p.elbow - a.fore.rotation.x) * w;
  a.grip.quaternion.slerp(p.grip, w);
}

/** 柄を握る左手の、右手からの離れ */
const GAP = 1.05;
/** 右手の武器に、左手を添える。右腕の形を決めたあとに呼ぶ */
export function bothHands({ L, R }: Record<Side, Arm>) {
  const chest = R.shoulder.parent!;
  R.grip.updateWorldMatrix(true, false);
  const at = chest.worldToLocal(R.grip.localToWorld(new THREE.Vector3(0, 0, -GAP))).sub(L.shoulder.position).divideScalar(L.unit);
  const face = chest.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(R.grip.getWorldQuaternion(new THREE.Quaternion()));
  blendArm(L, L.reach(at, new THREE.Vector3(1, -0.7, -0.3), face), 1);
}
