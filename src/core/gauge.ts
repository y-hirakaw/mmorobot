import { alert, alive, enemyDef, PART_IDS, partPos, partRadius, type Enemy, type PartId } from './enemy';
import { deal } from './damage';
import type { GameEvent } from './events';
import type { Game } from './game';
import { clamp, distXZ, vec, type Vec3 } from './math';
import { blocked, collide } from './world';
import playerCfg from '../data/player.json';

/**
 * 検め手から取った装備の働き。「引き寄せ腕」は敵をつかんで引き寄せ、「通し枠」は四角い枠を床に沿って通す
 */
/** つかむ腕の数値。range は届く距離、time は引く秒数、stop は止める間合い、hold はつかんだ敵が動けない秒数 */
export interface Grasp { range: number; time: number; stop: number; hold: number }
/** 通す枠の数値。half は左右の半分の幅、h は高さ */
export interface Pass { speed: number; life: number; half: number; h: number }
interface Tow { enemy: number; part: PartId; left: number; stop: number; self: boolean; hold: number }
export interface Frame { x: number; z: number; yaw: number; left: number; w: Pass; damage: number; hit: number[] }
interface Kit { tows: Tow[]; frames: Frame[] }

const kits = new WeakMap<Game['world'], Kit>();
/** いま出ている腕と枠。土地を移ると消える */
export function kitOf(g: Pick<Game, 'world'>): Kit {
  let k = kits.get(g.world);
  if (!k) kits.set(g.world, (k = { tows: [], frames: [] }));
  return k;
}
const sizeOf = (e: Enemy) => enemyDef(e).radius * enemyDef(e).scale;
const eye = (g: Game): Vec3 => vec(g.player.pos.x, g.player.pos.y + playerCfg.eyeHeight, g.player.pos.z);

/** 狙った部位をつかむ。大きな敵は動かないので、自分が引かれる。つかめなければ false */
export function grasp(g: Game, w: Grasp, damage: number, target: Enemy | null, events: GameEvent[]): boolean {
  if (!target || distXZ(g.player.pos, target.pos) - sizeOf(target) > w.range) return false;
  const part = alive(target, g.lock.part) ? g.lock.part : 'core';
  const at = partPos(target, part);
  if (blocked(g.world, eye(g), at)) return false;
  const d = distXZ(g.player.pos, target.pos) || 1;
  const self = enemyDef(target).size === 'large';
  kitOf(g).tows = [{ enemy: target.id, part, left: w.time, stop: w.stop + sizeOf(target) * 0.6, self, hold: w.hold }];
  events.push({ type: 'gauge', how: 'grasp', enemy: target.id, part, pos: at });
  alert(target, events);
  deal(g, target, part, damage, 'gravity', vec((g.player.pos.x - target.pos.x) / d, 0, (g.player.pos.z - target.pos.z) / d), events, at);
  return true;
}

/** 狙った敵の向きへ、枠を1つ送り出す */
export function send(g: Game, w: Pass, damage: number, target: Enemy | null, events: GameEvent[]) {
  const { pos } = g.player;
  const yaw = target ? Math.atan2(target.pos.x - pos.x, target.pos.z - pos.z) : g.player.yaw;
  const f: Frame = { x: pos.x + Math.sin(yaw) * 4, z: pos.z + Math.cos(yaw) * 4, yaw, left: w.life, w, damage, hit: [] };
  kitOf(g).frames.push(f);
  events.push({ type: 'gauge', how: 'send', pos: vec(f.x, 0, f.z) });
}

export function stepGauge(g: Game, dt: number, events: GameEvent[]) {
  const kit = kitOf(g);
  const p = g.player;
  kit.tows = kit.tows.filter((k) => {
    const e = g.enemies[k.enemy];
    k.left -= dt;
    if (!e || e.mode === 'dead' || p.down > 0 || k.left <= 0) return false;
    const d = distXZ(e.pos, p.pos);
    const go = Math.max(0, d - k.stop);
    if (go < 0.5) {
      if (!k.self) e.stun = Math.max(e.stun, k.hold);
      return false;
    }
    const [x, z] = [(p.pos.x - e.pos.x) / d, (p.pos.z - e.pos.z) / d];
    const v = Math.min(90, go / Math.max(dt, k.left));
    if (k.self) Object.assign(p.vel, { x: -x * v, z: -z * v });
    else {
      e.stun = Math.max(e.stun, 0.15);
      e.pos.x += x * v * dt;
      e.pos.z += z * v * dt;
      collide(g.world, e.pos, e.vel, sizeOf(e));
    }
    return true;
  });
  kit.frames = kit.frames.filter((f) => {
    const [s, c] = [Math.sin(f.yaw), Math.cos(f.yaw)];
    const go = f.w.speed * dt;
    const to = vec(f.x + s * go, 5, f.z + c * go);
    // 枠の真ん中が壁に当たると、そこで畳む
    if ((f.left -= dt) <= 0 || blocked(g.world, vec(f.x, 5, f.z), to)) return false;
    for (const e of g.enemies) {
      if (e.mode === 'dead' || e.arrive > 0) continue;
      for (const part of PART_IDS) {
        // 部位ごとに、枠の面が通り過ぎた所で当たる
        const key = e.id * 8 + PART_IDS.indexOf(part);
        if (f.hit.includes(key) || !enemyDef(e).parts[part] || !alive(e, part)) continue;
        const at = partPos(e, part);
        const r = partRadius(e, part);
        const along = (at.x - f.x) * s + (at.z - f.z) * c;
        const side = (at.x - f.x) * c - (at.z - f.z) * s;
        if (along < 0 || along > go + 0.01 || Math.abs(side) > f.w.half + r || at.y - r > f.w.h) continue;
        f.hit.push(key);
        const pos = vec(at.x - c * clamp(side, -r, r) * 0.6, at.y, at.z + s * clamp(side, -r, r) * 0.6);
        events.push({ type: 'hit', enemy: e.id, part, heavy: false, damage: f.damage, pos, dir: vec(s, 0, c) });
        alert(e, events);
        deal(g, e, part, f.damage, 'slash', vec(s, 0, c), events, pos);
      }
    }
    f.x = to.x;
    f.z = to.z;
    return true;
  });
}
