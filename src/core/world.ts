import maps from '../data/maps.json';
import ruins from '../data/ruins.json';
import type { GameEvent } from './events';
import { clamp, makeRng, type Vec3 } from './math';

/** 軸に沿った直方体の障害物。上に乗れる */
export interface Block {
  x: number;
  z: number;
  hx: number;
  hz: number;
  h: number;
  /** 見た目と結びつける番号と、残りの耐久。耐久の無い建物は壊れない */
  id?: number;
  hp?: number;
  /** 演出用。元の耐久と、傷んだ見た目にしたか */
  most?: number;
  scarred?: boolean;
}

export type MapId = keyof typeof maps;

/** at は移動先での立ち位置 [x, z, 向き] */
export interface Portal {
  x: number;
  z: number;
  to: MapId;
  at: number[];
}

export interface Site {
  x: number;
  z: number;
  cost: number;
}

export interface MapDef {
  name: string;
  /** 街。敵がいない、撃てない、修理と付け替えができる */
  safe?: boolean;
  seed: number;
  radius: number;
  clusters: number;
  blocksPerCluster: number[];
  blockHalfSize: number[];
  blockHeight: number[];
  /** この場所の敵の強さと、部品の個体差への上乗せ */
  power: { hp: number; damage: number; roll: number };
  look: { haze: string; sky: string; ground: string };
  /** brood は、その敵（母機）が送り出す仲間。同じ群れになる */
  groups: { type: string; x: number; z: number; count: number; brood?: { type: string; count: number } }[];
  portals: Portal[];
  /** 帰還ポイントを建てられる場所 */
  site?: Site;
  /** 街へ運ばれたときの立ち位置 */
  arrive?: number[];
  /** ほかの乗り手の機体が待つ場所。reach まで近づくと交代でき、size は機体の太さ */
  berth?: { at: number[][]; reach: number; size: number };
}

export const mapDef = (id: MapId): MapDef => (maps as unknown as Record<MapId, MapDef>)[id];
export const PORTAL_RADIUS = 6;
export const SITE_RADIUS = 11;

export interface World {
  radius: number;
  blocks: Block[];
  safe?: boolean;
  portals?: Portal[];
  site?: Site;
}

export function createWorld(id: MapId): World {
  const cfg = mapDef(id);
  // 街は建物を詰めて、通りと広場だけ空ける
  const clear = [
    { x: 0, z: 0, r: cfg.safe ? 19 : 26 },
    ...cfg.groups.map((g) => ({ x: g.x, z: g.z, r: 16 })),
    ...cfg.portals.map((p) => ({ x: p.x, z: p.z, r: cfg.safe ? 13 : 30 })),
    ...(cfg.site ? [{ x: cfg.site.x, z: cfg.site.z, r: 24 }] : []),
  ];
  const rng = makeRng(cfg.seed);
  const range = ([a, b]: number[]) => a + rng() * (b - a);
  const blocks: Block[] = [];
  const inner = cfg.safe ? 22 : 40;
  for (let i = 0; i < cfg.clusters; i++) {
    const angle = rng() * Math.PI * 2;
    const r = inner + Math.sqrt(rng()) * (cfg.radius - inner - 14);
    const cx = Math.sin(angle) * r;
    const cz = Math.cos(angle) * r;
    const n = Math.round(range(cfg.blocksPerCluster));
    for (let k = 0; k < n; k++) {
      const b: Block = {
        x: cx + (rng() - 0.5) * 34,
        z: cz + (rng() - 0.5) * 34,
        hx: range(cfg.blockHalfSize),
        hz: range(cfg.blockHalfSize),
        h: cfg.blockHeight[0] + rng() ** 2 * (cfg.blockHeight[1] - cfg.blockHeight[0]),
      };
      const size = Math.hypot(b.hx, b.hz);
      if (clear.every((s) => Math.hypot(b.x - s.x, b.z - s.z) - size > s.r)) blocks.push(b);
    }
  }
  // 街の建物は壊れない
  blocks.forEach((b, id) => Object.assign(b, { id }, cfg.safe ? {} : { hp: ruins.hp.base + ruins.hp.perSize * Math.sqrt(4 * b.hx * b.hz * b.h) }));
  return { radius: cfg.radius, blocks, safe: cfg.safe, portals: cfg.portals, site: cfg.site };
}

