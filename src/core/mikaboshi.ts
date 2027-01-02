import arts from '../data/arts.json';
import cfg from '../data/mikaboshi.json';
import ruins from '../data/ruins.json';
import { artDef, type ArtId } from './arts';
import { deal } from './damage';
import { alert, alive, enemyDef, PART_IDS, partPos, partRadius, type Enemy, type PartId } from './enemy';
import type { GameEvent } from './events';
import type { Game } from './game';
import { clamp, dist, distXZ, toWorld, vec, type Vec3 } from './math';
import { sweepSphere } from './shots';
import { figures } from './tune';
import { stamp } from './use';
import { blocked, collide, floorAt, hitBlock, wallBetween } from './world';

/**
 * ミカボシ（ホシヨセの上位タイプ）。敵を圧し縮めて砕き、砕いた物を星にして飛ばす（docs/memo/mikaboshi.md）。
 * ミカボシになった乗り手が乗っている間だけ g.mikaboshi があり、ほかの人では null なので何も起きない（core/ascend.ts の attune）。
 * 星の重さは元の大きさだけ、威力は自分の魔導力と重さだけで決まる。敵の耐久や土地の強さは、どちらにも使わない
 */
export type StarArt = 'compress' | 'starShot' | 'starFall' | 'starRing';
export interface Star { id: number; weight: number; /** 元の敵の色 */ tone: string }
interface Press { level: number; pos: Vec3; anchor: number | null; part: PartId; left: number; time: number; n: number; radius: number; /** 当たった敵。狙った敵を優先する */ hit: number | null; use?: number }
/** 投げた星。age が負の間は、まだ手元で溜めている */
interface Flying { star: Star; pos: Vec3; vel: Vec3; age: number; aim: { enemy: number; part: PartId } | null; to: Vec3; damage: number }
/** 空へ上がった星。left 秒後に at へ着く */
interface Falling { star: Star; at: Vec3; enemy: number | null; part: PartId; left: number; damage: number; radius: number; use?: number }
export interface Mikaboshi {
  /** 浮いている星。重い順 */
  stars: Star[];
  next: number;
  press: Press | null;
  /** 圧し縮められた敵と、まだ星になる残り秒数 */
  marks: { enemy: number; left: number }[];
  /** いまの圧縮で、もう星ができたか */
  made: boolean;
  flying: Flying[];
  falling: Falling[];
  ring: { left: number; time: number; turn: number; tick: number; level: number; use?: number } | null;
}
export const createMikaboshi = (): Mikaboshi => ({ stars: [], next: 1, press: null, marks: [], made: false, flying: [], falling: [], ring: null });

export const isStarArt = (id: ArtId): id is StarArt => artDef(id).type === 'mikaboshi';
/** 星が要るのに、1つも浮いていない */
export const starless = (g: Pick<Game, 'mikaboshi'>, id: ArtId) => isStarArt(id) && id !== 'compress' && !g.mikaboshi?.stars.length;

const find = (g: Game, id: number | null | undefined) => g.enemies.find((e) => e.id === id && e.mode !== 'dead') ?? null;
const sizeOf = (e: Enemy) => enemyDef(e).radius * enemyDef(e).scale;
const near = (g: Game, c: Vec3, r: number) => g.enemies.filter((e) => e.mode !== 'dead' && e.arrive <= 0 && !e.mem.gone && distXZ(e.pos, c) < r + sizeOf(e));
/** 引き寄せられる敵か。主と、その場から動かない敵は引き寄せず、その場で圧し縮める */
export const movable = (e: Enemy) => !e.once && enemyDef(e).move.speed > 2;

