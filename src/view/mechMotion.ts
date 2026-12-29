import { clamp, damp, lerp, wrapAngle } from '../core/math';
import type { Mech } from './mechModel';

export interface Motion {
  /** 機体から見た速度。右と前が + */
  right: number;
  forward: number;
  /** 速さを割合に直すための歩行速度 */
  walkSpeed: number;
  grounded: boolean;
  boosting: boolean;
  pitch: number;
  /** 歩調。大きい機体ほど小さくして、重く見せる */
  tempo?: number;
}

/** 歩行、滑走、空中の姿勢を速度から決める。戻り値は足が地面についた瞬間 true */
export function animateMech(m: Mech, s: Motion, dt: number): boolean {
  const speed = Math.hypot(s.right, s.forward);
  const amount = clamp(speed / s.walkSpeed, 0, 1);
  const glide = s.boosting || !s.grounded || speed > s.walkSpeed * 1.5;

  // 脚は進む向きへ。後退するときは反対を向いて後ろ歩きにする
  let dir = speed > 1 ? Math.atan2(-s.right, s.forward) : 0;
  let sign = 1;
  if (Math.abs(dir) > Math.PI * 0.6) {
    dir = wrapAngle(dir + Math.PI);
    sign = -1;
  }
  m.lower.rotation.y += wrapAngle(clamp(dir, -1.1, 1.1) - m.lower.rotation.y) * damp(10, dt);

  const before = m.phase;
  if (!glide) m.phase += dt * sign * (3.2 + 5.2 * amount) * (s.tempo ?? 1) * (amount > 0.05 ? 1 : 0);
  const stepped = !glide && amount > 0.2 && Math.floor(before / Math.PI) !== Math.floor(m.phase / Math.PI);

  // 着地や発砲で沈むバネ
  m.crouchVel += (-m.crouch * 130 - m.crouchVel * 13) * dt;
  m.crouch = clamp(m.crouch + m.crouchVel * dt, -0.25, 1);

  const k = damp(14, dt);
  const pose = (leg: Mech['legR'], offset: number, side: number) => {
    const swing = Math.sin(m.phase + offset);
    const lift = Math.max(0, Math.cos(m.phase + offset));
    let thigh = -0.28 - swing * 0.62 * amount;
    let shin = 0.55 + lift * 0.85 * amount;
    if (glide) {
      thigh = s.grounded ? -0.5 + side * 0.28 : -0.15 + side * 0.22;
      shin = s.grounded ? 0.95 : 0.7;
    }
    thigh -= m.crouch * 0.95;
    shin += m.crouch * 1.75;
    leg.thigh.rotation.x += (thigh - leg.thigh.rotation.x) * k;
    leg.shin.rotation.x += (shin - leg.shin.rotation.x) * k;
    const flat = -(leg.thigh.rotation.x + leg.shin.rotation.x);
    leg.foot.rotation.x = s.grounded ? flat : lerp(flat, 0.5, 0.7);
    // 足裏までの長さ
    const half = m.spec.legLength / 2;
    return half * Math.cos(leg.thigh.rotation.x) + half * Math.cos(leg.thigh.rotation.x + leg.shin.rotation.x);
  };
  const reach = Math.max(pose(m.legR, 0, 1), pose(m.legL, Math.PI, -1));
  const y = reach + 0.05;
  m.parts.legs.position.y = y;
  m.upper.position.y = y + 0.35;

  // 進む向きへ体を倒す
  const lean = glide ? 0.3 : 0.1;
  const tx = clamp(s.forward / 46, -1, 1) * lean;
  const tz = clamp(s.right / 46, -1, 1) * lean;
  m.root.rotation.x += (tx - m.root.rotation.x) * damp(8, dt);
  m.root.rotation.z += (tz - m.root.rotation.z) * damp(8, dt);

  m.recoilR *= 1 - damp(16, dt);
  m.recoilL *= 1 - damp(7, dt);
  const sway = Math.sin(m.phase) * 0.05 * amount * (glide ? 0 : 1);
  m.upper.rotation.y = sway - m.recoilL * 0.12 + m.recoilR * 0.03;
  m.parts.armR.rotation.x = -s.pitch - m.recoilR * 0.1;
  m.parts.armL.rotation.x = -s.pitch - m.recoilL * 0.35;
  m.parts.head.rotation.x = -s.pitch * 0.7;
  return stepped;
}
