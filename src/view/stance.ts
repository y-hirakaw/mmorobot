import type { Gait, Mech } from './mechModel';

/** 立っているときの足の置き場所。長さは脚の長さに対する割合 */
export interface Foot {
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
export function legAt(g: Gait, side: 'L' | 'R', hip: number, f = FEET[side]): LegPose {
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

/** 脚を、指定した足の置き場所と腰の高さへ w の割合で寄せる。体の高さも合わせる */
export function plant(m: Mech, feet: Record<'L' | 'R', Foot>, hip: number, w: number) {
  const g = m.gait;
  const heights = (['L', 'R'] as const).map((q) => {
    const leg = q === 'L' ? m.legL : m.legR;
    const p = legAt(g, q, hip * (g.meta ? 0.86 : 1), feet[q]);
    leg.thigh.rotation.x += (p.thigh - leg.thigh.rotation.x) * w;
    leg.thigh.rotation.y += (p.turn - leg.thigh.rotation.y) * w;
    leg.thigh.rotation.z += (p.open - leg.thigh.rotation.z) * w;
    leg.shin.rotation.x += (p.shin - leg.shin.rotation.x) * w;
    const a = leg.thigh.rotation.x;
    const b = a + leg.shin.rotation.x;
    leg.foot.rotation.x = g.bend.foot - b;
    (leg.toe ?? leg.foot).rotation.z = -leg.thigh.rotation.z;
    return g.thigh * Math.cos(a) + g.shin * Math.cos(b) + g.meta * Math.cos(g.bend.foot);
  });
  const y = Math.max(...heights) + g.sole;
  const drop = m.parts.legs.position.y - y;
  m.parts.legs.position.y = y;
  m.upper.position.y -= drop;
}