/** 元の大きさから決まる重さ。組みかけ1体で1ほど。部位をもいだあとの体は、そのぶん軽い。scrap は、装甲から削れた欠片の分 */
export function weightOf(e: Enemy, part: PartId, scrap = false): number {
  const w = cfg.weight;
  const whole = enemyDef(e).scale ** w.pow;
  const lost = PART_IDS.filter((p) => p !== 'core' && enemyDef(e).parts[p] && !alive(e, p)).length;
  if (scrap) return clamp(whole * w.scrap, w.least, w.most);
  const own = part === 'core' ? whole * (1 - lost * w.lost) : whole * w.share[part];
  return clamp(own, w.least, w.most);
}
/** 重さの効き方。威力に掛ける */
export const heft = (weight: number) => cfg.heft.base + cfg.heft.per * weight;
/** 浮いている星の効き目の合計 */
export const loadOfStars = (g: Pick<Game, 'mikaboshi'>) => (g.mikaboshi?.stars ?? []).reduce((v, s) => v + heft(s.weight), 0);
/** 落星に掛ける倍率。浮いている星の重さの分だけ強い */
export const heavier = (g: Pick<Game, 'mikaboshi'>) => Math.min(cfg.drop.most, 1 + cfg.drop.per * loadOfStars(g));
/** 踏ん張りに足す重さ（トン）。足の速さには入れない */
export const firmness = (g: Pick<Game, 'mikaboshi'>) => cfg.firm * loadOfStars(g);
/** 元の敵のいちばん目立つ色。暗い地の色より、鮮やかな差し色を選ぶ */
export function toneOf(e: Enemy): string {
  const own = (cfg.tones as Record<string, string>)[e.type];
  if (own) return own;
  const { main, sub } = enemyDef(e).look.colors;
  const vivid = (c: string) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v); };
  return sub && vivid(sub) > vivid(main) ? sub : main;
}
/** 星の見た目と当たりの半径（m） */
export const girth = (weight: number) => cfg.size.base * weight ** cfg.size.pow + cfg.size.add;
/** 浮いている星の場所。機体の左右に分けて、前と、狙う所を空ける */
export const perch = (g: Game, i: number, slots = cfg.slots): Vec3 => toWorld(g.player.pos, g.player.yaw, vec(-slots[i][0], slots[i][1], slots[i][2]));
/** 星環で回っている i 番めの星の場所 */
export function spot(g: Game, i: number): Vec3 {
  const m = g.mikaboshi!;
  const a = m.ring!.turn + (i / m.stars.length) * Math.PI * 2;
  const p = g.player.pos;
  return vec(p.x + Math.sin(a) * cfg.ring.radius, p.y + cfg.ring.high + Math.sin(a * 2) * 0.5, p.z + Math.cos(a) * cfg.ring.radius);
}

/** 星を1つ足す。6つを超えたら、いちばん小さい2つが合わさる */
export function addStar(m: Mikaboshi, weight: number, tone: string, pos: Vec3, events: GameEvent[], from?: { enemy: number; part: PartId; scrap?: boolean }): Star {
  const star: Star = { id: m.next++, weight, tone };
  m.stars.push(star);
  events.push({ type: 'mikaboshi', cue: 'star', star: star.id, weight, pos, ...from });
  const sort = () => m.stars.sort((a, b) => b.weight - a.weight || a.id - b.id);
  sort();
  if (m.stars.length > cfg.stars) {
    const lost = m.stars.pop()!;
    const kept = m.stars[m.stars.length - 1];
    kept.weight = Math.min(cfg.weight.most, kept.weight + lost.weight);
    events.push({ type: 'mikaboshi', cue: 'merge', star: kept.id, from: lost.id, weight: kept.weight, pos });
    sort();
  }
  return star;
}

/** 倒した、剥がした知らせを読み、圧し縮めた敵の分を星にする。そのコマの出来事がそろってから1回呼ぶ */
export function gatherStars(g: Game, events: GameEvent[]) {
  const m = g.mikaboshi;
  if (!m || g.player.down > 0) return;
  for (const e of [...events]) {
    if (e.type !== 'partBreak' && e.type !== 'enemyDown') continue;
    if (!m.marks.some((k) => k.enemy === e.enemy)) continue;
    const foe = g.enemies[e.enemy];
    const part = e.type === 'partBreak' ? e.part : 'core';
    addStar(m, weightOf(foe, part), toneOf(foe), e.pos, events, { enemy: e.enemy, part });
    m.made = true;
    if (e.type === 'enemyDown') m.marks = m.marks.filter((k) => k.enemy !== e.enemy);
  }
  // 1体にでも当たれば、星は必ず1つできる（本人、2027-01-02）。倒しも剥がしもしなかった時は、削れた装甲の欠片が軽い星になる
  const end = events.find((e) => e.type === 'mikaboshi' && e.cue === 'clench');
  if (end?.type !== 'mikaboshi' || m.made || end.enemy === undefined) return;
  const foe = g.enemies[end.enemy];
  const part = end.part && alive(foe, end.part) ? end.part : 'core';
  addStar(m, weightOf(foe, part, true), toneOf(foe), partPos(foe, part), events, { enemy: foe.id, part, scrap: true });
}

