import { deal } from './damage';
import { alert, alive, enemyDef, partPos, type Enemy, type PartId } from './enemy';
import type { GameEvent } from './events';
import type { Game } from './game';
import playerCfg from '../data/player.json';
import { reachable } from './melee';
import { vec, type Vec3 } from './math';
import type { Lock } from './targeting';
import { PORTAL_RADIUS, wallBetween, type Block, type World } from './world';

/**
 * 起こした床の板。印が出て、少しあとに蝶番の側を軸に立ち上がり、しばらく本当の壁になる（弾を止め、体も通さない）。
 * 敷き手（core/foes/layer.ts）と、自機の「床起こし」の両方が使う。
 */
export interface Plate {
  id: number;
  /** 起こした敵の番号。自機なら -1 */
  by: number;
  /** cover は敷き手が陰に入る板、wall は囲む板、flip ははね上げてすぐ戻る板 */
  role: 'cover' | 'wall' | 'flip';
  /** 立つ所（蝶番の真ん中）と、寝ているときに板が伸びている向き。向きは4つだけ */
  x: number;
  z: number;
  ux: number;
  uz: number;
  /** 幅の半分と、立ったときの高さ */
  half: number;
  h: number;
  /** 印が出てからの秒数（起きたあとも進む）と、起きるまでの秒数 */
  t: number;
  mark: number;
  up: boolean;
  /** 立っていられる残り秒数 */
  left: number;
  /** びょうが届くまでの残り秒数と、留めたあと立っていられる秒数。留め終えたら pinned */
  pinIn: number;
  hold: number;
  pinned: boolean;
  /** 倒れ始めてからの秒数。0 なら倒れていない */
  down: number;
  hp: number;
  /** 起きたときに、上に居た物へのダメージと、はじき出す強さ */
  damage: number;
  fling: number;
  /** 立っている間だけ建物の一覧に入る。壁にできない狭い所では null のまま */
  block: Block | null;
}
/** 板の厚みの半分と、倒れて床に戻るまでの秒数 */
export const THICK = 0.55;
export const LOWER = 0.45;
/** 出口の輪のまわりに空けておく幅と、抜け道を探す広さ、その升目の大きさ */
const PORCH = 4;
const SEEK = 21;
const CELL = 1.5;
/** 足がこの高さより下なら、板にはね上げられる */
const STEP = 2.6;
let next = 1;

export const ownPlates = (world: World, by: number) => (world.plates ?? []).filter((p) => p.by === by && !p.down);
/** 板から見た位置。out は寝ている側へ、side は横へのずれ */
export const onPlate = (p: Plate, at: { x: number; z: number }) => ({ out: (at.x - p.x) * p.ux + (at.z - p.z) * p.uz, side: (at.x - p.x) * p.uz - (at.z - p.z) * p.ux });
/** 4つの向きのうち、いちばん近い向き */
export const square = (x: number, z: number) => (Math.abs(x) > Math.abs(z) ? { x: Math.sign(x), z: 0 } : { x: 0, z: Math.sign(z) || 1 });
const boxOf = (p: Pick<Plate, 'x' | 'z' | 'ux' | 'uz' | 'half' | 'h'>): Block => ({ kind: 'plate', x: p.x, z: p.z, hx: p.ux ? THICK : p.half, hz: p.uz ? THICK : p.half, h: p.h });

/** そこに板を起こせるか。建物、ほかの板、出口、土地の端に掛かる所は避ける */
export function fits(world: World, p: Pick<Plate, 'x' | 'z' | 'ux' | 'uz' | 'half' | 'h'>): boolean {
  // 寝ている板と、立つ所を合わせた四角
  const [cx, cz] = [p.x + (p.ux * p.h) / 2, p.z + (p.uz * p.h) / 2];
  const [hx, hz] = [p.ux ? p.h / 2 + THICK : p.half, p.uz ? p.h / 2 + THICK : p.half];
  if (Math.hypot(Math.abs(cx) + hx, Math.abs(cz) + hz) > world.radius - 2) return false;
  if (world.blocks.some((b) => (b.base ?? 0) < p.h && Math.abs(b.x - cx) < b.hx + hx && Math.abs(b.z - cz) < b.hz + hz)) return false;
  return !world.portals?.some((k) => Math.hypot(Math.max(0, Math.abs(k.x - cx) - hx), Math.max(0, Math.abs(k.z - cz) - hz)) < PORTAL_RADIUS + PORCH);
}

