import playerCfg from '../data/player.json';
import weapons from '../data/weapons.json';
import { alive, enemyDef, PART_IDS, partPos, type Enemy, type PartId } from './enemy';
import { distXZ, wrapAngle } from './math';
import type { Player } from './player';
import { blocked, type World } from './world';

export interface Lock {
  enabled: boolean;
  enemy: number | null;
  part: PartId;
  wait: number;
  /** ロックできる距離。頭部で変わる */
  range: number;
}

export const createLock = (range: number): Lock => ({ enabled: true, enemy: null, part: 'armR', wait: 0, range });

/** その敵で次に狙う部位。定義の順に、残っているものを選ぶ */
export function defaultPart(e: Enemy): PartId {
  return (enemyDef(e).aimOrder as PartId[]).find((p) => alive(e, p)) ?? 'core';
}

const hidden = (p: Player, e: Enemy, world: World) =>
  blocked(world, { x: p.pos.x, y: p.pos.y + playerCfg.eyeHeight, z: p.pos.z }, partPos(e, 'core'));

/** 正面に近く、距離も近い敵を選ぶ */
export function pickEnemy(p: Player, enemies: Enemy[], world: World, range: number): Enemy | null {
  const { coneCos } = weapons.lock;
  let best: Enemy | null = null;
  let score = Infinity;
  for (const e of enemies) {
    const d = distXZ(p.pos, e.pos);
    if (e.mode === 'dead' || e.arrive > 0 || d > range) continue;
    const cos = ((e.pos.x - p.pos.x) * Math.sin(p.yaw) + (e.pos.z - p.pos.z) * Math.cos(p.yaw)) / (d || 1);
    if (cos < coneCos && d > 25) continue;
    // 向かってきている敵を優先する
    const s = d * (1.6 - cos) * (e.mode === 'fight' ? 0.6 : 1) * (hidden(p, e, world) ? 2.5 : 1);
    if (s < score) {
      score = s;
      best = e;
    }
  }
  return best;
}

/** 後ろへ振り向く。後ろに敵がいれば、いちばん狙いやすい敵をロックし直す */
export function turnAbout(lock: Lock, p: Player, enemies: Enemy[], world: World): void {
  const yaw = wrapAngle(p.yaw + Math.PI);
  p.about = { left: playerCfg.about.time * 1.4, yaw };
  if (!lock.enabled) return;
  const back = enemies.filter((e) => (e.pos.x - p.pos.x) * Math.sin(yaw) + (e.pos.z - p.pos.z) * Math.cos(yaw) > 0);
  const e = pickEnemy({ ...p, yaw }, back, world, lock.range);
  lock.enemy = e?.id ?? null;
  if (e) lock.part = defaultPart(e);
  // 敵がいなくても、振り向き終わるまでは前の敵へ戻らない
  else lock.wait = playerCfg.about.wait;
}

export function updateLock(lock: Lock, p: Player, enemies: Enemy[], world: World, toggle: boolean, dt: number): Enemy | null {
  if (toggle) {
    lock.enabled = !lock.enabled;
    lock.enemy = null;
    lock.wait = 0;
  }
  if (!lock.enabled) return null;
  let e = enemies.find((k) => k.id === lock.enemy) ?? null;
  if (e && (e.mode === 'dead' || distXZ(p.pos, e.pos) > lock.range * weapons.lock.breakScale)) {
    // 倒した直後に視点が飛ばないよう、少し間を置く
    lock.enemy = null;
    const busy = enemies.some((k) => k.mode === 'fight' && distXZ(p.pos, k.pos) < weapons.lock.swarmRange);
    lock.wait = busy ? weapons.lock.swarmDelay : weapons.lock.retargetDelay;
    e = null;
  }
  // まだ気づいていない敵を見ている間に近くで襲われたら、襲ってきた側へ移る
  if (e && e.mode !== 'fight' && enemies.some((k) => k.mode === 'fight' && distXZ(p.pos, k.pos) < weapons.lock.swarmRange)) {
    lock.enemy = null;
    e = null;
  }
  lock.wait = Math.max(0, lock.wait - dt);
  if (!e && lock.wait === 0) {
    e = pickEnemy(p, enemies, world, lock.range);
    if (e) {
      lock.enemy = e.id;
      lock.part = defaultPart(e);
    }
  }
  if (e && !alive(e, lock.part)) lock.part = defaultPart(e);
  return e;
}

/** いまの敵から見て、画面の右（+）か左（-）でいちばん近い敵 */
export function enemyInDirection(p: Player, from: Enemy, enemies: Enemy[], dx: number, range: number): Enemy | null {
  const angle = (e: Enemy) => Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z);
  const base = angle(from);
  let best: Enemy | null = null;
  let score = 1.3;
  for (const e of enemies) {
    if (e === from || e.mode === 'dead' || e.arrive > 0 || distXZ(p.pos, e.pos) > range) continue;
    const right = -wrapAngle(angle(e) - base) * Math.sign(dx);
    if (right > 0 && right < score) {
      score = right;
      best = e;
    }
  }
  return best;
}

/** 自機から見て、いまの部位から (dx, dy) の方向にある部位。右と上が + */
export function partInDirection(p: Player, e: Enemy, from: PartId, dx: number, dy: number): PartId {
  const s = Math.sin(p.yaw);
  const c = Math.cos(p.yaw);
  const seen = (id: PartId) => {
    const w = partPos(e, id);
    return { x: -(w.x - p.pos.x) * c + (w.z - p.pos.z) * s, y: w.y };
  };
  const o = seen(from);
  const l = Math.hypot(dx, dy) || 1;
  let best = from;
  let score = Infinity;
  for (const id of PART_IDS) {
    if (id === from || !alive(e, id)) continue;
    const q = seen(id);
    const vx = q.x - o.x;
    const vy = q.y - o.y;
    const along = (vx * dx + vy * dy) / l;
    const across = Math.abs(vx * dy - vy * dx) / l;
    if (along < 0.25) continue;
    const k = along + across * 1.8;
    if (k < score) {
      score = k;
      best = id;
    }
  }
  return best;
}
