import field from '../data/field.json';
import playerCfg from '../data/player.json';
import weapons from '../data/weapons.json';
import { alert, alive, createEnemy, damagePart, enemyDef, PART_IDS, partPos, partRadius, separate, stepEnemy, type Enemy, type EnemyType, type PartId } from './enemy';
import type { GameEvent } from './events';
import { emptyInput, type Input } from './input';
import { dist, lerp, makeRng, toWorld, vec, type Vec3 } from './math';
import { createPlayer, stepPlayer, type Player } from './player';
import { leadPoint, sweepSphere, velocityTo, type Shot } from './shots';
import { createLock, defaultPart, enemyInDirection, partInDirection, updateLock, type Lock } from './targeting';
import { blocked, createWorld, type World } from './world';

export interface Game {
  world: World;
  player: Player;
  enemies: Enemy[];
  shots: Shot[];
  lock: Lock;
  wait: { rifle: number; cannon: number };
  nextShot: number;
  rng: () => number;
}

export function createGame(seed = 1): Game {
  return {
    world: createWorld(field.groups.map((e) => ({ x: e.x, z: e.z, r: field.clearRadius }))),
    player: createPlayer(),
    enemies: placeEnemies(),
    shots: [],
    lock: createLock(),
    wait: { rifle: 0, cannon: 0 },
    nextShot: 1,
    rng: makeRng(seed),
  };
}

/** 群れは中心の周りに輪になるように並べる */
function placeEnemies(): Enemy[] {
  const list: Enemy[] = [];
  field.groups.forEach((g, group) => {
    for (let i = 0; i < g.count; i++) {
      const a = (i / g.count) * Math.PI * 2;
      const r = g.count > 1 ? 5 + (i % 2) * 4 : 0;
      list.push(createEnemy(list.length, g.type as EnemyType, g.x + Math.sin(a) * r, g.z + Math.cos(a) * r, group));
    }
  });
  return list;
}

const eye = (p: Player): Vec3 => vec(p.pos.x, p.pos.y + playerCfg.eyeHeight, p.pos.z);

export function stepGame(g: Game, raw: Input, dt: number): GameEvent[] {
  const events: GameEvent[] = [];
  const p = g.player;
  const down = p.down > 0;
  const input = down ? emptyInput() : raw;

  // 照準
  let target = updateLock(g.lock, p, g.enemies, g.world, input.lock, dt);
  if (target && (input.partX || input.partY)) {
    const next = partInDirection(p, target, g.lock.part, input.partX, input.partY);
    if (next !== g.lock.part) {
      g.lock.part = next;
    } else if (Math.abs(input.partX) > Math.abs(input.partY)) {
      // その向きに部位がなければ、隣の敵へ移る
      const other = enemyInDirection(p, target, g.enemies, input.partX);
      if (other) {
        target = other;
        g.lock.enemy = other.id;
        g.lock.part = defaultPart(other);
      }
    }
  }
  let aim = null;
  if (target) {
    const from = eye(p);
    const to = partPos(target, g.lock.part);
    aim = { yaw: Math.atan2(to.x - from.x, to.z - from.z), pitch: Math.atan2(to.y - from.y, Math.hypot(to.x - from.x, to.z - from.z)) };
  }

  stepPlayer(p, input, dt, g.world, events, aim);
  if (down) {
    p.down -= dt;
    if (p.down <= 0) {
      const lookBack = p.yaw;
      Object.assign(p, createPlayer(), { yaw: lookBack });
      g.lock = createLock();
      events.push({ type: 'playerSpawn' });
    }
  }

  // 自機の射撃
  for (const kind of ['rifle', 'cannon'] as const) {
    const w = weapons[kind];
    g.wait[kind] = Math.max(input.fire ? -dt : 0, g.wait[kind] - dt);
    if (!input.fire || g.wait[kind] > 0) continue;
    g.wait[kind] += w.interval;
    const [mx, my, mz] = w.muzzle;
    const from = toWorld(p.pos, p.yaw, vec(mx, my + Math.sin(p.pitch) * mz, mz * Math.cos(p.pitch)));
    const to = target
      ? leadPoint(from, partPos(target, g.lock.part), target.vel, w.speed)
      : toWorld(eye(p), p.yaw, vec(0, Math.sin(p.pitch) * 150, Math.cos(p.pitch) * 150));
    g.shots.push({
      id: g.nextShot++, kind, pos: from, vel: velocityTo(from, to, w.speed, w.spread, g.rng),
      life: w.life, damage: w.damage, homing: 0, size: 1,
      aim: target ? { enemy: target.id, part: g.lock.part } : null,
    });
    events.push({ type: 'fire', weapon: kind });
  }

  // 敵
  const seen = { pos: p.pos, vel: p.vel, height: playerCfg.bodyHeight, active: p.down <= 0 };
  for (const e of g.enemies) {
    const { ram } = stepEnemy(e, seen, dt, g.world, g.rng, (s) => g.shots.push({ ...s, id: g.nextShot++ }), events);
    if (ram) hurt(p, enemyDef(e).ram.damage, vec(Math.sin(e.yaw), 0, Math.cos(e.yaw)), events);
  }

  separate(g.enemies);

  // 弾
  g.shots = g.shots.filter((s) => stepShot(g, s, dt, events));
  // events は途中で増えるので、数を先に決めずに回す
  for (const e of events) {
    if (e.type === 'enemyAlert') {
      const { group } = g.enemies[e.enemy];
      for (const k of g.enemies) if (k.group === group) alert(k, events);
    } else if (e.type === 'enemyDown' && p.down <= 0) {
      p.hp = Math.min(playerCfg.hp, p.hp + playerCfg.hp * enemyDef(g.enemies[e.enemy]).repair);
    }
  }
  return events;
}

