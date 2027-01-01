import type { Block } from './world';

/** 薄い板が同じ向きで並ぶ土地の寸法。pitch は板どうしの間隔 [左右, 前後]、half は板の半分の幅 [厚み, 長さ] */
export interface Lattice {
  pitch: number[];
  half: number[];
  /** 高さの下限と幅。steps 段に丸める */
  height: number[];
  steps: number;
  /** 真ん中の通りの半分の幅 */
  lane: number;
  /** 通りの先に残る古い炉。板はここを避ける */
  relic: { z: number; r: number; h: number };
}

/** 板の高さ。乱数ではなく、ゆるい波を段に丸めて決める。計算で置かれた感じを出すため */
function tall(l: Lattice, i: number, k: number): number {
  const wave = (Math.sin(i * 0.7 + k * 0.45) + Math.sin(i * 0.31 - k * 0.83) + 2) / 4;
  return l.height[0] + (Math.round(wave * l.steps) / l.steps) * l.height[1];
}

/** 中心から from〜to の間に立つ板 */
export function plates(l: Lattice, from: number, to: number): Block[] {
  const out: Block[] = [];
  const nx = Math.ceil(to / l.pitch[0]);
  const nz = Math.ceil(to / l.pitch[1]);
  for (let i = -nx; i <= nx; i++) for (let k = -nz; k <= nz; k++) {
    if (!i) continue;
    const x = Math.sign(i) * (l.lane + (Math.abs(i) - 1) * l.pitch[0]);
    const z = (k + 0.5) * l.pitch[1];
    const r = Math.hypot(x, z);
    if (r < from || r >= to || Math.hypot(x, z - l.relic.z) < l.relic.r * 2.1) continue;
    out.push({ kind: 'plate', x, z, hx: l.half[0], hz: l.half[1], h: tall(l, i, k) });
  }
  return out;
}

/** 壁の無い水の塊が並ぶ土地の寸法。half は塊の半分の幅の下限と幅、salt は塩の塊の1辺 */
export interface Pools {
  pitch: number[];
  half: number[];
  height: number[];
  steps: number;
  lane: number;
  salt: number[];
  /** 水から舳先が突き出た船のある塊。通りの右側の、手前からの番号 */
  wreck: number;
}

const wave = (i: number, k: number) => (Math.sin(i * 1.3 + k * 0.7) + Math.sin(i * 0.6 - k * 1.1) + 2) / 4;
/** 中心から from〜to の間に積まれた水。ところどころを空けて、通り抜けられるようにする */
export function pools(l: Pools, from: number, to: number): Block[] {
  const out: Block[] = [];
  const step = (i: number, k: number) => Math.round(wave(i, k) * l.steps) / l.steps;
  const nx = Math.ceil(to / l.pitch[0]);
  const nz = Math.ceil(to / l.pitch[1]);
  for (let i = -nx; i <= nx; i++) for (let k = -nz; k <= nz; k++) {
    if (!i) continue;
    const s = Math.sign(i);
    const wreck = i === 1 && k === l.wreck;
    if (!wreck && (((i * 2 + k * 3) % 7) + 7) % 7 === 0) continue;
    const half = l.half[0] + step(k, i) * l.half[1];
    const x = s * (l.lane + half + (Math.abs(i) - 1) * l.pitch[0]);
    const z = (k + 0.5) * l.pitch[1];
    const r = Math.hypot(x, z);
    if (r < from || r >= to) continue;
    out.push({ kind: 'water', x, z, hx: half, hz: l.half[0] + step(i, k) * l.half[1], h: l.height[0] + (wreck ? 1 : step(i + 3, k)) * l.height[1] });
  }
  return out;
}
/** 水から抜けて育った塩。水の塊の、通り側の裾に寄り集まる */
export function salts(l: Pools, water: Block[]): Block[] {
  const [small, mid, big] = l.salt;
  return water.flatMap((b, n) => {
    if (n % 2 || Math.abs(b.x) > l.lane + l.pitch[0]) return [];
    const s = Math.sign(b.x);
    const x = b.x - s * (b.hx + 3.5);
    const z = b.z + b.hz * (n % 4 ? 0.62 : -0.5);
    return [[big, 0, 0], [mid, 4.4, 4.6], [small, 1, -5.2]].map(([a, dx, dz]) => ({ kind: 'salt', x: x - s * dx, z: z + dz, hx: a, hz: a, h: a * 1.8 }));
  });
}
/** 舳先を通りへ突き出した船のある塊 */
export const wreckOf = (l: Pools, water: Block[]) => water.find((b) => b.x > 0 && b.x < l.lane + l.half[0] + l.half[1] + 1 && Math.abs(b.z - (l.wreck + 0.5) * l.pitch[1]) < 1);
/** その舳先。宙にあるので、下はくぐれる */
export function prow(l: Pools, water: Block[]): Block[] {
  const b = wreckOf(l, water);
  return b ? [{ kind: 'prow', x: b.x - b.hx - 13, z: b.z - 2, hx: 13, hz: 5, base: b.h * 0.42, h: b.h * 0.42 + 15 }] : [];
}