const UP = vec(0, 1, 0);
function strike(g: Game, e: Enemy, part: PartId, amount: number, events: GameEvent[], dir = UP, pos?: Vec3) {
  alert(e, events);
  return deal(g, e, alive(e, part) ? part : 'core', amount, 'gravity', dir, events, pos);
}

/** スキルを使った。level はそのスキルの段階 */
export function wield(g: Game, id: StarArt, level: number, target: Enemy | null, events: GameEvent[], use?: number) {
  const m = g.mikaboshi;
  if (!m) return;
  const p = g.player;
  const part = target ? g.lock.part : 'core';
  const now = figures(g.stats, id, level);
  const ahead = (d: number) => vec(p.pos.x + Math.sin(p.yaw) * d, p.pos.y, p.pos.z + Math.cos(p.yaw) * d);
  if (id === 'compress') {
    const at = target ? { ...target.pos } : ahead(arts.reach);
    at.y = floorAt(g.world, at);
    m.press = { level, pos: at, anchor: target?.id ?? null, part, left: arts.list.compress.time, time: arts.list.compress.time, n: 0, radius: now.radius, hit: null, use };
    m.made = false;
    events.push({ type: 'mikaboshi', cue: 'press', pos: at, radius: now.radius });
  } else if (id === 'starShot') {
    const pos = m.ring ? spot(g, 0) : perch(g, 0);
    const star = m.stars.shift()!;
    const to = target ? partPos(target, part) : toWorld(vec(p.pos.x, p.pos.y + 5, p.pos.z), p.yaw, vec(0, Math.sin(p.pitch) * 110, Math.cos(p.pitch) * 110));
    m.flying.push({ star, pos, vel: vec(), age: -cfg.shot.wind, aim: target ? { enemy: target.id, part } : null, to, damage: now.hit(arts.list.starShot.damage) * heft(star.weight) });
    events.push({ type: 'mikaboshi', cue: 'throw', star: star.id, weight: star.weight, pos });
  } else if (id === 'starFall') {
    const c = cfg.fall;
    const at = target ? target.pos : ahead(arts.reach);
    // 軽い物から落とし、いちばん重い物を、狙った敵の真上へ最後に落とす
    const list = [...m.stars].reverse();
    const foes = near(g, at, now.radius).filter((e) => e !== target).sort((a, b) => distXZ(a.pos, at) - distXZ(b.pos, at));
    list.forEach((star, i) => {
      const last = i === list.length - 1;
      const e = last || !foes.length ? target : foes[i % foes.length];
      const a = i * 2.4;
      const off = last || e !== target ? 0 : 3;
      const spotAt = e ? vec(e.pos.x + Math.sin(a) * off, 0, e.pos.z + Math.cos(a) * off) : vec(at.x + Math.sin(a) * (last ? 0 : 7), 0, at.z + Math.cos(a) * (last ? 0 : 7));
      m.falling.push({ star, at: spotAt, enemy: off ? null : e?.id ?? null, part: e === target ? part : 'core', left: c.rise + c.height / c.speed + i * c.gap, damage: now.hit(arts.list.starFall.damage) * heft(star.weight), radius: c.radius + c.wide * Math.sqrt(star.weight), use });
    });
    m.stars = [];
    m.ring = null;
    events.push({ type: 'mikaboshi', cue: 'rise', pos: { ...p.pos }, weight: list.length });
  } else {
    const time = now.time(arts.list.starRing.time, true);
    m.ring = { left: time, time, turn: p.yaw, tick: 0, level, use };
    events.push({ type: 'mikaboshi', cue: 'spin', pos: { ...p.pos }, radius: cfg.ring.radius });
  }
}