const STEP = 0.8;

/** 足元の床の高さ。少しの段差は乗り上げる */
export function floorAt(world: World, p: Vec3): number {
  let floor = 0;
  for (const b of world.blocks) {
    if (Math.abs(p.x - b.x) < b.hx && Math.abs(p.z - b.z) < b.hz && p.y >= b.h - STEP) {
      floor = Math.max(floor, b.h);
    }
  }
  return floor;
}

/** 壁と外周から押し戻す。pos と vel を書き換える */
/** under は、その高さより低い建物を無視する（飛んでいる敵） */
export function collide(world: World, pos: Vec3, vel: Vec3, radius: number, under = -Infinity): void {
  for (const b of world.blocks) {
    if (Math.abs(pos.x - b.x) >= b.hx + radius || Math.abs(pos.z - b.z) >= b.hz + radius) continue;
    if (pos.y >= b.h - STEP || b.h <= under) continue;
    const nx = clamp(pos.x, b.x - b.hx, b.x + b.hx);
    const nz = clamp(pos.z, b.z - b.hz, b.z + b.hz);
    let dx = pos.x - nx;
    let dz = pos.z - nz;
    let d = Math.hypot(dx, dz);
    if (d >= radius) continue;
    let push = radius - d;
    if (d < 1e-6) {
      // 中心がめり込んでいるときは、いちばん近い面へ出す
      const ox = b.hx - Math.abs(pos.x - b.x);
      const oz = b.hz - Math.abs(pos.z - b.z);
      dx = ox < oz ? Math.sign(pos.x - b.x) || 1 : 0;
      dz = ox < oz ? 0 : Math.sign(pos.z - b.z) || 1;
      d = 1;
      push = Math.min(ox, oz) + radius;
    }
    dx /= d;
    dz /= d;
    pos.x += dx * push;
    pos.z += dz * push;
    const into = vel.x * dx + vel.z * dz;
    if (into < 0) {
      vel.x -= dx * into;
      vel.z -= dz * into;
    }
  }
  const r = Math.hypot(pos.x, pos.z);
  if (r > world.radius) {
    pos.x *= world.radius / r;
    pos.z *= world.radius / r;
  }
}

/** 建物を傷つける。耐久が尽きると崩れ、通れるようになる */
export function hitBlock(world: World, b: Block, amount: number, pos: Vec3, events: GameEvent[]) {
  if (b.hp === undefined || b.hp <= 0 || amount <= 0) return;
  b.hp -= amount;
  if (b.hp > 0) return void events.push({ type: 'blockHit', block: b, pos, amount });
  world.blocks = world.blocks.filter((k) => k !== b);
  events.push({ type: 'blockDown', block: b });
}

/** a から b までの間に壁があるか */
export const blocked = (world: World, a: Vec3, b: Vec3) => !!wallBetween(world, a, b);
/** a から見て最初に当たる壁と、そこまでの割合 */
export function wallBetween(world: World, a: Vec3, b: Vec3): { block: Block; t: number } | null {
  let first: { block: Block; t: number } | null = null;
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
  const [x0, x1] = dx < 0 ? [b.x, a.x] : [a.x, b.x];
  const [z0, z1] = dz < 0 ? [b.z, a.z] : [a.z, b.z];
  let t0 = 0;
  let t1 = 1;
  const cut = (o: number, d: number, lo: number, hi: number) => {
    if (Math.abs(d) < 1e-9) {
      if (o < lo || o > hi) t0 = 2;
      return;
    }
    const p = (lo - o) / d;
    const q = (hi - o) / d;
    t0 = Math.max(t0, Math.min(p, q));
    t1 = Math.min(t1, Math.max(p, q));
  };
  for (const k of world.blocks) {
    // 線分を囲む四角の外にある建物は、当たりようがない
    if (k.x + k.hx < x0 || k.x - k.hx > x1 || k.z + k.hz < z0 || k.z - k.hz > z1) continue;
    t0 = 0;
    t1 = 1;
    cut(a.x, dx, k.x - k.hx, k.x + k.hx);
    cut(a.y, dy, 0, k.h);
    cut(a.z, dz, k.z - k.hz, k.z + k.hz);
    if (t0 <= t1 && (!first || t0 < first.t)) first = { block: k, t: t0 };
  }
  return first;
}
