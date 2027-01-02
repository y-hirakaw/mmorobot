import { wrapAngle } from './math';
import type { Vec3 } from './math';

/** 街の外側の段。角度は +Z が 0 で、+X の側へ増える。門の前だけは、床の高さのまま外へ抜ける */
export interface Terrace {
  /** 門の前の切り通しの、片側の幅 */
  cut: number;
  /** from より外が h の高さになる。内側から順に並べる */
  steps: { from: number; h: number }[];
  /** 段へ上がる坂。a[0] から a[1] へ、h[0] から h[1] まで上がる */
  ramps: { a: number[]; r: number[]; h: number[] }[];
  /** 見晴らし台 */
  decks: { a: number; at: number; r: number; h: number }[];
  /** 水路の内と外、滝の向き、畑の範囲。見た目だけ */
  water: number[];
  falls: number[];
  fields: number[][];
}
interface Ground { terrace?: Terrace; portals?: { x: number; z: number }[] }

const gateAt = (portals: { x: number; z: number }[], x: number, z: number, wide: number) => portals.some((p) => x * p.x + z * p.z > 0 && Math.abs(x * p.z - z * p.x) / Math.hypot(p.x, p.z) < wide);

/** 足の下の物。足音を変える */
export type Surface = 'stone' | 'soil' | 'bridge';
export function surfaceAt(g: Ground, x: number, z: number): Surface {
  const { terrace: t, portals = [] } = g;
  if (!t) return 'stone';
  const r = Math.hypot(x, z);
  if (r > t.water[0] && r < t.water[1]) return gateAt(portals, x, z, t.cut) ? 'bridge' : 'soil';
  const a = Math.atan2(x, z);
  const h = terraceAt(g, x, z);
  return t.steps.some((s) => s.h === h && r > s.from + BED[0] && r < s.from + (s === t.steps[0] ? BED[1] : BED[2])) && t.fields.some(([m, n]) => a > m && a < n) ? 'soil' : 'stone';
}
/** 段の縁から畑までと、1段目、2段目の畑の外側まで（m） */
export const BED = [2.2, 6.8, 8.6];

/** 水の音の近さ。水路のそばで 1、離れると 0。滝は広く届く */
export function waterNear({ terrace: t }: Ground, p: Vec3): number {
  if (!t) return 0;
  const r = Math.hypot(p.x, p.z);
  const brook = Math.hypot(Math.max(0, t.water[0] - r, r - t.water[1]), p.y) / 14;
  const fall = Math.min(...t.falls.map((a) => Math.hypot(p.x - Math.sin(a) * t.steps[0].from, p.z - Math.cos(a) * t.steps[0].from))) / 40;
  return Math.max(0, 0.5 * (1 - brook), 1 - fall);
}

/** 坂を上りきった所の、平らな踊り場の長さ（角度） */
export const LANDING = 0.05;
/** その場所の段の高さ */
export function terraceAt({ terrace: t, portals = [] }: Ground, x: number, z: number): number {
  if (!t) return 0;
  const r = Math.hypot(x, z);
  if (r < t.ramps[0].r[0]) return 0;
  const a = Math.atan2(x, z);
  let h = 0;
  t.steps.forEach((s, i) => {
    if (r >= s.from && !(i === 0 && r < t.steps[1].from && gateAt(portals, x, z, t.cut))) h = s.h;
  });
  for (const d of t.decks) if (Math.hypot(x - Math.sin(d.a) * d.at, z - Math.cos(d.a) * d.at) < d.r) h = d.h;
  for (const k of t.ramps) {
    const f = wrapAngle(a - k.a[0]) / (k.a[1] - k.a[0]);
    if (r >= k.r[0] && r < k.r[1] && f >= 0 && f <= 1 + LANDING / Math.abs(k.a[1] - k.a[0])) h = Math.max(h, k.h[0] + (k.h[1] - k.h[0]) * Math.min(1, f));
  }
  return h;
}

/** 段の壁から押し戻す。climb は乗り上げられる段差 */
export function keepOnTerrace(g: Ground, pos: Vec3, vel: Vec3, radius: number, climb: number) {
  if (!g.terrace || Math.hypot(pos.x, pos.z) + radius < g.terrace.ramps[0].r[0]) return;
  const wall = (x: number, z: number) => terraceAt(g, x, z) > pos.y + climb;
  // 壁の中に居るときは、段の上へ出す
  if (wall(pos.x, pos.z)) return void (pos.y = terraceAt(g, pos.x, pos.z));
  for (let n = 0; n < 3; n++) {
    let deep = 0;
    let [nx, nz] = [0, 0];
    for (let i = 0; i < 16; i++) {
      const [s, c] = [Math.sin((i / 8) * Math.PI), Math.cos((i / 8) * Math.PI)];
      for (let d = 0.2; d <= radius; d += 0.2) if (wall(pos.x + s * d, pos.z + c * d)) {
        if (radius - d > deep) [deep, nx, nz] = [radius - d, s, c];
        break;
      }
    }
    if (!deep) return;
    pos.x -= nx * deep;
    pos.z -= nz * deep;
    const into = Math.max(0, vel.x * nx + vel.z * nz);
    vel.x -= nx * into;
    vel.z -= nz * into;
  }
}
