import cfg from '../data/arts.json';
import meleeCfg from '../data/melee.json';
import playerCfg from '../data/player.json';
import weightCfg from '../data/weight.json';
import { artDef, artLevel, type ArtId } from './arts';
import { deal, type Attr } from './damage';
import { alert, alive, enemyDef, PART_IDS, partPos, type Enemy, type PartId } from './enemy';
import type { GameEvent } from './events';
import type { Game } from './game';
import { beside, slash } from './melee';
import { clamp, damp, dist, distXZ, vec, type Vec3 } from './math';
import { spend } from './player';
import { figures, tuneOf } from './tune';

/** 術の途中経過。時間は残り秒数 */
export interface Casting {
  wait: Partial<Record<ArtId, number>>;
  ward: number;
  feather: number;
  drop: { rise: number; top: number; level: number } | null;
  rush: { enemy: number | null; part: PartId; level: number } | null;
  pulls: { pos: Vec3; left: number; level: number }[];
}
export const createCasting = (): Casting => ({ wait: {}, ward: 0, feather: 0, drop: null, rush: null, pulls: [] });

/** 大きい敵ほど、術のかかりが浅い */
export const grip = (e: Enemy) => Math.min(1, 1 / enemyDef(e).scale);
const UP = vec(0, 1, 0);
const locked = (g: Game) => g.enemies.find((e) => e.id === g.lock.enemy && e.mode !== 'dead') ?? null;
const within = (g: Game, c: Vec3, r: number) => g.enemies.filter((e) => e.mode !== 'dead' && e.arrive <= 0 && distXZ(e.pos, c) < r + enemyDef(e).radius * enemyDef(e).scale);

function strike(g: Game, e: Enemy, part: PartId, damage: number, events: GameEvent[], dir = UP, attr: Attr = 'gravity') {
  alert(e, events);
  deal(g, e, part, damage, attr, dir, events);
}

/** 部位を狂わせる。撃つ直前の腕なら暴発し、胴体なら少しの間動きが止まる */
function glitch(g: Game, e: Enemy, part: PartId, time: number, hit: (v: number) => number, events: GameEvent[]) {
  if (e.mode === 'dead' || !(alive(e, part) || part === 'legs')) return;
  const k = Math.max(cfg.glitch.least, grip(e));
  const misfire = (part === 'armR' && e.charge > 0) || (part === 'armL' && e.missilesLeft > 0);
  e.glitch[part] = Math.max(e.glitch[part], time * k);
  if (part === 'armR') e.charge = 0;
  if (part === 'armL') e.missilesLeft = 0;
  if (part === 'core') e.stun = Math.max(e.stun, cfg.glitch.stun * k);
  events.push({ type: 'glitch', enemy: e.id, part, pos: partPos(e, part), misfire });
  if (!misfire) return;
  strike(g, e, part, hit(cfg.glitch.misfire), events, UP, 'thunder');
  const blast = tuneOf(g.stats, 'bolt', 'blast');
  if (!blast) return;
  events.push({ type: 'blast', pos: partPos(e, part), radius: blast });
  for (const o of within(g, e.pos, blast)) if (o !== e) strike(g, o, 'core', hit(cfg.glitch.misfire), events, UP, 'thunder');
}
/** 飛び移った先で狂わせる部位。撃つ腕を優先する */
const weakSpot = (e: Enemy) => (['armR', 'armL', 'head', 'legs'] as PartId[]).find((p) => alive(e, p)) ?? 'core';

/** 使えない理由。使えるなら null */
export function whyNot(g: Game, id: ArtId): 'wait' | 'energy' | null {
  const p = g.player;
  if (p.down > 0 || (g.casting.wait[id] ?? 0) > 0) return 'wait';
  return p.overheated || p.energy < artDef(id).energy * 0.5 ? 'energy' : null;
}

