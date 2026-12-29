import data from '../data/enemies.json';
import type { GameEvent } from './events';
import { damp, distXZ, toWorld, turnToward, vec, type Vec3 } from './math';
import { leadPoint, velocityTo, type Shot } from './shots';
import { blocked, collide, floorAt, type World } from './world';

export type PartId = 'core' | 'head' | 'armR' | 'armL' | 'legs';
export type EnemyType = keyof typeof data;
export const PART_IDS: PartId[] = ['core', 'head', 'armR', 'armL', 'legs'];

export interface Enemy {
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
}

export const enemyDef = (e: { type: EnemyType }) => data[e.type];
export const alive = (e: Enemy, part: PartId) => e.parts[part] > 0;

export function createEnemy(id: number, type: EnemyType, x: number, z: number): Enemy {
  const def = data[type];
  return {
    id, type,
    home: vec(x, 0, z),
    pos: vec(x, 0, z),
    vel: vec(),
    yaw: Math.atan2(-x, -z),
    mode: 'idle',
    parts: Object.fromEntries(PART_IDS.map((p) => [p, def.parts[p].hp])) as Enemy['parts'],
    strafe: 1,
    strafeTime: 2,
    shellWait: 1.4,
    charge: 0,
    missileWait: 3,
    missilesLeft: 0,
    ramWait: 0,
    respawn: 0,
  };
}

const at = (a: number[]) => vec(a[0], a[1], a[2]);
export const partPos = (e: Enemy, part: PartId): Vec3 => toWorld(e.pos, e.yaw, at(enemyDef(e).parts[part].offset));

export function alert(e: Enemy, events: GameEvent[]) {
  if (e.mode === 'idle' || e.mode === 'return') {
    e.mode = 'fight';
    events.push({ type: 'enemyAlert', enemy: e.id });
  }
}

/** 部位へダメージを与える。胴体が尽きたら倒れる */
export function damagePart(e: Enemy, part: PartId, amount: number, dir: Vec3, events: GameEvent[]) {
  if (e.mode === 'dead' || !alive(e, part)) return;
  const max = enemyDef(e).parts[part].hp;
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
  damagePart(e, 'core', enemyDef(e).parts.core.hp * enemyDef(e).breakCoreDamage, dir, events);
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
      Object.assign(e, createEnemy(e.id, e.type, e.home.x, e.home.z));
      events.push({ type: 'enemySpawn', enemy: e.id });
    }
    return { ram: false };
  }

  const d = distXZ(e.pos, t.pos);
  if (e.mode === 'idle' && t.active && d < def.aggroRange) alert(e, events);
  if (e.mode === 'fight' && (!t.active || d > def.giveUpRange || distXZ(e.pos, e.home) > def.leash)) {
    e.mode = 'return';
    e.charge = e.missilesLeft = 0;
  }
  if (e.mode === 'return' && distXZ(e.pos, e.home) < 4) e.mode = 'idle';

  const legs = alive(e, 'legs');
  const speed = legs ? def.speed : def.speedNoLegs;
  const turn = legs ? def.turnRate : def.turnRateNoLegs;
  const armed = alive(e, 'armR') || alive(e, 'armL');
  const chest = toWorld(e.pos, e.yaw, vec(0, 6, 0));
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

    const spread = alive(e, 'head') ? def.spread : def.spreadNoHead;
    if (alive(e, 'armR')) {
      if (e.charge > 0) {
        e.charge -= dt;
        if (e.charge <= 0) {
          const s = def.shell;
          const from = toWorld(e.pos, e.yaw, at(s.muzzle));
          const to = leadPoint(from, targetPos, t.vel, s.speed);
          shoot({ kind: 'shell', pos: from, vel: velocityTo(from, to, s.speed, spread, rng), life: s.life, damage: s.damage, aim: null, homing: 0 });
          events.push({ type: 'enemyFire', enemy: e.id, kind: 'shell', pos: from });
          e.charge = 0;
          e.shellWait = s.interval * (0.85 + rng() * 0.3);
        }
      } else if ((e.shellWait -= dt) <= 0 && sees) {
        e.charge = def.shell.charge;
      }
    }
    if (alive(e, 'armL') && (e.missileWait -= dt) <= 0 && (sees || e.missilesLeft > 0)) {
      const m = def.missile;
      if (e.missilesLeft === 0) e.missilesLeft = m.count;
      const from = toWorld(e.pos, e.yaw, at(m.muzzle));
      const up = vec(targetPos.x, targetPos.y + d * 0.45, targetPos.z);
      shoot({ kind: 'missile', pos: from, vel: velocityTo(from, up, m.speed, 0.16, rng), life: m.life, damage: m.damage, aim: null, homing: alive(e, 'head') ? m.homing : m.homing * 0.35 });
      events.push({ type: 'enemyFire', enemy: e.id, kind: 'missile', pos: from });
      e.missilesLeft--;
      e.missileWait = e.missilesLeft > 0 ? m.gap : m.interval;
    }
    e.ramWait = Math.max(0, e.ramWait - dt);
    if (!armed && d < def.ram.range && t.pos.y < 6 && e.ramWait === 0) {
      e.ramWait = def.ram.cooldown;
      ram = true;
      events.push({ type: 'enemyRam', enemy: e.id });
    }
  } else if (e.mode === 'return') {
    const yaw = Math.atan2(e.home.x - e.pos.x, e.home.z - e.pos.z);
    e.yaw = turnToward(e.yaw, yaw, turn * dt);
    vx = Math.sin(e.yaw) * speed;
    vz = Math.cos(e.yaw) * speed;
  }

  const f = damp(4, dt);
  e.vel.x += (vx - e.vel.x) * f;
  e.vel.z += (vz - e.vel.z) * f;
  e.pos.x += e.vel.x * dt;
  e.pos.z += e.vel.z * dt;
  collide(world, e.pos, e.vel, def.radius);
  e.pos.y = floorAt(world, e.pos);
  return { ram };
}
