import type { Block } from './world';

/** 作りかけの機械と部品を運ぶ、動く床の帯。vz の向きと速さ（m/秒）で、上に立つ物を運ぶ */
export interface Belt { x: number; z: number; hx: number; hz: number; vz: number }

/** 同じ大きさの棟が並び、あいだの通りを帯が走る土地の寸法 */
export interface Yard {
  /** 棟どうしの間隔 [左右, 前後] */
  pitch: number[];
  /** 棟の半分の幅 [左右, 前後] */
  half: number[];
  /** 高さの下限と幅。steps 段に丸める */
  height: number[];
  steps: number;
  /** 帯の半分の幅と速さ */
  belt: number;
  speed: number;
}

const wave = (i: number, k: number) => (Math.sin(i * 1.1 + k * 0.6) + Math.sin(i * 0.4 - k * 1.3) + 2) / 4;
/** 棟の列の番号から、中心の x。0 の通りを挟んで左右に並ぶ */
const column = (y: Yard, i: number) => (i - Math.sign(i) * 0.5) * y.pitch[0];

/** 中心から from〜to の間に建つ棟。ところどころを空けて、広場にする */
export function sheds(y: Yard, from: number, to: number): Block[] {
  const out: Block[] = [];
  const nx = Math.ceil(to / y.pitch[0]) + 1;
  const nz = Math.ceil(to / y.pitch[1]);
  for (let i = -nx; i <= nx; i++) for (let k = -nz; k <= nz; k++) {
    if (!i || (((i * 3 + k * 2) % 9) + 9) % 9 === 4) continue;
    const [x, z] = [column(y, i), (k + 0.5) * y.pitch[1]];
    const r = Math.hypot(x, z);
    if (r < from || r >= to) continue;
    out.push({ kind: 'shed', x, z, hx: y.half[0], hz: y.half[1], h: y.height[0] + (Math.round(wave(i, k) * y.steps) / y.steps) * y.height[1] });
  }
  return out;
}

/** 通りを走る帯。隣の通りとは逆へ流れる */
export function belts(y: Yard, radius: number, reach = radius): Belt[] {
  const n = Math.ceil(reach / y.pitch[0]);
  return Array.from({ length: n * 2 + 1 }, (_, j) => j - n).flatMap((i) => {
    const x = i * y.pitch[0];
    const hz = Math.sqrt(Math.max(0, (reach - 8) ** 2 - x * x));
    return hz > y.pitch[1] ? [{ x, z: 0, hx: y.belt, hz, vz: (i % 2 ? 1 : -1) * y.speed }] : [];
  });
}

/** その場所の帯が、立っている物を運ぶ速さ。帯の外と、宙に居る間は 0 */
export function carryAt(list: Belt[] | undefined, p: { x: number; y: number; z: number }): number {
  if (!list || p.y > 0.6) return 0;
  return list.find((b) => Math.abs(p.x - b.x) < b.hx && Math.abs(p.z - b.z) < b.hz)?.vz ?? 0;
}