/** 術を使う。エネルギーを使い切ると、自分の浮揚も止まる */
export function cast(g: Game, id: ArtId, events: GameEvent[]): boolean {
  const level = artLevel(g.inv.arts, id);
  if (!level || whyNot(g, id)) return false;
  const p = g.player;
  const c = g.casting;
  const target = locked(g);
  const s = Math.sin(p.yaw);
  const z = Math.cos(p.yaw);
  const at = target ? vec(target.pos.x, 0, target.pos.z) : vec(p.pos.x + s * cfg.reach, 0, p.pos.z + z * cfg.reach);
  const { hit, time, count, radius, cooldown } = figures(g.stats, id, level);
  const own = id === 'drop' || id === 'ward' || id === 'feather' || id === 'shards' || id === 'rush';
  c.wait[id] = cooldown;
  events.push({ type: 'cast', art: id, pos: own ? { ...p.pos } : at, radius });

  if (id === 'pull') {
    c.pulls.push({ pos: at, left: cfg.list.pull.time, level });
    for (const e of within(g, at, radius)) strike(g, e, 'core', hit(cfg.list.pull.damage), events);
  } else if (id === 'lift') {
    for (const e of within(g, at, radius)) {
      alert(e, events);
      e.float = time(cfg.list.lift.time, true) * grip(e);
      e.fall = hit(cfg.list.lift.damage);
      e.burst = cfg.list.lift.burst;
      e.extend = cfg.list.lift.extend * grip(e);
      if (e.air <= 0) e.stored = 0;
    }
  } else if (id === 'press') {
    for (const e of within(g, at, radius)) {
      const high = e.air > 0.5;
      e.stun = e.pin = Math.max(e.stun, time(cfg.list.press.time) * grip(e));
      if (high) {
        // 浮遊からの連携。叩きつける分は、着地したときに入る
        e.float = 0;
        e.airVel = -70;
        e.burst = cfg.list.press.burst;
        // 空中で倒れると叩きつけが見えないので、ダメージは着地にまとめる
        e.fall += hit(cfg.list.press.crash + cfg.list.press.damage);
        alert(e, events);
      } else {
        strike(g, e, 'core', hit(cfg.list.press.damage), events);
      }
    }
  } else if (id === 'drop') {
    c.drop = { rise: p.pos.y > 6 ? 0 : cfg.list.drop.rise, top: p.pos.y, level };
    if (c.drop.rise > 0) {
      p.vel.y = cfg.list.drop.jump;
      p.grounded = false;
    }
  } else if (id === 'rush') {
    const d = target ? distXZ(target.pos, p.pos) : cfg.reach;
    if (target && d > 1) p.dashDir = beside(p.pos, target.pos);
    else p.dashDir = { x: s, z };
    p.dashTime = Math.min(cfg.list.rush.reach, d + 5) / playerCfg.dash.speed;
    p.vel.y = target ? clamp((target.pos.y - p.pos.y) / p.dashTime, 0, 60) : 0;
    c.rush = { enemy: target?.id ?? null, part: target ? g.lock.part : 'core', level };
  } else if (id === 'shards') {
    const a = cfg.list.shards;
    for (let i = 0; i < count(a.count); i++) {
      const w = p.yaw + ((i + 0.5) / count(a.count)) * Math.PI * 2;
      const from = vec(p.pos.x + Math.sin(w) * 3.4, p.pos.y + 4 + (i % 3), p.pos.z + Math.cos(w) * 3.4);
      const v = target ? vec(Math.sin(w), 0.9, Math.cos(w)) : vec(s + Math.sin(w) * 0.15, 0.05, z + Math.cos(w) * 0.15);
      const l = Math.hypot(v.x, v.y, v.z) / a.speed;
      g.shots.push({
        id: g.nextShot++, kind: 'shard', arm: 'art', pos: from, vel: vec(v.x / l, v.y / l, v.z / l), life: 2.4, damage: hit(a.damage),
        homing: target ? a.homing : 0, blast: 0, size: 1, aim: target ? { enemy: target.id, part: g.lock.part } : null,
      });
    }
  } else if (id === 'bolt') {
    const a = cfg.list.bolt;
    const e = target ?? within(g, at, radius)[0];
    const part = target && alive(target, g.lock.part) ? g.lock.part : 'core';
    const to = e ? partPos(e, part) : at;
    events.push({ type: 'arc', how: 'sky', from: vec(to.x + 6, to.y + 70, to.z + 10), to });
    if (e) {
      glitch(g, e, part, time(a.time, true), hit, events);
      strike(g, e, part, hit(a.damage), events, UP, 'thunder');
    }
  } else if (id === 'chain') {
    const a = cfg.list.chain;
    const done = new Set<Enemy>();
    let from = vec(p.pos.x, p.pos.y + 6, p.pos.z);
    let e = target ?? within(g, at, radius)[0];
    for (let i = 0; e && i < count(a.count); i++) {
      const part = i === 0 && target && alive(e, g.lock.part) ? g.lock.part : weakSpot(e);
      const to = partPos(e, part);
      events.push({ type: 'arc', how: 'hop', from, to });
      done.add(e);
      glitch(g, e, part, time(a.time), hit, events);
      strike(g, e, part, hit(a.damage) * a.fade ** i, events, UP, 'thunder');
      from = to;
      e = within(g, to, radius).filter((k) => !done.has(k)).sort((x, y) => distXZ(x.pos, to) - distXZ(y.pos, to))[0];
    }
  } else if (id === 'bind') {
    const a = cfg.list.bind;
    for (const e of within(g, at, radius)) {
      glitch(g, e, 'legs', time(a.time, true), hit, events);
      strike(g, e, alive(e, 'legs') ? 'legs' : 'core', hit(a.damage), events, UP, 'thunder');
    }
  } else if (id === 'surge') {
    const a = cfg.list.surge;
    let any = false;
    for (const e of within(g, at, radius)) {
      // 先に数えてから流す。途中で部位がもげても、数は変えない
      const parts = PART_IDS.filter((k) => e.glitch[k] > 0);
      for (const part of parts) {
        const spot = alive(e, part) ? part : 'core';
        const to = partPos(e, spot);
        any = true;
        events.push({ type: 'arc', how: 'surge', from: vec(to.x, to.y + 9, to.z), to });
        strike(g, e, spot, hit(a.damage), events, UP, 'thunder');
        e.glitch[part] = 0;
      }
    }
    if (!any && target) strike(g, target, alive(target, g.lock.part) ? g.lock.part : 'core', hit(a.dry), events, UP, 'thunder');
  } else if (id === 'ward') {
    c.ward = time(cfg.list.ward.time);
  } else if (id === 'feather') {
    c.feather = time(cfg.list.feather.time);
  }
  spend(p, artDef(id).energy, events);
  return true;
}

