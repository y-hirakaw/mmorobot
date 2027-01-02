import cfg from '../data/people.json';
import playerCfg from '../data/player.json';
import type { Input } from './input';
import { clamp, damp, turnToward, vec, wrapAngle } from './math';
import type { Player } from './player';
import { collide, floorAt, STEP, type World } from './world';

/** 乗り手の見た目。性能には関わらない */
export interface Human {
  shape: keyof typeof cfg.shape;
  tall: keyof typeof cfg.tall;
  front: keyof typeof cfg.front;
  back: keyof typeof cfg.back;
  tint: keyof typeof cfg.tint;
  eyes: keyof typeof cfg.eyes;
  iris: keyof typeof cfg.iris;
  skin: keyof typeof cfg.skin;
  wear: keyof typeof cfg.wear;
  cloth: keyof typeof cfg.cloth;
  /** 差し色。襟、髪留め、靴などに入る */
  accent: keyof typeof cfg.accent;
  extra: keyof typeof cfg.extra;
}
export const HUMAN_KEYS = ['shape', 'tall', 'front', 'back', 'tint', 'eyes', 'iris', 'skin', 'wear', 'cloth', 'accent', 'extra'] as const;
export const HUMAN_OPTIONS: Record<keyof Human, Record<string, { name?: string; color?: string; add?: number }>> = cfg;
/** 髪の色。話に出てくる人は、選べる色に無い色を hair に持てる */
export const tintOf = (h: Human & { hair?: string }) => h.hair ?? cfg.tint[h.tint].color;
/** 身長（cm） */
export const statureOf = (h: Human) => cfg.stature[h.shape] + cfg.tall[h.tall].add;
/** お手本。すぐ始めた人と、まだ選んでいない人には、この中から当てる */
export const PRESETS = cfg.start as Human[];
/** 話に出てくる人の見た目 */
export const CAST = cfg.cast as Record<keyof typeof cfg.cast, Human>;
/** 足りない所や、無くなった選択肢は、置き場ごとのお手本で補う */
export const humanOf = (p: { human?: Human }, slot: number): Human => {
  // 身長を選べる前に作った人は、中くらいのまま引き継ぐ
  const base = { ...PRESETS[slot % PRESETS.length], ...(p.human ? { tall: 'mid' as const } : {}) };
  const has = (k: keyof Human) => p.human && p.human[k] in HUMAN_OPTIONS[k];
  return Object.fromEntries(HUMAN_KEYS.map((k) => [k, has(k) ? p.human![k] : base[k]])) as unknown as Human;
};
const pickOne = <T>(list: T[], rng: () => number) => list[Math.floor(rng() * list.length)];
/** おまかせ。色は、合う組み合わせごと引く */
export const randomHuman = (rng = Math.random): Human => ({
  ...(Object.fromEntries(HUMAN_KEYS.map((k) => [k, pickOne(Object.keys(HUMAN_OPTIONS[k]), rng)])) as unknown as Human),
  ...(pickOne(cfg.sets, rng) as Partial<Human>),
  ...(rng() < 0.45 ? { extra: 'none' as const } : {}),
});

/** マガネを降りて歩いている間。乗り捨てた機体の場所と、体の向き。視点の向きは Player の yaw を使う */
export interface Foot { mech: { x: number; z: number; yaw: number; /** 停めた床の高さ。0 なら省く */ y?: number }; face: number; /** 綱で操縦席と行き来している途中 */ hang: 'down' | 'up' | null }

