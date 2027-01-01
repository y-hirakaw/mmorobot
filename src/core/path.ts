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
  /** 広げ終えた遠さと、広げている途中の升。必要になったところまでしか広げない */
  done: number;
  idle: number;
  buckets: number[][];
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
    if (b.base) continue;
    const lo = (v: number) => Math.max(0, Math.floor((v + world.radius) / cfg.cell));
    const hi = (v: number) => Math.min(n - 1, Math.ceil((v + world.radius) / cfg.cell));
    for (let j = lo(b.z - b.hz - r); j <= hi(b.z + b.hz + r); j++) for (let i = lo(b.x - b.hx - r); i <= hi(b.x + b.hx + r); i++) if (inside(b, at(i), at(j), r)) shut[j * n + i] = 1;
  }
  // 外周を閉じておくと、広げるときに端を気にしなくて済む
  for (let i = 0; i < n; i++) shut[i] = shut[(n - 1) * n + i] = shut[i * n] = shut[i * n + n - 1] = 1;
  const nav: Nav = { walls: world.blocks.length, n, shut, far: new Uint16Array(n * n).fill(FAR), goal: -1, done: 0, idle: 0, buckets: [] };
  sizes.set(key, nav);
  return nav;
}

const STEPS = [[1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5], [1, 1, 7], [1, -1, 7], [-1, 1, 7], [-1, -1, 7]];

/** 目的地を決め直す。遠さは spread で広げる */
function aim(nav: Nav, goal: number) {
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
  nav.buckets = Array.from({ length: 8 }, () => []);
  nav.done = nav.idle = 0;
  for (const s of seeds) {
    far[s] = 0;
    nav.buckets[0].push(s);
  }
}

/** 遠さが d の升までを決める。広げきったら false */
function spread(nav: Nav): boolean {
  if (nav.idle >= 8 || nav.done >= FAR - 8) return false;
  const { n, shut, far, buckets } = nav;
  const d = nav.done++;
  const list = buckets[d % 8];
  nav.idle = list.length ? 0 : nav.idle + 1;
  const side = d + 5;
  const slant = d + 7;
  const near = buckets[side % 8];
  const wide = buckets[slant % 8];
  for (const c of list) {
    if (far[c] !== d) continue;
    const [e, w, s, u] = [c + 1, c - 1, c + n, c - n];
    // 目的地が外周の升のときだけ、範囲の外を指すことがある
    const [E, W, S, U] = [!shut[e], !shut[w], s < shut.length && !shut[s], u >= 0 && !shut[u]];
    if (E && far[e] > side) near.push(((far[e] = side), e));
    if (W && far[w] > side) near.push(((far[w] = side), w));
    if (S && far[s] > side) near.push(((far[s] = side), s));
    if (U && far[u] > side) near.push(((far[u] = side), u));
    // 角をかすめて斜めに抜けない
    if (E && S && !shut[s + 1] && far[s + 1] > slant) wide.push(((far[s + 1] = slant), s + 1));
    if (E && U && !shut[u + 1] && far[u + 1] > slant) wide.push(((far[u + 1] = slant), u + 1));
    if (W && S && !shut[s - 1] && far[s - 1] > slant) wide.push(((far[s - 1] = slant), s - 1));
    if (W && U && !shut[u - 1] && far[u - 1] > slant) wide.push(((far[u - 1] = slant), u - 1));
  }
  list.length = 0;
  return true;
}

/** 幅 r の体で、a から b まで地面をまっすぐ歩けるか */
export function clearWalk(world: World, a: { x: number; z: number }, b: { x: number; z: number }, r: number): boolean {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const [x0, x1] = dx < 0 ? [b.x, a.x] : [a.x, b.x];
  const [z0, z1] = dz < 0 ? [b.z, a.z] : [a.z, b.z];
  for (const k of world.blocks) {
    if (k.base) continue;
    const hx = k.hx + r;
    const hz = k.hz + r;
    // 線分を囲む四角の外にある建物は、当たりようがない
    if (k.x + hx <= x0 || k.x - hx >= x1 || k.z + hz <= z0 || k.z - hz >= z1) continue;
    let t0 = 0;
    let t1 = 1;
    if (Math.abs(dx) >= 1e-9) {
      const p = (k.x - hx - a.x) / dx;
      const q = (k.x + hx - a.x) / dx;
      t0 = Math.max(t0, Math.min(p, q));
      t1 = Math.min(t1, Math.max(p, q));
    }
    if (Math.abs(dz) >= 1e-9) {
      const p = (k.z - hz - a.z) / dz;
      const q = (k.z + hz - a.z) / dz;
      t0 = Math.max(t0, Math.min(p, q));
      t1 = Math.min(t1, Math.max(p, q));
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
  aim(nav, cell(to.z) * n + cell(to.x));
  const spot = (k: number) => ({ x: (k % n) * cfg.cell - world.radius, z: Math.floor(k / n) * cfg.cell - world.radius });
  // 壁ぎわで升の中に入りきらないときは、まわりのいちばん良い升から始める
  let at = cell(from.z) * n + cell(from.x);
  // 自分の升まで届いたら、そこで広げるのをやめる
  if (!shut[at]) while (far[at] >= nav.done && spread(nav));
  if (shut[at] || far[at] === FAR) {
    const around: number[] = [];
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const [x, z] = [(at % n) + i, Math.floor(at / n) + j];
      if (x >= 0 && z >= 0 && x < n && z < n && !shut[z * n + x]) around.push(z * n + x);
    }
    // まわりの升のどれかに届いたあと、比べ合いになりうる差（48）の分だけ余計に広げる
    const first = () => around.reduce((v, k) => Math.min(v, far[k]), FAR);
    while (first() + 48 >= nav.done && spread(nav));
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