/** 自機を動かす前に、効いている術を反映する */
export function beforeMove(g: Game, dt: number) {
  const p = g.player;
  const c = g.casting;
  for (const k of Object.keys(c.wait) as ArtId[]) c.wait[k] = Math.max(0, c.wait[k]! - dt);
  c.ward = Math.max(0, c.ward - dt);
  c.feather = Math.max(0, c.feather - dt);
  const light = c.feather > 0;
  const f = cfg.list.feather;
  p.lift = g.stats.lift * (light ? f.lift : 1);
  p.speed = g.stats.speed * (light ? f.speed : 1);
  p.thrift = light ? f.thrift : 1;
  p.dive = 0;
  if (p.down > 0) c.drop = c.rush = null;
  if (!c.drop) return;
  c.drop.top = Math.max(c.drop.top, p.pos.y);
  if ((c.drop.rise -= dt) > 0) return;
  p.dive = cfg.list.drop.dive;
  // 狙った敵の上へ寄せながら落ちる
  const t = locked(g);
  if (!t || distXZ(t.pos, p.pos) > cfg.range * 0.8) return;
  const left = Math.max(0.05, (p.pos.y - t.pos.y) / p.dive);
  const v = Math.hypot(t.pos.x - p.pos.x, t.pos.z - p.pos.z) / left;
  const k = Math.min(1, 95 / Math.max(1, v)) / left;
  p.vel.x = (t.pos.x - p.pos.x) * k;
  p.vel.z = (t.pos.z - p.pos.z) * k;
}

/** 自機が動いたあとに、着地や斬り抜け、引き寄せを進める */
export function afterMove(g: Game, dt: number, events: GameEvent[]) {
  const p = g.player;
  const c = g.casting;
  if (c.drop && c.drop.rise <= 0 && p.grounded) {
    const a = cfg.list.drop;
    const { level, top } = c.drop;
    const { radius: r, hit } = figures(g.stats, 'drop', level);
    const high = clamp(0.7 + (top - p.pos.y) / a.heightBonus, 0.7, 2.2);
    const damage = hit(a.damage) * high * (p.mass / weightCfg.usual);
    c.drop = null;
    events.push({ type: 'quake', pos: { ...p.pos }, radius: r, power: high });
    for (const e of within(g, p.pos, r)) {
      e.stun = Math.max(e.stun, a.stun * grip(e));
      strike(g, e, 'core', damage * (1 - 0.5 * clamp(distXZ(e.pos, p.pos) / r, 0, 1)), events);
    }
  }
  if (c.rush) {
    const { radius: r, hit } = figures(g.stats, 'rush', c.rush.level);
    const near = g.enemies.filter((e) => e.mode !== 'dead' && (c.rush!.enemy === null || e.id === c.rush!.enemy) && distXZ(e.pos, p.pos) < r + enemyDef(e).radius * enemyDef(e).scale);
    const e = near[0];
    if (e) {
      const part = alive(e, c.rush.part) ? c.rush.part : 'core';
      const pos = partPos(e, part);
      const dir = vec(p.dashDir.x, 0, p.dashDir.z);
      events.push({ type: 'slash', by: 'rush', enemy: e.id, pos, dir });
      slash(g, e, part, hit(cfg.list.rush.damage), dir, cfg.list.rush.tilt, events);
      if (!alive(e, 'core')) {
        // 倒したら追い越さず、手前で踏みとどまる。崩れるところが見える
        p.dashTime = 0;
        p.vel.x *= meleeCfg.slayBrake;
        p.vel.z *= meleeCfg.slayBrake;
      }
      c.rush = null;
    } else if (p.dashTime <= 0) {
      c.rush = null;
    }
  }
  for (const f of c.pulls) {
    f.left -= dt;
    for (const e of within(g, f.pos, figures(g.stats, 'pull', f.level).radius)) {
      const d = distXZ(e.pos, f.pos);
      e.stun = Math.max(e.stun, 0.12);
      if (d < 0.5) continue;
      const step = Math.min(d, cfg.list.pull.force * grip(e) * dt) / d;
      e.pos.x += (f.pos.x - e.pos.x) * step;
      e.pos.z += (f.pos.z - e.pos.z) * step;
    }
  }
  c.pulls = c.pulls.filter((f) => f.left > 0);
  if (c.ward > 0) turnShots(g, events);
}