/** at に居る機体が歩いて行ける升の数と、遠くまで抜けられるか */
export function roam(world: World, at: { x: number; z: number }, extra: Block[] = []) {
  const n = Math.ceil(SEEK / CELL);
  const wide = n * 2 + 1;
  const r = playerCfg.radius;
  const near = [...world.blocks, ...extra].filter((b) => (b.base ?? 0) < playerCfg.bodyHeight && Math.abs(b.x - at.x) < b.hx + SEEK + r && Math.abs(b.z - at.z) < b.hz + SEEK + r);
  const seen = new Uint8Array(wide * wide);
  const list = [n * wide + n];
  seen[list[0]] = 1;
  let free = false;
  for (const c of list) {
    const [i, j] = [(c % wide) - n, Math.floor(c / wide) - n];
    if (Math.abs(i) === n || Math.abs(j) === n) {
      free = true;
      continue;
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = (j + dz + n) * wide + i + dx + n;
      if (seen[k]) continue;
      const [x, z] = [at.x + (i + dx) * CELL, at.z + (j + dz) * CELL];
      if (Math.hypot(x, z) > world.radius || near.some((b) => Math.hypot(Math.max(0, Math.abs(x - b.x) - b.hx), Math.max(0, Math.abs(z - b.z) - b.hz)) < r)) continue;
      seen[k] = 1;
      list.push(k);
    }
  }
  return { free, size: list.length };
}
/** この板を足すと、at に居る機体が閉じ込められるか。初めから狭い所では、動ける広さが半分を切るかで見る */
export function traps(world: World, p: Pick<Plate, 'x' | 'z' | 'ux' | 'uz' | 'half' | 'h'>, at: { x: number; z: number }): boolean {
  const marked = (world.plates ?? []).filter((k) => !k.up && !k.down && k !== p && k.role !== 'flip').map(boxOf);
  const after = roam(world, at, [...marked, boxOf(p)]);
  if (after.free) return false;
  const before = roam(world, at);
  return before.free || after.size < before.size * 0.5;
}

type Spec = Pick<Plate, 'by' | 'role' | 'x' | 'z' | 'ux' | 'uz' | 'half' | 'h' | 'mark' | 'left' | 'hp' | 'damage' | 'fling'> & { hold?: number };
/** 床に印を出す。mark 秒後に起きる */
export function raise(world: World, s: Spec, events: GameEvent[]): Plate {
  const plate: Plate = { hold: 0, ...s, id: next++, t: 0, up: false, pinIn: 0, pinned: false, down: 0, block: null };
  (world.plates ??= []).push(plate);
  events.push({ type: 'plate', how: 'mark', plate });
  return plate;
}

const clearOf = (world: World, p: Plate) => {
  if (p.block) world.blocks = world.blocks.filter((b) => b !== p.block);
};
/** 板を床へ戻す。まだ起きていなければ、印ごと消える */
export function lower(world: World, p: Plate, events: GameEvent[]) {
  if (p.down) return;
  clearOf(world, p);
  p.block = null;
  p.down = p.up ? 1e-3 : LOWER;
  if (p.up) events.push({ type: 'plate', how: 'fall', plate: p });
}

/** 板を1コマ進める。hurt と toss は、自機を傷つける、はじき出す */
export function stepPlates(g: Game, dt: number, events: GameEvent[], hurt: (damage: number, dir: Vec3) => void, toss: (v: Vec3) => void) {
  const { world, player: me } = g;
  if (!world.plates?.length) return;
  for (const p of world.plates) {
    const e = p.by < 0 ? null : g.enemies[p.by];
    if (p.down) {
      p.down += dt;
      continue;
    }
    // 起こした機械が倒れると、板もすべて戻る。止められるか腕をもがれると、まだ起きていない分だけ戻る
    if (e && (e.mode === 'dead' || (!p.up && (e.stun > 0 || e.float > 0 || !alive(e, 'armR'))))) {
      lower(world, p, events);
      continue;
    }
    if (!p.up) {
      if ((p.t += dt) < p.mark) continue;
      const fit = fits(world, p);
      // 印が出たあとに自機が動いて、閉じ込める形になったら起こさない
      if (e && p.role !== 'flip' && (!fit || traps(world, p, me.pos))) {
        p.down = LOWER;
        continue;
      }
      p.up = true;
      if (fit) world.blocks.push((p.block = { ...boxOf(p), hp: p.hp, plate: p }));
      events.push({ type: 'plate', how: 'rise', plate: p });
      strike(g, p, e, events, hurt, toss);
      continue;
    }
    p.t += dt;
    if (p.block && p.block.hp! <= 0) {
      // 崩れた音と欠片は、hitBlock がもう出している
      clearOf(world, p);
      p.down = LOWER;
      continue;
    }
    if (p.pinIn > 0 && (p.pinIn -= dt) <= 0) {
      p.pinned = true;
      p.left = p.hold;
      if (p.block) p.block.hp = p.block.hp! * 1.6;
      events.push({ type: 'plate', how: 'pin', plate: p });
    }
    if ((p.left -= dt) <= 0) lower(world, p, events);
  }
  // 板の上に載っていた落とし物は、床へ落とす
  for (const p of world.plates) if (p.down) for (const l of g.loot) if (l.pos.y > 1 && Math.abs(l.pos.y - p.h) < 0.1 && Math.abs(onPlate(p, l.pos).out) < THICK && Math.abs(onPlate(p, l.pos).side) < p.half) l.pos.y = 0;
  world.plates = world.plates.filter((p) => p.down < LOWER);
}

