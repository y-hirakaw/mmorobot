import melee from '../data/melee.json';
import data from '../data/enemies.json';
import { holdEnemy } from './cast';
import type { Attr } from './damage';
import type { GameEvent } from './events';
import { clamp, damp, distXZ, toWorld, turnToward, vec, type Vec3 } from './math';
import { leadPoint, velocityTo, type Shot } from './shots';
import { blocked, collide, floorAt, type World } from './world';

export type PartId = 'core' | 'head' | 'armR' | 'armL' | 'legs';
export type EnemyType = keyof typeof data;
export const PART_IDS: PartId[] = ['core', 'head', 'armR', 'armL', 'legs'];

interface PartDef {
  label: string;
  hp: number;
  offset: number[];
  radius: number;
}

/** enemies.json の1種類分。長さは scale を掛ける前の値で書く（range などの距離は除く） */
export interface EnemyDef {
  name: string;
  scale: number;
  radius: number;
  /** 効きやすい属性。0.5 なら +50% */
  weak?: Partial<Record<Attr, number>>;
  /** ドローンの映像を妨害する範囲。edge は外縁で弱まる幅 */
  jam?: { radius: number; edge: number };
  parts: { core: PartDef } & Partial<Record<PartId, PartDef>>;
  aimOrder: string[];
  breakCoreDamage: number;
  aggroRange: number;
  giveUpRange: number;
  leash: number;
  fireRange: number;
  wander: number;
  repair: number;
  range: number;
  speed: number;
  speedNoLegs: number;
  turnRate: number;
  turnRateNoLegs: number;
  spread: number;
  spreadNoHead: number;
  shell?: { interval: number; charge: number; speed: number; damage: number; size: number; life: number; muzzle: number[] };
  missile?: { interval: number; count: number; gap: number; speed: number; homing: number; damage: number; life: number; muzzle: number[] };
  ram: { range: number; cooldown: number; damage: number };
  respawn: number;
}

export interface Power {
  /** 土地の等級。落とす素材が上等になる */
  grade?: number;
  hp: number;
  damage: number;
}

export interface Enemy {
  /** 場所による強さ。自機の成長には合わせない */
  power: Power;
  /** 同じ番号の敵は、1体が気づくと全員が気づく */
  group: number;
  /** 見つかる前にうろつく行き先 */
  goal: Vec3;
  goalWait: number;
  id: number;
  type: EnemyType;
  home: Vec3;
  pos: Vec3;
  vel: Vec3;
  yaw: number;
  mode: 'idle' | 'fight' | 'return' | 'dead';
  parts: Record<PartId, number>;
  strafe: number;
  strafeTime: number;
  shellWait: number;
  /** 砲撃の溜め。0より大きい間は撃つ直前 */
  charge: number;
  missileWait: number;
  missilesLeft: number;
  ramWait: number;
  respawn: number;
  /** 術で浮いている残り秒数、床からの高さと上下の速さ、落ちたときに受けるダメージ */
  float: number;
  air: number;
  airVel: number;
  fall: number;
  /** 浮いている間に受けたダメージの合計と、落ちたときに弾ける割合 */
  stored: number;
  burst: number;
  /** 撃ち込まれて浮いていられる時間が延びる残り */
  extend: number;
  /** 重圧で押さえ込まれている残り秒数 */
  pin: number;
  /** 動けない残り秒数 */
  stun: number;
  /** 上空から降りてくる残り秒数。着くまでは狙えず、動かない */
  arrive: number;
  /** 現れたばかりで、気づいても音で知らせない残り秒数 */
  fresh: number;
}

const defs: Record<EnemyType, EnemyDef> = data;
export const enemyDef = (e: { type: EnemyType }): EnemyDef => defs[e.type];
export const alive = (e: Enemy, part: PartId) => e.parts[part] > 0;

