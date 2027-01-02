import cfg from '../data/player.json';
import weightCfg from '../data/weight.json';
import type { GameEvent } from './events';
import type { Slot } from './inventory';
import type { Input } from './input';
import { clamp, damp, turnToward, vec, wrapAngle, type Vec3 } from './math';
import { ramBlocks } from './ram';
import { collide, floorAt, STEP, type World } from './world';
import { loadEffect } from './weight';

export interface Player {
  hp: number;
  maxHp: number;
  /** 脚による速さの倍率 */
  speed: number;
  /** 積荷も含めた重さと、浮揚器が打ち消せる重さ（トン） */
  mass: number;
  lift: number;
  /** 0 より大きいと、その速さでまっすぐ落ちる */
  dive: number;
  /** エネルギーの減りに掛ける倍率 */
  thrift: number;
  /** 壊れて外れた装備。街で直るまで戻らない */
  lost: Slot[];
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
  maxEnergy: number;
  overheated: boolean;
  regenWait: number;
  dashTime: number;
  dashCooldown: number;
  dashDir: { x: number; z: number };
  /** 0 より大きいと、いつものダッシュの代わりにこの速さで抜ける（迅雷） */
  dashFast: number;
  /** 建物にぶつかって崩せなかったあと、次に傷つけられるまで */
  ramWait: number;
  /** 振り向いている途中なら、残り秒数と向かう先 */
  about: { left: number; yaw: number } | null;
}

export const createPlayer = (maxHp = cfg.hp, speed = 1, maxEnergy = cfg.energy.max): Player => ({
  hp: maxHp,
  maxHp,
  speed,
  lost: [],
  mass: weightCfg.usual,
  lift: weightCfg.usual / 0.8,
  dive: 0,
  thrift: 1,
  down: 0,
  pos: vec(),
  vel: vec(),
  yaw: 0,
  pitch: 0,
  grounded: true,
  boosting: false,
  rising: false,
  energy: maxEnergy,
  maxEnergy,
  overheated: false,
  regenWait: 0,
  dashTime: 0,
  dashCooldown: 0,
  dashDir: { x: 0, z: 1 },
  dashFast: 0,
  ramWait: 0,
  about: null,
});

/** 重さ ÷ 浮揚力。オーバーヒート中は浮揚が弱まり、本来の重さが戻ってくる */
export const loadOf = (p: Player) => p.mass / (p.lift * (p.overheated ? weightCfg.overheatLift : 1));

/** 倒している方向。倒していなければ正面 */
export function heading(p: Player, input: Input): { x: number; z: number } {
  const s = Math.sin(p.yaw);
  const c = Math.cos(p.yaw);
  const l = Math.hypot(input.moveX, input.moveY);
  return l > 0.12 ? { x: (s * input.moveY - c * input.moveX) / l, z: (c * input.moveY + s * input.moveX) / l } : { x: s, z: c };
}