/** 狙う部位の順。狙った敵は狙った部位、ほかの敵は残っている部位を順に */
function partFor(g: Game, k: Press, e: Enemy, turn: number): PartId {
  if (e.id === k.anchor && e.id === g.lock.enemy && g.lock.part !== 'core' && alive(e, g.lock.part)) return g.lock.part;
  if (e.id === k.anchor && alive(e, k.part) && k.part !== 'core') return k.part;
  const list = PART_IDS.filter((p) => p !== 'core' && alive(e, p));
  return list.length ? list[(turn + e.id) % list.length] : 'core';
}

/** 圧縮。引き寄せ、続けて軋ませ、最後に詰まって止まる */
function squeeze(g: Game, m: Mikaboshi, k: Press, dt: number, events: GameEvent[]) {
  const c = cfg.compress;
  const anchor = find(g, k.anchor);
  // 引き寄せられない敵を狙った時は、その敵に付いていく
  if (anchor && !movable(anchor)) k.pos = { ...anchor.pos };
  const t = 1 - k.left / k.time;
  for (const e of near(g, k.pos, k.radius)) {
    alert(e, events);
    const mark = m.marks.find((q) => q.enemy === e.id);
    if (mark) mark.left = c.after;
    else m.marks.push({ enemy: e.id, left: c.after });
    if (!movable(e)) continue;
    e.stun = Math.max(e.stun, 0.15);
    e.pin = Math.max(e.pin, 0.15);
    const d = distXZ(e.pos, k.pos);
    const rest = sizeOf(e) * c.apart;
    if (e === anchor || d <= rest) continue;
    // 浮いている敵は踏ん張れないので、大きくても速く寄る
    const pull = c.pull * (e.air > 0.5 ? 1.5 : Math.min(1, 1 / enemyDef(e).scale)) * Math.min(1, 0.35 + t * 3);
    const step = Math.min(d - rest, pull * dt) / d;
    e.pos.x += (k.pos.x - e.pos.x) * step;
    e.pos.z += (k.pos.z - e.pos.z) * step;
    // 壁にめり込ませず、地面から浮かせも沈めもしない
    collide(g.world, e.pos, e.vel, sizeOf(e));
    if (e.air <= 0 && e.alt <= 0.1 && !e.mem.pile) e.pos.y = floorAt(g.world, e.pos);
  }
  k.left -= dt;
  const base = figures(g.stats, 'compress', k.level).hit(arts.list.compress.damage);
  /** 狙った敵ほど強く締まり、大きい敵ほど自分の重さで潰れる。引き寄せられない敵は、力の逃げ場が無い */
  const hitOn = (e: Enemy) => base * (e === anchor ? c.focus : c.around) * Math.max(c.light, 1 + c.own * (enemyDef(e).scale - 1)) * (movable(e) ? 1 : c.fixed);
  const all = near(g, k.pos, k.radius);
  if (all.length && !find(g, k.hit)) k.hit = null;
  k.hit = anchor && all.includes(anchor) ? anchor.id : k.hit ?? all[0]?.id ?? null;
  // だんだん速く、強く軋み、ひと息おいてから詰まる
  while (k.n < c.cracks.length && 1 - k.left / k.time >= c.cracks[k.n][0]) {
    const force = c.cracks[k.n][1];
    events.push({ type: 'mikaboshi', cue: 'crack', pos: { ...k.pos }, n: k.n, radius: k.radius });
    for (const e of near(g, k.pos, k.radius)) strike(g, e, k.n % 2 && e !== anchor ? 'core' : partFor(g, k, e, k.n >> 1), hitOn(e) * force, events);
    k.n++;
  }
  if (k.left > 0) return;
  const held = find(g, k.hit);
  events.push({ type: 'mikaboshi', cue: 'clench', pos: { ...k.pos }, n: k.n, radius: k.radius, ...(held ? { enemy: held.id, part: partFor(g, k, held, 1) } : {}) });
  for (const e of near(g, k.pos, k.radius)) {
    if (movable(e)) e.stun = Math.max(e.stun, c.daze);
    const part = partFor(g, k, e, 1);
    if (part !== 'core') strike(g, e, part, hitOn(e) * c.clench.part, events);
    strike(g, e, 'core', hitOn(e) * c.clench.core, events);
  }
  m.press = null;
}