/** 近くへ来た弾をつかみ、いちばん近い敵へ投げ返す */
function turnShots(g: Game, events: GameEvent[]) {
  const p = g.player;
  const body = vec(p.pos.x, p.pos.y + playerCfg.bodyHeight, p.pos.z);
  const r = figures(g.stats, 'ward', artLevel(g.inv.arts, 'ward') || 1).radius;
  for (const s of g.shots) {
    if (s.arm || dist(s.pos, body) > r) continue;
    const foe = g.enemies.filter((e) => e.mode !== 'dead').sort((a, b) => distXZ(a.pos, s.pos) - distXZ(b.pos, s.pos))[0];
    const speed = Math.hypot(s.vel.x, s.vel.y, s.vel.z) * 1.3;
    const to = foe ? partPos(foe, 'core') : vec(s.pos.x - s.vel.x, s.pos.y + 20, s.pos.z - s.vel.z);
    const d = dist(to, s.pos) || 1;
    s.vel = vec(((to.x - s.pos.x) / d) * speed, ((to.y - s.pos.y) / d) * speed, ((to.z - s.pos.z) / d) * speed);
    s.arm = 'art';
    s.aim = foe ? { enemy: foe.id, part: 'core' } : null;
    s.life = 2.5;
    events.push({ type: 'reflect', pos: { ...s.pos } });
  }
}

/** 浮いていた敵が落ちた。溜めた分は、本人と周りの敵へまとめて入る */
export function landed(g: Game, k: Extract<GameEvent, { type: 'enemyLand' }>, events: GameEvent[]) {
  const e = g.enemies[k.enemy];
  if (k.burst >= 1) burst(g, e, k.pos, k.burst, events);
  strike(g, e, 'core', k.fall + k.burst, events);
}

/** 溜めた分を周りの敵へ広げる */
export function burst(g: Game, from: Enemy, pos: Vec3, amount: number, events: GameEvent[]) {
  const { splash, splashRadius: r } = cfg.list.lift;
  events.push({ type: 'burst', enemy: from.id, pos, amount });
  for (const o of within(g, pos, r)) {
    if (o === from) continue;
    // 弾けた分は溜めに数えない。群れをまとめて落としたときに、際限なく膨らむのを防ぐ
    const { stored } = o;
    strike(g, o, 'core', amount * splash * (1 - 0.5 * clamp(distXZ(o.pos, pos) / r, 0, 1)), events);
    o.stored = stored;
  }
}

/** 浮いたり押さえ込まれたりしている敵を進める。動けない間は true */
export function holdEnemy(e: Enemy, floor: number, dt: number, events: GameEvent[]): boolean {
  if (e.float <= 0 && e.air <= 0 && e.stun <= 0) return false;
  e.stun = Math.max(0, e.stun - dt);
  e.pin = Math.max(0, e.pin - dt);
  e.charge = e.missilesLeft = 0;
  const f = 1 - damp(6, dt);
  e.vel.x *= f;
  e.vel.z *= f;
  if (e.float > 0) {
    e.float -= dt;
    e.airVel = 0;
    const { height, climb, climbAt } = cfg.list.lift;
    e.air += ((height + climb * Math.min(1, e.stored / climbAt)) * grip(e) - e.air) * damp(7, dt);
  } else if (e.air > 0) {
    e.airVel -= 60 * dt;
    e.air += e.airVel * dt;
    if (e.air <= 0) {
      e.air = 0;
      const fall = { fall: e.fall, burst: e.stored * e.burst };
      e.fall = e.stored = e.burst = 0;
      e.stun = Math.max(e.stun, 0.5);
      events.push({ type: 'enemyLand', enemy: e.id, hard: e.airVel < -55, pos: vec(e.pos.x, floor, e.pos.z), ...fall });
    }
  }
  e.pos.y = floor + e.air;
  return true;
}
