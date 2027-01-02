import type { PartId } from './enemy';
import type { Attr } from './damage';
import type { ShotKind } from './events';
import { type Vec3 } from './math';

export interface Shot {
  id: number;
  kind: ShotKind;
  pos: Vec3;
  vel: Vec3;
  life: number;
  damage: number;
  /** 自機の弾が狙っている敵と部位 */
  aim: { enemy: number; part: PartId } | null;
  homing: number;
  /** 敵ではなく、決まった場所へ曲がる弾の行き先（部品の箱） */
  spot?: Vec3;
  /** 自機のどちらの腕から撃ったか。術の弾は art、敵の弾は null */
  arm: 'armR' | 'armL' | 'art' | null;
  /** 着弾で爆発する半径 */
  blast: number;
  /** 弾の種類とは別に決まる属性。杖の弾など */
  attr?: Attr;
  /** 弾の大きさ（倍率）。当たりの広さにも効く */
  size: number;
  /** 種類とは別の見た目。part は、街の帯を流れるのと同じ部品、chick は束ね筒の小さい弾（core/arms/swarm.ts）、wave は飛ぶ斬り（core/kanade.ts） */
  look?: 'part' | 'chick' | 'wave';
  /** カナデの斉射で出した弾か。share は、全体の何分の1か */
  salvo?: { share: number };
  /** 何発も当たる技の、1回ごとの番号（core/use.ts） */
  use?: number;
}

/** 動く相手へ当てるための、着弾点の先読み */
export function leadPoint(from: Vec3, to: Vec3, vel: Vec3, speed: number): Vec3 {
  let p = to;
  for (let i = 0; i < 3; i++) {
    const t = Math.hypot(p.x - from.x, p.y - from.y, p.z - from.z) / speed;
    p = { x: to.x + vel.x * t, y: to.y + vel.y * t, z: to.z + vel.z * t };
  }
  return p;
}

export function velocityTo(from: Vec3, to: Vec3, speed: number, spread: number, rng: () => number): Vec3 {
  let x = to.x - from.x;
  let y = to.y - from.y;
  let z = to.z - from.z;
  const l = Math.hypot(x, y, z) || 1;
  const j = () => (rng() - 0.5) * 2 * spread;
  x = x / l + j();
  y = y / l + j();
  z = z / l + j();
  const m = speed / Math.hypot(x, y, z);
  return { x: x * m, y: y * m, z: z * m };
}

/** 線分 a→b が球に触れる位置（0〜1）。触れなければ null */
export function sweepSphere(a: Vec3, b: Vec3, c: Vec3, r: number): number | null {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const fx = a.x - c.x, fy = a.y - c.y, fz = a.z - c.z;
  const k = fx * fx + fy * fy + fz * fz - r * r;
  if (k <= 0) return 0;
  const A = dx * dx + dy * dy + dz * dz;
  const B = fx * dx + fy * dy + fz * dz;
  const D = B * B - A * k;
  if (A === 0 || D < 0) return null;
  const t = (-B - Math.sqrt(D)) / A;
  return t >= 0 && t <= 1 ? t : null;
}