/** aim があれば（ロック中なら）そちらを向き、なければ操作で視点を回す */
export function stepPlayer(
  p: Player,
  input: Input,
  dt: number,
  world: World,
  events: GameEvent[],
  aim: { yaw: number; pitch: number } | null = null,
): void {
  // 振り向く間は、決まった速さで回りきる。狙う敵がいれば、その敵へ向ける
  if (p.about && ((p.about.left -= dt) <= 0 || Math.abs(wrapAngle((aim?.yaw ?? p.about.yaw) - p.yaw)) < 0.02)) p.about = null;
  if (p.about) {
    p.yaw = turnToward(p.yaw, aim?.yaw ?? p.about.yaw, (Math.PI / cfg.about.time) * dt);
    p.pitch += ((aim?.pitch ?? 0) - p.pitch) * damp(9, dt);
  } else if (aim) {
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
  const load = loadOf(p);
  const usual = p.mass / p.lift;
  const wx = s * my - c * mx;
  const wz = c * my + s * mx;
  const moving = len > 0.12;

  // ダッシュ
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  if (input.dash && p.dashCooldown === 0 && !p.overheated) {
    p.dashDir = heading(p, input);
    p.dashFast = 0;
    p.dashTime = cfg.dash.time;
    p.dashCooldown = cfg.dash.cooldown;
    spend(p, cfg.dash.energy, events);
    events.push({ type: 'dash', dirX: p.dashDir.x, dirZ: p.dashDir.z });
  }

  p.boosting = input.boost && moving && !p.overheated;
  p.rising = input.rise && !p.overheated;

  if (p.dashTime > 0) {
    // 迅雷は、コマの長さが違っても同じ距離で止まるよう、最後の1コマを端数にする
    const speed = p.dashFast ? p.dashFast * Math.min(1, p.dashTime / dt) : cfg.dash.speed;
    p.dashTime -= dt;
    p.vel.x = p.dashDir.x * speed;
    p.vel.z = p.dashDir.z * speed;
    p.vel.y = Math.max(p.vel.y, 0);
  } else {
    const speed = moving ? (p.boosting ? cfg.boostSpeed : cfg.walkSpeed) * p.speed * loadEffect('speed', load) : 0;
    const rate = p.boosting
      ? cfg.boostResponse
      : p.grounded
        ? moving ? cfg.walkResponse : cfg.brakeResponse
        : cfg.airResponse;
    const f = damp(rate * loadEffect('response', load), dt);
    p.vel.x += (wx * speed - p.vel.x) * f;
    p.vel.z += (wz * speed - p.vel.z) * f;
  }

  // 上下
  if (p.rising) {
    p.vel.y = Math.min(cfg.riseMaxSpeed * loadEffect('rise', load), p.vel.y + cfg.riseAccel * loadEffect('rise', load) * dt);
  } else if (p.dashTime <= 0) {
    const pull = p.overheated ? weightCfg.fallCut : 1;
    p.vel.y = Math.max(-cfg.fallMaxSpeed * pull, p.vel.y - cfg.gravity * pull * dt);
  }

  if (p.dive > 0) p.vel.y = -p.dive;

  p.ramWait = Math.max(0, p.ramWait - dt);
  const wasGrounded = p.grounded;
  // 速いときは刻んで進め、薄い壁をすり抜けないようにする
  const cuts = Math.max(1, Math.ceil((Math.hypot(p.vel.x, p.vel.z) * dt) / cfg.radius));
  for (let i = 0; i < cuts; i++) {
    p.pos.x += (p.vel.x * dt) / cuts;
    p.pos.z += (p.vel.z * dt) / cuts;
    ramBlocks(world, p, events);
    collide(world, p.pos, p.vel, cfg.radius);
  }
  if (p.dashFast && p.dashTime <= 0) {
    const keep = Math.min(1, cfg.boostSpeed / Math.max(1, Math.hypot(p.vel.x, p.vel.z)));
    p.vel.x *= keep;
    p.vel.z *= keep;
    p.dashFast = 0;
  }
  const floor = floorAt(world, p.pos);
  p.pos.y += p.vel.y * dt;
  // 段の坂を下る間は、床から離れない
  if (world.terrace && wasGrounded && p.vel.y <= 0 && p.pos.y - floor < STEP) p.pos.y = floor;
  p.grounded = p.pos.y <= floor;
  if (p.grounded) {
    if (!wasGrounded && p.vel.y < -4) {
      events.push({ type: 'land', impact: clamp((-p.vel.y / cfg.fallMaxSpeed) * (0.5 + (0.5 * p.mass) / weightCfg.usual), 0, 1), slam: p.overheated || p.dive > 0 });
      // 浮揚なしで落ちると、地面に食い込んで勢いが止まる
      if (p.overheated || p.dive > 0) {
        p.vel.x *= weightCfg.slamKeep;
        p.vel.z *= weightCfg.slamKeep;
      }
    }
    p.pos.y = floor;
    p.vel.y = Math.max(0, p.vel.y);
  }

  // エネルギー
  const drain = ((p.boosting ? cfg.energy.boostDrain : 0) + (p.rising ? cfg.energy.riseDrain * loadEffect('drain', usual) : 0)) * p.thrift;
  if (drain > 0) {
    spend(p, drain * dt, events);
  } else {
    p.regenWait = Math.max(0, p.regenWait - dt);
    if (p.regenWait === 0) {
      const regen = (p.grounded ? cfg.energy.regenGround : cfg.energy.regenAir) * loadEffect('regen', usual);
      p.energy = Math.min(p.maxEnergy, p.energy + regen * dt);
    }
    if (p.overheated && p.energy >= (cfg.energy.overheatRecoverAt / cfg.energy.max) * p.maxEnergy) {
      p.overheated = false;
      events.push({ type: 'liftBack' });
    }
  }
}

export function spend(p: Player, amount: number, events: GameEvent[]) {
  p.energy = Math.max(0, p.energy - amount);
  p.regenWait = cfg.energy.regenDelay;
  if (p.energy === 0 && !p.overheated) {
    p.overheated = true;
    events.push({ type: 'overheat' });
  }
}