/** 起きた板が、上に居た物をはね上げる */
function strike(g: Game, p: Plate, by: Enemy | null, events: GameEvent[], hurt: (damage: number, dir: Vec3) => void, toss: (v: Vec3) => void) {
  const on = (at: Vec3, r: number) => {
    const { out, side } = onPlate(p, at);
    return out > -r && out < p.h + r && Math.abs(side) < p.half + r && at.y < STEP;
  };
  const dir = vec(p.ux, 0.6, p.uz);
  if (by) {
    if (g.player.down > 0 || !on(g.player.pos, 0.6)) return;
    hurt(p.damage, dir);
    toss(vec(p.ux * p.fling, 15, p.uz * p.fling));
    return;
  }
  for (const e of g.enemies) {
    const size = enemyDef(e).radius * enemyDef(e).scale;
    if (e.mode === 'dead' || e.arrive > 0 || !on({ ...e.pos, y: e.pos.y + e.air }, size * 0.6)) continue;
    const part: PartId = g.lock.enemy === e.id && alive(e, g.lock.part) ? g.lock.part : 'core';
    alert(e, events);
    deal(g, e, reachable(g, e, part), p.damage, 'gravity', dir, events);
    // 重い敵ほど動かない
    const k = p.fling / Math.max(1, size);
    e.vel.x += p.ux * k;
    e.vel.z += p.uz * k;
  }
}

/** 刃と敵の間に、起こした板があるか。板は本当の壁なので、刃も止める */
export const shut = (world: World, from: Vec3, e: Enemy) => !!world.plates?.length && !!wallBetween(world, vec(from.x, from.y + 3, from.z), vec(e.pos.x, e.pos.y + 3, e.pos.z))?.block.plate;
/** 敵が起こして、いま立っている板 */
export const foePlates = (world: World) => (world.plates ?? []).flatMap((p) => (p.block && p.by >= 0 ? p.block : []));

/** 自分の板から出ている部位へ、照準を戻すまでの秒数 */
const RETURN = 0.6;
/**
 * 敵が自分の板に隠れている間、撃っても当たらない部位から、見えている部位へ照準を移す。板が無くなると、元の部位へ戻す。
 * 本人が選び直した部位は、もげるまで動かさない
 */
export function peek(lock: Lock, from: Vec3, e: Enemy, world: World, dt: number) {
  const s = (lock.peek ??= { enemy: -1, part: lock.part, picked: false, away: false, clear: 0 });
  if (s.enemy !== e.id || !alive(e, s.part)) Object.assign(s, { enemy: e.id, picked: false, away: false });
  else if (lock.part !== s.part) s.picked = true;
  if (!s.picked && (s.away || world.plates?.length)) {
    const hid = (part: PartId) => wallBetween(world, vec(from.x, from.y + playerCfg.bodyHeight, from.z), partPos(e, part))?.block.plate?.by === e.id;
    const order = enemyDef(e).aimOrder.filter((k) => alive(e, k));
    const first = order[0] ?? 'core';
    s.clear = hid(first) ? 0 : s.clear + dt;
    if (hid(lock.part)) {
      const next = order.find((k) => k !== 'core' && !hid(k));
      if (next) Object.assign(s, { away: true, clear: 0 }), (lock.part = next);
    } else if (s.away && s.clear > RETURN) {
      lock.part = first;
      s.away = false;
    }
  }
  s.part = lock.part;
}

/** 自機の左腕の「床起こし」の数値。range は届く距離、most は立てておける枚数 */
export interface Lifter { range: number; mark: number; stay: number; hp: number; half: number; h: number; fling: number; most: number }
/**
 * 狙った敵の足元の板を起こす。板は敵の向こう側に立ち、敵を手前へはね出す。
 * 立った板は、向こうから来る弾を止め、逃げ道もふさぐ。狙う敵がいなければ、目の前の床を起こす
 */
export function liftUnder(g: Game, w: Lifter, damage: number, target: Enemy | null, events: GameEvent[]) {
  const { pos, yaw } = g.player;
  const d = target ? Math.hypot(target.pos.x - pos.x, target.pos.z - pos.z) : 0;
  if (target && d > w.range) return false;
  const size = target ? enemyDef(target).radius * enemyDef(target).scale : 0;
  const at = target ? vec(target.pos.x + target.vel.x * w.mark, 0, target.pos.z + target.vel.z * w.mark) : vec(pos.x + Math.sin(yaw) * 15, 0, pos.z + Math.cos(yaw) * 15);
  const s = square(at.x - pos.x, at.z - pos.z);
  const far = Math.min(size + 1.4, w.h - 1);
  const mine = ownPlates(g.world, -1);
  for (const p of mine.slice(0, Math.max(0, mine.length - w.most + 1))) lower(g.world, p, events);
  raise(g.world, { by: -1, role: 'wall', x: at.x + s.x * far, z: at.z + s.z * far, ux: -s.x, uz: -s.z, half: w.half, h: w.h, mark: w.mark, left: w.stay, hp: w.hp, damage, fling: w.fling }, events);
  return true;
}
