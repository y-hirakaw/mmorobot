import { alert, alive, enemyDef, PART_IDS, partPos, partRadius, type Enemy, type PartId } from '../enemy';
import { deal } from '../damage';
import type { GameEvent } from '../events';
import type { Game } from '../game';
import type { Blow, Weapon } from '../inventory';
import { beside, startSwing } from '../melee';
import melee from '../../data/melee.json';
import weapons from '../../data/weapons.json';
import { crateAt } from '../crates';
import { clamp, dist, distXZ, toWorld, vec, type Vec3 } from '../math';
import { sweepSphere } from '../shots';
import { hitBlock, wallBetween, type Block } from '../world';

/**
 * 引き爪。腕から飛ばした爪が敵に刺さると、自分のほうが敵へ引き寄せられ、着いた所で裂く。
 * 敵を手前へ引く「引き寄せ腕」（core/gauge.ts）とは逆で、敵は動かない
 */
export interface Hook {
  /** 爪の届く距離と、飛ぶ速さ、巻き戻る速さの倍率、自分が引かれる速さ（m/秒） */
  range: number;
  speed: number;
  back: number;
  pull: number;
  /** 刺さった分の威力の倍率と、着いた所での裂き方、裂く前の構え（秒） */
  stab: number;
  rip: Blow;
  windup: number;
  /** 壁に引っかかっても、乗り越えようと粘る秒数と、昇る速さ */
  cling: number;
  climb: number;
  /** 引かれ続けられる秒数 */
  most: number;
}
/** 飛んでいる爪。fly は飛ぶ、pull は引かれている、rip は着く直前、back は戻る */
export interface Claw { how: 'fly' | 'pull' | 'rip' | 'back'; pos: Vec3; dir: Vec3; gone: number; enemy: number | null; part: PartId; left: number; stuck: number }

const claws = new WeakMap<Game['world'], Claw>();
/** いま出ている爪。土地を移ると消える */
export const clawOf = (g: Pick<Game, 'world'>) => claws.get(g.world) ?? null;
const sizeOf = (e: Enemy) => enemyDef(e).radius * enemyDef(e).scale;
const hand = (g: Game): Vec3 => toWorld(g.player.pos, g.player.yaw, vec(...(weapons.muzzle.armR as [number, number, number])));
/** 手から、こぶしひとつ分までを「着いた」とみなす距離 */
const HOME = 3;

/** 爪を飛ばすか、その場で裂くか。狙う敵が踏み込みの外に居れば飛ばす */
export function strikeOrThrow(g: Game, w: Weapon, target: Enemy | null, box: Block | null, forward: number, events: GameEvent[]): boolean {
  if (clawOf(g)) return false;
  const m = w.melee!;
  const p = g.player;
  const near = target ? distXZ(p.pos, target.pos) - sizeOf(target) <= m.reach + m.lunge : false;
  if ((near || !target) && startSwing(g, 'armR', box ? null : target, forward, events)) return true;
  if (near) return false;
  const pos = hand(g);
  const to = box ? crateAt(box) : target ? partPos(target, alive(target, g.lock.part) ? g.lock.part : 'core') : toWorld(pos, p.yaw, vec(0, Math.sin(p.pitch) * 99, Math.cos(p.pitch) * 99));
  const d = dist(pos, to) || 1;
  claws.set(g.world, { how: 'fly', pos, dir: vec((to.x - pos.x) / d, (to.y - pos.y) / d, (to.z - pos.z) / d), gone: 0, enemy: box ? null : (target?.id ?? null), part: g.lock.part, left: 0, stuck: 0 });
  events.push({ type: 'hook', how: 'throw', pos });
  return true;
}

