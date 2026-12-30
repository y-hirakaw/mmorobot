import cfg from '../data/ruins.json';
import type { Vec3 } from './math';
import type { Block, World } from './world';

/**
 * 建物を迂回する道。地面を升目に分け、目的地から遠さを広げておき、低いほうへたどる。
 * 目的地が同じ升にいる間は使い回すので、敵が増えても重くならない
 */
interface Nav {
  /** 作ったときの建物の数。崩れて減ったら作り直す */
  walls: number;
  n: number;
  shut: Uint8Array;
  far: Uint16Array;
  goal: number;
}
const FAR = 65535;
const cache = new WeakMap<World, Map<number, Nav>>();

const inside = (b: Block, x: number, z: number, r: number) => Math.abs(x - b.x) < b.hx + r && Math.abs(z - b.z) < b.hz + r;

function navOf(world: World, r: number): Nav {
  let sizes = cache.get(world);
  if (!sizes) cache.set(world, (sizes = new Map()));
  const key = Math.round(r * 2);
  const old = sizes.get(key);
  if (old && old.walls === world.blocks.length) return old;
  const n = Math.ceil((world.radius * 2) / cfg.cell) + 1;
  const shut = new Uint8Array(n * n);
  const at = (i: number) => i * cfg.cell - world.radius;
  for (const b of world.blocks) {
    const lo = (v: number) => Math.max(0, Math.floor((v + world.radius) / cfg.cell));
    const hi = (v: number) => Math.min(n - 1, Math.ceil((v + world.radius) / cfg.cell));
    for (let j = lo(b.z - b.hz - r); j <= hi(b.z + b.hz + r); j++) for (let i = lo(b.x - b.hx - r); i <= hi(b.x + b.hx + r); i++) if (inside(b, at(i), at(j), r)) shut[j * n + i] = 1;
  }
  const nav: Nav = { walls: world.blocks.length, n, shut, far: new Uint16Array(n * n).fill(FAR), goal: -1 };
  sizes.set(key, nav);
  return nav;
}

const STEPS = [[1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5], [1, 1, 7], [1, -1, 7], [-1, 1, 7], [-1, -1, 7]];

/** 目的地からの遠さを、すべての升に書く */
function flood(nav: Nav, goal: number) {
  if (nav.goal === goal) return;
  nav.goal = goal;
  const { n, shut, far } = nav;
  far.fill(FAR);
  // 建物の上にいる相手へは、いちばん近い壁ぎわまで寄る
  let seeds = [goal];
  if (shut[goal]) {
    const seen = new Set(seeds);
    for (let depth = 0; depth < 12; depth++) {
      const next: number[] = [];
      for (const c of seeds) for (const [dx, dz] of STEPS.slice(0, 4)) {
        const [x, z] = [(c % n) + dx, Math.floor(c / n) + dz];
        const k = z * n + x;
        if (x < 0 || z < 0 || x >= n || z >= n || seen.has(k)) continue;
        seen.add(k);
        next.push(k);
      }
      const open = next.filter((k) => !shut[k]);
      seeds = open.length ? open : next;
      if (open.length) break;
    }
  }
  const buckets: number[][] = Array.from({ length: 8 }, () => []);
  for (const s of seeds) {
    far[s] = 0;
    buckets[0].push(s);
  }
  for (let d = 0, idle = 0; idle < 8 && d < FAR - 8; d++) {
    const list = buckets[d % 8];
    idle = list.length ? 0 : idle + 1;
    for (const c of list) {
      if (far[c] !== d) continue;
      const cx = c % n;
      const cz = (c - cx) / n;
      for (const [dx, dz, cost] of STEPS) {
        const [x, z] = [cx + dx, cz + dz];
        const k = z * n + x;
        if (x < 0 || z < 0 || x >= n || z >= n || shut[k] || far[k] <= d + cost) continue;
        // 角をかすめて斜めに抜けない
        if (dx && dz && (shut[cz * n + x] || shut[z * n + cx])) continue;
        far[k] = d + cost;
        buckets[(d + cost) % 8].push(k);
      }
    }
    list.length = 0;
  }
}

/** 幅 r の体で、a から b まで地面をまっすぐ歩けるか */
export function clearWalk(world: World, a: { x: number; z: number }, b: { x: number; z: number }, r: number): boolean {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  for (const k of world.blocks) {
    let t0 = 0;
    let t1 = 1;
    for (const [o, d, c, h] of [[a.x, dx, k.x, k.hx + r], [a.z, dz, k.z, k.hz + r]]) {
      if (Math.abs(d) < 1e-9) {
        if (Math.abs(o - c) >= h) t0 = 2;
      } else {
        const p = (c - h - o) / d;
        const q = (c + h - o) / d;
        t0 = Math.max(t0, Math.min(p, q));
        t1 = Math.min(t1, Math.max(p, q));
      }
    }
    if (t0 < t1) return false;
  }
  return true;
}

/** 目的地へ向かうとき、次に目指す向き。まっすぐ行けるか、道が無いときは null */
export function wayTo(world: World, from: Vec3, to: Vec3, r: number): { x: number; z: number } | null {
  if (!world.blocks.length || clearWalk(world, from, to, r * 0.8)) return null;
  const nav = navOf(world, r);
  const { n, far, shut } = nav;
  const cell = (v: number) => Math.max(0, Math.min(n - 1, Math.round((v + world.radius) / cfg.cell)));
  flood(nav, cell(to.z) * n + cell(to.x));
  const spot = (k: number) => ({ x: (k % n) * cfg.cell - world.radius, z: Math.floor(k / n) * cfg.cell - world.radius });
  // 壁ぎわで升の中に入りきらないときは、まわりのいちばん良い升から始める
  let at = cell(from.z) * n + cell(from.x);
  if (shut[at] || far[at] === FAR) {
    let best = -1;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const [x, z] = [(at % n) + i, Math.floor(at / n) + j];
      const k = z * n + x;
      if (x < 0 || z < 0 || x >= n || z >= n || shut[k] || far[k] === FAR) continue;
      if (best < 0 || far[k] + 6 * Math.hypot(i, j) < far[best] + 6 * Math.hypot((best % n) - (at % n), Math.floor(best / n) - Math.floor(at / n))) best = k;
    }
    if (best < 0) return null;
    at = best;
  }
  let goal = at;
  for (let i = 0; i < 14 && far[at] > 0; i++) {
    let next = at;
    for (const [dx, dz] of STEPS) {
      const [x, z] = [(at % n) + dx, Math.floor(at / n) + dz];
      const k = z * n + x;
      if (x < 0 || z < 0 || x >= n || z >= n || shut[k] || far[k] >= far[next]) continue;
      if (dx && dz && (shut[Math.floor(at / n) * n + x] || shut[z * n + (at % n)])) continue;
      next = k;
    }
    if (next === at) break;
    at = next;
    // 見通せるいちばん先の升を目指すと、角ばらずに歩く
    if (i === 0 || clearWalk(world, from, spot(at), r * 0.85)) goal = at;
  }
  const p = spot(goal);
  const d = Math.hypot(p.x - from.x, p.z - from.z);
  return d < 0.5 ? null : { x: (p.x - from.x) / d, z: (p.z - from.z) / d };
}
