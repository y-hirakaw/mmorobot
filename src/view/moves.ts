import * as THREE from 'three';
import type { V } from './sculpt';

/**
 * 斬る動き。溜め、当たる瞬間、振り切り、止まる所の4つの形を書く。間は計算でつなぐ。
 * 位置は肩から、向きは胸から見て、x は振る腕の外側が +。左右どちらの腕でも同じ数値を使う。
 */
export type MoveId = 'kesa' | 'back' | 'sweep' | 'chop' | 'rise' | 'leap' | 'bash' | 'mow' | 'reap' | 'quake' | 'drag';
interface Key {
  /** こぶしの位置と、ひじを逃がす向き */
  fist: V;
  elbow: V;
  /** 刃の向く先。腕より遅れて付いてくるように、腕とは別に決める */
  blade: V;
  /** 胸と腰のひねり（外側へひねるのが +）、前への倒し、外側への傾き */
  chest: number;
  hip: number;
  lean: number;
  roll: number;
  /** 腰の高さ。脚を伸ばしきると 1 */
  low: number;
}
export interface Move {
  /** 振る時間（秒） */
  time: number;
  /** 当たる瞬間に刃が進む向き */
  edge: V;
  /** 踏み出す足。same は振る腕と同じ側 */
  step: 'same' | 'other';
  /** 前後の足の開き（脚の長さに対する割合） */
  stride: number;
  keys: [Key, Key, Key, Key];
}

