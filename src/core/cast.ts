import cfg from '../data/arts.json';
import meleeCfg from '../data/melee.json';
import playerCfg from '../data/player.json';
import weightCfg from '../data/weight.json';
import { artLevel, needsBlade, type ArtId } from './arts';
import { deal, type Attr } from './damage';
import { alert, alive, enemyDef, PART_IDS, partPos, weakOf, type Enemy, type PartId } from './enemy';
import type { GameEvent } from './events';
import type { Game } from './game';
import { meanBlow } from './inventory';
import { beside, slash } from './melee';
import { clamp, damp, dist, distXZ, vec, type Vec3 } from './math';
import type { Input } from './input';
import { heading, spend } from './player';
import { isKanade, perform, played, short } from './kanade';
import { heavier, isStarArt, starless, wield } from './mikaboshi';
import { figures, tuneOf } from './tune';
import { artTally, stamp, useOf } from './use';

/** 術の途中経過。時間は残り秒数 */
export interface Casting {
  wait: Partial<Record<ArtId, number>>;
  ward: number;
  feather: number;
  drop: { rise: number; top: number; level: number } | null;
  rush: { enemy: number | null; part: PartId; level: number; art: 'rush' | 'chainRush' | 'blaze' | 'onrush'; use?: number } | null;
  pulls: { pos: Vec3; left: number; level: number }[];
  pillars: { pos: Vec3; left: number; tick: number; level: number; use?: number }[];
  /** 轟雷。残りの回数と、次に落ちるまでの秒 */
  storm: { left: number; tick: number; level: number; use?: number } | null;
  /** 迅雷。周りが遅く見えている残り秒数（遊ぶ人の時計で） */
  blink: { left: number } | null;
  /** 氷の壁。yaw は壁の正面 */
  wall: { pos: Vec3; yaw: number; left: number; half: number } | null;
  enchant: { attr: 'fire' | 'ice'; left: number; level: number } | null;
  /** 早業で速くなっている残り秒数と、速さの倍率 */
  volley: { left: number; rate: number } | null;
  /** 踏みしめている残り秒数と、減らす割合 */
  brace: { left: number; stop: number } | null;
  dome: { pos: Vec3; left: number; radius: number } | null;
  /** 受けた攻撃を溜めた量 */
  store: number;
}
export const createCasting = (): Casting => ({ wait: {}, ward: 0, feather: 0, drop: null, rush: null, pulls: [], pillars: [], storm: null, blink: null, wall: null, enchant: null, volley: null, brace: null, dome: null, store: 0 });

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
/**
 * 部位を熱する、冷やす。反対の温度が残っていると、装甲が割れて大きなダメージになる。
 * 割れた直後は温度が落ち着いていて、しばらく熱くも冷たくもならない
 */
function temper(g: Game, e: Enemy, part: PartId, attr: 'fire' | 'ice', time: number, events: GameEvent[]) {
  if (e.mode === 'dead' || !alive(e, part) || e.rest[part] > 0) return;
  // 大きな敵ほど、冷えがすぐ抜ける。ずっと鈍らせたままにはできない
  if (attr === 'ice') time *= grip(e);
  const [now, back] = attr === 'fire' ? [e.heat, e.chill] : [e.chill, e.heat];
  if (back[part] <= 0) {
    now[part] = Math.max(now[part], time);
    return;
  }
  now[part] = back[part] = 0;
  e.rest[part] = cfg.temper.rest;
  events.push({ type: 'shock', enemy: e.id, part, pos: partPos(e, part) });
  strike(g, e, part, (cfg.temper.damage * g.stats.magic * (1 + tuneOf(g.stats, 'shock', 'damage'))) / 100, events, UP, attr);
}

/** 炎や氷をまとった武器の当たり。連射の速さに合わせて割り振るので、どの武器でも1秒あたりの上乗せは同じ */
export function enchantHit(g: Game, e: Enemy, part: PartId, arm: 'armR' | 'armL', weight: number, events: GameEvent[]) {
  const c = g.casting.enchant;
  if (!c) return;
  const id = c.attr === 'fire' ? 'fireEnchant' : 'iceEnchant';
  const w = g.stats[arm];
  strike(g, e, part, (figures(g.stats, id, c.level).hit(cfg.list[id].damage) * w.interval * weight) / meanBlow(w), events, UP, c.attr);
  temper(g, e, part, c.attr, cfg.list[id].heat, events);
}