const { walk } = cfg;
/** 機体の横、少し前へ降りる */
export function stepDown(p: Player): Foot {
  const { x, y, z } = p.pos;
  const { yaw } = p;
  const [side, front] = walk.aside;
  const s = Math.sin(yaw);
  const c = Math.cos(yaw);
  Object.assign(p, { pos: vec(x + s * front + c * side, y + walk.hatch, z + c * front - s * side), vel: vec(), grounded: false, boosting: false, rising: false, dashTime: 0, pitch: 0 });
  return { mech: { x, z, yaw, ...(y > 0 ? { y } : {}) }, face: yaw, hang: 'down' };
}
export const nearMech = (p: Player, f: Foot) => !f.hang && Math.hypot(p.pos.x - f.mech.x, p.pos.z - f.mech.z) < walk.reach;
/** 機体の正面へ寄り、綱につかまる */
export function grab(p: Player, f: Foot) {
  const { x, z, yaw } = f.mech;
  const [, front] = walk.aside;
  Object.assign(p, { pos: vec(x + Math.sin(yaw) * front, f.mech.y ?? 0, z + Math.cos(yaw) * front), vel: vec(), grounded: false });
  Object.assign(f, { hang: 'up', face: yaw + Math.PI });
}
/** 乗り直す。機体は、停めた所から動き出す */
export function climb(p: Player, f: Foot) {
  Object.assign(p, { pos: vec(f.mech.x, f.mech.y ?? 0, f.mech.z), vel: vec(), yaw: f.mech.yaw, pitch: 0, grounded: true });
}

/** 自分の足で歩く。飛べず、撃てない。操縦席まで上がりきったら true */
export function stepFoot(p: Player, f: Foot, input: Input, dt: number, world: World): boolean {
  p.yaw = wrapAngle(p.yaw - input.moveX * Math.abs(input.moveX) * playerCfg.stickTurnRate * dt - input.lookX);
  p.pitch = clamp(p.pitch + input.lookY, playerCfg.pitchMin, playerCfg.pitchMax);
  p.boosting = p.rising = false;
  if (f.hang === 'up') {
    p.pos.y += walk.sink * dt;
    return p.pos.y >= (f.mech.y ?? 0) + walk.hatch;
  }
  if (f.hang) {
    // 降りる間に視点が前へ回り込み、自分と機体が並んで見える
    p.yaw = turnToward(p.yaw, f.mech.yaw + Math.PI - 0.32, walk.swing * dt);
    // 綱の途中の高さではなく、機体の足元の高さで壁に当てる。すぐ横の段の上へ降りないため
    const y = p.pos.y - walk.sink * dt;
    p.pos.y = f.mech.y ?? 0;
    collide(world, p.pos, p.vel, walk.radius);
    const floor = floorAt(world, p.pos);
    p.pos.y = Math.max(floor, y);
    p.grounded = p.pos.y <= floor;
    if (p.grounded) f.hang = null;
    return false;
  }
  const len = Math.hypot(input.moveX, input.moveY);
  const k = len > 1 ? 1 / len : 1;
  const [mx, my] = len > 0.12 ? [input.moveX * k, input.moveY * k] : [0, 0];
  const s = Math.sin(p.yaw);
  const c = Math.cos(p.yaw);
  const speed = input.boost ? walk.run : walk.speed;
  const rate = damp(walk.response, dt);
  p.vel.x += ((s * my - c * mx) * speed - p.vel.x) * rate;
  p.vel.z += ((c * my + s * mx) * speed - p.vel.z) * rate;
  p.vel.y = 0;
  const was = { ...p.pos };
  p.pos.x += p.vel.x * dt;
  p.pos.z += p.vel.z * dt;
  collide(world, p.pos, p.vel, walk.radius);
  // 段の縁からは落ちない
  const floor = floorAt(world, p.pos);
  if (floor < was.y - STEP) Object.assign(p.pos, was);
  else p.pos.y = floor;
  p.grounded = true;
  // 停めてある自分の機体を、すり抜けない
  const d = Math.hypot(p.pos.x - f.mech.x, p.pos.z - f.mech.z);
  if (d < walk.mech && d > 0.01) {
    p.pos.x = f.mech.x + ((p.pos.x - f.mech.x) / d) * walk.mech;
    p.pos.z = f.mech.z + ((p.pos.z - f.mech.z) / d) * walk.mech;
  }
  if (Math.hypot(p.vel.x, p.vel.z) > 0.6) f.face = turnToward(f.face, Math.atan2(p.vel.x, p.vel.z), walk.turn * dt);
  return false;
}
export const FOOT_RADIUS = walk.radius;