export const MOVES: Record<MoveId, Move> = {
  // 袈裟斬り。肩の上に担いだ所から、反対の腰へ
  kesa: {
    time: 0.19, edge: [-0.62, -0.78, 0], step: 'same', stride: 0.36, keys: [
      { fist: [0.75, 1.0, -0.25], elbow: [1, 0.1, -0.3], blade: [0.05, 0.6, -0.8], chest: 0.75, hip: 0.35, lean: -0.1, roll: 0.14, low: 0.93 },
      { fist: [0.0, 0.35, 2.35], elbow: [0.9, -0.5, 0], blade: [0.25, 0.5, 0.83], chest: 0.05, hip: -0.15, lean: 0.2, roll: 0, low: 0.87 },
      { fist: [-0.95, -1.35, 1.35], elbow: [1, -0.1, 0.4], blade: [-0.7, -0.45, 0.5], chest: -0.7, hip: -0.35, lean: 0.38, roll: -0.14, low: 0.82 },
      { fist: [-1.0, -1.35, 0.85], elbow: [1, -0.1, 0.5], blade: [-0.85, -0.3, -0.3], chest: -0.85, hip: -0.38, lean: 0.33, roll: -0.12, low: 0.84 },
    ],
  },
  // 斬り返し。反対の腰から、外へ払い上げる
  back: {
    time: 0.18, edge: [0.93, 0.36, 0], step: 'other', stride: 0.32, keys: [
      { fist: [-1.0, -0.95, 0.65], elbow: [1, 0.1, 0.5], blade: [-0.75, -0.1, -0.65], chest: -0.95, hip: -0.4, lean: 0.28, roll: -0.08, low: 0.85 },
      { fist: [0.0, -0.3, 2.45], elbow: [0.9, -0.5, 0.2], blade: [-0.45, 0.0, 0.9], chest: -0.1, hip: 0.15, lean: 0.18, roll: 0, low: 0.86 },
      { fist: [1.55, 0.35, 1.75], elbow: [0.5, -1, -0.1], blade: [0.8, 0.35, 0.45], chest: 0.6, hip: 0.35, lean: 0.06, roll: 0.1, low: 0.9 },
      { fist: [1.7, 0.4, 1.05], elbow: [0.4, -1, -0.3], blade: [0.8, 0.45, -0.35], chest: 0.78, hip: 0.38, lean: 0.03, roll: 0.12, low: 0.91 },
    ],
  },
  // 深く踏み込み、腰を落として横に薙ぐ
  sweep: {
    time: 0.22, edge: [-1, -0.06, 0], step: 'same', stride: 0.5, keys: [
      { fist: [1.35, 0.1, -0.45], elbow: [0.7, -0.4, -0.8], blade: [0.55, 0.25, -0.8], chest: 1.1, hip: 0.5, lean: 0.0, roll: 0.06, low: 0.88 },
      { fist: [0.35, -0.35, 2.45], elbow: [0.9, -0.5, 0], blade: [0.55, 0.05, 0.83], chest: 0.1, hip: -0.2, lean: 0.26, roll: 0, low: 0.76 },
      { fist: [-1.15, -0.55, 1.55], elbow: [1, 0, 0.4], blade: [-0.92, -0.02, 0.35], chest: -0.9, hip: -0.45, lean: 0.36, roll: -0.05, low: 0.73 },
      { fist: [-1.2, -0.5, 0.95], elbow: [1, 0, 0.5], blade: [-0.75, 0.05, -0.65], chest: -1.12, hip: -0.5, lean: 0.32, roll: -0.05, low: 0.76 },
    ],
  },
  // 伸び上がって振りかぶり、体ごと落として叩き割る
  chop: {
    time: 0.2, edge: [-0.12, -1, 0], step: 'same', stride: 0.46, keys: [
      { fist: [0.1, 2.25, 0.15], elbow: [0.9, 0.1, 0.6], blade: [0.2, 0.6, -0.77], chest: 0.55, hip: 0.25, lean: -0.3, roll: 0.1, low: 0.97 },
      { fist: [0.0, 1.15, 2.2], elbow: [0.9, -0.4, 0], blade: [0.05, 0.8, 0.6], chest: 0.0, hip: -0.1, lean: 0.24, roll: 0, low: 0.86 },
      { fist: [-0.35, -1.2, 2.05], elbow: [1, -0.2, -0.1], blade: [-0.1, -0.5, 0.86], chest: -0.4, hip: -0.25, lean: 0.62, roll: -0.06, low: 0.7 },
      { fist: [-0.35, -1.1, 1.95], elbow: [1, -0.2, -0.1], blade: [-0.1, -0.4, 0.91], chest: -0.42, hip: -0.25, lean: 0.56, roll: -0.06, low: 0.73 },
    ],
  },
  // 跳び上がりながら、足元から頭上まで縦に切り上げる
  leap: {
    time: 0.24, edge: [-0.1, 1, 0.1], step: 'other', stride: 0.4, keys: [
      { fist: [0.7, -1.7, -0.5], elbow: [0.9, 0.1, -0.7], blade: [0.25, -0.62, -0.74], chest: 0.6, hip: 0.3, lean: 0.55, roll: 0.08, low: 0.7 },
      { fist: [0.15, -0.35, 2.4], elbow: [0.9, -0.5, 0.1], blade: [0.05, -0.05, 1], chest: 0.05, hip: 0, lean: 0.1, roll: 0, low: 0.95 },
      { fist: [-0.2, 1.95, 1.35], elbow: [0.9, 0.1, 0.4], blade: [-0.12, 0.92, 0.36], chest: -0.4, hip: -0.2, lean: -0.26, roll: -0.08, low: 1 },
      { fist: [-0.25, 2.15, 0.7], elbow: [0.9, 0.2, 0.5], blade: [-0.15, 0.86, -0.48], chest: -0.52, hip: -0.25, lean: -0.32, roll: -0.1, low: 1 },
    ],
  },
  // 盾で殴る。引き付けてから、まっすぐ前へ突き出す
  bash: {
    time: 0.17, edge: [0.1, 0.1, 1], step: 'same', stride: 0.44, keys: [
      { fist: [0.55, -0.55, 0.55], elbow: [1, -0.4, -0.6], blade: [0.2, 0.1, 0.97], chest: 0.7, hip: 0.3, lean: -0.05, roll: 0.05, low: 0.88 },
      { fist: [0.05, -0.25, 2.1], elbow: [0.9, -0.6, 0], blade: [0, 0.1, 1], chest: -0.1, hip: -0.15, lean: 0.28, roll: 0, low: 0.82 },
      { fist: [-0.15, -0.15, 2.45], elbow: [0.8, -0.7, 0.1], blade: [-0.1, 0.1, 0.99], chest: -0.45, hip: -0.3, lean: 0.36, roll: -0.04, low: 0.8 },
      { fist: [-0.1, -0.25, 2.1], elbow: [0.8, -0.7, 0], blade: [-0.1, 0.05, 0.99], chest: -0.35, hip: -0.25, lean: 0.28, roll: -0.04, low: 0.83 },
    ],
  },
  // 大剣。右後ろから、体ごと回して薙ぎ払う
  mow: {
    time: 0.27, edge: [-1, -0.04, 0], step: 'same', stride: 0.56, keys: [
      { fist: [0.35, -0.25, 0.5], elbow: [0.9, -0.5, -0.6], blade: [0.72, 0.16, -0.67], chest: 1.05, hip: 0.5, lean: 0.02, roll: 0.06, low: 0.84 },
      { fist: [-0.6, -0.5, 2.0], elbow: [1, -0.4, 0], blade: [0.3, 0.0, 0.95], chest: 0.0, hip: -0.2, lean: 0.22, roll: 0, low: 0.74 },
      { fist: [-1.65, -0.55, 1.2], elbow: [1, -0.1, 0.5], blade: [-0.9, -0.03, 0.42], chest: -1.0, hip: -0.5, lean: 0.3, roll: -0.05, low: 0.71 },
      { fist: [-1.7, -0.4, 0.75], elbow: [1, 0, 0.6], blade: [-0.78, 0.1, -0.61], chest: -1.25, hip: -0.55, lean: 0.24, roll: -0.05, low: 0.75 },
    ],
  },
  // 大剣。左後ろから、逆に薙いで払い上げる
  reap: {
    time: 0.27, edge: [0.93, 0.36, 0], step: 'other', stride: 0.52, keys: [
      { fist: [-1.6, -0.75, 0.75], elbow: [1, 0, 0.5], blade: [-0.76, -0.06, -0.64], chest: -1.15, hip: -0.5, lean: 0.26, roll: -0.06, low: 0.76 },
      { fist: [-0.6, -0.5, 2.0], elbow: [1, -0.4, 0], blade: [-0.3, 0.0, 0.95], chest: -0.05, hip: 0.15, lean: 0.2, roll: 0, low: 0.76 },
      { fist: [0.5, 0.15, 1.35], elbow: [0.7, -1, -0.1], blade: [0.86, 0.32, 0.4], chest: 0.9, hip: 0.45, lean: 0.02, roll: 0.1, low: 0.84 },
      { fist: [0.55, 0.3, 0.9], elbow: [0.7, -1, -0.3], blade: [0.76, 0.46, -0.45], chest: 1.12, hip: 0.5, lean: -0.04, roll: 0.12, low: 0.87 },
    ],
  },
  // 大剣。真上に振りかぶり、地面まで叩き割る
  quake: {
    time: 0.28, edge: [-0.06, -1, 0], step: 'same', stride: 0.56, keys: [
      { fist: [-0.55, 1.75, 0.2], elbow: [1, 0.1, 0.5], blade: [0.08, 0.5, -0.86], chest: 0.35, hip: 0.2, lean: -0.32, roll: 0.05, low: 0.98 },
      { fist: [-0.7, 0.9, 1.95], elbow: [1, -0.3, 0], blade: [0.02, 0.78, 0.62], chest: 0.0, hip: -0.1, lean: 0.2, roll: 0, low: 0.84 },
      { fist: [-0.8, -1.15, 1.75], elbow: [1, -0.2, 0], blade: [-0.04, 0.2, 0.98], chest: -0.2, hip: -0.2, lean: 0.55, roll: -0.03, low: 0.66 },
      { fist: [-0.8, -1.1, 1.7], elbow: [1, -0.2, 0], blade: [-0.04, 0.2, 0.98], chest: -0.2, hip: -0.2, lean: 0.5, roll: -0.03, low: 0.68 },
    ],
  },
  // 大剣の重さに負けた振り。切っ先を引きずったまま持ち上げきれず、放り出すように落とす
  drag: {
    time: 0.62, edge: [-0.35, -0.94, 0], step: 'other', stride: 0.34, keys: [
      { fist: [0.1, -1.55, 0.35], elbow: [1, -0.1, -0.5], blade: [0.5, -0.22, -0.84], chest: 0.75, hip: 0.3, lean: 0.52, roll: 0.16, low: 0.72 },
      { fist: [-0.35, -0.75, 1.45], elbow: [1, -0.6, -0.1], blade: [0.62, 0.28, 0.73], chest: 0.2, hip: 0.05, lean: 0.12, roll: 0.12, low: 0.8 },
      { fist: [-0.95, -1.7, 1.3], elbow: [1, -0.1, 0.2], blade: [-0.3, 0.42, 0.86], chest: -0.4, hip: -0.2, lean: 0.74, roll: -0.14, low: 0.6 },
      { fist: [-0.95, -1.8, 1.15], elbow: [1, 0, 0.2], blade: [-0.36, 0.46, 0.82], chest: -0.45, hip: -0.2, lean: 0.84, roll: -0.16, low: 0.56 },
    ],
  },
  // 縮地。反対の腰に収めた所から、抜いて斬り上げる
  rise: {
    time: 0.2, edge: [0.87, 0.5, 0], step: 'same', stride: 0.52, keys: [
      { fist: [-0.95, -1.35, 0.55], elbow: [1, -0.1, 0.5], blade: [-0.85, -0.3, -0.42], chest: -0.95, hip: -0.35, lean: 0.42, roll: -0.06, low: 0.78 },
      { fist: [0.0, -0.45, 2.4], elbow: [0.9, -0.6, 0.1], blade: [-0.4, -0.15, 0.9], chest: -0.1, hip: 0.1, lean: 0.24, roll: 0, low: 0.78 },
      { fist: [1.35, 1.1, 1.65], elbow: [0.4, -1, 0], blade: [0.65, 0.65, 0.4], chest: 0.7, hip: 0.35, lean: 0.02, roll: 0.14, low: 0.82 },
      { fist: [1.45, 1.2, 1.1], elbow: [0.3, -1, -0.2], blade: [0.6, 0.78, -0.2], chest: 0.88, hip: 0.4, lean: -0.02, roll: 0.16, low: 0.84 },
    ],
  },
};

