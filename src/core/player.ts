import cfg from '../data/player.json';
import type { GameEvent } from './events';
import type { Input } from './input';
import { clamp, damp, turnToward, vec, wrapAngle, type Vec3 } from './math';
import { collide, floorAt, type World } from './world';

export interface Player {
  hp: number;
  maxHp: number;
  /** 脚による速さの倍率 */
  speed: number;
  /** 0より大きい間は大破中 */
  down: number;
  pos: Vec3;
  vel: Vec3;
  /** 視点と上半身の向き。上向きのピッチが + */
  yaw: number;
  pitch: number;
  grounded: boolean;
  boosting: boolean;
  rising: boolean;
  energy: number;
  overheated: boolean;
  regenWait: number;
  dashTime: number;
  dashCooldown: number;
  dashDir: { x: number; z: number };
}

export const createPlayer = (maxHp = cfg.hp, speed = 1): Player => ({
  hp: maxHp,
  maxHp,
  speed,
  down: 0,
  pos: vec(),
  vel: vec(),
  yaw: 0,
  pitch: 0,
  grounded: true,
  boosting: false,
  rising: false,
  energy: cfg.energy.max,
  overheated: false,
  regenWait: 0,
  dashTime: 0,
  dashCooldown: 0,
  dashDir: { x: 0, z: 1 },
});

/** aim があれば（ロック中なら）そちらを向き、なければ操作で視点を回す */
export function stepPlayer(
  p: Player,
  input: Input,
  dt: number,
  world: World,
  events: GameEvent[],
  aim: { yaw: number; pitch: number } | null = null,
): void {
  if (aim) {
    p.yaw = turnToward(p.yaw, aim.yaw, Math.abs(wrapAngle(aim.yaw - p.yaw)) * damp(9, dt));
    p.pitch += (aim.pitch - p.pitch) * damp(9, dt);
  } else {
    // 横に倒している間は少しずつ曲がる。親指1本でも向きを変えられるように
    const turn = input.moveX * Math.abs(input.moveX) * cfg.stickTurnRate * dt;
    p.yaw = wrapAngle(p.yaw - turn - input.lookX);
    p.pitch += input.lookY;
  }
  p.pitch = clamp(p.pitch, cfg.pitchMin, cfg.pitchMax);

  const len = Math.hypot(input.moveX, input.moveY);
  const k = len > 1 ? 1 / len : 1;
  const mx = input.moveX * k;
  const my = input.moveY * k;
  const s = Math.sin(p.yaw);
  const c = Math.cos(p.yaw);
  // 正面は (s, c)、右手は (-c, s)
  const wx = s * my - c * mx;
  const wz = c * my + s * mx;
  const moving = len > 0.12;

  // ダッシュ
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  if (input.dash && p.dashCooldown === 0 && !p.overheated) {
    const l = moving ? Math.hypot(wx, wz) : 1;
    p.dashDir = moving ? { x: wx / l, z: wz / l } : { x: s, z: c };
    p.dashTime = cfg.dash.time;
    p.dashCooldown = cfg.dash.cooldown;
    spend(p, cfg.dash.energy, events);
    events.push({ type: 'dash', dirX: p.dashDir.x, dirZ: p.dashDir.z });
  }

  p.boosting = input.boost && moving && !p.overheated;
  p.rising = input.rise && !p.overheated;

  if (p.dashTime > 0) {
    p.dashTime -= dt;
    p.vel.x = p.dashDir.x * cfg.dash.speed;
    p.vel.z = p.dashDir.z * cfg.dash.speed;
    p.vel.y = Math.max(p.vel.y, 0);
  } else {
    const speed = moving ? (p.boosting ? cfg.boostSpeed : cfg.walkSpeed) * p.speed : 0;
    const rate = p.boosting
      ? cfg.boostResponse
      : p.grounded
        ? moving ? cfg.walkResponse : cfg.brakeResponse
        : cfg.airResponse;
    const f = damp(rate, dt);
    p.vel.x += (wx * speed - p.vel.x) * f;
    p.vel.z += (wz * speed - p.vel.z) * f;
  }

  // 上下
  if (p.rising) {
    p.vel.y = Math.min(cfg.riseMaxSpeed, p.vel.y + cfg.riseAccel * dt);
  } else if (p.dashTime <= 0) {
    p.vel.y = Math.max(-cfg.fallMaxSpeed, p.vel.y - cfg.gravity * dt);
  }

  const wasGrounded = p.grounded;
  p.pos.x += p.vel.x * dt;
  p.pos.z += p.vel.z * dt;
  collide(world, p.pos, p.vel, cfg.radius);
  const floor = floorAt(world, p.pos);
  p.pos.y += p.vel.y * dt;
  p.grounded = p.pos.y <= floor;
  if (p.grounded) {
    if (!wasGrounded && p.vel.y < -4) {
      events.push({ type: 'land', impact: clamp(-p.vel.y / cfg.fallMaxSpeed, 0, 1) });
    }
    p.pos.y = floor;
    p.vel.y = Math.max(0, p.vel.y);
  }

  // エネルギー
  const drain = (p.boosting ? cfg.energy.boostDrain : 0) + (p.rising ? cfg.energy.riseDrain : 0);
  if (drain > 0) {
    spend(p, drain * dt, events);
  } else {
    p.regenWait = Math.max(0, p.regenWait - dt);
    if (p.regenWait === 0) {
      const regen = p.grounded ? cfg.energy.regenGround : cfg.energy.regenAir;
      p.energy = Math.min(cfg.energy.max, p.energy + regen * dt);
    }
    if (p.overheated && p.energy >= cfg.energy.overheatRecoverAt) p.overheated = false;
  }
}

function spend(p: Player, amount: number, events: GameEvent[]) {
  p.energy = Math.max(0, p.energy - amount);
  p.regenWait = cfg.energy.regenDelay;
  if (p.energy === 0 && !p.overheated) {
    p.overheated = true;
    events.push({ type: 'overheat' });
  }
}