export function stepHook(g: Game, dt: number, events: GameEvent[]) {
  const c = clawOf(g);
  const w = g.stats.armR;
  const h = w.hook;
  const p = g.player;
  if (!c) return;
  // 大破した、付け替えた
  if (!h || p.down > 0) return void claws.delete(g.world);
  // 巻き戻るまでは、次を出せない
  g.wait.armR = Math.max(g.wait.armR, w.interval);
  const give = () => {
    Object.assign(c, { how: 'back', enemy: null });
    events.push({ type: 'hook', how: 'back', pos: { ...c.pos } });
  };
  const e = c.enemy === null ? null : (g.enemies[c.enemy] ?? null);
  if (c.how === 'fly') {
    // 狙った敵が動いても外さない
    if (e && e.mode !== 'dead') {
      const to = partPos(e, alive(e, c.part) ? c.part : 'core');
      const d = dist(c.pos, to) || 1;
      c.dir = vec((to.x - c.pos.x) / d, (to.y - c.pos.y) / d, (to.z - c.pos.z) / d);
    }
    const go = Math.min(h.speed * dt, h.range - c.gone);
    const to = vec(c.pos.x + c.dir.x * go, c.pos.y + c.dir.y * go, c.pos.z + c.dir.z * go);
    let hit: { e: Enemy; part: PartId; t: number } | null = null;
    for (const k of g.enemies) {
      if (k.mode === 'dead' || k.arrive > 0) continue;
      for (const part of PART_IDS) {
        if (!alive(k, part)) continue;
        const aimed = k.id === c.enemy && part === c.part;
        const t = sweepSphere(c.pos, to, partPos(k, part), partRadius(k, part) * (aimed ? weapons.aimedHitScale : 0.8));
        if (t !== null && (!hit || t < hit.t)) hit = { e: k, part, t };
      }
    }
    const wall = wallBetween(g.world, c.pos, to);
    if (wall && (!hit || wall.t < hit.t)) {
      c.pos = vec(c.pos.x + (to.x - c.pos.x) * wall.t, c.pos.y + (to.y - c.pos.y) * wall.t, c.pos.z + (to.z - c.pos.z) * wall.t);
      events.push({ type: 'hook', how: 'clang', pos: { ...c.pos } });
      hitBlock(g.world, wall.block, w.damage * h.rip.rate, c.pos, events);
      return give();
    }
    c.gone += go;
    c.pos = to;
    if (hit) {
      Object.assign(c, { how: 'pull', enemy: hit.e.id, part: hit.part, left: h.most, stuck: 0 });
      c.pos = partPos(hit.e, hit.part);
      events.push({ type: 'hook', how: 'bite', pos: { ...c.pos }, enemy: hit.e.id, part: hit.part });
      events.push({ type: 'hit', enemy: hit.e.id, part: hit.part, heavy: false, damage: w.damage * h.stab, pos: { ...c.pos }, dir: { ...c.dir } });
      alert(hit.e, events);
      deal(g, hit.e, hit.part, w.damage * h.stab, 'slash', c.dir, events, c.pos);
    } else if (c.gone >= h.range - 0.01 || to.y <= 0) {
      events.push({ type: 'hook', how: 'short', pos: { ...to } });
      give();
    }
    return;
  }
  if (c.how === 'back') {
    const to = hand(g);
    const d = dist(c.pos, to);
    const go = h.speed * h.back * dt;
    if (d < go + HOME) {
      events.push({ type: 'hook', how: 'home', pos: to });
      return void claws.delete(g.world);
    }
    for (const k of ['x', 'y', 'z'] as const) c.pos[k] += ((to[k] - c.pos[k]) / d) * go;
    return;
  }

  // ここから、自分が引かれる。ダッシュすると爪を外せる
  const s = g.swing.armR;
  if (c.how === 'rip' && s.left <= 0) {
    if (e && e.mode !== 'dead' && p.pos.y > 1) p.vel.y = Math.max(p.vel.y, melee.leap.hang);
    return give();
  }
  if (!e || e.mode === 'dead' || p.dashTime > 0 || (c.left -= dt) <= 0) return give();
  const at = partPos(e, alive(e, c.part) ? c.part : 'core');
  c.pos = at;
  const gap = distXZ(p.pos, e.pos) - sizeOf(e) - w.melee!.reach * melee.stop;
  const go = Math.max(0, gap);
  const high = Math.max(0, at.y - weapons.muzzle.armR[1]);
  const rise = high - p.pos.y;
  const time = Math.max(go, Math.abs(rise)) / h.pull;
  if (c.how === 'pull' && time <= h.windup) {
    c.how = 'rip';
    Object.assign(s, { left: h.windup, step: 0, rest: 0, recover: 0, finish: false, leap: false, tired: false, rip: true });
    events.push({ type: 'swing', arm: 'armR', step: 0, move: h.rip.move, time: h.windup });
  }
  const v = Math.min(h.pull, go / Math.max(dt, c.how === 'rip' ? Math.max(dt, s.left) : dt));
  const dir = beside(p.pos, e.pos);
  // 前のコマで、引かれたぶん進めたか。進めないなら壁に掛かっているので、乗り越える
  const moved = Math.hypot(p.vel.x, p.vel.z);
  c.stuck = c.gone > 0 && c.how === 'pull' && moved < h.pull * 0.35 && c.left < h.most - 0.1 ? c.stuck + dt : 0;
  if (c.stuck > h.cling) return give();
  p.vel.x = dir.x * v;
  p.vel.z = dir.z * v;
  p.vel.y = c.stuck > 0 ? h.climb : clamp(rise / Math.max(dt, time), -h.pull, h.pull);
}
