export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const vec = (x = 0, y = 0, z = 0): Vec3 => ({ x, y, z });
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** フレームレートに依存しない追従係数。rate が大きいほど速く追いつく */
export const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** 角度を -π〜π に収める */
export function wrapAngle(a: number): number {
  const t = (a + Math.PI) % (Math.PI * 2);
  return (t < 0 ? t + Math.PI * 2 : t) - Math.PI;
}

/** from から to へ、最短の向きで最大 maxStep だけ回す */
export function turnToward(from: number, to: number, maxStep: number): number {
  return wrapAngle(from + clamp(wrapAngle(to - from), -maxStep, maxStep));
}

export const distXZ = (a: Pick<Vec3, 'x' | 'z'>, b: Pick<Vec3, 'x' | 'z'>) => Math.hypot(a.x - b.x, a.z - b.z);
export const dist = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** ヨー角ぶん回したローカル座標を、origin を基準にワールド座標へ直す */
export function toWorld(origin: Vec3, yaw: number, local: Vec3): Vec3 {
  const s = Math.sin(yaw);
  const c = Math.cos(yaw);
  return {
    x: origin.x + local.x * c + local.z * s,
    y: origin.y + local.y,
    z: origin.z - local.x * s + local.z * c,
  };
}

/** 再現できる乱数（mulberry32） */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