/** 弾を1コマ進める。消えるときは false */
function stepShot(g: Game, s: Shot, dt: number, events: GameEvent[]): boolean {
  const p = g.player;
  const body = vec(p.pos.x, p.pos.y + playerCfg.bodyHeight, p.pos.z);
  s.life -= dt;
  if (s.homing > 0 && p.down <= 0) steer(s, body, dt);
  const a = s.pos;
  const b = vec(a.x + s.vel.x * dt, a.y + s.vel.y * dt, a.z + s.vel.z * dt);
  const speed = Math.hypot(s.vel.x, s.vel.y, s.vel.z);
  const dir = vec(s.vel.x / speed, s.vel.y / speed, s.vel.z / speed);
  const at = (t: number) => vec(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t));

  if (s.kind === 'rifle' || s.kind === 'cannon') {
    let hit: { e: Enemy; part: PartId; t: number } | null = null;
    for (const e of g.enemies) {
      if (e.mode === 'dead') continue;
      for (const part of PART_IDS) {
        if (!alive(e, part)) continue;
        // 狙った部位は当たりを広く、ほかは少し狭くして、狙いどおりに削れるようにする
        const aimed = s.aim?.enemy === e.id && s.aim.part === part;
        const r = partRadius(e, part) * (aimed ? weapons.aimedHitScale : 0.8);
        const t = sweepSphere(a, b, partPos(e, part), r);
        if (t !== null && (!hit || t < hit.t)) hit = { e, part, t };
      }
    }
    if (hit && !blocked(g.world, a, at(hit.t))) {
      events.push({ type: 'hit', enemy: hit.e.id, part: hit.part, kind: s.kind, pos: at(hit.t), dir });
      alert(hit.e, events);
      damagePart(hit.e, hit.part, s.damage, dir, events);
      return false;
    }
  } else if (p.down <= 0) {
    const t = sweepSphere(a, b, body, playerCfg.hitRadius + (s.size - 1) * 0.5);
    if (t !== null && !blocked(g.world, a, at(t))) {
      events.push({ type: 'spark', pos: at(t), kind: s.kind });
      hurt(p, s.damage, dir, events);
      return false;
    }
  }
  if (b.y <= 0 || blocked(g.world, a, b)) {
    const t = b.y <= 0 && a.y > 0 ? a.y / (a.y - b.y) : 0;
    events.push({ type: 'spark', pos: at(t), kind: s.kind });
    return false;
  }
  s.pos = b;
  if (s.life <= 0 && s.kind === 'missile') events.push({ type: 'spark', pos: b, kind: s.kind });
  return s.life > 0;
}

/** 誘導弾の向きを、曲がれる分だけ相手へ寄せる */
function steer(s: Shot, to: Vec3, dt: number) {
  const speed = Math.hypot(s.vel.x, s.vel.y, s.vel.z);
  const d = dist(s.pos, to) || 1;
  const v = vec(s.vel.x / speed, s.vel.y / speed, s.vel.z / speed);
  const w = vec((to.x - s.pos.x) / d, (to.y - s.pos.y) / d, (to.z - s.pos.z) / d);
  const angle = Math.acos(Math.min(1, Math.max(-1, v.x * w.x + v.y * w.y + v.z * w.z)));
  if (angle < 1e-4) return;
  const k = Math.min(1, (s.homing * dt) / angle);
  const n = vec(lerp(v.x, w.x, k), lerp(v.y, w.y, k), lerp(v.z, w.z, k));
  const l = speed / (Math.hypot(n.x, n.y, n.z) || 1);
  s.vel = vec(n.x * l, n.y * l, n.z * l);
}

function hurt(p: Player, damage: number, dir: Vec3, events: GameEvent[]) {
  if (p.down > 0) return;
  p.hp = Math.max(0, p.hp - damage);
  events.push({ type: 'playerHit', damage, dir });
  if (p.hp === 0) {
    p.down = playerCfg.downTime;
    events.push({ type: 'playerDown' });
  }
}