/** 投げた星が当たった。当たった部位へ全部、周りへは半分 */
function land(g: Game, f: Flying, e: Enemy | null, part: PartId, pos: Vec3, dir: Vec3, events: GameEvent[]) {
  const c = cfg.shot;
  const wide = c.splash + c.wide * f.star.weight;
  events.push({ type: 'mikaboshi', cue: 'strike', star: f.star.id, weight: f.star.weight, pos, dir, radius: wide, ...(e ? { enemy: e.id, part } : {}) });
  if (e) strike(g, e, part, f.damage, events, dir, pos);
  for (const o of near(g, pos, wide)) {
    if (o !== e && Math.abs(partPos(o, 'core').y - pos.y) < wide + 6) strike(g, o, 'core', f.damage * c.side, events, dir);
    if (o.mode === 'dead' || !movable(o)) continue;
    const k = Math.min(1, heft(f.star.weight) / enemyDef(o).scale ** 2);
    o.stun = Math.max(o.stun, c.stun * k);
    o.vel.x += dir.x * c.shove * k;
    o.vel.z += dir.z * c.shove * k;
  }
}

/** 投げた星を進める。当たるか消えたら false */
function fly(g: Game, f: Flying, dt: number, events: GameEvent[]): boolean {
  const c = cfg.shot;
  f.age += dt;
  const e = f.aim && find(g, f.aim.enemy);
  if (e) f.to = partPos(e, alive(e, f.aim!.part) ? f.aim!.part : 'core');
  const d = dist(f.pos, f.to) || 1;
  const way = vec((f.to.x - f.pos.x) / d, (f.to.y - f.pos.y) / d, (f.to.z - f.pos.z) / d);
  if (f.age < 0) {
    // 投げる前に、少し後ろへ引く
    for (const k of ['x', 'y', 'z'] as const) f.pos[k] -= way[k] * 9 * dt;
    return true;
  }
  if (!f.vel.x && !f.vel.y && !f.vel.z) f.vel = vec(way.x * c.from, way.y * c.from, way.z * c.from);
  // 重い物なので、初めは遅く、だんだん速くなる
  const was = Math.hypot(f.vel.x, f.vel.y, f.vel.z);
  const speed = Math.min(c.speed, was + c.accel * dt);
  const turn = f.aim ? Math.min(1, c.turn * dt) : 0;
  const n = vec(f.vel.x / was + (way.x - f.vel.x / was) * turn, f.vel.y / was + (way.y - f.vel.y / was) * turn, f.vel.z / was + (way.z - f.vel.z / was) * turn);
  const l = Math.hypot(n.x, n.y, n.z) || 1;
  const dir = vec(n.x / l, n.y / l, n.z / l);
  f.vel = vec(dir.x * speed, dir.y * speed, dir.z * speed);
  const to = vec(f.pos.x + f.vel.x * dt, f.pos.y + f.vel.y * dt, f.pos.z + f.vel.z * dt);
  let best: { e: Enemy; part: PartId; t: number } | null = null;
  for (const k of g.enemies) {
    if (k.mode === 'dead' || k.arrive > 0) continue;
    for (const part of PART_IDS) {
      if (!alive(k, part)) continue;
      const aimed = f.aim?.enemy === k.id && f.aim.part === part;
      const t = sweepSphere(f.pos, to, partPos(k, part), partRadius(k, part) * (aimed ? 1.15 : 0.7) + girth(f.star.weight) * 0.6);
      if (t !== null && (!best || t < best.t)) best = { e: k, part, t };
    }
  }
  const at = (t: number) => vec(f.pos.x + (to.x - f.pos.x) * t, f.pos.y + (to.y - f.pos.y) * t, f.pos.z + (to.z - f.pos.z) * t);
  if (best && !blocked(g.world, f.pos, at(best.t))) {
    land(g, f, best.e, best.part, at(best.t), dir, events);
    return false;
  }
  const wall = wallBetween(g.world, f.pos, to);
  if (wall || to.y <= 0) {
    const pos = at(wall ? wall.t : f.pos.y / (f.pos.y - to.y || 1));
    if (wall) hitBlock(g.world, wall.block, f.damage * ruins.player, pos, events);
    land(g, f, null, 'core', pos, dir, events);
    return false;
  }
  f.pos = to;
  return f.age < c.life;
}