/** ある瞬間の体の形 */
export interface Body {
  fist: THREE.Vector3;
  elbow: THREE.Vector3;
  weapon: THREE.Quaternion;
  chest: number;
  hip: number;
  lean: number;
  roll: number;
  low: number;
}

const v = (a: V, out: number) => new THREE.Vector3(a[0] * out, a[1], a[2]);
/** 刃の向きと、刃を振る面から、武器の姿勢を決める。武器は +Z が切っ先、-Y が刃 */
function weaponOf(m: Move, blade: V, out: number) {
  const z = v(blade, 1).normalize();
  const plane = new THREE.Vector3(0, 0, 1).cross(v(m.edge, 1)).normalize();
  const edge = plane.cross(z).normalize();
  z.x *= out;
  edge.x *= out;
  const y = edge.negate();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z));
}
const cache = new Map<string, Body[]>();
/** 4つの形を、振る腕の側に合わせて用意する */
export function bodies(id: MoveId, side: 'L' | 'R'): Body[] {
  const name = id + side;
  let list = cache.get(name);
  if (!list) {
    const out = side === 'L' ? 1 : -1;
    const m = MOVES[id];
    list = m.keys.map((k) => ({
      fist: v(k.fist, out), elbow: v(k.elbow, out), weapon: weaponOf(m, k.blade, out),
      chest: k.chest * out, hip: k.hip * out, lean: k.lean, roll: -k.roll * out, low: k.low,
    }));
    cache.set(name, list);
  }
  return list;
}

