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
