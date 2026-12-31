import * as THREE from 'three';
import cfg from '../data/people.json';
import type { Human } from '../core/human';
import { clamp, damp } from '../core/math';
import { asActor } from './layers';
import { box, paint, solid, toon } from './shapes';

type Geo = THREE.BufferGeometry;
type V = [number, number, number];
/** 高さ、横の半径、前後のずれ、前後の半径の比 */
type Row = [y: number, r: number, z?: number, flat?: number];

const dark = (c: string, k: number) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;
/** 断面を重ねた丸い形。open を書くと、正面をその角度（ラジアン）だけ空けた、厚みのある形になる */
function wrap(c: string, rows: Row[], { n = 12, flat = 0.8, open = 0, thick = 0.02, shade = 0.18 } = {}): Geo {
  const pos: number[] = [];
  const quad = (a: number[], b: number[], d: number[], e: number[]) => pos.push(...a, ...b, ...d, ...a, ...d, ...e);
  const ring = ([y, r, z = 0, f = flat]: Row, inset = 0) => Array.from({ length: open ? n + 1 : n }, (_, i) => {
    const a = open + (i / n) * (Math.PI * 2 - open * 2);
    return [Math.sin(a) * (r - inset), y, Math.cos(a) * (r * f - inset) + z];
  });
  const out = rows.map((r) => ring(r));
  const next = (i: number) => (open ? i + 1 : (i + 1) % n);
  for (let k = 0; k + 1 < out.length; k++) for (let i = 0; i < n; i++) quad(out[k][i], out[k][next(i)], out[k + 1][next(i)], out[k + 1][i]);
  if (open) {
    const inn = rows.map((r) => ring(r, thick));
    const last = out.length - 1;
    for (let k = 0; k < last; k++) {
      for (let i = 0; i < n; i++) quad(inn[k][i], inn[k + 1][i], inn[k + 1][i + 1], inn[k][i + 1]);
      quad(inn[k][0], out[k][0], out[k + 1][0], inn[k + 1][0]);
      quad(out[k][n], inn[k][n], inn[k + 1][n], out[k + 1][n]);
    }
    for (let i = 0; i < n; i++) {
      quad(out[0][i], inn[0][i], inn[0][i + 1], out[0][i + 1]);
      quad(out[last][i], out[last][i + 1], inn[last][i + 1], inn[last][i]);
    }
  } else {
    const mid = ([y, , z = 0]: Row) => [0, y, z];
    const [a, b] = [mid(rows[0]), mid(rows[rows.length - 1])];
    for (let i = 0; i < n; i++) {
      pos.push(...a, ...out[0][next(i)], ...out[0][i]);
      pos.push(...b, ...out[out.length - 1][i], ...out[out.length - 1][next(i)]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return paint(g, c, shade);
}
/** 2点を結ぶ、先の細い棒 */
const limb = (c: string, a: V, b: V, r: number, r2 = r, n = 8): Geo => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const g = new THREE.CylinderGeometry(r2, r, d.length(), n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return paint(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c, 0.12);
};
const ball = (c: string, r: number, [x, y, z]: V, sx = 1, sy = 1, sz = 1): Geo => paint(new THREE.IcosahedronGeometry(r, 1).scale(sx, sy, sz).translate(x, y, z), c, 0.12);
/** とがった毛束。根元 a から先 b へ細くなる */
const lock = (c: string, a: V, b: V, r: number): Geo => limb(c, a, b, r, 0.004, 5);

/** 顔の陰を、面ごとではなくなだらかにする。あごの下に、ひげのような陰を出さない */
function soft(g: Geo): Geo {
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i) * 1.1, Math.max(0.02, p.getY(i) - 0.06) * 0.5, p.getZ(i)).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/** 頭。首の付け根を原点に、正面は +Z。実際の人より少し大きくして、離れても表情が分かるようにする */
export function headOf(h: Human, phones = false): Geo[] {
  const skin = cfg.skin[h.skin].color;
  const hair = cfg.tint[h.tint].color;
  const deep = dark(hair, 0.72);
  const girl = h.shape === 'woman';
  const g: Geo[] = [
    limb(dark(skin, 0.86), [0, -0.07, -0.005], [0, 0.05, 0], girl ? 0.036 : 0.044),
    // あごへ細くなる顔
    soft(wrap(skin, [[0.014, 0.022, 0.05, 0.8], [0.034, girl ? 0.05 : 0.058, 0.03, 1], [0.075, girl ? 0.086 : 0.089, 0.012, 1.02], [0.13, 0.103, 0.002, 1.02], [0.2, 0.106, -0.002, 1.02], [0.26, 0.085, -0.006, 1.02], [0.29, 0.04, -0.01, 1.02]], { n: 16, shade: 0.06 })),
    ...[-1, 1].map((s) => ball(dark(skin, 0.92), 0.02, [s * 0.103, 0.115, -0.006], 0.55, 1.15, 0.8)),
    box(dark(skin, 0.84), 0.01, 0.012, 0.012, 0, 0.088, 0.104),
    box('#a65a4a', girl ? 0.022 : 0.028, 0.0055, 0.006, 0, 0.056, 0.0935),
  ];
  // 目。白目、瞳、光、上まつげの順に手前へ重ねる
  const iris = '#3f6f8c';
  const { eyes } = h;
  const tall = eyes === 'round' ? 0.052 : eyes === 'sharp' ? 0.036 : 0.038;
  const wide = eyes === 'sharp' ? 0.043 : 0.04;
  for (const s of [-1, 1]) {
    const eye: Geo[] = [
      box('#f7f4ee', wide, tall, 0.006, 0, 0, 0), box(iris, 0.0285, tall * 0.96, 0.006, -s * 0.0035, -0.001, 0.0025), box('#16181f', 0.0165, tall * 0.66, 0.006, -s * 0.0035, 0.003, 0.0045),
      box('#ffffff', 0.009, 0.0105, 0.005, 0.0045 - s * 0.0035, tall * 0.24, 0.0072),
      box('#1c1718', wide + 0.007, girl ? 0.0085 : 0.0065, 0.009, s * 0.001, tall / 2 + (eyes === 'calm' ? -0.002 : 0.002), 0.003),
    ];
    if (girl) eye.push(box('#1c1718', 0.01, 0.006, 0.008, s * (wide / 2 + 0.004), tall / 2 + 0.005, 0.001));
    const brow = box(deep, wide + 0.004, 0.0075, 0.006, 0, tall / 2 + 0.022, 0.003);
    brow.rotateZ(s * (eyes === 'sharp' ? 0.24 : eyes === 'calm' ? -0.12 : -0.04));
    const tilt = s * (eyes === 'sharp' ? 0.12 : eyes === 'calm' ? -0.09 : 0);
    g.push(...[...eye, brow].map((k) => k.rotateZ(tilt).rotateY(s * 0.32).translate(s * 0.0425, 0.118, 0.0955)));
  }
  if (girl) g.push(...[-1, 1].map((s) => box('#e58f7c', 0.024, 0.009, 0.004, 0, 0, 0).rotateY(s * 0.5).translate(s * 0.062, 0.081, 0.0885)));
  // 髪。後ろ頭と前髪は共通で、長さと束で変える
  const back = (rows: Row[], open = 1.02, thick = 0.03) => wrap(hair, rows, { n: 16, flat: 1.03, open, thick });
  const crown = (r = 0.119) => wrap(hair, [[0.198, r, -0.008, 1.03], [0.245, r * 0.955, -0.008, 1.03], [0.285, r * 0.72, -0.01, 1.03], [0.312, r * 0.32, -0.012, 1.03]], { n: 16 });
  const fringe = (list: [x: number, y: number, r?: number][], z = 0.113) => list.map(([x, y, r = 0.024], i) => lock(i % 2 ? hair : dark(hair, 0.88), [x * 0.8, 0.262, 0.072 - Math.abs(x) * 0.25], [x * 1.12, y, z - Math.abs(x) * 0.36], r));
  if (h.hair === 'short') {
    g.push(crown(), back([[0.05, 0.088, -0.022], [0.1, 0.112, -0.012], [0.2, 0.12, -0.008]], 1.25), ...fringe([[-0.09, 0.15], [-0.055, 0.172], [-0.015, 0.16, 0.027], [0.03, 0.178], [0.07, 0.165], [0.098, 0.14]]));
    for (const [x, y, z, tx, ty, tz] of [[0, 0.3, -0.03, 0.03, 0.345, -0.07], [-0.05, 0.28, -0.04, -0.09, 0.32, -0.08], [0.06, 0.27, -0.04, 0.11, 0.3, -0.07], [0, 0.23, -0.1, 0.01, 0.23, -0.16], [-0.06, 0.18, -0.09, -0.09, 0.15, -0.135], [0.06, 0.17, -0.09, 0.085, 0.135, -0.13], [0, 0.12, -0.1, 0, 0.07, -0.125]]) g.push(lock(hair, [x, y, z], [tx, ty, tz], 0.034));
  } else if (h.hair === 'crop') {
    // 横と後ろは地肌が透けるほど短く、上だけ残す
    const skinny = `#${new THREE.Color(hair).lerp(new THREE.Color(skin), 0.3).getHexString()}`;
    g.push(wrap(skinny, [[0.07, 0.096, -0.016], [0.13, 0.108, -0.008], [0.225, 0.111, -0.006]], { n: 16, flat: 1.03, open: 1.32, thick: 0.02 }));
    g.push(wrap(hair, [[0.208, 0.113, -0.004, 1.05], [0.27, 0.113, 0.002, 1.05], [0.318, 0.09, 0.012, 1.05], [0.334, 0.04, 0.016, 1.05]], { n: 14 }), ...[-0.07, -0.025, 0.025, 0.07].map((x, i) => lock(hair, [x, 0.27, 0.075], [x * 0.8 + 0.02, 0.33 - (i % 2) * 0.012, 0.125], 0.034)));
  } else if (h.hair === 'curl') {
    const at: V[] = [];
    for (const [y, r, n, off] of [[0.29, 0.05, 5, 0], [0.245, 0.1, 9, 0.3], [0.19, 0.118, 9, 0], [0.135, 0.114, 7, 0.4]] as const) for (let i = 0; i < n; i++) {
      const a = off + (i / n) * Math.PI * 2;
      const front = Math.cos(a) > 0.45;
      if (front && y < 0.22) continue;
      at.push([Math.sin(a) * r, y + (front ? -0.012 : 0), Math.cos(a) * r - 0.006]);
    }
    g.push(crown(0.112), back([[0.09, 0.104, -0.014], [0.2, 0.112, -0.008]], 1.3), ...at.map((p, i) => ball(i % 3 ? hair : dark(hair, 0.86), 0.041 + (i % 4) * 0.003, p)));
  } else if (h.hair === 'bob') {
    g.push(crown(0.122), back([[0.018, 0.118, -0.014], [0.05, 0.136, -0.012], [0.12, 0.13, -0.01], [0.2, 0.123, -0.008]], 0.86), ...fringe([[-0.1, 0.12, 0.022], [-0.068, 0.166], [-0.032, 0.163, 0.026], [0.006, 0.166, 0.026], [0.044, 0.163, 0.026], [0.078, 0.166], [0.104, 0.12, 0.022]]));
  } else if (h.hair === 'long') {
    g.push(crown(0.122), back([[-0.27, 0.075, -0.078, 0.5], [-0.12, 0.128, -0.062, 0.62], [0.0, 0.134, -0.034, 0.84], [0.12, 0.128, -0.012], [0.2, 0.123, -0.008]], 1.0), ...fringe([[-0.075, 0.158], [-0.04, 0.17, 0.026], [0, 0.163, 0.026], [0.042, 0.172, 0.026], [0.078, 0.158]]));
    for (const s of [-1, 1]) g.push(lock(hair, [s * 0.1, 0.2, 0.05], [s * 0.108, -0.06, 0.066], 0.026));
  } else {
    g.push(crown(), back([[0.07, 0.098, -0.02], [0.12, 0.114, -0.01], [0.2, 0.12, -0.008]], 1.22), ...fringe([[-0.076, 0.156], [-0.04, 0.172, 0.026], [0.002, 0.16, 0.026], [0.044, 0.174, 0.026], [0.08, 0.158]]));
    for (const s of [-1, 1]) g.push(lock(hair, [s * 0.1, 0.2, 0.045], [s * 0.107, 0.03, 0.062], 0.019));
    // 高い位置で結んだ尾
    g.push(ball(cfg.cloth[h.cloth].color, 0.03, [0, 0.235, -0.128], 1.1, 1, 0.8), limb(hair, [0, 0.24, -0.13], [0, 0.2, -0.2], 0.03, 0.05), limb(hair, [0, 0.205, -0.196], [0, 0.03, -0.205], 0.05, 0.044), lock(hair, [0, 0.035, -0.205], [0.012, -0.13, -0.165], 0.044));
  }
  if (phones) for (const s of [-1, 1]) g.push(box('#22262c', 0.045, 0.1, 0.085, s * 0.134, 0.12, -0.004), box('#ff6a4a', 0.012, 0.035, 0.035, s * 0.16, 0.12, -0.004), limb('#22262c', [s * 0.134, 0.16, -0.004], [s * 0.1, 0.29, -0.004], 0.014), limb('#22262c', [s * 0.1, 0.29, -0.004], [0, 0.338, -0.004], 0.014));
  return g;
}

/** 一覧に出す、胸から上 */
export const buildBust = (h: Human) => new HumanView(h).bust();

/** 頭の大きさ。5頭身半くらいにして、離れても顔と髪で見分けられるようにする */
export const HEAD = 1.3;
const THIGH = 0.37;
const SHIN = 0.36;
const SOLE = 0.075;
const UPPER = 0.255;
/** 体の動かし方。reach は両手を前の机へ、hang は片手で綱につかまる */
export type HumanPose = 'stand' | 'sit' | 'desk' | 'hang';
interface Limb { a: THREE.Group; b: THREE.Group }

/** 乗り手1人。正面は +Z、単位はメートル。歩きは速さから足の運びを決める */
export class HumanView {
  readonly root = new THREE.Group();
  pose: HumanPose = 'stand';
  /** 横を向く、うなずくなど、外から足す頭の向き */
  look = { x: 0, y: 0 };
  private readonly torso = new THREE.Group();
  private readonly neck = new THREE.Group();
  private readonly legs: Limb[];
  private readonly arms: Limb[];
  private readonly tails = new THREE.Group();
  private phase = 0;
  private pace = 0;
  private readonly beat = Math.random() * 6;
  private readonly head: THREE.Object3D;

  constructor(h: Human, phones = false) {
    const mat = toon();
    const girl = h.shape === 'woman';
    const cloth = cfg.cloth[h.cloth].color;
    const skin = cfg.skin[h.skin].color;
    const { wear } = h;
    const under = wear === 'hoodie' ? cloth : h.cloth === 'ink' ? '#b9b3a2' : '#2f343c';
    const pants = h.cloth === 'ink' ? '#5a6170' : '#33394a';
    const trim = dark(cloth, 0.72);
    const up: Geo[] = [];
    const torso: Row[] = girl
      ? [[-0.08, 0.142], [0.0, 0.14], [0.13, 0.118], [0.26, 0.138, 0.012], [0.35, 0.148, 0.012], [0.425, 0.142], [0.475, 0.09], [0.5, 0.05]]
      : [[-0.08, 0.142], [0.0, 0.142], [0.13, 0.148], [0.28, 0.172, 0.006], [0.38, 0.182, 0.004], [0.44, 0.17], [0.485, 0.1], [0.51, 0.055]];
    const fat = (k: number): Row[] => torso.map(([y, r, z = 0]) => [y, r + k, z]);
    if (wear === 'hoodie') {
      up.push(wrap(cloth, fat(0.022), { n: 14, flat: 0.72 }), wrap(trim, [[-0.095, girl ? 0.158 : 0.16], [-0.04, girl ? 0.168 : 0.169]], { n: 14, flat: 0.73 }));
      up.push(box(trim, 0.17, 0.1, 0.03, 0, 0.03, girl ? 0.108 : 0.115, 0.76), limb('#f1ece0', [-0.032, 0.45, 0.112], [-0.036, 0.31, 0.158], 0.006), limb('#f1ece0', [0.032, 0.45, 0.112], [0.036, 0.33, 0.158], 0.006));
      // 首の後ろに落ちたフード
      up.push(wrap(cloth, [[0.4, 0.11, -0.085, 0.62], [0.455, 0.142, -0.07, 0.7], [0.51, 0.118, -0.055, 0.78]], { n: 14, open: 0.95, thick: 0.03 }));
    } else {
      up.push(wrap(under, torso, { n: 14, flat: 0.72 }), box('#1d2025', girl ? 0.27 : 0.285, 0.035, 0.205, 0, -0.045, 0), box('#d9b45a', 0.035, 0.03, 0.012, 0, -0.045, 0.106));
      const low = wear === 'jacket' ? 0.05 : -0.08;
      const rows = fat(0.03).filter(([y]) => y >= low && y < 0.46);
      const ends: Row[] = [[low - 0.005, (rows[0][1] as number) + 0.004, 0], ...rows, [0.475, 0.115, -0.012]];
      up.push(wrap(cloth, ends, { n: 14, flat: 0.76, open: 0.42, thick: 0.02 }));
      up.push(wrap(trim, wear === 'jacket' ? [[0.45, 0.098, -0.008], [0.53, 0.09, -0.012]] : [[0.43, 0.118, -0.01], [0.55, 0.126, -0.024]], { n: 14, flat: 0.86, open: 0.72, thick: 0.018 }));
      if (wear === 'jacket') {
        up.push(wrap(trim, [[0.02, rows[0][1] + 0.006], [0.075, rows[0][1] + 0.008]], { n: 14, flat: 0.77, open: 0.42, thick: 0.02 }));
        // 肩の線と、背中の札
        for (const s of [-1, 1]) up.push(box('#f1ece0', 0.05, 0.016, 0.13, s * (girl ? 0.118 : 0.142), girl ? 0.468 : 0.48, 0));
        up.push(box('#f1ece0', 0.12, 0.05, 0.01, 0, 0.32, girl ? -0.128 : -0.15));
      } else for (const s of [-1, 1]) up.push(box('#d9b45a', 0.016, 0.016, 0.012, s * 0.085, 0.25, 0.124), box('#d9b45a', 0.016, 0.016, 0.012, s * 0.085, 0.12, 0.112));
    }
    this.torso.add(solid(up, mat), this.neck);
    this.neck.position.set(0, 0.55, 0);
    this.head = solid(headOf(h, phones), mat);
    // 髪の影が顔に落ちると、傷のような筋になる
    this.head.receiveShadow = false;
    this.head.scale.setScalar(HEAD);
    this.neck.add(this.head);
    // コートの裾。歩くと後ろへなびく
    if (wear === 'coat') {
      this.tails.add(solid([wrap(cloth, [[-0.5, girl ? 0.25 : 0.24, -0.02], [-0.25, 0.205, -0.008], [0, girl ? 0.176 : 0.178]], { n: 14, flat: 0.8, open: 0.42, thick: 0.018 }), wrap(trim, [[-0.52, girl ? 0.256 : 0.246, -0.021], [-0.46, girl ? 0.245 : 0.236, -0.018]], { n: 14, flat: 0.81, open: 0.42, thick: 0.02 })], mat));
      this.tails.position.y = -0.075;
      this.torso.add(this.tails);
    }
    const joint = (parent: THREE.Object3D, x: number, y: number, len: number, a: Geo[], b: Geo[]): Limb => {
      const p = new THREE.Group();
      const q = new THREE.Group();
      p.position.set(x, y, 0);
      q.position.y = -len;
      p.add(solid(a, mat), q);
      q.add(solid(b, mat));
      parent.add(p);
      return { a: p, b: q };
    };
    const sleeve = wear === 'hoodie' ? 0.05 : wear === 'jacket' ? 0.052 : 0.054;
    const thin = girl ? 0.9 : 1;
    this.arms = [-1, 1].map((s) => joint(this.torso, s * (girl ? 0.158 : 0.19), 0.415, UPPER,
      [ball(cloth, sleeve * 1.12 * thin, [0, 0, 0]), limb(cloth, [0, 0, 0], [s * 0.01, -UPPER, 0], sleeve * thin, sleeve * 0.88 * thin)],
      [ball(cloth, sleeve * 0.88 * thin, [0, 0, 0]), limb(cloth, [0, 0, 0], [0, -0.19, 0], sleeve * 0.88 * thin, sleeve * 0.78 * thin), limb(trim, [0, -0.185, 0], [0, -0.22, 0], sleeve * 0.86 * thin, sleeve * 0.84 * thin), box(skin, 0.045, 0.075, 0.058, 0, -0.255, 0.004, 0.86), box(skin, 0.018, 0.045, 0.02, -s * 0.018, -0.24, 0.034)]));
    const shoe = h.cloth === 'ink' ? '#d8d4c8' : wear === 'hoodie' ? '#ece8dc' : '#22252b';
    this.legs = [-1, 1].map((s) => joint(this.root, s * 0.078, 0, THIGH,
      [limb(pants, [0, 0.04, 0], [0, -THIGH, 0], 0.082 * (girl ? 1 : 1.02), 0.058)],
      [ball(pants, 0.057, [0, 0, 0]), limb(pants, [0, 0, 0], [0, -SHIN + 0.02, 0], 0.057, wear === 'hoodie' ? 0.048 : 0.044),
        ...(wear === 'hoodie' ? [] : [limb(shoe, [0, -SHIN + 0.16, 0], [0, -SHIN - 0.01, 0], 0.056, 0.05)]),
        box(shoe, 0.088, 0.062, 0.2, 0, -SHIN - 0.034, 0.036, 0.84), box(wear === 'hoodie' ? cloth : '#4a4e57', 0.092, 0.022, 0.212, 0, -SHIN - SOLE + 0.011, 0.036)]));
    this.root.add(this.torso);
    this.root.scale.setScalar(girl ? 0.9 : 0.96);
    asActor(this.root);
    this.update(0, 0);
  }

  at(x: number, z: number, yaw = 0, y = 0) {
    this.root.position.set(x, y, z);
    this.root.rotation.y = yaw;
    return this;
  }
  /** 腰から下と腕を外した、一覧用の胸像 */
  bust() {
    for (const l of this.legs) l.a.removeFromParent();
    this.tails.removeFromParent();
    this.neck.rotation.set(0, 0, 0);
    return this.root;
  }

  /** speed は地面を進む速さ（m/秒）。足が地面に着いたら true */
  update(dt: number, time: number, speed = 0): boolean {
    const { pose, legs, arms, torso, neck, tails } = this;
    this.pace += (speed - this.pace) * damp(12, dt);
    const go = pose === 'stand' ? clamp(this.pace / 4, 0, 1) : 0;
    const run = clamp((this.pace - 5) / 4, 0, 1);
    const was = this.phase;
    // 速いほど1歩を大きくし、足が滑って見えないようにする
    this.phase += (this.pace * dt * Math.PI) / (0.95 + run * 0.75 + (1 - go) * 0.3);
    const breath = Math.sin(time * 1.7 + this.beat);
    let low = 0;
    [-1, 1].forEach((s, i) => {
      const w = Math.sin(this.phase + (i ? Math.PI : 0));
      const lift = Math.max(0, Math.cos(this.phase + (i ? Math.PI : 0)));
      const { a, b } = legs[i];
      let thigh = -w * (0.52 + run * 0.4) * go - run * 0.12;
      let knee = lift * (0.75 + run * 1.05) * go + 0.08 * go;
      let out = s * 0.035 * (1 - go);
      let up = 0;
      let side = s * (0.09 + 0.05 * run);
      let bend = -0.14 - go * 0.22 - run * 1.15;
      if (pose === 'sit' || pose === 'desk') {
        [thigh, knee, out] = [-Math.PI / 2 + 0.04, Math.PI / 2 - 0.04, s * 0.09];
        [up, side, bend] = pose === 'desk' ? [-0.62, s * 0.06, -1.02] : [-0.42, -s * 0.1, -0.78];
      } else if (pose === 'hang') {
        [thigh, knee] = i ? [-0.55, 1.0] : [0.06, 0.22];
        [up, side, bend] = i ? [-2.95, 0.12, -0.18] : [0.1, -0.24, -0.35];
      } else up = w * (0.45 + run * 0.5) * go + breath * 0.012;
      a.rotation.set(thigh, 0, out);
      b.rotation.x = knee;
      arms[i].a.rotation.set(up, 0, side);
      arms[i].b.rotation.set(bend, 0, pose === 'sit' ? -s * 0.35 : 0);
      low = Math.max(low, THIGH * Math.cos(thigh) + SHIN * Math.cos(thigh + knee) + SOLE);
    });
    // 低いほうの足が地面に着く高さに、腰を置く。走ると両足が離れる一瞬がある
    const hip = low + run * Math.abs(Math.cos(this.phase)) * 0.05;
    for (const l of legs) l.a.position.y = hip;
    torso.position.y = hip + 0.045;
    torso.rotation.set((pose === 'desk' ? 0.1 : 0) + go * 0.05 + run * 0.17 + breath * 0.008, Math.sin(this.phase) * 0.1 * go, pose === 'stand' ? (1 - go) * 0.02 : 0);
    neck.rotation.set(-torso.rotation.x * 0.7 + breath * 0.012 + this.look.x, -torso.rotation.y * 0.8 + Math.sin(time * 0.37 + this.beat) * 0.07 * (1 - go) + this.look.y, 0);
    tails.rotation.x = pose === 'sit' || pose === 'desk' ? -0.9 : 0.05 + go * 0.12 + run * 0.35 + Math.sin(this.phase * 2) * 0.05 * go;
    tails.visible = pose !== 'sit' && pose !== 'desk';
    return go > 0.4 && Math.floor(was / Math.PI) !== Math.floor(this.phase / Math.PI);
  }
}
