import * as THREE from 'three';
import type { Joints, Shape, Side } from './frame';
import type { V } from './sculpt';

/** 武器の持ち方。gun は銃床を肩に寄せる、cannon は脇に抱える、mount は腕そのものが武器、huge は下ろすと地面に届くほど長い腕 */
export type Hold = 'gun' | 'cannon' | 'mount' | 'huge';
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
};

export interface ArmPose { shoulder: THREE.Quaternion; elbow: number; grip: THREE.Quaternion }
export interface Arm { shoulder: THREE.Group; fore: THREE.Group; grip: THREE.Group; aim: ArmPose; rest: ArmPose }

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
  return { shoulder: at[`shoulder${side}`], fore: at[`forearm${side}`], grip: at[`grip${side}`], aim: solve(S, side, s.aim), rest: solve(S, side, s.rest) };
}

const tilt = new THREE.Quaternion();
const X = new THREE.Vector3(1, 0, 0);
/** k が 0 で休め、1 で構え。turn は肩から上下に振る角度 */
export function poseArm(a: Arm, k: number, turn = 0) {
  a.shoulder.quaternion.slerpQuaternions(a.rest.shoulder, a.aim.shoulder, k).premultiply(tilt.setFromAxisAngle(X, turn));
  a.fore.rotation.set(THREE.MathUtils.lerp(a.rest.elbow, a.aim.elbow, k), 0, 0);
  a.grip.quaternion.slerpQuaternions(a.rest.grip, a.aim.grip, k);
}
