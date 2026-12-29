import cfg from '../data/world.json';
import { clamp, makeRng, type Vec3 } from './math';

/** 軸に沿った直方体の障害物。上に乗れる */
export interface Block {
  x: number;
  z: number;
  hx: number;
  hz: number;
  h: number;
}

export interface World {
  radius: number;
  blocks: Block[];
  /** 拠点。中にいる間は敵に狙われず、積荷を下ろせる */
  base?: { x: number; z: number; r: number };
}

/** clear で渡した場所の周りには障害物を置かない */
export function createWorld(clear: { x: number; z: number; r: number }[] = []): World {
  const rng = makeRng(cfg.seed);
  const range = ([a, b]: number[]) => a + rng() * (b - a);
  const blocks: Block[] = [];
  for (let i = 0; i < cfg.clusters; i++) {
    const angle = rng() * Math.PI * 2;
    const r = cfg.clearRadius + 20 + Math.sqrt(rng()) * (cfg.radius - cfg.clearRadius - 30);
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
      const spots = [{ x: 0, z: 0, r: cfg.clearRadius }, ...clear];
      if (spots.every((s) => Math.hypot(b.x - s.x, b.z - s.z) - size > s.r)) blocks.push(b);
    }
  }
  return { radius: cfg.radius, blocks, base: { x: 0, z: 0, r: cfg.baseRadius } };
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
export function collide(world: World, pos: Vec3, vel: Vec3, radius: number): void {
  for (const b of world.blocks) {
    if (pos.y >= b.h - STEP) continue;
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

/** a から b までの間に壁があるか */
export function blocked(world: World, a: Vec3, b: Vec3): boolean {
  for (const k of world.blocks) {
    let t0 = 0;
    let t1 = 1;
    const axes: [number, number, number, number][] = [
      [a.x, b.x - a.x, k.x - k.hx, k.x + k.hx],
      [a.y, b.y - a.y, 0, k.h],
      [a.z, b.z - a.z, k.z - k.hz, k.z + k.hz],
    ];
    for (const [o, d, lo, hi] of axes) {
      if (Math.abs(d) < 1e-9) {
        if (o < lo || o > hi) t0 = 2;
      } else {
        const p = (lo - o) / d;
        const q = (hi - o) / d;
        t0 = Math.max(t0, Math.min(p, q));
        t1 = Math.min(t1, Math.max(p, q));
      }
    }
    if (t0 <= t1) return true;
  }
  return false;
}