export function createEnemy(id: number, type: EnemyType, x: number, z: number, group = id, power: Power = { hp: 1, damage: 1 }): Enemy {
  const def = defs[type];
  return {
    id, type, group, power,
    goal: vec(x, 0, z),
    goalWait: 1 + (id % 5),
    home: vec(x, 0, z),
    pos: vec(x, 0, z),
    vel: vec(),
    yaw: Math.atan2(-x, -z),
    mode: 'idle',
    parts: Object.fromEntries(PART_IDS.map((p) => [p, (def.parts[p]?.hp ?? 0) * power.hp])) as Enemy['parts'],
    strafe: 1,
    strafeTime: 2,
    shellWait: 1.4,
    charge: 0,
    missileWait: 3,
    missilesLeft: 0,
    ramWait: 0,
    respawn: 0,
    float: 0,
    air: 0,
    airVel: 0,
    fall: 0,
    stored: 0,
    burst: 0,
    extend: 0,
    pin: 0,
    stun: 0,
    arrive: 0,
    fresh: 0,
  };
}

const place = (e: Enemy, a: number[]): Vec3 => {
  const k = enemyDef(e).scale;
  return toWorld(e.pos, e.yaw, vec(a[0] * k, a[1] * k, a[2] * k));
};
const partDef = (e: Enemy, part: PartId): PartDef => enemyDef(e).parts[part] ?? enemyDef(e).parts.core;
export const partPos = (e: Enemy, part: PartId): Vec3 => place(e, partDef(e, part).offset);
export const partRadius = (e: Enemy, part: PartId) => partDef(e, part).radius * enemyDef(e).scale;
/** 残りの割合。もともと無い部位は 0 */
export const partMax = (e: Enemy, part: PartId) => partDef(e, part).hp * e.power.hp;
export const partRatio = (e: Enemy, part: PartId) => e.parts[part] / partMax(e, part);
export const partLabel = (e: Enemy, part: PartId) => partDef(e, part).label;
/** 1発で大破させてくる相手か */
export const isDeadly = (e: Enemy, maxHp: number) => (enemyDef(e).shell?.damage ?? 0) * e.power.damage >= maxHp;

export function alert(e: Enemy, events: GameEvent[]) {
  if (e.mode === 'idle' || e.mode === 'return') {
    e.mode = 'fight';
    events.push({ type: 'enemyAlert', enemy: e.id, quiet: e.fresh > 0 });
  }
}

/** 部位へダメージを与える。胴体が尽きたら倒れる */
export function damagePart(e: Enemy, part: PartId, amount: number, dir: Vec3, events: GameEvent[], show?: { attr: Attr; rate: number; why: string[]; pos?: Vec3; crit?: boolean }) {
  if (e.mode === 'dead' || e.arrive > 0 || !alive(e, part)) return;
  if (show) events.push({ type: 'damage', enemy: e.id, part, amount, attr: show.attr, rate: show.rate, why: show.why, crit: !!show.crit, pos: show.pos ?? partPos(e, part) });
  const max = partMax(e, part);
  const stage = (hp: number) => (hp <= max * 0.33 ? 2 : hp <= max * 0.66 ? 1 : 0);
  const before = stage(e.parts[part]);
  e.parts[part] = Math.max(0, e.parts[part] - amount);
  const after = stage(e.parts[part]);
  for (let s = before + 1; s <= after; s++) events.push({ type: 'damageStage', enemy: e.id, part, stage: s, dir });
  if (e.parts[part] > 0) return;

  if (part === 'core') {
    e.mode = 'dead';
    e.respawn = enemyDef(e).respawn;
    events.push({ type: 'enemyDown', enemy: e.id, pos: partPos(e, 'core') });
    return;
  }
  events.push({ type: 'partBreak', enemy: e.id, part, pos: partPos(e, part), dir });
  if (part === 'armR') e.charge = 0;
  if (part === 'armL') e.missilesLeft = 0;
  // 部位を落とすと胴体にも響く。狙って壊すほうが早く倒せる
  damagePart(e, 'core', partMax(e, 'core') * enemyDef(e).breakCoreDamage, dir, events, show && { attr: 'wreck', rate: 1, why: [] });
}

export interface EnemyTarget {
  pos: Vec3;
  vel: Vec3;
  /** 狙う高さ */
  height: number;
  active: boolean;
}

