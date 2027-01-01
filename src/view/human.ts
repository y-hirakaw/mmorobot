import * as THREE from 'three';
import { hipAt, legAt, strideOf, type Leg } from './gait';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import cfg from '../data/people.json';
import type { Human } from '../core/human';
import { clamp, damp } from '../core/math';
import { faceMap, type Mood } from './humanFace';
import { asActor } from './layers';
import { paint, solid } from './shapes';

type Geo = THREE.BufferGeometry;
type V = [number, number, number];
/** 断面1つ。高さ、横の半径、前と後ろの半径、前後のずれ、角ばり具合（2 で楕円） */
type Row = [y: number, w: number, f: number, b: number, z?: number, e?: number];

export const mixed = (c: string, d: string, k: number) => `#${new THREE.Color(c).lerp(new THREE.Color(d), k).getHexString()}`;
/** 影の色。黒を足すのではなく、青紫へ寄せながら暗くする */
const deep = (c: string, k = 0.62) => mixed(`#${new THREE.Color(c).multiplyScalar(k).getHexString()}`, '#2b2450', 0.14);

/** 断面を積んだ形。open を書くと、正面をその角度だけ空ける */
function skinOf(rows: Row[], n = 16, open = 0): Geo {
  const pos: number[] = [];
  const rings = rows.map(([y, w, f, b, z = 0, e = 2]) => Array.from({ length: n + 1 }, (_, i): V => {
    const a = open + (i / n) * (Math.PI * 2 - open * 2);
    const [s, c] = [Math.sin(a), Math.cos(a)];
    return [Math.sign(s) * Math.abs(s) ** (2 / e) * w, y, Math.sign(c) * Math.abs(c) ** (2 / e) * (c > 0 ? f : b) + z];
  }));
  const quad = (a: V, b: V, c: V, d: V) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) {
    quad(rings[k][i], rings[k][i + 1], rings[k + 1][i + 1], rings[k + 1][i]);
    if (open) quad(rings[k][i + 1], rings[k][i], rings[k + 1][i], rings[k + 1][i + 1]);
  }
  if (!open) for (const k of [0, rings.length - 1]) {
    const m: V = [0, rows[k][0], rows[k][4] ?? 0];
    for (let i = 0; i < n; i++) k ? pos.push(...m, ...rings[k][i], ...rings[k][i + 1]) : pos.push(...m, ...rings[k][i + 1], ...rings[k][i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
/** 法線を、中心から外向きの丸みへ寄せる。面ごとの陰が消え、1つの塊に見える */
function puff(g: Geo, c: V, s: V, k: number): Geo {
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const v = new THREE.Vector3();
  const o = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.set((p.getX(i) - c[0]) * s[0], (p.getY(i) - c[1]) * s[1], (p.getZ(i) - c[2]) * s[2]).normalize();
    o.fromBufferAttribute(n, i).lerp(v, k).normalize();
    n.setXYZ(i, o.x, o.y, o.z);
  }
  return g;
}

const ramps = new Map<number, THREE.DataTexture>();
/** 陰が1段だけの材質。painter は、不透明度を少し下げた所には網点をかけない */
export function calm(low: number, extra: THREE.MeshToonMaterialParameters = {}) {
  let ramp = ramps.get(low);
  if (!ramp) {
    ramps.set(low, (ramp = new THREE.DataTexture(new Uint8Array([low, 255]), 2, 1, THREE.RedFormat)));
    ramp.needsUpdate = true;
  }
  const m = new THREE.MeshToonMaterial({ gradientMap: ramp, ...extra });
  m.onBeforeCompile = (s) => (s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor *= 0.97;'));
  return m;
}

/** 髪の塊の中心 */
const C: V = [0, 0.14, -0.01];
/** 髪の色。輪の照りと、内側の暗さを、面ごとに塗る */
function tone(g: Geo, color: string, band = true): Geo {
  const f = paint(g, color, 0);
  const p = f.getAttribute('position');
  const c = f.getAttribute('color');
  const base = new THREE.Color(color);
  const shine = base.clone().multiplyScalar(1.45).lerp(new THREE.Color('#cfe0ff'), 0.02);
  const under = new THREE.Color(deep(color, 0.74));
  for (let i = 0; i < p.count; i += 3) {
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const r = Math.hypot((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3 + 0.01);
    const k = band && y > 0.196 && y < 0.226 ? shine : r < 0.1 && y < 0.2 ? under : base;
    for (let j = i; j < i + 3; j++) c.setXYZ(j, k.r, k.g, k.b);
  }
  return puff(f, C, [1, 0.8, 1], 0.75);
}
/** 平たく曲がった毛束。根元 a から、m に引かれて、先 b でとがる */
function tuft(color: string, a: V, m: V, b: V, w: number, t = 0.012, seg = 5): Geo {
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3(...m), new THREE.Vector3(...b));
  const rings = Array.from({ length: seg + 1 }, (_, i) => {
    const u = i / seg;
    const p = curve.getPoint(u);
    const d = curve.getTangent(u);
    const out = p.clone().sub(new THREE.Vector3(...C));
    out.y *= 0.4;
    out.addScaledVector(d, -out.dot(d)).normalize();
    const side = new THREE.Vector3().crossVectors(d, out).normalize();
    // 途中がいちばん太い
    const k = u < 0.35 ? 0.8 + u * 0.57 : 1 - ((u - 0.35) / 0.65) ** 1.7;
    const h = t * (0.4 + 0.6 * k);
    return [p.clone().addScaledVector(side, w * k), p.clone().addScaledVector(out, h), p.clone().addScaledVector(side, -w * k), p.clone().addScaledVector(out, -h * 0.5)];
  });
  const pos: number[] = [];
  for (let i = 0; i < seg; i++) for (let j = 0; j < 4; j++) {
    const [p, q, r, s] = [rings[i][j], rings[i][(j + 1) % 4], rings[i + 1][j], rings[i + 1][(j + 1) % 4]];
    for (const v of [p, r, s, p, s, q]) pos.push(v.x, v.y, v.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return tone(g, color);
}

/** 輪郭。ほおを目の下でいちばん広くし、あごは短く丸く閉じる */
const JAW: Record<Human['shape'], Row[]> = {
  woman: [[0.012, 0.026, 0.024, 0.034, 0.05], [0.016, 0.05, 0.038, 0.055, 0.046], [0.028, 0.076, 0.06, 0.07, 0.034], [0.045, 0.097, 0.082, 0.085, 0.018], [0.06, 0.109, 0.094, 0.092, 0.008]],
  man: [[-0.002, 0.028, 0.024, 0.034, 0.056], [0.003, 0.052, 0.038, 0.052, 0.05], [0.02, 0.078, 0.062, 0.072, 0.036], [0.042, 0.097, 0.082, 0.085, 0.018], [0.06, 0.107, 0.094, 0.092, 0.008]],
};
const SKULL: Row[] = [[0.076, 0.116, 0.099, 0.097, 0.003], [0.092, 0.12, 0.102, 0.104, 0.001], [0.12, 0.121, 0.103, 0.112], [0.165, 0.119, 0.105, 0.118], [0.205, 0.108, 0.1, 0.112, -0.004], [0.235, 0.08, 0.076, 0.084, -0.008], [0.25, 0.04, 0.04, 0.045, -0.01]];

/** 前髪。分け目 x0 から x1 へ、先の高さ y、半分の幅 w */
type Lock = [x0: number, x1: number, y: number, w: number];
const FRONT: Record<Exclude<Human['front'], 'up'>, Lock[]> = {
  even: [[-0.03, -0.098, 0.112, 0.024], [-0.02, -0.064, 0.126, 0.026], [-0.01, -0.026, 0.122, 0.026], [0.004, 0.014, 0.128, 0.026], [0.016, 0.05, 0.122, 0.026], [0.026, 0.08, 0.127, 0.024], [0.03, 0.102, 0.11, 0.022]],
  side: [[0.05, -0.1, 0.108, 0.03], [0.052, -0.064, 0.126, 0.034], [0.056, -0.02, 0.137, 0.034], [0.06, 0.026, 0.15, 0.028], [0.07, 0.096, 0.122, 0.026]],
  mid: [[-0.003, -0.106, 0.092, 0.034], [-0.003, -0.078, 0.14, 0.03], [0.003, 0.106, 0.092, 0.034], [0.003, 0.078, 0.14, 0.03], [0.006, 0.026, 0.176, 0.012]],
  messy: [[0.03, -0.09, 0.124, 0.026], [0.03, -0.052, 0.14, 0.03], [0.035, -0.008, 0.122, 0.028], [0.04, 0.042, 0.146, 0.026], [0.045, 0.088, 0.118, 0.026]],
  veil: [[0.045, -0.104, 0.062, 0.032], [0.048, -0.07, 0.05, 0.034], [0.052, -0.026, 0.066, 0.034], [0.056, 0.012, 0.134, 0.028], [0.06, 0.052, 0.148, 0.024], [0.066, 0.096, 0.118, 0.024]],
};
/** 顔の横に下がる束の、先の高さ */
const SIDE: Record<Human['back'], [y: number, w: number] | null> = { short: [0.075, 0.022], crop: null, curl: [0.06, 0.026], bob: [0, 0.032], long: [-0.09, 0.026], tail: [-0.035, 0.022], twin: [0.03, 0.022], wolf: [0.03, 0.024] };
/** 頭から外へ跳ねる束。根元と先 */
const SPIKES: number[][] = [
  [0.02, 0.27, 0, 0.085, 0.312, -0.03, 0.036], [-0.02, 0.27, -0.01, -0.075, 0.318, -0.04, 0.036], [0, 0.27, -0.04, 0.02, 0.312, -0.11, 0.04],
  [-0.08, 0.235, -0.03, -0.158, 0.232, -0.07, 0.036], [0.08, 0.235, -0.03, 0.16, 0.222, -0.07, 0.036], [0, 0.24, -0.1, 0, 0.215, -0.18, 0.045],
  [-0.09, 0.17, -0.06, -0.15, 0.135, -0.1, 0.036], [0.09, 0.17, -0.06, 0.15, 0.135, -0.1, 0.036], [-0.045, 0.16, -0.11, -0.07, 0.1, -0.165, 0.04], [0.045, 0.16, -0.11, 0.07, 0.1, -0.165, 0.04],
];
const NAPE: number[][] = [[-0.05, 0.11, -0.09, -0.055, 0.03, -0.105, 0.036], [0.05, 0.11, -0.09, 0.055, 0.03, -0.105, 0.036], [0, 0.11, -0.1, 0, 0.022, -0.115, 0.036]];

/** 髪。swing は、歩くと遅れて揺れる長い束 */
function hairOf(h: Human): { fixed: Geo[]; swing: Geo[] } {
  const color = cfg.tint[h.tint].color;
  const { front, back } = h;
  const fixed: Geo[] = [];
  const swing: Geo[] = [];
  const T = (a: V, m: V, b: V, w: number, t?: number, seg?: number, to = fixed) => to.push(tuft(color, a, m, b, w, t, seg));
  const both = (f: (s: number) => void) => [-1, 1].forEach(f);
  const spike = ([x, y, z, a, b, c, w]: number[], t = 0.02) => T([x, y, z], [(x + a) / 2 + (a - x) * 0.15, (y + b) / 2 + 0.022, (z + c) / 2 + (c - z) * 0.15], [a, b, c], w, t, 4);
  const crop = back === 'crop';
  // 頭を包む殻。上は帽子のように、下は正面を空けて後ろを回る
  fixed.push(tone(skinOf([[crop ? 0.17 : 0.13, 0.122, 0.02, 0.126, -0.008], [0.178, 0.127, 0.09, 0.13, -0.008], [0.206, 0.124, 0.116, 0.128, -0.008], [0.232, 0.113, 0.11, 0.118, -0.009], [0.262, 0.085, 0.086, 0.092, -0.011], [0.282, 0.045, 0.046, 0.05, -0.013]], 24), color, false));
  const low = back === 'tail' || back === 'twin' ? 0.05 : crop ? 0.045 : 0.03;
  const shaved = crop ? mixed(color, cfg.skin[h.skin].color, 0.35) : color;
  const k = crop ? 0.98 : 1;
  fixed.push(tone(skinOf([[low, 0.075, 0.08, 0.094, -0.01], [0.075, 0.108 * k, 0.1, 0.116 * k, -0.01], [0.13, 0.124 * k, 0.118 * k, 0.127 * k, -0.008], [0.19, 0.127 * k, 0.122 * k, 0.13 * k, -0.008]], 20, crop ? 1.15 : 1.42), shaved, false));
  if (!crop) both((s) => T([s * 0.05, 0.262, 0.04], [s * 0.135, 0.225, 0.085], [s * 0.121, 0.105, 0.05], 0.034));

  if (front === 'up') for (const [x, tx, y, w] of [[-0.085, -0.115, 0.268, 0.03], [-0.045, -0.07, 0.318, 0.034], [0, -0.012, 0.334, 0.036], [0.045, 0.052, 0.326, 0.034], [0.085, 0.112, 0.276, 0.03]]) T([x, 0.194, 0.1 - Math.abs(x) * 0.55], [x * 1.05, y + 0.012, 0.15 - Math.abs(x) * 0.5], [tx, y, 0.005], w, 0.02);
  else for (const [x0, x1, y, w] of FRONT[front]) T([x0, 0.264, 0.05 - Math.abs(x0) * 0.2], [x0 * 0.75 + x1 * 0.35, 0.224, 0.14 - Math.abs(x1) * 0.35], [x1, y, 0.119 - (Math.abs(x1) / 0.12) ** 2 * 0.05], w);
  const lock = SIDE[back];
  if (lock) both((s) => T([s * 0.095, 0.235, 0.03], [s * 0.14, 0.15, 0.062], [s * 0.112, lock[0], 0.06], lock[1], 0.012, 5, lock[0] < -0.06 ? swing : fixed));

  if (back === 'short') [...SPIKES, ...NAPE].forEach((p) => spike(p));
  else if (crop) for (const [x, y, z, a, b, c, w] of [[-0.06, 0.262, 0.02, -0.09, 0.3, -0.04, 0.034], [0, 0.275, 0.02, 0.01, 0.318, -0.05, 0.036], [0.06, 0.262, 0.02, 0.095, 0.298, -0.04, 0.034], [-0.03, 0.262, -0.05, -0.04, 0.29, -0.12, 0.038], [0.035, 0.262, -0.05, 0.05, 0.286, -0.12, 0.038], [0, 0.235, -0.1, 0, 0.225, -0.155, 0.04]]) spike([x, y, z, a, b, c, w]);
  else if (back === 'wolf') {
    SPIKES.forEach((p) => spike(p));
    for (const [x, y] of [[-0.085, -0.07], [-0.045, -0.115], [0, -0.13], [0.045, -0.11], [0.085, -0.075]]) T([x, 0.13, -0.09 + Math.abs(x) * 0.3], [x * 1.05, 0.02, -0.15 + Math.abs(x) * 0.4], [x * 1.75, y, -0.135], 0.036, 0.02, 5, swing);
  } else if (back === 'curl') {
    // 外へ巻く短い束を、頭じゅうに
    const N = 30;
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 1.5;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const a = i * 2.4;
      const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
      if (z > 0.35 && y < 0.72) continue;
      const at = (q: number, up: number, turn: number): V => [(x * Math.cos(turn) + z * Math.sin(turn)) * q, 0.165 + y * q * 0.88 + up, (z * Math.cos(turn) - x * Math.sin(turn)) * q - 0.01];
      const way = i % 2 ? 0.42 : -0.42;
      T(at(0.112, 0.018, 0), at(0.196, 0.012, way * 0.7), at(0.142, -0.03, way * 1.35), 0.04, 0.03, 5);
    }
  } else if (back === 'bob' || back === 'long') {
    const long = back === 'long';
    const to = long ? swing : fixed;
    both((s) => {
      T([s * 0.1, 0.23, -0.005], [s * (long ? 0.168 : 0.178), long ? 0.03 : 0.1, 0.005], [s * (long ? 0.105 : 0.118), long ? -0.2 : -0.024, long ? 0.015 : 0.03], 0.046, 0.018, 6, to);
      T([s * 0.09, 0.23, -0.05], [s * 0.178, long ? 0 : 0.09, long ? -0.1 : -0.075], [s * (long ? 0.095 : 0.105), long ? -0.29 : -0.028, long ? -0.085 : -0.045], 0.054, 0.02, 6, to);
      T([s * 0.05, 0.23, -0.1], [s * 0.085, long ? 0 : 0.1, -0.2], [s * 0.05, long ? -0.33 : -0.03, long ? -0.13 : -0.105], 0.057, 0.02, 6, to);
    });
    T([0, 0.23, -0.11], [0, long ? 0 : 0.1, -0.21], [0, long ? -0.35 : -0.032, long ? -0.14 : -0.115], 0.054, 0.02, 6, to);
    if (!long) T([0, 0.275, -0.02], [0.03, 0.327, 0], [0.057, 0.302, 0.03], 0.011, 0.006, 4);
  } else if (back === 'tail') {
    both((s) => T([s * 0.08, 0.14, -0.06], [s * 0.1, 0.09, -0.12], [s * 0.03, 0.17, -0.14], 0.04, 0.02));
    for (const [x, y, z, w] of [[-0.05, -0.16, -0.2, 0.045], [0.05, -0.18, -0.19, 0.045], [0, -0.24, -0.215, 0.05]]) T([x * 0.3, 0.222, -0.12], [x * 1.9, 0.2, -0.31], [x, y, z], w, 0.024, 6, swing);
  } else {
    both((s) => {
      T([s * 0.03, 0.12, -0.11], [s * 0.09, 0.09, -0.12], [s * 0.12, 0.185, -0.07], 0.04, 0.02);
      T([s * 0.115, 0.2, -0.05], [s * 0.28, 0.2, -0.08], [s * 0.235, -0.1, -0.05], 0.058, 0.026, 6, swing);
      T([s * 0.115, 0.2, -0.06], [s * 0.23, 0.17, -0.13], [s * 0.165, -0.08, -0.085], 0.04, 0.024, 6, swing);
      T([s * 0.115, 0.2, -0.04], [s * 0.24, 0.17, -0.01], [s * 0.18, -0.07, -0.005], 0.034, 0.022, 6, swing);
    });
  }
  return { fixed, swing };
}

/** 髪留めと、頭に付ける小物 */
function trinkets(h: Human): Geo[] {
  const accent = cfg.accent[h.accent].color;
  const g: Geo[] = [];
  const ring = (x: number, y: number, z: number, r: number, turn: number) => g.push(paint(new THREE.TorusGeometry(r, 0.012, 5, 9).rotateY(turn).translate(x, y, z), accent, 0));
  if (h.back === 'tail') ring(0, 0.222, -0.142, 0.026, 0);
  if (h.back === 'twin') for (const s of [-1, 1]) ring(s * 0.137, 0.2, -0.055, 0.024, Math.PI / 2);
  if (h.extra === 'pin') {
    // 斜めに2本留めたピン
    for (const [y, l] of [[0.196, 0.05], [0.176, 0.042]]) g.push(paint(new THREE.BoxGeometry(l, 0.011, 0.012).rotateZ(-0.35).rotateY(0.75).translate(0.092, y, 0.102), accent, 0));
  }
  if (h.extra === 'goggles') {
    g.push(paint(skinOf([[0.196, 0.134, 0.13, 0.137, -0.008], [0.222, 0.128, 0.127, 0.133, -0.009]], 20), accent, 0));
    for (const s of [-1, 1]) {
      const lens = (r: number, d: number, z: number) => new THREE.CylinderGeometry(r, r, d, 10).rotateX(Math.PI / 2).translate(0, 0, z).rotateX(-0.28).rotateY(s * 0.36).translate(s * 0.045, 0.214, 0.118);
      g.push(paint(lens(0.036, 0.034, 0), '#4a4450', 0), paint(lens(0.027, 0.034, 0.005), '#3f8ea6', 0));
    }
  }
  if (h.extra === 'phones') {
    for (const s of [-1, 1]) {
      const cup = (r: number, d: number, x: number, c: string) => g.push(paint(new THREE.CylinderGeometry(r, r, d, 12).rotateZ(Math.PI / 2).translate(s * x, 0.115, -0.004), c, 0));
      cup(0.046, 0.042, 0.146, '#2b2d35');
      cup(0.03, 0.05, 0.15, accent);
    }
    g.push(paint(new THREE.TorusGeometry(0.152, 0.012, 5, 18, Math.PI).scale(1, h.back === 'curl' ? 1.32 : 1.18, 1).translate(0, 0.128, -0.01), '#2b2d35', 0));
  }
  return g;
}

/** 頭の大きさ。5頭身ほどにして、離れても顔と髪で見分けられるようにする */
export const HEAD = 1.25;
export interface Head { root: THREE.Group; blink: (shut: boolean) => void; swing: THREE.Group; /** 表情を変える */ feel: (mood: Mood) => void }
/** 頭。あごの先を原点に、正面は +Z。顔は絵を貼り、髪は束で作る */
export function buildHead(h: Human): Head {
  const skin = cfg.skin[h.skin].color;
  const root = new THREE.Group();
  const swing = new THREE.Group();
  const face = puff(paint(skinOf([...JAW[h.shape], ...SKULL], 24), '#ffffff', 0), [0, 0.1, -0.06], [0.9, 0.45, 1], 1);
  const p = face.getAttribute('position');
  const uv: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    // 鼻先は、横顔でだけ分かるくらいに出す
    if (z > 0.05) p.setZ(i, z + 0.007 * Math.exp(-((x / 0.012) ** 2) - ((y - 0.073) / 0.011) ** 2));
    uv.push(...(z < -0.01 ? [0.02, 0.2] : [0.5 + x / 0.256, (y + 0.012) / 0.256]));
  }
  face.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  let [open, shut] = [faceMap(h, false), faceMap(h, true)];
  const look = calm(214, { map: open });
  const m = new THREE.Mesh(face, look);
  m.castShadow = true;
  root.add(m);
  const mat = calm(150, { vertexColors: true, side: THREE.DoubleSide });
  const ears = [-1, 1].map((s) => paint(new THREE.IcosahedronGeometry(0.02, 1).scale(0.5, 1.2, 0.8).translate(s * 0.117, 0.1, -0.005), mixed(skin, '#b0503e', 0.14), 0));
  root.add(new THREE.Mesh(mergeGeometries(ears), calm(200, { vertexColors: true })));
  const { fixed, swing: loose } = hairOf(h);
  const part = (g: Geo[], to: THREE.Group) => {
    if (!g.length) return;
    const o = solid(g, mat);
    o.receiveShadow = false;
    to.add(o);
    return o;
  };
  part([...fixed, ...trinkets(h)], root);
  // 揺れる束は、首の後ろを軸に回す
  swing.position.set(0, 0.2, -0.06);
  part(loose, swing)?.position.set(0, -0.2, 0.06);
  root.add(swing);
  return { root, swing, blink: (s) => void (look.map = s ? shut : open), feel: (mood) => void ([open, shut] = [faceMap(h, false, mood), faceMap(h, true, mood)]) };
}
/** 一覧に出す顔 */
export const buildBust = (h: Human) => buildHead(h).root;

/** 体の寸法（m）。中くらいの身長のとき */
const BODY = {
  woman: { thigh: 0.4, shin: 0.385, neck: 0.44, shoulder: 0.138, upper: 0.225, arm: 0.86, leg: 1, throat: [0.036, 0.04] },
  man: { thigh: 0.42, shin: 0.4, neck: 0.48, shoulder: 0.178, upper: 0.245, arm: 1.06, leg: 1.06, throat: [0.05, 0.056] },
};
/** 身長の差は、7割を脚、3割を胴で付ける。頭の大きさは変えないので、高いほど大人びて見える */
const sizeOf = (h: Human) => {
  const b = BODY[h.shape];
  const add = cfg.tall[h.tall].add / 100;
  return { ...b, thigh: b.thigh + add * 0.36, shin: b.shin + add * 0.34, neck: b.neck + add * 0.3, upper: b.upper + add * 0.12 };
};
const SOLE = 0.07;
const FORE = 0.2;
const CHEST: Record<Human['shape'], Row[]> = {
  woman: [[0.07, 0.106, 0.076, 0.076], [0.14, 0.1, 0.074, 0.072, 0.004], [0.23, 0.116, 0.088, 0.08, 0.004], [0.31, 0.126, 0.088, 0.086], [0.375, 0.118, 0.07, 0.078, -0.004], [0.41, 0.07, 0.05, 0.055, -0.008], [0.43, 0.04, 0.036, 0.04, -0.008]],
  man: [[0.07, 0.122, 0.086, 0.084], [0.16, 0.128, 0.09, 0.084], [0.27, 0.158, 0.106, 0.096, 0.002], [0.36, 0.17, 0.098, 0.098], [0.42, 0.15, 0.076, 0.086, -0.004], [0.455, 0.085, 0.056, 0.062, -0.008], [0.475, 0.05, 0.042, 0.046, -0.008]],
};
/** 布。角だけ立てて、筒の縦縞を消す */
const cloth = (g: Geo, c: string, shade = 0.1) => toCreasedNormals(paint(g, c, shade), 0.9);
const tube = (list: Row[], c: string, n = 14, shade = 0.1) => cloth(skinOf(list, n), c, shade);
const round = (y: number, r: number, z = 0): Row => [y, r, r * 1.04, r * 1.04, z];

/** 体の動かし方。sit は椅子、desk は机に両手、hang は片手で綱につかまる */
export type HumanPose = 'stand' | 'sit' | 'desk' | 'hang';
/** 立ったまま見せるしぐさ。wave は大きく手を振る、shout は口に両手を添える、sorry は手を合わせて頭を下げる、fists は胸の前でこぶしを握る、
 * easy は腕を下ろす、call は両手を大きく振る、gasp は両手を口元へ上げる、lean は身を乗り出す、think はあごに手を当てる */
export type Gesture = 'none' | 'easy' | 'wave' | 'call' | 'shout' | 'gasp' | 'lean' | 'think' | 'sorry' | 'fists';
/** 両腕の [前後, 横, ひじ, 腕のひねり]。横とひねりは外へが + */
const ACTS: Record<Gesture, { arm: number[]; off?: number[]; bow?: number }> = {
  none: { arm: [0, 0, 0, 0] },
  wave: { arm: [-2.75, 0.5, -0.3, 0], off: [0.1, 0.16, -0.3, 0] },
  easy: { arm: [0.04, 0.13, -0.28, -0.05] },
  call: { arm: [-2.95, 0.72, -0.12, 0] },
  gasp: { arm: [-0.72, 0.1, -2.2, -0.42] },
  lean: { arm: [0.35, 0.3, -1.1, -0.1], bow: 0.34 },
  think: { arm: [-0.72, 0.02, -2.3, -0.5], off: [-0.3, 0.02, -1.45, -0.95] },
  shout: { arm: [-1.15, 0.42, -2.0, -0.72] },
  sorry: { arm: [-0.95, 0.06, -1.35, -0.52], bow: 0.5 },
  fists: { arm: [-0.5, 0.2, -2.05, -0.42] },
};
interface Limb { a: THREE.Group; b: THREE.Group; /** 足首から先 */ c?: THREE.Group }

/** 乗り手1人。正面は +Z、単位はメートル。歩きは速さから足の運びを決める */
export class HumanView {
  readonly root = new THREE.Group();
  pose: HumanPose = 'stand';
  /** 横を向く、うなずくなど、外から足す頭の向き */
  look = { x: 0, y: 0 };
  act: Gesture = 'none';
  private shown: Gesture = 'none';
  /** しぐさに入りきった度合い */
  private acting = 0;
  private readonly hips = new THREE.Group();
  private readonly torso = new THREE.Group();
  private readonly neck = new THREE.Group();
  private readonly tails = new THREE.Group();
  private readonly legs: Limb[];
  private readonly arms: Limb[];
  private readonly head: Head;
  private readonly size: ReturnType<typeof sizeOf>;
  private phase = 0;
  private pace = 0;
  private sway = 0;
  private readonly beat = Math.random() * 6;
  /** 腰に手を当てる立ち方か、手を前で重ねる立ち方か */
  private readonly stance: 'hip' | 'front' | 'easy';

  constructor(private readonly h: Human, phones = false) {
    const { shape, wear } = h;
    const B = (this.size = sizeOf(h));
    const stretch = B.neck / BODY[shape].neck;
    const girl = shape === 'woman';
    const main = cfg.cloth[h.cloth].color;
    const accent = cfg.accent[h.accent].color;
    const skin = cfg.skin[h.skin].color;
    const trim = deep(main);
    const under = h.cloth === 'cream' ? '#4a4f63' : '#ece7da';
    const suit = wear === 'suit';
    const over = wear === 'over';
    const loose = wear === 'hoodie' || over;
    this.stance = loose && girl ? 'front' : girl ? 'hip' : 'easy';
    const pants = suit ? main : over ? '#2f3340' : h.cloth === 'ink' || h.cloth === 'navy' ? '#5b6278' : '#383f54';
    const mat = calm(150, { vertexColors: true, side: THREE.DoubleSide });
    const N = B.neck;
    const chest = CHEST[shape].map(([y, ...r]) => [y * stretch, ...r] as Row);
    const fat = (d: number, lo: number, hi: number): Row[] => chest.filter(([y]) => y >= lo && y <= hi).map(([y, w, f, b, z]) => [y, w + d, f + d, b + d, z]);
    const waist = chest[1][1];

    const hip: Geo[] = [cloth(skinOf(girl ? [[-0.07, 0.1, 0.075, 0.09], [0, 0.142, 0.09, 0.105], [0.09, 0.112, 0.08, 0.08]] : [[-0.07, 0.1, 0.08, 0.09], [0, 0.134, 0.092, 0.1], [0.09, 0.124, 0.088, 0.085]]), over ? trim : pants)];
    const up: Geo[] = [cloth(skinOf(chest, 18), suit ? main : under)];
    const belt = (c: string) => hip.push(cloth(skinOf([[0.052, girl ? 0.132 : 0.135, 0.095, 0.096], [0.088, 0.126, 0.092, 0.092]]), c, 0), paint(new THREE.BoxGeometry(0.036, 0.034, 0.014).translate(0, 0.07, 0.096), accent, 0));
    const collar = (lo: number, hi: number, d: number, open: number, c: string) => up.push(cloth(skinOf([[N + lo, 0.092 + d, 0.075 + d, 0.085 + d, -0.01], [N + (lo + hi) / 2, 0.098 + d, 0.082 + d, 0.098 + d, -0.014], [N + hi, 0.088 + d, 0.07 + d, 0.1 + d, -0.02]], 18, open), c, 0));
    if (wear === 'jacket') {
      // 丈を腰骨より上で切り、脚を長く見せる
      const lo = girl ? 0.2 : 0.14;
      belt('#23262d');
      up.push(cloth(skinOf([[lo - 0.03, waist + 0.016, 0.09, 0.09], ...fat(0.03, lo, N - 0.05), [N - 0.02, 0.09, 0.07, 0.08, -0.012]], 18, 0.5), main));
      up.push(cloth(skinOf([[lo - 0.055, waist + 0.006, 0.084, 0.088], [lo - 0.02, waist + 0.022, 0.095, 0.099]], 18, 0.5), trim), cloth(skinOf([[lo - 0.024, waist + 0.024, 0.097, 0.101], [lo - 0.01, waist + 0.026, 0.099, 0.103]], 18, 0.5), accent, 0));
      collar(-0.045, 0.035, 0, 0.75, trim);
    } else if (wear === 'over') {
      // 肩が落ちるほど大きい上着。すそは腿まで
      up.push(cloth(skinOf([[-0.075, 0.172, 0.13, 0.142], [0, 0.182, 0.136, 0.146], [0.13, waist + 0.076, 0.136, 0.134], ...fat(0.05, 0.2, N - 0.07), [N - 0.025, 0.1, 0.078, 0.088, -0.012]], 18, 0.36), main));
      up.push(cloth(skinOf([[-0.09, 0.172, 0.131, 0.143], [-0.045, 0.179, 0.136, 0.147]], 18, 0.36), accent, 0));
      collar(-0.05, 0.05, 0.016, 0.7, trim);
      up.push(paint(new THREE.BoxGeometry(0.15, 0.03, 0.012).translate(0, 0.27, girl ? -0.137 : -0.152), accent, 0));
    } else if (wear === 'hoodie') {
      up.push(cloth(skinOf([[0.012, 0.14, 0.104, 0.112], [0.05, 0.158, 0.12, 0.126], ...fat(0.036, 0.13, N - 0.06), [N - 0.03, 0.088, 0.07, 0.08, -0.008], [N + 0.002, 0.066, 0.054, 0.064, -0.008]], 18), main));
      up.push(cloth(skinOf([[-0.012, 0.137, 0.102, 0.11], [0.03, 0.146, 0.11, 0.117]], 18), trim));
      // 前の袋と、首の後ろに落ちたフード、差し色のひも
      up.push(cloth(new THREE.CylinderGeometry(0.125, 0.15, 0.085, 7, 1, false, -0.62, 1.24).translate(0, 0.095, -0.018), trim));
      up.push(cloth(skinOf([[N - 0.07, 0.115, 0.05, 0.12, -0.01], [N - 0.02, 0.138, 0.06, 0.148, -0.012], [N + 0.028, 0.105, 0.045, 0.125, -0.014]], 18, 0.85), trim, 0));
      for (const s of [-1, 1]) up.push(paint(new THREE.CylinderGeometry(0.007, 0.007, 0.12 + s * 0.012, 5).rotateX(-0.12).translate(s * 0.034, N - 0.11, girl ? 0.122 : 0.138), accent, 0));
    } else if (wear === 'coat') {
      belt('#23262d');
      up.push(cloth(skinOf([[0.03, waist + 0.05, 0.118, 0.12], ...fat(0.032, 0.07, N - 0.05), [N - 0.02, 0.092, 0.072, 0.082, -0.012]], 18, 0.42), main));
      collar(-0.05, 0.075, 0.012, 0.62, trim);
      for (const s of [-1, 1]) up.push(paint(new THREE.BoxGeometry(0.02, 0.02, 0.014).translate(s * 0.075, 0.24, girl ? 0.098 : 0.118), accent, 0), paint(new THREE.BoxGeometry(0.02, 0.02, 0.014).translate(s * 0.07, 0.15, girl ? 0.09 : 0.106), accent, 0));
      // 膝下まで届くすそ。歩くと後ろへなびく
      this.tails.add(solid([cloth(skinOf([[-0.52, girl ? 0.235 : 0.23, 0.17, 0.215, -0.02], [-0.26, 0.196, 0.142, 0.17, -0.008], [0, waist + 0.05, 0.118, 0.12]], 18, 0.42), main), cloth(skinOf([[-0.535, girl ? 0.238 : 0.233, 0.172, 0.218, -0.021], [-0.5, girl ? 0.234 : 0.23, 0.169, 0.214, -0.019]], 18, 0.42), accent, 0)], mat));
      this.tails.position.y = 0.045;
      this.tails.scale.y = (B.thigh + B.shin) / (BODY[shape].thigh + BODY[shape].shin);
    } else {
      // 操縦服。体に沿う一枚に、濃い当て布と固定帯
      up.push(cloth(skinOf(fat(0.008, 0, N - 0.05), 18), main), cloth(skinOf([[0.055, waist + 0.02, 0.09, 0.09], [0.095, waist + 0.012, 0.085, 0.084]], 18), '#262932', 0));
      up.push(cloth(skinOf([[N - 0.085, chest[4][1] + 0.014, 0.088, 0.096], [N - 0.045, 0.1, 0.074, 0.084, -0.006], [N - 0.005, 0.064, 0.056, 0.064, -0.008], [N + 0.03, 0.06, 0.052, 0.062, -0.01]], 18), '#2f3340'));
      up.push(cloth(skinOf([[N + 0.016, 0.064, 0.056, 0.066, -0.01], [N + 0.034, 0.064, 0.056, 0.066, -0.01]], 18), accent, 0));
      for (const s of [-1, 1]) {
        const strap = new THREE.CatmullRomCurve3([[0.05, N - 0.05, 0.08], [0.075, 0.28, girl ? 0.098 : 0.116], [0.055, 0.17, 0.094], [0.06, 0.08, 0.092]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z)));
        up.push(paint(new THREE.TubeGeometry(strap, 8, 0.011, 4), accent, 0));
      }
      up.push(paint(new THREE.BoxGeometry(0.06, 0.05, 0.02).translate(0, 0.2, girl ? 0.096 : 0.108), '#c9ccd2', 0), paint(new THREE.BoxGeometry(0.12, 0.17, 0.05).translate(0, 0.27, -0.105), '#2f3340', 0), paint(new THREE.BoxGeometry(0.03, 0.1, 0.02).translate(0, 0.27, -0.135), accent, 0));
      belt('#262932');
    }
    up.push(paint(new THREE.CylinderGeometry(B.throat[0], B.throat[1], 0.16, 10).translate(0, N + 0.02, 0), mixed(skin, '#8a3f38', 0.24), 0));
    const bulk = solid(up, mat);
    // 襟や腕の影が、服に四角く落ちるのを防ぐ
    bulk.receiveShadow = false;
    this.torso.add(bulk, this.neck, this.tails);
    this.hips.add(solid(hip, mat), this.torso);
    this.head = buildHead(phones ? { ...h, extra: 'phones' } : h);
    this.head.root.scale.setScalar(HEAD);
    this.head.root.position.z = 0.012;
    this.neck.position.y = N + (girl ? 0.026 : 0.047);
    this.neck.add(this.head.root);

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
    const t = B.arm;
    const wide = over ? 1.42 : wear === 'hoodie' ? 1.18 : suit ? 0.88 : 1.02;
    const glove = suit || wear === 'jacket' ? '#2b2d35' : skin;
    this.arms = [-1, 1].map((s) => {
      const q = t * wide;
      const upper: Geo[] = [tube([round(-B.upper - 0.02, 0.041 * q), round(-B.upper * 0.5, 0.048 * q), round(0, 0.056 * (1 + (q - 1) * 0.5)), round(0.035, 0.036 * t)], main)];
      if (suit) upper.push(tube([round(-0.075, 0.058 * t), round(-0.01, 0.063 * t), round(0.03, 0.044 * t)], '#2f3340'));
      const cuff = loose ? 0.02 : 0;
      const fore: Geo[] = [
        tube([round(-FORE - cuff, 0.043 * q), round(-FORE * 0.55, 0.05 * q), round(0, 0.042 * q), round(0.03, 0.02)], main),
        tube([round(-FORE - cuff - 0.022, 0.037 * q), round(-FORE - cuff + 0.006, 0.041 * q)], over ? accent : trim),
        tube([[-FORE - 0.108, 0.015, 0.02, 0.02, 0.014], [-FORE - 0.076, 0.021 * t, 0.033 * t, 0.028 * t, 0.006], [-FORE - 0.045, 0.022 * t, 0.034 * t, 0.031 * t], [-FORE - 0.01, 0.018 * t, 0.022 * t, 0.022 * t]], glove, 10, 0),
        paint(new THREE.IcosahedronGeometry(0.012, 0).scale(1, 2.2, 1).translate(-s * 0.012, -FORE - 0.05, 0.034), glove, 0),
      ];
      if (glove !== skin) fore.push(tube([round(-FORE - 0.03, 0.034 * t), round(-FORE + 0.012, 0.047 * q)], glove, 12, 0));
      return joint(this.torso, s * (B.shoulder + (over ? 0.012 : 0)), N - 0.075, B.upper, upper, fore);
    });
    const k = B.leg * (loose ? 0.88 : suit ? 0.92 : 0.97);
    const big = loose ? 1.14 : 1;
    const { thigh: TH, shin: SH } = B;
    const sole = -SH - SOLE;
    const shoe = loose ? '#f0ebdf' : '#2b2c33';
    this.legs = [-1, 1].map((s) => {
      const upper: Geo[] = [tube([[-TH, 0.05 * k, 0.052 * k, 0.05 * k], [-TH * 0.6, 0.063 * k, 0.066 * k, 0.062 * k], [-0.08, 0.075 * k, 0.078 * k, 0.086 * k], [0.02, 0.066 * k, 0.07 * k, 0.082 * k]], pants)];
      if (suit) upper.push(tube([[-TH - 0.03, 0.053 * k, 0.058 * k, 0.045 * k], [-TH + 0.06, 0.058 * k, 0.066 * k, 0.05 * k]], '#2f3340'), tube([round(-0.2, 0.074 * k), round(-0.165, 0.078 * k)], accent, 14, 0));
      const lower: Geo[] = [tube([[-SH + 0.02, 0.036 * k, 0.04 * k, 0.042 * k], [-SH * 0.62, 0.042 * k, 0.045 * k, 0.05 * k], [-SH * 0.25, 0.05 * k, 0.046 * k, 0.062 * k, -0.004], [0, 0.049 * k, 0.052 * k, 0.05 * k], [0.03, 0.04 * k, 0.045 * k, 0.04 * k]], pants)];
      const shoes: Geo[] = [];
      const foot = (rows: Row[], c: string) => shoes.push(cloth(skinOf(rows.map(([y, w, f, b, z, e]) => [y, w * big, f * big, b * big, z, e]), 16), c, 0));
      if (loose) {
        // 大きなスニーカー。足首に差し色の靴下
        lower.push(tube([round(sole + 0.075, 0.045), round(sole + 0.15, 0.045 * k)], accent, 14, 0));
        foot([[sole + 0.018, 0.051, 0.136, 0.064, 0.01, 2.6], [sole + 0.05, 0.05, 0.132, 0.062, 0.008, 2.5], [sole + 0.085, 0.044, 0.066, 0.056, 0, 2.2], [sole + 0.1, 0.04, 0.05, 0.052]], shoe);
        foot([[sole + 0.052, 0.0515, 0.09, 0.03, 0.03, 2.5], [sole + 0.066, 0.049, 0.08, 0.028, 0.03, 2.4]], accent);
        foot([[sole, 0.054, 0.144, 0.068, 0.01, 2.6], [sole + 0.024, 0.055, 0.146, 0.069, 0.01, 2.6]], '#ffffff');
      } else {
        lower.push(tube([[-SH, 0.044, 0.05, 0.052], [-SH * 0.75, 0.05, 0.052, 0.056], [-SH * 0.5, 0.057, 0.058, 0.065]], shoe, 14, 0), tube([[-SH * 0.53, 0.06, 0.061, 0.068], [-SH * 0.45, 0.06, 0.061, 0.068]], accent, 14, 0));
        foot([[sole, 0.05, 0.135, 0.062, 0.01, 2.6], [sole + 0.025, 0.051, 0.14, 0.062, 0.01, 2.6], [sole + 0.05, 0.046, 0.1, 0.058, 0.008, 2.4], [sole + 0.1, 0.042, 0.052, 0.05]], shoe);
        foot([[sole - 0.002, 0.053, 0.14, 0.066, 0.01, 2.6], [sole + 0.018, 0.053, 0.143, 0.066, 0.01, 2.6]], '#efe9da');
      }
      const limb = joint(this.root, s * 0.074, 0, TH, upper, lower);
      const c = new THREE.Group();
      c.position.y = -SH;
      c.add(solid(shoes.map((g) => g.translate(0, SH, 0)), mat));
      limb.b.add(c);
      return { ...limb, c };
    });
    this.root.add(this.hips);
    asActor(this.root);
    this.update(0, 0);
  }

  at(x: number, z: number, yaw = 0, y = 0) {
    this.root.position.set(x, y, z);
    this.root.rotation.y = yaw;
    return this;
  }

  feel(mood: Mood) {
    this.head.feel(mood);
  }

  /** speed は地面を進む速さ（m/秒）。足が地面に着いたら true */
  update(dt: number, time: number, speed = 0): boolean {
    const { pose, legs, arms, torso, neck, tails, hips, stance, h } = this;
    const { thigh: TH, shin: SH } = this.size;
    const LEG = TH + SH;
    this.pace += (speed - this.pace) * damp(9, dt);
    const go = pose === 'stand' ? clamp(this.pace / 0.9, 0, 1) : 0;
    const rest = pose === 'stand' ? 1 - go : 0;
    const step = strideOf(this.pace, LEG);
    const { run } = step;
    /** 全力に近いほど1。腕の振りと前への傾きを大きくする */
    const hard = clamp((this.pace - 3) / 5, 0, 1) * run;
    const was = this.phase;
    this.phase += step.rate * dt * (go > 0 ? 1 : 0);
    const swing = Math.cos(this.phase * Math.PI * 2);
    const breath = Math.sin(time * 1.8 + this.beat);
    // 体重を片足に乗せ、腰と肩を逆へ傾ける。ときどき、ゆっくり乗せ替える
    const girl = h.shape === 'woman';
    const shift = 1 - 0.35 * (0.5 + 0.5 * Math.sin(time * 0.5 + this.beat));
    const lead = girl ? 1 : -1;
    const tall = hipAt(this.phase, step, LEG, SOLE);
    let low = 0;
    if (this.act !== 'none' && this.acting < 0.05) this.shown = this.act;
    this.acting += ((this.act !== 'none' && this.act === this.shown ? 1 : 0) - this.acting) * damp(this.act === this.shown ? 9 : 16, dt);
    const shown = ACTS[this.shown];
    const w = this.acting;
    [-1, 1].forEach((s, i) => {
      const { a, b, c } = legs[i];
      const free = s !== lead;
      let still: Leg = { thigh: free ? -0.16 : 0, knee: free ? 0.24 : 0, foot: free ? -0.08 : 0 };
      let turn = (free ? 0.3 : 0.08) * s * rest * (stance === 'front' ? -0.3 : 1);
      let out = (free ? s * 0.07 : -s * 0.012) * rest;
      // 腕は、同じ側の脚と逆に振る。後ろへ引くとひじが開き、前では胸の前へ寄る
      const back = i ? -swing : swing;
      const wide = 0.36 + run * 0.18 + hard * 0.26;
      let [up, side, bend, roll] = [(0.04 + run * 0.16 + back * wide) * go, s * (0.09 + run * 0.09) * go, -(0.24 - back * 0.14 + run * (1.28 - back * 0.16)) * go, -s * run * (0.24 - back * 0.2) * go];
      const add = (x: number, z: number, e: number, r: number) => {
        up += x * rest;
        side += z * rest;
        bend += e * rest;
        roll += r * rest;
      };
      if (stance === 'hip' && s === lead) add(0.12, 0.8, -0.1, -1.62);
      else if (stance === 'hip') add(0.1, -0.14, -0.3, 0.08);
      else if (stance === 'front') add(-0.32, s * 0.16, -1.02, -s * 0.5);
      else add(0.08, s * 0.2, -0.3, -s * 0.08);
      if (pose === 'sit' || pose === 'desk') {
        still = { thigh: -Math.PI / 2 + 0.04, knee: Math.PI / 2 - 0.04, foot: 0 };
        [out, turn] = [s * 0.09, 0];
        [up, side, bend, roll] = pose === 'desk' ? [-0.62, s * 0.1, -1.0, -s * 0.12] : [-0.42, s * 0.04, -0.85, -s * 0.5];
      } else if (pose === 'hang') {
        still = i ? { thigh: -0.55, knee: 1.0, foot: 0.3 } : { thigh: 0.06, knee: 0.22, foot: 0.35 };
        [out, turn] = [i ? 0.04 : -0.04, 0];
        [up, side, bend, roll] = i ? [0.1, 0.34, -0.35, 0] : [-2.95, 0.02, -0.18, 0];
      }
      if (w > 0.01) {
        const [x, z, e, r] = (i && shown.off) || shown.arm;
        const shake = this.shown === 'call' ? Math.sin(time * 9 + i * 0.5) * 0.5 : this.shown === 'wave' && !i ? Math.sin(time * 10) * 0.42 : this.shown === 'fists' ? Math.sin(time * 9) * 0.05 : 0;
        up += (x - up) * w;
        side += (s * (z + shake) - side) * w;
        bend += (e - bend) * w;
        roll += (s * r - roll) * w;
      }
      const move = go ? legAt(this.phase + (i ? 0.5 : 0), step, tall, TH, SH, SOLE) : still;
      const thigh = still.thigh + (move.thigh - still.thigh) * go;
      const knee = still.knee + (move.knee - still.knee) * go;
      a.rotation.set(thigh, turn, out);
      b.rotation.x = knee;
      c!.rotation.x = still.foot + (move.foot - still.foot) * go;
      arms[i].a.rotation.set(up + breath * 0.012, 0, side);
      arms[i].b.rotation.set(bend, 0, roll);
      low = Math.max(low, TH * Math.cos(still.thigh) + SH * Math.cos(still.thigh + still.knee) + SOLE);
    });
    const hip = low + (tall - low) * go;
    for (const l of legs) l.a.position.y = hip;
    hips.position.y = hip;
    const cock = rest * shift * lead * (stance === 'front' ? 0.4 : 1);
    // 腰は前に出す脚に付いて回り、着いていない側へわずかに落ちる。肩は逆へひねる
    const side = Math.sin(this.phase * Math.PI * 2);
    hips.rotation.set(0, swing * (0.09 + run * 0.05) * go, 0.035 * cock - side * (0.03 + run * 0.02) * go);
    torso.rotation.set((pose === 'desk' ? 0.1 : 0) + (0.03 + run * 0.1 + hard * 0.13) * go - rest * 0.03 + breath * 0.01, -swing * (0.17 + run * 0.13 + hard * 0.06) * go - 0.055 * rest * lead, -0.065 * cock + side * (0.03 + run * 0.02) * go);
    torso.rotation.x += (shown.bow ?? 0) * w;
    neck.rotation.set(-torso.rotation.x * (shown.bow ? 0.2 : 0.75) + breath * 0.012 + this.look.x, -(torso.rotation.y + hips.rotation.y) * 0.92 + Math.sin(time * 0.37 + this.beat) * 0.09 * (1 - go) + this.look.y, rest * lead * (girl ? 0.075 : 0.03));
    // 長い髪とすそは、体より少し遅れて付いてくる
    this.sway += (go * 0.16 + run * 0.4 + breath * 0.015 - this.sway) * damp(6, dt);
    this.head.swing.rotation.set(this.sway + Math.sin(this.phase * Math.PI * 4 - 0.9) * (0.04 + run * 0.06) * go, 0, Math.sin(this.phase * Math.PI * 2 - 0.8) * 0.08 * go - neck.rotation.z * 0.8);
    tails.rotation.x = 0.03 + this.sway * 0.9 + Math.sin(this.phase * Math.PI * 4 - 0.6) * (0.04 + run * 0.05) * go;
    tails.visible = pose !== 'sit' && pose !== 'desk';
    this.head.blink((time + this.beat) % 4.1 < 0.13);
    return go > 0.4 && Math.floor(was * 2) !== Math.floor(this.phase * 2);
  }
}
