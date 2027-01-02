import playerCfg from '../data/player.json';
import weapons from '../data/weapons.json';
import { alive, enemyDef, PART_IDS, partPos, type Enemy, type PartId } from './enemy';
import { distXZ, wrapAngle } from './math';
import { peek } from './plates';
import type { Player } from './player';
import { blocked, type World } from './world';

export interface Lock {
  enabled: boolean;
  enemy: number | null;
  part: PartId;
  wait: number;
  /** ロックできる距離。頭部で変わる */
  range: number;
  /** 自分で選んだ敵。近くで襲われても、勝手に移らない */
  chosen?: number | null;
  /** 自分の板に隠れた敵の、見えている部位へ移すための控え（core/plates.ts） */
  peek?: { enemy: number; part: PartId; picked: boolean; away: boolean; clear: number };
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

/** この敵を狙う。画面の外に居れば、後ろへ振り向くのと同じ速さで向き直る */
export function choose(lock: Lock, p: Player, e: Enemy, part: PartId | null = null): void {
  const fresh = lock.enemy !== e.id;
  Object.assign(lock, { enabled: true, enemy: e.id, chosen: e.id, wait: 0 });
  if (part && alive(e, part)) lock.part = part;
  else if (fresh) lock.part = defaultPart(e);
  const yaw = Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z);
  if (fresh && Math.abs(wrapAngle(yaw - p.yaw)) > weapons.lock.wide) p.about = { left: playerCfg.about.time * 1.4, yaw };
}

/**
 * 横の敵へ移るときの相手。いまの敵から右（+）か左（-）へぐるりと回って、いちばん近い向きの敵。真後ろも通る。
 * 襲ってきている敵がほかに居れば、その中から選ぶ
 */
export function enemyBeside(p: Player, from: Enemy | null, enemies: Enemy[], world: World, side: number, range: number): Enemy | null {
  const angle = (e: Enemy) => Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z);
  const base = from ? angle(from) : p.yaw;
  const all = enemies.filter((e) => e !== from && e.mode !== 'dead' && e.arrive <= 0 && !e.mem.gone && distXZ(p.pos, e.pos) <= range);
  const hot = all.filter((e) => e.mode === 'fight');
  const turn = (e: Enemy) => {
    const t = -wrapAngle(angle(e) - base) * Math.sign(side);
    return t > 0 ? t : t + Math.PI * 2;
  };
  return (hot.length ? hot : all.filter((e) => !hidden(p, e, world))).sort((a, b) => turn(a) - turn(b))[0] ?? null;
}

/** 部位を順に替えるときの、次の部位。頭、右腕、胴、左腕、脚の順に回る */
const ORDER: PartId[] = ['head', 'armR', 'core', 'armL', 'legs'];
export function nextPart(e: Enemy, from: PartId, step: number): PartId {
  const left = ORDER.filter((id) => id === from || (enemyDef(e).parts[id] && alive(e, id)));
  return left[(left.indexOf(from) + Math.sign(step) + left.length) % left.length];
}

/** 後ろへ振り向く。後ろに敵がいれば、いちばん狙いやすい敵をロックし直す */
export function turnAbout(lock: Lock, p: Player, enemies: Enemy[], world: World): void {
  const yaw = wrapAngle(p.yaw + Math.PI);
  p.about = { left: playerCfg.about.time * 1.4, yaw };
  if (!lock.enabled) return;
  const back = enemies.filter((e) => (e.pos.x - p.pos.x) * Math.sin(yaw) + (e.pos.z - p.pos.z) * Math.cos(yaw) > 0);
  const e = pickEnemy({ ...p, yaw }, back, world, lock.range);
  lock.enemy = lock.chosen = e?.id ?? null;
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
  if (e && e.id !== lock.chosen && e.mode !== 'fight' && enemies.some((k) => k.mode === 'fight' && distXZ(p.pos, k.pos) < weapons.lock.swarmRange)) {
    lock.enemy = null;
    e = null;
  }
  lock.wait = Math.max(0, lock.wait - dt);
  if (!e && lock.wait === 0) {
    e = pickEnemy(p, enemies, world, lock.range);
    if (e) {
      lock.enemy = e.id;
      lock.chosen = null;
      lock.part = defaultPart(e);
    }
  }
  if (e && !alive(e, lock.part)) lock.part = defaultPart(e);
  if (e) peek(lock, p.pos, e, world, dt);
  return e;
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