/** 飛び移った先で狂わせる部位。撃つ腕を優先する */
const weakSpot = (e: Enemy) => (['armR', 'armL', 'head', 'legs'] as PartId[]).find((p) => alive(e, p)) ?? 'core';

/** 轟雷の1回分。いま居る所の周りへ落とす。最後の1回は重く、撃つ腕を狂わせる */
function thunderstorm(g: Game, c: NonNullable<Casting['storm']>, events: GameEvent[]) {
  const a = cfg.list.storm;
  const { radius, hit, time } = figures(g.stats, 'storm', c.level);
  const last = --c.left <= 0;
  const first = events.length;
  c.tick += a.tick;
  events.push({ type: 'storm', pos: { ...g.player.pos }, radius, last });
  for (const e of within(g, g.player.pos, radius)) {
    const part = weakSpot(e);
    events.push({ type: 'arc', how: 'storm', from: vec(e.pos.x, e.pos.y + 46, e.pos.z), to: partPos(e, 'core') });
    if (last) glitch(g, e, part, time(a.time, true), hit, events);
    strike(g, e, 'core', hit(a.damage) * (last ? a.last : 1), events, UP, 'thunder');
  }
  stamp(events, first, c.use);
}

/** いまの時間の進み方。迅雷で身構えている間だけ遅い */
export const paceOf = (g: Game) => (g.casting.blink ? cfg.list.blink.slow : 1);
/** 迅雷で抜ける先 */
export const blinkTo = (g: Game, input: Input): Vec3 => {
  const d = heading(g.player, input);
  return vec(g.player.pos.x + d.x * cfg.list.blink.reach, g.player.pos.y, g.player.pos.z + d.z * cfg.list.blink.reach);
};
/** 遅く見える間が終わったら、そのとき倒している方向へ抜ける */
export function stepBlink(g: Game, input: Input, dt: number, events: GameEvent[]) {
  const c = g.casting;
  if (!c.blink) return;
  const p = g.player;
  if (p.down > 0) c.blink = null;
  else if ((c.blink.left -= dt / cfg.list.blink.slow) <= 0) {
    const { reach, speed } = cfg.list.blink;
    c.blink = c.rush = null;
    events.push({ type: 'blink', from: { ...p.pos }, to: blinkTo(g, input) });
    p.dashDir = heading(p, input);
    p.dashFast = speed;
    p.dashTime = reach / speed;
  }
}