const { lerp, clamp } = THREE.MathUtils;
/** 2つの形の間。体は腕より先に動かせるよう、割合を分ける */
export function between(a: Body, b: Body, k: number, trunk = k, hip = trunk): Body {
  return {
    fist: a.fist.clone().lerp(b.fist, k), elbow: a.elbow.clone().lerp(b.elbow, k), weapon: a.weapon.clone().slerp(b.weapon, k),
    chest: lerp(a.chest, b.chest, trunk), hip: lerp(a.hip, b.hip, hip), lean: lerp(a.lean, b.lean, trunk), roll: lerp(a.roll, b.roll, trunk), low: lerp(a.low, b.low, hip),
  };
}
/** 振りの途中。k は 0 で溜め、0.5 で当たる瞬間、1 で振り切り。腰、胸、腕の順に動く */
export function during(list: Body[], k: number): Body {
  const part = (t: number) => {
    const c = clamp(t, 0, 1) * 2;
    return c < 1 ? { i: 0, t: c } : { i: 1, t: c - 1 };
  };
  const arm = part(k);
  const out = between(list[arm.i], list[arm.i + 1], arm.t);
  // こぶしは、弧を描いて通す
  const curve = new THREE.CatmullRomCurve3([list[0].fist, list[1].fist, list[2].fist], false, 'centripetal');
  out.fist = curve.getPoint(clamp(k, 0, 1));
  const mix = (key: 'chest' | 'hip' | 'lean' | 'roll' | 'low', ahead: number) => {
    const p = part(k + ahead * Math.sin(Math.PI * clamp(k, 0, 1)));
    return lerp(list[p.i][key], list[p.i + 1][key], p.t);
  };
  out.chest = mix('chest', 0.14);
  out.lean = mix('lean', 0.1);
  out.roll = mix('roll', 0.1);
  out.hip = mix('hip', 0.24);
  out.low = mix('low', 0.2);
  return out;
}
