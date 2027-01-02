import { clamp, damp, lerp, wrapAngle } from '../core/math';
import { poseArm } from './hold';
import type { Mech } from './mechModel';
import { HIP_AT, legAt, TORSO } from './stance';

export interface Motion {
  /** 機体から見た速度。右と前が + */
  right: number;
  forward: number;
  /** 速さを割合に直すための歩行速度 */
  walkSpeed: number;
  grounded: boolean;
  boosting: boolean;
  /** 噴射で昇っている */
  rising?: boolean;
  pitch: number;
  /** 機体の正面から見た、相手のいる向き。砲塔を回すのに使う */
  bearing?: number;
  /** 武器を構えるか。省くと構えたまま */
  aiming?: boolean;
  /** 歩調。大きい機体ほど小さくして、重く見せる */
  tempo?: number;
  /** 脚の長さの倍率。渡すと、足が滑らないよう歩幅に合わせて脚を回す */
  scale?: number;
  /** 体にかかる重さ。0 で平常、1 で浮揚が止まった状態。腰が落ち、一歩ごとに沈む */
  burden?: number;
}

/** 歩行、滑走、空中の姿勢を速度から決める。戻り値は足が地面についた瞬間 true */
export function animateMech(m: Mech, s: Motion, dt: number): boolean {
  if (m.walk) return m.walk(m, s, dt);
  // 斬る動きまで済んだ、前のコマの姿勢に合わせて揺らす
  m.sway?.(dt, s.boosting || !!s.rising);
  const speed = Math.hypot(s.right, s.forward);
  const amount = clamp(speed / s.walkSpeed, 0, 1);
  const burden = s.burden ?? 0;
  const glide = s.boosting || !s.grounded || speed > s.walkSpeed * 1.5;

  // 脚は進む向きへ。後退するときは反対を向いて後ろ歩きにする
  let dir = speed > 1 ? Math.atan2(-s.right, s.forward) : 0;
  let sign = 1;
  if (Math.abs(dir) > Math.PI * 0.6) {
    dir = wrapAngle(dir + Math.PI);
    sign = -1;
  }
  // 止まると、片足を引いた立ち方へ移る
  const rest = glide || !s.grounded ? 0 : clamp(1 - amount * 4, 0, 1);
  m.still += (rest - m.still) * damp(rest ? 5 : 12, dt);
  m.breath += dt * (1.5 + burden);
  m.lower.rotation.y += wrapAngle(clamp(dir, -1.1, 1.1) + TORSO.hip * m.still - m.lower.rotation.y) * damp(10, dt);

  const before = m.phase;
  let swingMax = 0.62;
  let pace = (3.2 + 5.2 * amount) * (s.tempo ?? 1);
  if (s.scale) {
    // 半周で足が動く距離と、体が進む距離をそろえる。脚の短い速い敵は、歩幅も広げる
    const leg = (m.gait.thigh + m.gait.shin + m.gait.meta) * s.scale;
    const need = (a: number) => (speed * Math.PI) / (2 * leg * Math.sin(a * Math.max(0.15, amount)));
    if (need(swingMax) > 14) swingMax = 1;
    pace = Math.min(26, need(swingMax));
  }
  if (!glide) m.phase += dt * sign * pace * (amount > 0.05 ? 1 : 0);
  const stepped = !glide && amount > 0.2 && Math.floor(before / Math.PI) !== Math.floor(m.phase / Math.PI);

  // 一歩ごとに、重さが膝へ乗る
  if (stepped) m.crouchVel += 5.5 * burden;

  // 着地や発砲で沈むバネ
  m.crouchVel += (-m.crouch * 130 - m.crouchVel * 13) * dt;
  m.crouch = clamp(m.crouch + m.crouchVel * dt, -0.25, 1);

  const k = damp(14, dt);
  const { gait } = m;
  const ready = lerp(HIP_AT.idle, HIP_AT.aim, m.arms ? m.aim : 0.6) * (gait.meta ? 0.86 : 1);
  const pose = (leg: Mech['legR'], offset: number, side: number, id: 'L' | 'R') => {
    const swing = Math.sin(m.phase + offset);
    const lift = Math.max(0, Math.cos(m.phase + offset));
    let thigh = -0.28 - swing * swingMax * amount;
    let shin = 0.55 + lift * 0.85 * amount;
    if (glide) {
      thigh = s.grounded ? -0.5 + side * 0.28 : -0.15 + side * 0.22;
      shin = s.grounded ? 0.95 : 0.7;
    }
    const at = legAt(gait, id, ready);
    thigh = lerp(thigh + gait.bend.thigh, at.thigh, m.still) - m.crouch * 0.95 - burden * 0.3;
    shin = lerp(shin + gait.bend.shin, at.shin, m.still) + m.crouch * 1.75 + burden * 0.58;
    leg.thigh.rotation.y += (at.turn * m.still - leg.thigh.rotation.y) * k;
    leg.thigh.rotation.z += (at.open * m.still - leg.thigh.rotation.z) * k;
    leg.thigh.rotation.x += (thigh - leg.thigh.rotation.x) * k;
    leg.shin.rotation.x += (shin - leg.shin.rotation.x) * k;
    const a = leg.thigh.rotation.x;
    const b = a + leg.shin.rotation.x;
    const flat = gait.bend.foot - b;
    const foot = s.grounded ? flat : lerp(flat, 0.5, 0.7);
    leg.foot.rotation.x = foot;
    (leg.toe ?? leg.foot).rotation.z = -leg.thigh.rotation.z;
    if (leg.toe) leg.toe.rotation.x = -gait.bend.foot;
    // 股から足首までの高さ
    return gait.thigh * Math.cos(a) + gait.shin * Math.cos(b) + gait.meta * Math.cos(gait.bend.foot);
  };
  const reach = Math.max(pose(m.legR, 0, 1, 'R'), pose(m.legL, Math.PI, -1, 'L'));
  const y = reach + gait.sole;
  m.parts.legs.position.y = y;
  m.upper.position.y = y + gait.rise + Math.sin(m.breath) * 0.035 * m.still;

  // 進む向きへ体を倒す
  const lean = glide ? 0.3 : 0.1;
  const tx = clamp(s.forward / 46, -1, 1) * lean + burden * 0.13;
  const tz = clamp(s.right / 46, -1, 1) * lean;
  m.root.rotation.x += (tx - m.root.rotation.x) * damp(8, dt);
  m.root.rotation.z += (tz - m.root.rotation.z) * damp(8, dt);

  if (m.skirt) {
    // 前へ進むほど、裾が後ろへ流れる
    const blow = clamp(s.forward / 60, -0.12, 1) * 0.5 + Math.sin(m.phase * 2) * 0.03 * amount;
    m.skirt.rotation.x += (blow - m.skirt.rotation.x) * damp(5, dt);
  }

  m.recoilR *= 1 - damp(16, dt);
  m.recoilL *= 1 - damp(7, dt);
  const sway = Math.sin(m.phase) * (0.05 + burden * 0.09) * amount * (glide ? 0 : 1);
  const calm = m.still * (1 - m.aim * 0.75);
  if (m.arms) m.upper.rotation.x = (TORSO.lean + Math.sin(m.breath - 0.6) * 0.012) * calm;
  m.upper.rotation.y = sway + TORSO.twist * -0.6 * calm - m.recoilL * 0.12 + m.recoilR * 0.03;
  const { arms } = m;
  if (arms) {
    const want = s.aiming === false ? 0 : 1;
    // 構えるのは速く、下ろすのはゆっくり
    m.aim += (want - m.aim) * damp(want ? 22 : 5, dt);
    const swing = Math.sin(m.phase) * 0.07 * amount * (1 - m.aim) * (glide ? 0 : 1);
    poseArm(arms.R, m.aim, -s.pitch * m.aim - m.recoilR * 0.06 + swing);
    poseArm(arms.L, m.aim, -s.pitch * m.aim - m.recoilL * 0.3 - swing);
  } else {
    m.parts.armR.rotation.x = -s.pitch - m.recoilR * 0.1;
    m.parts.armL.rotation.x = -s.pitch - m.recoilL * 0.35;
  }
  m.parts.head.rotation.x = -s.pitch * 0.7 - TORSO.lean * 0.6 * calm;
  m.parts.head.rotation.y = (TORSO.twist * 0.6 + Math.sin(m.breath * 0.31) * 0.09) * calm;
  return stepped;
}