/** 使えない理由。使えるなら null */
export function whyNot(g: Game, id: ArtId): 'wait' | 'energy' | 'blade' | 'tempo' | 'star' | null {
  const p = g.player;
  if (p.down > 0 || (g.casting.wait[id] ?? 0) > 0) return 'wait';
  if (needsBlade(id) && !g.stats.fire.melee) return 'blade';
  if (short(g, id)) return 'tempo';
  if (starless(g, id)) return 'star';
  return p.overheated || p.energy < figures(g.stats, id, Math.max(1, artLevel(g.inv.arts, id))).energy * 0.5 ? 'energy' : null;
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
  const { hit, rate, time, count, radius, cooldown, energy } = figures(g.stats, id, level);
  p.dashFast = 0;
  const use = useOf(g, artTally(id));
  const first = events.length;
  const ahead = (d: number) => vec(p.pos.x + s * d, p.pos.y, p.pos.z + z * d);
  const own = isKanade(id) || isStarArt(id) || ['storm', 'blink', 'volley', 'brace', 'release', 'onrush', 'fissure', 'dome'].includes(id) || id === 'blaze' || id === 'cross' || id === 'wall' || id === 'fireEnchant' || id === 'iceEnchant' || id === 'drop' || id === 'ward' || id === 'feather' || id === 'shards' || id === 'rush';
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
  } else if (id === 'rush' || id === 'chainRush') {
    const d = target ? distXZ(target.pos, p.pos) : cfg.reach;
    if (target && d > 1) p.dashDir = beside(p.pos, target.pos);
    else p.dashDir = { x: s, z };
    p.dashTime = Math.min(cfg.list[id].reach, d + 5) / playerCfg.dash.speed;
    p.vel.y = target ? clamp((target.pos.y - p.pos.y) / p.dashTime, 0, 60) : 0;
    c.rush = { enemy: target?.id ?? null, part: target ? g.lock.part : 'core', level, art: id, use };
  } else if (id === 'shards') {
    const a = cfg.list.shards;
    for (let i = 0; i < count(a.count); i++) {
      const w = p.yaw + ((i + 0.5) / count(a.count)) * Math.PI * 2;
      const from = vec(p.pos.x + Math.sin(w) * 3.4, p.pos.y + 4 + (i % 3), p.pos.z + Math.cos(w) * 3.4);
      const v = target ? vec(Math.sin(w), 0.9, Math.cos(w)) : vec(s + Math.sin(w) * 0.15, 0.05, z + Math.cos(w) * 0.15);
      const l = Math.hypot(v.x, v.y, v.z) / a.speed;
      g.shots.push({
        id: g.nextShot++, kind: 'shard', arm: 'art', pos: from, vel: vec(v.x / l, v.y / l, v.z / l), life: 2.4, damage: hit(a.damage),
        homing: target ? a.homing : 0, blast: 0, size: 1, use, aim: target ? { enemy: target.id, part: g.lock.part } : null,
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
  } else if (id === 'flare' || id === 'freeze') {
    const attr = id === 'flare' ? 'fire' : 'ice';
    events.push({ type: 'temper', attr, how: 'burst', pos: at, radius });
    for (const e of within(g, at, radius)) {
      const main = e === target;
      const part = main && alive(e, g.lock.part) ? g.lock.part : 'core';
      // 冷やすときは、割れやすいよう全身の温度を下げる
      const parts = id === 'freeze' ? PART_IDS.filter((k) => k !== part && alive(e, k)) : [];
      temper(g, e, part, attr, time(cfg.list[id].time, true), events);
      for (const k of parts) temper(g, e, k, attr, time(cfg.list[id].time, true), events);
      if (id === 'freeze') e.stun = Math.max(e.stun, time(cfg.list.freeze.stun, true) * grip(e));
      strike(g, e, part, hit(cfg.list[id].damage) * (main || id === 'freeze' ? 1 : cfg.list.flare.side), events, UP, attr);
    }
  } else if (id === 'pillar') {
    c.pillars.push({ pos: at, left: time(cfg.list.pillar.time, true), tick: 0, level, use });
  } else if (id === 'storm') {
    c.storm = { left: count(cfg.list.storm.count), tick: 0.12, level, use };
  } else if (id === 'wall') {
    c.wall = { pos: ahead(cfg.list.wall.ahead), yaw: p.yaw, left: time(cfg.list.wall.time, true), half: radius };
    events.push({ type: 'temper', attr: 'ice', how: 'sweep', pos: c.wall.pos, radius: radius * 0.6 });
  } else if (id === 'blaze') {
    const d = target ? distXZ(target.pos, p.pos) : cfg.reach * 0.6;
    p.dashDir = target && d > 1 ? beside(p.pos, target.pos) : { x: s, z };
    p.dashTime = Math.max(0.06, Math.min(cfg.list.blaze.reach, d - 4) / playerCfg.dash.speed);
    p.vel.y = target ? clamp((target.pos.y - p.pos.y) / p.dashTime, 0, 60) : 0;
    c.rush = { enemy: target?.id ?? null, part: target ? g.lock.part : 'core', level, art: 'blaze' };
  } else if (id === 'cross') {
    const a = cfg.list.cross;
    const dir = vec(s, 0, z);
    for (const attr of ['fire', 'ice'] as const) events.push({ type: 'temper', attr, how: 'sweep', pos: { ...p.pos }, radius });
    for (const e of within(g, p.pos, radius)) {
      if (Math.abs(e.pos.y - p.pos.y) > radius) continue;
      const part = e === target && alive(e, g.lock.part) ? g.lock.part : 'core';
      events.push({ type: 'slash', by: 'cross', enemy: e.id, pos: partPos(e, part), dir });
      for (const attr of ['fire', 'ice'] as const) {
        const to = alive(e, part) ? part : 'core';
        temper(g, e, to, attr, time(a.time), events);
        slash(g, e, to, hit(a.damage, a.might, true), dir, attr === 'fire' ? 0.4 : -0.4, events, attr);
      }
    }
  } else if (id === 'fireEnchant' || id === 'iceEnchant') {
    c.enchant = { attr: id === 'fireEnchant' ? 'fire' : 'ice', left: time(cfg.list[id].time, true), level };
  } else if (id === 'volley') {
    c.volley = { left: time(cfg.list.volley.time, true), rate: 1 + rate(cfg.list.volley.speed) / 100 };
  } else if (id === 'scan') {
    const e = target ?? within(g, at, 14)[0];
    if (e) {
      alert(e, events);
      e.mark = time(cfg.list.scan.time, true);
      e.markBy = rate(cfg.list.scan.soft) / 100;
      for (const a of weakOf(e.type)) knowWeak(g, e, a, events);
      events.push({ type: 'hex', how: 'scan', enemy: e.id, pos: partPos(e, 'core') });
    }
  } else if (id === 'strip' || id === 'snare') {
    for (const e of within(g, at, radius)) {
      alert(e, events);
      if (id === 'strip') {
        e.bare = time(cfg.list.strip.time, true);
        e.bareBy = rate(cfg.list.strip.soft) / 100;
      } else e.dull = time(cfg.list.snare.time, true) * Math.max(0.5, grip(e));
      events.push({ type: 'hex', how: id, enemy: e.id, pos: partPos(e, 'core') });
    }
  } else if (id === 'brace') {
    c.brace = { left: time(cfg.list.brace.time, true), stop: Math.min(cfg.brace.most, rate(cfg.list.brace.stop) / 100) };
  } else if (id === 'release') {
    const a = cfg.list.release;
    const power = Math.min(1, c.store / storeMax(g));
    events.push({ type: 'release', pos: { ...p.pos }, radius, power });
    for (const e of within(g, p.pos, radius)) {
      e.stun = Math.max(e.stun, a.stun * grip(e) * (0.5 + power));
      strike(g, e, e === target && alive(e, g.lock.part) ? g.lock.part : 'core', hit(a.damage, a.might) + (c.store * rate(a.back)) / 100, events, UP, 'blast');
    }
    c.store = 0;
  } else if (id === 'onrush') {
    const d = target ? distXZ(target.pos, p.pos) : cfg.reach;
    p.dashDir = target && d > 1 ? beside(p.pos, target.pos) : { x: s, z };
    p.dashTime = Math.max(0.1, Math.min(cfg.list.onrush.reach, d - 3) / playerCfg.dash.speed);
    c.rush = { enemy: target?.id ?? null, part: 'core', level, art: 'onrush' };
  } else if (id === 'fissure') {
    const a = cfg.list.fissure;
    const l = target ? Math.hypot(target.pos.x - p.pos.x, target.pos.z - p.pos.z) || 1 : 1;
    const dir = target ? { x: (target.pos.x - p.pos.x) / l, z: (target.pos.z - p.pos.z) / l } : { x: s, z };
    const from = vec(p.pos.x, 0, p.pos.z);
    events.push({ type: 'fissure', from, to: vec(from.x + dir.x * a.length, 0, from.z + dir.z * a.length) });
    for (const e of g.enemies) {
      if (e.mode === 'dead' || e.arrive > 0) continue;
      const [ex, ez] = [e.pos.x - from.x, e.pos.z - from.z];
      const along = ex * dir.x + ez * dir.z;
      if (along < 0 || along > a.length || Math.abs(ex * dir.z - ez * dir.x) > radius + enemyDef(e).radius * enemyDef(e).scale) continue;
      // 飛んでいる敵には届かない
      if (e.alt > 3) continue;
      e.stun = Math.max(e.stun, a.stun * grip(e));
      strike(g, e, alive(e, 'legs') ? 'legs' : 'core', hit(a.damage, a.might), events, UP, 'blast');
    }
  } else if (id === 'dome') {
    c.dome = { pos: { ...p.pos }, left: time(cfg.list.dome.time, true), radius };
  } else if (id === 'blink') {
    c.blink = { left: cfg.list.blink.hold };
  } else if (id === 'ward') {
    c.ward = time(cfg.list.ward.time);
  } else if (id === 'feather') {
    c.feather = time(cfg.list.feather.time);
  }
  if (isKanade(id)) perform(g, id, level, target, events, use);
  if (isStarArt(id)) wield(g, id, level, target, events, use);
  stamp(events, first, use);
  spend(p, energy, events);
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
  if (c.enchant && ((c.enchant.left -= dt) <= 0 || p.down > 0)) c.enchant = null;
  if (c.wall && (c.wall.left -= dt) <= 0) c.wall = null;
  if (c.volley && ((c.volley.left -= dt) <= 0 || p.down > 0)) c.volley = null;
  if (c.brace && ((c.brace.left -= dt) <= 0 || p.down > 0)) c.brace = null;
  if (c.dome && (c.dome.left -= dt) <= 0) c.dome = null;
  if (p.down > 0) c.store = 0;
  if (c.brace) p.speed *= cfg.brace.slow;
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
    const damage = hit(a.damage) * high * (p.mass / weightCfg.usual) * heavier(g);
    c.drop = null;
    events.push({ type: 'quake', pos: { ...p.pos }, radius: r, power: high });
    for (const e of within(g, p.pos, r)) {
      e.stun = Math.max(e.stun, a.stun * grip(e));
      strike(g, e, 'core', damage * (1 - 0.5 * clamp(distXZ(e.pos, p.pos) / r, 0, 1)), events);
    }
  }
  if (c.rush) {
    const { art, level } = c.rush;
    const { radius: r, hit, time } = figures(g.stats, art, level);
    const e = g.enemies.find((k) => k.mode !== 'dead' && (c.rush!.enemy === null || k.id === c.rush!.enemy) && distXZ(k.pos, p.pos) < r + enemyDef(k).radius * enemyDef(k).scale);
    if (e) {
      const part = alive(e, c.rush.part) ? c.rush.part : 'core';
      const dir = vec(p.dashDir.x, 0, p.dashDir.z);
      if (art === 'rush' || art === 'chainRush') {
        const from = events.length;
        events.push({ type: 'slash', by: art, enemy: e.id, pos: partPos(e, part), dir });
        slash(g, e, part, hit(cfg.list[art].damage, cfg.list[art].might), dir, cfg.list[art].tilt, events);
        stamp(events, from, c.rush.use);
        played(g, art, events, from);
      } else if (art === 'onrush') {
        const a = cfg.list.onrush;
        events.push({ type: 'quake', pos: { ...e.pos }, radius: r, power: 1 });
        for (const k of within(g, p.pos, r)) {
          k.stun = Math.max(k.stun, a.stun * grip(k));
          k.vel.x += dir.x * 34 * grip(k);
          k.vel.z += dir.z * 34 * grip(k);
          strike(g, k, 'core', hit(a.damage, a.might), events, dir, 'blast');
        }
      } else {
        const a = cfg.list.blaze;
        events.push({ type: 'temper', attr: 'fire', how: 'sweep', pos: { ...e.pos }, radius: r });
        for (const k of within(g, p.pos, r)) {
          const to = k === e ? part : 'core';
          events.push({ type: 'slash', by: 'blaze', enemy: k.id, pos: partPos(k, to), dir });
          temper(g, k, to, 'fire', time(a.time, true), events);
          slash(g, k, alive(k, to) ? to : 'core', hit(a.damage, a.might, true), dir, a.tilt, events, 'fire');
        }
      }
      if (!alive(e, 'core') || (art !== 'rush' && art !== 'chainRush')) {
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
  for (const f of c.pillars) {
    f.left -= dt;
    if ((f.tick -= dt) > 0) continue;
    const a = cfg.list.pillar;
    const { radius: r, hit } = figures(g.stats, 'pillar', f.level);
    f.tick += a.tick;
    const first = events.length;
    events.push({ type: 'temper', attr: 'fire', how: 'tick', pos: f.pos, radius: r });
    for (const e of within(g, f.pos, r)) {
      temper(g, e, 'core', 'fire', a.tick * 3, events);
      strike(g, e, 'core', hit(a.damage), events, UP, 'fire');
    }
    stamp(events, first, f.use);
  }
  c.pillars = c.pillars.filter((f) => f.left > 0);
  if (c.storm && (c.storm.tick -= dt) <= 0) thunderstorm(g, c.storm, events);
  if (c.storm && c.storm.left <= 0) c.storm = null;
  if (c.wall) standWall(g, c.wall, events);
  if (c.dome) holdDome(g, c.dome, events);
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

/** 敵の弱点を1つ覚える。もう知っていれば何もしない */
export function knowWeak(g: Game, e: Enemy, attr: Attr, events: GameEvent[]) {
  const list = (g.inv.known[e.type] ??= []);
  if (list.includes(attr)) return;
  list.push(attr);
  events.push({ type: 'weakFound', enemy: e.id, attr });
}

/** 溜められる力の上限 */
export const storeMax = (g: Game) => g.player.maxHp * cfg.store.most;

/** 受けた攻撃を、踏みしめや光の壁で減らし、攻防一体の乗り手なら力として溜める。stopped は盾で止めた分。残りを返す */
export function absorb(g: Game, damage: number, stopped: number, dir: Vec3, events: GameEvent[]): number {
  const c = g.casting;
  let left = damage * (1 - g.stats.ease);
  const p = g.player;
  const front = -(dir.x * Math.sin(p.yaw) + dir.z * Math.cos(p.yaw)) > 0;
  const stop = c.brace ? c.brace.stop : c.rush?.art === 'onrush' && front ? cfg.list.onrush.shield : 0;
  if (stop) {
    events.push({ type: 'guard', damage: left * stop, beam: true, dir });
    stopped += left * stop;
    left *= 1 - stop;
  }
  if (g.inv.type === 'bulwark') c.store = Math.min(storeMax(g), c.store + (stopped + left * cfg.store.taken) * (1 + g.stats.keep));
  return left;
}

/** 結界。外から来た弾を縁で止め、中の敵を鈍らせる */
function holdDome(g: Game, d: NonNullable<Casting['dome']>, events: GameEvent[]) {
  g.shots = g.shots.filter((k) => {
    if (k.arm) return true;
    const now = dist(k.pos, d.pos);
    if (now > d.radius || now < d.radius - 6) return true;
    events.push({ type: 'domeHit', pos: { ...k.pos } });
    return false;
  });
  for (const e of within(g, d.pos, d.radius)) e.dull = Math.max(e.dull, 0.3);
}

/** 氷の壁。敵の弾だけを止め、触れた敵を冷やす */
function standWall(g: Game, w: NonNullable<Casting['wall']>, events: GameEvent[]) {
  const [s, z] = [Math.sin(w.yaw), Math.cos(w.yaw)];
  const local = (q: Vec3) => ({ front: (q.x - w.pos.x) * s + (q.z - w.pos.z) * z, side: (q.x - w.pos.x) * z - (q.z - w.pos.z) * s });
  g.shots = g.shots.filter((k) => {
    if (k.arm) return true;
    const { front, side } = local(k.pos);
    if (Math.abs(front) > 2.2 || Math.abs(side) > w.half || k.pos.y > w.pos.y + cfg.list.wall.high) return true;
    events.push({ type: 'wallHit', pos: { ...k.pos } });
    return false;
  });
  for (const e of g.enemies) {
    if (e.mode === 'dead' || e.arrive > 0) continue;
    const { front, side } = local(e.pos);
    if (Math.abs(front) < 2 + enemyDef(e).radius * enemyDef(e).scale && Math.abs(side) < w.half && e.rest.core <= 0) temper(g, e, 'core', 'ice', cfg.list.wall.cool, events);
  }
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
  if (k.fall + k.burst > 0) strike(g, e, 'core', k.fall + k.burst, events);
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