/** 空から落ちた */
function crash(g: Game, f: Falling, events: GameEvent[]) {
  const e = find(g, f.enemy);
  const at = e ? vec(e.pos.x, 0, e.pos.z) : f.at;
  at.y = floorAt(g.world, vec(at.x, 0, at.z));
  events.push({ type: 'mikaboshi', cue: 'crash', star: f.star.id, weight: f.star.weight, pos: at, radius: f.radius });
  for (const o of near(g, at, f.radius)) {
    if (o.pos.y > at.y + cfg.fall.height * 0.5) continue;
    if (movable(o)) o.stun = Math.max(o.stun, cfg.fall.stun * Math.min(1, 1 / enemyDef(o).scale));
    strike(g, o, o === e ? f.part : 'core', f.damage * (o === e ? 1 : 1 - 0.4 * clamp(distXZ(o.pos, at) / f.radius, 0, 1)), events);
  }
}

/** 星環。触れた敵を削り、輪を横切る弾を、近くを回る星が受ける */
function whirl(g: Game, m: Mikaboshi, r: NonNullable<Mikaboshi['ring']>, dt: number, events: GameEvent[]) {
  const c = cfg.ring;
  const p = g.player;
  r.turn += c.turn * dt;
  r.left -= dt;
  const n = m.stars.length;
  if (r.left <= 0 || !n) {
    m.ring = null;
    return;
  }
  const mid = vec(p.pos.x, p.pos.y + c.high, p.pos.z);
  g.shots = g.shots.filter((s) => {
    if (s.arm || Math.abs(dist(s.pos, mid) - c.radius) > c.thick) return true;
    const a = Math.atan2(s.pos.x - mid.x, s.pos.z - mid.z);
    const held = m.stars.some((k, i) => Math.abs(Math.atan2(Math.sin(a - r.turn - (i / n) * Math.PI * 2), Math.cos(a - r.turn - (i / n) * Math.PI * 2))) < c.cover + 0.06 * k.weight);
    if (held) events.push({ type: 'mikaboshi', cue: 'block', pos: { ...s.pos } });
    return !held;
  });
  if ((r.tick -= dt) > 0) return;
  r.tick += c.tick;
  const amount = figures(g.stats, 'starRing', r.level).hit(arts.list.starRing.damage) * loadOfStars(g);
  for (const e of near(g, p.pos, c.radius + 1.5)) {
    if (Math.abs(partPos(e, 'core').y - mid.y) > 9) continue;
    const part = e.id === g.lock.enemy && alive(e, g.lock.part) ? g.lock.part : 'core';
    const d = distXZ(e.pos, p.pos) || 1;
    const out = vec((e.pos.x - p.pos.x) / d, 0, (e.pos.z - p.pos.z) / d);
    const pos = partPos(e, part);
    events.push({ type: 'mikaboshi', cue: 'grind', pos, enemy: e.id, part, dir: vec(out.z, 0, -out.x) });
    strike(g, e, part, amount, events, out);
  }
}

/** 圧縮、飛んでいる星、落ちる星、星環を進める。自機が動いたあと、毎コマ呼ぶ */
export function stepMikaboshi(g: Game, dt: number, events: GameEvent[]) {
  const m = g.mikaboshi;
  if (!m) return;
  if (g.player.down > 0) {
    g.mikaboshi = { ...createMikaboshi(), next: m.next };
    return;
  }
  m.marks = m.marks.filter((k) => (k.left -= dt) > 0);
  /** 中で出たダメージに、技の1回の番号を付ける */
  const marked = (use: number | undefined, run: () => void) => {
    const from = events.length;
    run();
    stamp(events, from, use);
  };
  const { press, ring } = m;
  if (press) marked(press.use, () => squeeze(g, m, press, dt, events));
  m.flying = m.flying.filter((f) => fly(g, f, dt, events));
  for (const f of m.falling) if ((f.left -= dt) <= 0) marked(f.use, () => crash(g, f, events));
  m.falling = m.falling.filter((f) => f.left > 0);
  if (ring) marked(ring.use, () => whirl(g, m, ring, dt, events));
}
/** 土地を移った。星も、途中の技も消える */
export const clearStars = (g: Game) => { if (g.mikaboshi) g.mikaboshi = { ...createMikaboshi(), next: g.mikaboshi.next }; };
