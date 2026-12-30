import type { Gait } from './mechModel';

/** 立っているときの足の置き場所。長さは脚の長さに対する割合 */
interface Foot {
  /** 前後（前が +）と、股から外側への開き */
  fore: number;
  out: number;
  /** つま先を外へ向ける角度 */
  turn: number;
}
/** 左足を前へ、右足を引いて外へ開く。まっすぐそろえると棒立ちに見える */
export const FEET: Record<'L' | 'R', Foot> = { L: { fore: 0.15, out: 0.06, turn: 0.16 }, R: { fore: -0.13, out: 0.1, turn: 0.5 } };
/** 脚を伸ばしきった高さに対する腰の高さ。低いほど膝が曲がる */
export const HIP_AT = { idle: 0.945, aim: 0.91 };
/** 腰のひねり、上体の前傾、上体を戻すひねり、頭を戻すひねり */
export const TORSO = { hip: -0.16, lean: 0.075, twist: 0.1, head: 0.08 };

export interface LegPose { thigh: number; shin: number; turn: number; open: number }

/** 足を置く場所と腰の高さから、ももと膝の角度を逆算する。両足が同じ高さで地面に着く */
export function legAt(g: Gait, side: 'L' | 'R', hip: number): LegPose {
  const f = FEET[side];
  const s = side === 'L' ? 1 : -1;
  const full = g.thigh + g.shin + g.meta;
  // 逆関節は、足の甲の分を先に引いておく
  const h = (g.thigh + g.shin) * hip;
  const z = f.fore * full + g.meta * Math.sin(g.bend.foot);
  const d = Math.min((g.thigh + g.shin) * 0.998, Math.hypot(h, z));
  const top = Math.acos((g.thigh ** 2 + d * d - g.shin ** 2) / (2 * g.thigh * d));
  const knee = Math.PI - Math.acos((g.thigh ** 2 + g.shin ** 2 - d * d) / (2 * g.thigh * g.shin));
  return { thigh: Math.atan2(-z, h) - top, shin: knee, turn: s * f.turn, open: s * f.out };
}