export function stepEnemy(
  e: Enemy, t: EnemyTarget, dt: number, world: World, rng: () => number,
  shoot: (s: Omit<Shot, 'id'>) => void, events: GameEvent[],
): { ram: boolean } {
  const def = enemyDef(e);
  if (e.mode === 'dead') {
    e.respawn -= dt;
    if (e.respawn <= 0) {
      Object.assign(e, createEnemy(e.id, e.type, e.home.x, e.home.z, e.group, e.power), { arrive: melee.arrive.time, fresh: melee.arrive.quiet });
      events.push({ type: 'enemySpawn', enemy: e.id });
    }
    return { ram: false };
  }
  e.fresh = Math.max(0, e.fresh - dt);
  if (e.arrive > 0) {
    e.arrive = Math.max(0, e.arrive - dt);
    // 地面に近づくほど噴射で速さを殺す
    e.pos.y = floorAt(world, vec(e.pos.x, 0, e.pos.z)) + melee.arrive.height * (e.arrive / melee.arrive.time) ** 2;
    if (e.arrive === 0) events.push({ type: 'enemyArrive', enemy: e.id });
    return { ram: false };
  }

  if (holdEnemy(e, floorAt(world, vec(e.pos.x, 0, e.pos.z)), dt, events)) {
    collide(world, e.pos, e.vel, def.radius * def.scale);
    return { ram: false };
  }

  const d = distXZ(e.pos, t.pos);
  if (e.mode === 'idle' && t.active && d < def.aggroRange) alert(e, events);
  if (e.mode === 'fight' && (!t.active || d > def.giveUpRange || distXZ(e.pos, e.home) > def.leash)) {
    e.mode = 'return';
    events.push({ type: 'enemyGiveUp', enemy: e.id });
    e.charge = e.missilesLeft = 0;
  }
  if (e.mode === 'return' && distXZ(e.pos, e.home) < 6) e.mode = 'idle';

  const legs = !def.parts.legs || alive(e, 'legs');
  const speed = legs ? def.speed : def.speedNoLegs;
  const turn = legs ? def.turnRate : def.turnRateNoLegs;
  const armed = (!!def.shell && alive(e, 'armR')) || (!!def.missile && alive(e, 'armL'));
  const chest = place(e, [0, 6, 0]);
  const targetPos = vec(t.pos.x, t.pos.y + t.height, t.pos.z);
  let vx = 0;
  let vz = 0;
  let ram = false;

  if (e.mode === 'fight') {
    const nx = (t.pos.x - e.pos.x) / (d || 1);
    const nz = (t.pos.z - e.pos.z) / (d || 1);
    e.yaw = turnToward(e.yaw, Math.atan2(nx, nz), turn * dt);
    e.strafeTime -= dt;
    if (e.strafeTime <= 0) {
      e.strafe = rng() < 0.5 ? -1 : 1;
      e.strafeTime = 1.6 + rng() * 2.4;
    }
    const sees = !blocked(world, chest, targetPos);
    const want = armed && sees ? def.range : def.ram.range - 2;
    const near = Math.max(-1, Math.min(1, (d - want) / 12));
    const side = armed && sees ? e.strafe * 0.75 : 0;
    // 溜めている間は足を止める。撃つ前触れになる
    const slow = e.charge > 0 ? 0.25 : 1;
    vx = (nx * near + nz * side) * speed * slow;
    vz = (nz * near - nx * side) * speed * slow;

    const inRange = sees && d < def.fireRange;
    const spread = !def.parts.head || alive(e, 'head') ? def.spread : def.spreadNoHead;
    if (def.shell && alive(e, 'armR')) {
      if (e.charge > 0) {
        e.charge -= dt;
        if (e.charge <= 0) {
          const s = def.shell;
          const from = place(e, s.muzzle);
          const to = leadPoint(from, targetPos, t.vel, s.speed);
          shoot({ kind: 'shell', pos: from, vel: velocityTo(from, to, s.speed, spread, rng), life: s.life, damage: s.damage * e.power.damage, aim: null, homing: 0, size: s.size, arm: null, blast: 0 });
          events.push({ type: 'enemyFire', enemy: e.id, kind: 'shell', pos: from });
          e.charge = 0;
          e.shellWait = s.interval * (0.85 + rng() * 0.3);
        }
      } else if ((e.shellWait -= dt) <= 0 && inRange) {
        events.push({ type: 'enemyCharge', enemy: e.id });
        e.charge = def.shell.charge;
      }
    }
    if (def.missile && alive(e, 'armL') && (e.missileWait -= dt) <= 0 && (inRange || e.missilesLeft > 0)) {
      const m = def.missile;
      if (e.missilesLeft === 0) e.missilesLeft = m.count;
      const from = place(e, m.muzzle);
      const up = vec(targetPos.x, targetPos.y + d * 0.45, targetPos.z);
      shoot({ kind: 'missile', pos: from, vel: velocityTo(from, up, m.speed, 0.16, rng), life: m.life, damage: m.damage * e.power.damage, aim: null, homing: alive(e, 'head') ? m.homing : m.homing * 0.35, size: 1, arm: null, blast: 0 });
      events.push({ type: 'enemyFire', enemy: e.id, kind: 'missile', pos: from });
      e.missilesLeft--;
      e.missileWait = e.missilesLeft > 0 ? m.gap : m.interval;
    }
    e.ramWait = Math.max(0, e.ramWait - dt);
    if (!armed && d < def.ram.range && t.pos.y - e.pos.y < 5 + 3 * def.scale && e.ramWait === 0) {
      e.ramWait = def.ram.cooldown;
      ram = true;
      events.push({ type: 'enemyRam', enemy: e.id });
    }
  } else {
    // 帰り道と、見つかる前のうろつき
    const to = e.mode === 'return' ? e.home : e.goal;
    const pace = e.mode === 'return' ? speed : speed * 0.45;
    if (distXZ(e.pos, to) > 3) {
      e.yaw = turnToward(e.yaw, Math.atan2(to.x - e.pos.x, to.z - e.pos.z), turn * dt);
      vx = Math.sin(e.yaw) * pace;
      vz = Math.cos(e.yaw) * pace;
    }
    e.goalWait -= dt;
    if (e.mode === 'idle' && e.goalWait <= 0) {
      const a = rng() * Math.PI * 2;
      const r = Math.sqrt(rng()) * def.wander;
      e.goal = vec(e.home.x + Math.sin(a) * r, 0, e.home.z + Math.cos(a) * r);
      e.goalWait = 4 + rng() * 6 + (def.wander / speed) * 1.5;
    }
  }

  const f = damp(4, dt);
  e.vel.x += (vx - e.vel.x) * f;
  e.vel.z += (vz - e.vel.z) * f;
  e.pos.x += e.vel.x * dt;
  e.pos.z += e.vel.z * dt;
  collide(world, e.pos, e.vel, def.radius * def.scale);
  e.pos.y = floorAt(world, e.pos);
  return { ram };
}

/** その場所での妨害の強さ（0〜1）。アンテナ（頭）を壊した敵は妨害しない */
export function jamAt(enemies: Enemy[], pos: Vec3): number {
  let level = 0;
  for (const e of enemies) {
    const { jam } = enemyDef(e);
    if (!jam || e.mode === 'dead' || !alive(e, 'head')) continue;
    level = Math.max(level, clamp((jam.radius - distXZ(e.pos, pos)) / jam.edge, 0, 1));
  }
  return level;
}

/** 敵どうしが重ならないように押し分ける */
export function separate(enemies: Enemy[]) {
  const live = enemies.filter((e) => e.mode !== 'dead');
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i];
      const b = live[j];
      const min = (enemyDef(a).radius * enemyDef(a).scale + enemyDef(b).radius * enemyDef(b).scale) * 1.15;
      const d = distXZ(a.pos, b.pos);
      if (d >= min || d < 1e-6) continue;
      const k = (min - d) / d / 2;
      const x = (b.pos.x - a.pos.x) * k;
      const z = (b.pos.z - a.pos.z) * k;
      a.pos.x -= x;
      a.pos.z -= z;
      b.pos.x += x;
      b.pos.z += z;
    }
  }
}
