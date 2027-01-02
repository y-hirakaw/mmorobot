import * as THREE from 'three';
import { hipAt, legAt, strideOf, type Leg } from './gait';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import cfg from '../data/people.json';
import { tintOf, type Human } from '../core/human';
import { clamp, damp } from '../core/math';
import { faceMap, tearMap, TEARS, type Mood } from './humanFace';
import { asActor } from './layers';
import { paint, solid } from './shapes';

type Geo = THREE.BufferGeometry;
type V = [number, number, number];
/** 断面1つ。高さ、横の半径、前と後ろの半径、前後のずれ、角ばり具合（2 で楕円） */
export type Row = [y: number, w: number, f: number, b: number, z?: number, e?: number];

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
/** 体や服の起伏。角度 a（0 が正面、π が背中）と高さ y での、外への出っ張り（m） */
type Relief = (a: number, y: number) => number;
/** 離れると0へ落ちる山。角度は一周でつながる */
const hump = (d: number, s: number) => Math.exp(-((d / s) ** 2));
const turnOf = (a: number, b: number) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
/** 左右に同じ山を置く */
export const twin = (a: number, y: number, at: number, h: number, sa: number, sy: number) => (hump(turnOf(a, at), sa) + hump(turnOf(a, -at), sa)) * hump(y - h, sy);
/** 断面の間を、行き過ぎないなめらかな曲線でつなぐ */
function fine(rows: Row[], step: number): Required<Row>[] {
  const full = rows.map(([y, w, f, b, z = 0, e = 2]) => [y, w, f, b, z, e]);
  const n = full.length;
  const slope = (k: number, c: number) => (full[k + 1][c] - full[k][c]) / (full[k + 1][0] - full[k][0] || 1e-6);
  const tan = (k: number, c: number) => {
    if (k === 0) return slope(0, c);
    if (k === n - 1) return slope(n - 2, c);
    const [p, q] = [slope(k - 1, c), slope(k, c)];
    return p * q <= 0 ? 0 : (2 * p * q) / (p + q);
  };
  const out: number[][] = [];
  for (let k = 0; k + 1 < n; k++) {
    const d = full[k + 1][0] - full[k][0];
    const m = Math.max(1, Math.round(Math.abs(d) / step));
    for (let i = 0; i < m; i++) {
      const t = i / m;
      const [t2, t3] = [t * t, t * t * t];
      out.push(full[k].map((v, c) => (c === 0 ? v + d * t : (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * d * tan(k, c) + (3 * t2 - 2 * t3) * full[k + 1][c] + (t3 - t2) * d * tan(k + 1, c))));
    }
  }
  return [...out, full[n - 1]] as Required<Row>[];
}
/** skinOf のなめらか版。起伏を付け、面をまたいで法線をならす */
export function form(rows: Row[], relief: Relief = () => 0, { n = 44, open = 0, step = 0.011 }: { n?: number; open?: number; step?: number } = {}): Geo {
  const list = fine(rows, step);
  const cols = open ? n + 1 : n;
  const pos: number[] = [];
  const idx: number[] = [];
  for (const [y, w, f, b, z, e] of list) for (let i = 0; i < cols; i++) {
    const a = open + (i / n) * (Math.PI * 2 - open * 2);
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const q = relief(a, y);
    pos.push(Math.sign(s) * Math.abs(s) ** (2 / e) * w + s * q, y, Math.sign(c) * Math.abs(c) ** (2 / e) * (c > 0 ? f : b) + z + c * q);
  }
  for (let k = 0; k + 1 < list.length; k++) for (let i = 0; i < n; i++) {
    const j = open ? i + 1 : (i + 1) % n;
    const [a, b, c, d] = [k * cols + i, k * cols + j, (k + 1) * cols + j, (k + 1) * cols + i];
    idx.push(a, b, c, a, c, d);
  }
  if (!open) for (const k of [0, list.length - 1]) {
    const m = pos.length / 3;
    pos.push(0, list[k][0], list[k][4]);
    for (let i = 0; i < n; i++) k ? idx.push(m, k * cols + i, k * cols + ((i + 1) % n)) : idx.push(m, (i + 1) % n, i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const flat = g.toNonIndexed();
  flat.userData.smooth = true;
  return flat;
}
/** なめらかな法線を残したまま色を付ける */
function dye(g: Geo, c: string, shade: number): Geo {
  const n = g.getAttribute('normal').clone();
  const out = paint(g, c, shade);
  out.setAttribute('normal', n);
  return out;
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
/** 髪の色。毛先まで流れる濃い筋、ぎざぎざの輪の照り、内側の暗さを、面ごとに塗る */
function tone(g: Geo, color: string, band = true): Geo {
  const f = g.userData.smooth ? dye(g, color, 0) : paint(g, color, 0);
  const p = f.getAttribute('position');
  const c = f.getAttribute('color');
  const base = new THREE.Color(color);
  const shine = base.clone().multiplyScalar(1.42).lerp(new THREE.Color('#dfe8ff'), 0.06);
  const under = new THREE.Color(deep(color, 0.72));
  const strand = base.clone().lerp(under, 0.55);
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3 + 0.01;
    const a = Math.atan2(x, z);
    const r = Math.hypot(x, z);
    // 照りは頭の丸みに沿い、上下の縁が毛の流れでぎざぎざになる
    const saw = 0.008 * Math.abs(((a * 7.3) % 2 + 2) % 2 - 1) + 0.004 * Math.sin(a * 19);
    const lit = band && y > 0.2 - saw && y < 0.222 + saw * 0.5;
    const line = Math.sin(a * 21 + Math.sin(a * 5) * 2) + Math.sin(a * 34 + 1.3) > 1.35;
    const k = r < 0.1 && y < 0.2 ? under : lit ? shine : line ? strand : base;
    for (let j = i; j < i + 3; j++) c.setXYZ(j, k.r, k.g, k.b);
  }
  return puff(f, C, [1, 0.8, 1], 0.72);
}
/** 毛束。根元 a から、m に引かれて、先 b でとがる。甲の丸い帯にして、縁と途中に細い筋を入れる */
function tuft(color: string, a: V, m: V, b: V, w: number, t = 0.012, seg = 5): Geo {
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3(...m), new THREE.Vector3(...b));
  const S = seg * 2 + 2;
  // 幅の中の位置。両端の2つは裏へ回る
  const across = [-1, -0.72, -0.36, 0, 0.36, 0.72, 1, 0.5, -0.5];
  const M = across.length;
  const rings = Array.from({ length: S + 1 }, (_, i) => {
    const u = i / S;
    const p = curve.getPoint(u);
    const d = curve.getTangent(u);
    const out = p.clone().sub(new THREE.Vector3(...C));
    out.y *= 0.4;
    out.addScaledVector(d, -out.dot(d)).normalize();
    const side = new THREE.Vector3().crossVectors(d, out).normalize();
    // 途中がいちばん太く、先は細く流れる
    const k = u < 0.35 ? 0.82 + u * 0.52 : 1 - ((u - 0.35) / 0.65) ** (seg === 4 ? 1.15 : 1.7);
    const h = t * (0.14 + 0.86 * k);
    return across.map((q, n) => p.clone().addScaledVector(side, w * k * q).addScaledVector(out, n < 7 ? h * (1 - q * q) * 1.15 : -h * 0.5));
  });
  const pos: number[] = [];
  const mark: number[] = [];
  for (let i = 0; i < S; i++) for (let j = 0; j < M; j++) {
    const [p, q, r, s] = [rings[i][j], rings[i][(j + 1) % M], rings[i + 1][j], rings[i + 1][(j + 1) % M]];
    for (const v of [p, s, r, p, q, s]) pos.push(v.x, v.y, v.z);
    mark.push(w > 0.02 && i > 0 && ((j === 1 && i < S - 2) || (j === 4 && i > 1)) ? 1 : j > 6 ? 2 : 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  g.userData.smooth = true;
  const f = tone(g, color);
  const c = f.getAttribute('color');
  const groove = new THREE.Color(deep(color, 0.84));
  const inside = new THREE.Color(deep(color, 0.66));
  mark.forEach((v, n) => {
    if (!v) return;
    const k = v === 2 ? inside : groove;
    for (let i = n * 6; i < n * 6 + 6; i++) c.setXYZ(i, k.r, k.g, k.b);
  });
  return f;
}

/** 輪郭。ほおを目の下でいちばん広くし、あごは短く丸く閉じる。横から見たあごの下は、平らにせず耳へ向けて上げる */
const JAW: Record<Human['shape'], Row[]> = {
  woman: [[0.003, 0.01, 0.007, 0.012, 0.064], [0.0055, 0.023, 0.021, 0.022, 0.058], [0.009, 0.034, 0.034, 0.02, 0.051], [0.015, 0.048, 0.047, 0.023, 0.043], [0.03, 0.073, 0.068, 0.029, 0.027], [0.05, 0.096, 0.086, 0.036, 0.013], [0.066, 0.107, 0.093, 0.052, 0.007]],
  man: [[0, 0.012, 0.008, 0.014, 0.066], [0.0025, 0.026, 0.023, 0.026, 0.061], [0.006, 0.037, 0.037, 0.03, 0.053], [0.013, 0.05, 0.05, 0.036, 0.045], [0.03, 0.071, 0.07, 0.042, 0.027], [0.05, 0.088, 0.087, 0.046, 0.013], [0.068, 0.099, 0.094, 0.06, 0.006], [0.085, 0.108, 0.098, 0.099, 0.003]],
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
  const color = tintOf(h);
  const { front, back } = h;
  const fixed: Geo[] = [];
  const swing: Geo[] = [];
  const T = (a: V, m: V, b: V, w: number, t?: number, seg?: number, to = fixed) => to.push(tuft(color, a, m, b, w, t, seg));
  const both = (f: (s: number) => void) => [-1, 1].forEach(f);
  const spike = ([x, y, z, a, b, c, w]: number[], t = 0.02) => {
    T([x, y, z], [(x + a) / 2 + (a - x) * 0.15, (y + b) / 2 + 0.022, (z + c) / 2 + (c - z) * 0.15], [a, b, c], w, t, 4);
    // 先が2つに割れて見えるよう、短い毛を添える
    const q = (x + a + c) * 30 % 2 > 0 ? 1 : -1;
    T([x, y, z], [(x + a) / 2 + q * 0.014, (y + b) / 2 + 0.008, (z + c) / 2], [x + (a - x) * 0.82 + q * 0.026, y + (b - y) * 0.7 - 0.006, z + (c - z) * 0.85 + 0.012], w * 0.62, t * 0.8, 4);
  };
  const crop = back === 'crop';
  // 頭を包む殻。上は帽子のように、下は正面を空けて後ろを回る
  fixed.push(tone(form([[crop ? 0.17 : 0.13, 0.122, 0.02, 0.126, -0.008], [0.178, 0.127, 0.09, 0.13, -0.008], [0.206, 0.124, 0.116, 0.128, -0.008], [0.232, 0.113, 0.11, 0.118, -0.009], [0.262, 0.085, 0.086, 0.092, -0.011], [0.276, 0.055, 0.056, 0.06, -0.012], [0.284, 0.02, 0.021, 0.024, -0.013]], undefined, { n: 84, step: 0.007 }), color));
  const low = back === 'tail' || back === 'twin' ? 0.05 : crop ? 0.045 : 0.03;
  const shaved = crop ? mixed(color, cfg.skin[h.skin].color, 0.18) : color;
  const k = crop ? 1.005 : 1;
  fixed.push(tone(form([...([[low - 0.03, 0.03, 0.03, 0.045, -0.026], [low - 0.018, 0.052, 0.055, 0.074, -0.018]] as Row[]), [low, 0.075, 0.08, 0.094, -0.01], [0.075, 0.117, 0.1, 0.118, -0.009], [0.1, 0.1245, 0.112, 0.123, -0.008], [0.13, 0.124 * k, 0.118 * k, 0.127 * k, -0.008], [0.19, 0.127 * k, 0.122 * k, 0.13 * k, -0.008]], undefined, { n: 72, step: 0.012, open: crop ? 1.25 : 1.42 }), shaved, false));
  if (!crop) both((s) => T([s * 0.05, 0.262, 0.04], [s * 0.135, 0.225, 0.085], [s * 0.121, 0.105, 0.05], 0.034));

  if (front === 'up') for (const [x, tx, y, w] of [[-0.085, -0.115, 0.268, 0.03], [-0.045, -0.07, 0.318, 0.034], [0, -0.012, 0.334, 0.036], [0.045, 0.052, 0.326, 0.034], [0.085, 0.112, 0.276, 0.03]]) T([x, 0.194, 0.1 - Math.abs(x) * 0.55], [x * 1.05, y + 0.012, 0.15 - Math.abs(x) * 0.5], [tx, y, 0.005], w, 0.02);
  else for (const [i, [x0, x1, y, w]] of FRONT[front].entries()) {
    T([x0, 0.264, 0.05 - Math.abs(x0) * 0.2], [x0 * 0.75 + x1 * 0.35, 0.224, 0.14 - Math.abs(x1) * 0.35], [x1, y, 0.119 - (Math.abs(x1) / 0.12) ** 2 * 0.05], w);
    // 束の脇に、先の長さの違う細い毛を添える
    const s2 = i % 2 ? 1 : -1;
    const x2 = x1 + s2 * w * 0.72;
    if (Math.abs(x2) < 0.1) T([x0 + s2 * 0.006, 0.262, 0.056 - Math.abs(x0) * 0.2], [x0 * 0.7 + x2 * 0.4, 0.222, 0.144 - Math.abs(x2) * 0.35], [x2 + s2 * 0.004, y + (i % 3 ? 0.012 : -0.006), 0.123 - (Math.abs(x2) / 0.12) ** 2 * 0.05], w * 0.34, 0.008);
  }
  // もみあげ。前髪と横髪の間に残る肌を、耳の前へ下りる1束で埋める
  if (!crop) both((s) => {
    const y = back === 'short' || back === 'wolf' || back === 'curl' ? 0.066 : 0.044;
    T([s * 0.1, 0.228, 0.036], [s * 0.14, 0.16, 0.034], [s * 0.116, y, 0.03], 0.032, 0.01);
    T([s * 0.1, 0.228, 0.05], [s * 0.138, 0.17, 0.054], [s * 0.1135, y + 0.036, 0.05], 0.014, 0.008);
  });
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
    // 真上の1つは、向きが決まらず形が崩れるので作らない
    for (let i = 1; i < N; i++) {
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
    g.push(paint(new THREE.TorusGeometry(0.152, 0.012, 5, 18, Math.PI).scale(1, h.back === 'curl' ? 1.31 : 1.18, 1).translate(0, 0.128, -0.01), '#2b2d35', 0));
  }
  return g;
}

/**
 * 鼻先、ほお、口元、あご。横顔で分かるだけにし、正面では陰を出さない。正面から見た所ごとの、前への出っ張り（m）。
 * 横顔の線は、額から目の高さでくぼみ、上を向いた鼻先、鼻の下、上くちびる、口、下くちびる、くぼみ、あごの順に波打つ。
 * 口元は、鼻先とあご先を結ぶ線より前へ出さない。あご先は、口元より後ろへ引く（本人）
 */
function featureAt(x: number, y: number, girl: boolean): number {
  const at = (x0: number, y0: number, sx: number, sy: number) => (x0 ? hump(x - x0, sx) + hump(x + x0, sx) : hump(x, sx)) * hump(y - y0, sy);
  const k = girl ? 0.85 : 1.1;
  // 目は奥へ下げ、目尻ほど深くする
  return at(0.056, 0.1, 0.03, 0.028) * -0.008 + at(0, 0.1, 0.014, 0.014) * (girl ? -0.0055 : -0.003)
    // 鼻。下側は急に戻り、先が少し上を向く
    + at(0, 0.078, 0.0085, 0.013) * 0.006 * k + at(0, 0.0665, 0.0085, 0.0065) * 0.0095 * k - at(0, 0.0555, 0.011, 0.0045) * 0.002
    + at(0.056, 0.066, 0.022, 0.016) * 0.004
    // くちびる、口の切れ目、あごとの間
    + at(0, 0.0475, 0.016, 0.0046) * 0.0025 - at(0, 0.0415, 0.016, 0.0024) * 0.0013 + at(0, 0.0365, 0.014, 0.0044) * 0.0019 - at(0, 0.0255, 0.018, 0.005) * 0.003
    + at(0, 0.011, 0.016, 0.009) * (girl ? 0.0025 : 0.003);
}
/** 位置の同じ頂点の法線をならす */
function smoothed(g: Geo) {
  g.computeVertexNormals();
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const sums = new Map<string, number[]>();
  const key = (i: number) => `${Math.round(p.getX(i) * 1e5)},${Math.round(p.getY(i) * 1e5)},${Math.round(p.getZ(i) * 1e5)}`;
  for (let i = 0; i < p.count; i++) {
    const v = sums.get(key(i)) ?? [0, 0, 0];
    v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i);
    sums.set(key(i), v);
  }
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = sums.get(key(i))!;
    const l = Math.hypot(x, y, z) || 1;
    n.setXYZ(i, x / l, y / l, z / l);
  }
}

/** 頭の大きさ。6頭身ほど。離れても顔と髪で見分けられるよう、本物よりは少し大きい */
export const HEAD = 1.13;
export interface Head { root: THREE.Group; blink: (shut: boolean) => void; swing: THREE.Group; /** 表情を変える */ feel: (mood: Mood) => void; /** 涙を流している途中の顔にする。t は流れ始めてからの秒数 */ cry: (t: number) => void }
/** 頭。あごの先を原点に、正面は +Z。顔は絵を貼り、髪は束で作る */
export function buildHead(h: Human): Head {
  const skin = cfg.skin[h.skin].color;
  const root = new THREE.Group();
  const swing = new THREE.Group();
  const face = dye(form([...JAW[h.shape], ...SKULL.filter(([y]) => h.shape === 'woman' || y > 0.09)], undefined, { n: 96, step: 0.0024 }), '#ffffff', 0);
  const p = face.getAttribute('position');
  const uv: number[] = [];
  const girl = h.shape === 'woman';
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    if (z > 0.02) p.setZ(i, z + featureAt(x, y, girl) * clamp((z - 0.02) / 0.04, 0, 1));
    uv.push(...(z < -0.01 ? [0.02, 0.2] : [0.5 + x / 0.256, (y + 0.012) / 0.256]));
  }
  // あご先は口元より引き、あごの下は平らにせず、あご先から耳へ向けて上げる。絵の位置が動かないよう、uv を決めたあとで動かす
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    // 正面から見た頬とあごの丸みは変えない。上げるのは、エラより後ろと中心線の近くだけ
    const back = clamp((0.046 - z) / 0.08, 0, 1) * (1 - (girl ? 0.6 : 1) * clamp((Math.abs(x) - 0.02) / 0.035, 0, 1));
    if (z > 0) p.setZ(i, z - (girl ? 0.0055 : 0.0075) * (1 - clamp(y / 0.055, 0, 1)) * clamp(z / 0.05, 0, 1));
    p.setY(i, y + 0.046 * back * (1 - clamp(y / 0.085, 0, 1)));
  }
  // 鼻筋やほおの陰は出さず、大きな丸みの陰だけにする
  smoothed(face);
  puff(face, [0, 0.1, -0.06], [0.9, 0.45, 1], 0.9);
  face.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  let [open, shut] = [faceMap(h, false), faceMap(h, true)];
  const look = calm(196, { map: open });
  const m = new THREE.Mesh(face, look);
  m.castShadow = true;
  root.add(m);
  const mat = calm(150, { vertexColors: true, side: THREE.DoubleSide });
  const cut = h.back === 'crop' ? 0.006 : 0.004;
  // 耳。上が広く下がすぼまり、後ろへ少し寝る。縁を1段高くして、中のくぼみを見せる
  const lobe = (k: number, t: number, x: number, c: string) => [-1, 1].map((s) => {
    const shape = new THREE.Shape([[0.0115, -0.004], [0.0125, 0.012], [0.008, 0.024], [-0.003, 0.029], [-0.014, 0.024], [-0.0185, 0.01], [-0.0155, -0.006], [-0.008, -0.018], [-0.001, -0.027], [0.0065, -0.026], [0.009, -0.016]].map(([a, b]) => new THREE.Vector2(a * k, b * k + 0.001)));
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(new THREE.SplineCurve([...shape.getPoints(), shape.getPoints()[0]]).getPoints(40)), { depth: t, bevelEnabled: false });
    // 形の x は前、y は上、厚みは外へ
    const m4 = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(s, 0, 0));
    const p4 = g.applyMatrix4(m4).getAttribute('position');
    // 後ろの縁ほど、頭から離れる
    for (let i = 0; i < p4.count; i++) p4.setX(i, p4.getX(i) + s * Math.max(0, -p4.getZ(i)) * 0.45);
    return paint(g.rotateX(0.12).translate(s * (x + cut), 0.092, -0.016), c, 0);
  });
  const ears = [...lobe(1.06, 0.012, 0.1178, mixed(skin, '#b0503e', 0.08)), ...lobe(0.7, 0.0134, 0.1178, mixed(skin, '#a8443c', 0.36)), ...lobe(0.36, 0.0148, 0.1178, mixed(skin, '#b0503e', 0.08))];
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
  // 男性は、横髪が無くても顔が広く見えないよう、頭ごと細くする
  if (!girl) root.scale.x = 0.95;
  return { root, swing, blink: (s) => void (look.map = s ? shut : open), feel: (mood) => void ([open, shut] = [faceMap(h, false, mood), faceMap(h, true, mood)]), cry: (t) => void (look.map = tearMap(h, t)) };
}
/** 一覧に出す顔 */
export const buildBust = (h: Human) => buildHead(h).root;

/** 体の寸法（m）。中くらいの身長のとき */
const BODY = {
  woman: { thigh: 0.42, shin: 0.405, neck: 0.45, shoulder: 0.124, upper: 0.212, arm: 0.78, leg: 1, throat: [0.033, 0.036], seat: 0.152, stand: 0.072 },
  man: { thigh: 0.435, shin: 0.415, neck: 0.495, shoulder: 0.175, upper: 0.24, arm: 1.14, leg: 1.08, throat: [0.049, 0.058], seat: 0.13, stand: 0.079 },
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
  // くびれを深く、あばらから肩へは細いまま。腰で背が反り、胸が少し前へ出る
  woman: [[0.07, 0.102, 0.072, 0.078, 0.002], [0.14, 0.082, 0.064, 0.06, 0.01], [0.2, 0.089, 0.07, 0.066, 0.009], [0.27, 0.107, 0.078, 0.08, 0.003], [0.33, 0.117, 0.077, 0.088, -0.002], [0.375, 0.114, 0.062, 0.081, -0.007], [0.405, 0.08, 0.047, 0.06, -0.01], [0.43, 0.039, 0.035, 0.042, -0.009]],
  // 肩から腰へ逆三角に絞る。首の付け根は盛り上がる
  man: [[0.07, 0.113, 0.082, 0.086], [0.15, 0.115, 0.082, 0.08], [0.24, 0.147, 0.099, 0.093, 0.002], [0.33, 0.177, 0.103, 0.108], [0.39, 0.181, 0.088, 0.103, -0.002], [0.43, 0.15, 0.071, 0.088, -0.008], [0.455, 0.1, 0.06, 0.073, -0.01], [0.475, 0.06, 0.05, 0.056, -0.008]],
};
/** 胸、鎖骨、肩甲骨、背すじ。k は、重ねた服ほど小さく、m は女性の胸の大きさ */
const torsoRelief = (girl: boolean, stretch: number, k = 1, m = 1): Relief => (a, y0) => {
  const y = y0 / stretch;
  const back = -0.01 * hump(turnOf(a, Math.PI), 0.22) * hump(y - 0.24, 0.13) + 0.006 * twin(a, y, Math.PI - 0.6, girl ? 0.33 : 0.35, 0.34, 0.05);
  const front = girl
    ? m * (0.031 * twin(a, y, 0.48, 0.288, 0.4, 0.045) + 0.011 * twin(a, y, 0.5, 0.258, 0.32, 0.022)) - 0.006 * twin(a, y, 0.45, 0.212, 0.5, 0.018) + 0.005 * twin(a, y, 0.75, 0.39, 0.5, 0.007) - 0.003 * hump(turnOf(a, 0), 0.12) * hump(y - 0.17, 0.05)
    : 0.018 * twin(a, y, 0.52, 0.342, 0.42, 0.038) - 0.007 * hump(turnOf(a, 0), 0.13) * hump(y - 0.3, 0.11) - 0.006 * twin(a, y, 0.5, 0.286, 0.5, 0.013) + 0.011 * twin(a, y, 1.55, 0.3, 0.42, 0.06) + 0.006 * twin(a, y, 0.8, 0.425, 0.5, 0.009) + 0.003 * (twin(a, y, 0.22, 0.235, 0.16, 0.015) + twin(a, y, 0.22, 0.19, 0.16, 0.015) + twin(a, y, 0.22, 0.145, 0.16, 0.015));
  return (front + back) * k;
};
/** 布のしわ。高さ y0 のまわりへ寄る、斜めの細いうね */
export const folds = (at: number, reach: number, deep: number, seed = 0): Relief => (a, y) => {
  const w = hump(y - at, reach);
  if (w < 0.02) return 0;
  return deep * w * (Math.sin(a * 4 + y * 62 + seed) * 0.6 + Math.sin(a * 6 - y * 88 + seed * 2.3) * 0.4);
};
const all = (...list: Relief[]): Relief => (a, y) => list.reduce((n, f) => n + f(a, y), 0);
/** 当てはまる所だけ、別の色に塗る。境目の面は細かく割って、なめらかな線にする。襟ぐりの肌や、胸の下の陰に使う */
function stain(g: Geo, c: string, is: (x: number, y: number, z: number, down: number) => boolean): Geo {
  const names = ['position', 'normal', 'color'] as const;
  const from = names.map((k) => g.getAttribute(k));
  const k = new THREE.Color(c).toArray();
  const out: number[][] = [[], [], []];
  const on = (v: number[]) => is(v[0], v[1], v[2], -v[4]);
  const half = (a: number[], b: number[]) => a.map((q, i) => (q + b[i]) / 2);
  const put = (t: number[][], depth: number) => {
    const n = t.filter(on).length;
    if (n % 3 && depth) {
      const [a, b, d] = t;
      const [ab, bd, da] = [half(a, b), half(b, d), half(d, a)];
      for (const q of [[a, ab, da], [ab, b, bd], [da, bd, d], [ab, bd, da]]) put(q, depth - 1);
      return;
    }
    for (const v of t) {
      out[0].push(...v.slice(0, 3));
      out[1].push(...v.slice(3, 6));
      out[2].push(...(n > 1 ? k : v.slice(6, 9)));
    }
  };
  for (let i = 0; i < from[0].count; i += 3) put([i, i + 1, i + 2].map((j) => from.flatMap((a) => [a.getX(j), a.getY(j), a.getZ(j)])), 2);
  names.forEach((name, i) => g.setAttribute(name, new THREE.Float32BufferAttribute(out[i], 3)));
  return g;
}
/** 布。角だけ立てて、筒の縦縞を消す */
export const cloth = (g: Geo, c: string, shade = 0.1) => (g.userData.smooth ? dye(g, c, shade) : toCreasedNormals(paint(g, c, shade), 0.9));
const tube = (list: Row[], c: string, n = 30, shade = 0.1, relief?: Relief) => cloth(form(list, relief, { n, step: 0.012 }), c, shade);
const round = (y: number, r: number, z = 0): Row => [y, r, r * 1.04, r * 1.04, z];

/** 手。甲と、少し曲げた4本の指、親指。手のひらは体の側を向く */
/** hook は、指の先を物の縁にかけた手。指が途中から、手のひらの側へ折れる */
export function handOf(s: number, t: number, c: string, hook = false): Geo[] {
  const y = -FORE;
  const bone = (a: V, m: V, b: V, r: number) => {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, m, b].map((v) => new THREE.Vector3(...v))), 5, r, 7);
    const tip = new THREE.SphereGeometry(r, 7, 5).translate(...b);
    return [g, tip].map((k) => dye(Object.assign(k.toNonIndexed(), {}), c, 0));
  };
  const palm = cloth(form([[y - 0.07, 0.0115 * t, 0.033 * t, 0.029 * t, 0.003], [y - 0.045, 0.0155 * t, 0.034 * t, 0.03 * t, 0.001], [y - 0.012, 0.0155 * t, 0.022 * t, 0.021 * t], [y + 0.02, 0.017 * t, 0.022 * t, 0.022 * t]], undefined, { n: 16, step: 0.012 }), c, 0);
  const fingers = [0.0255, 0.009, -0.0075, -0.0225].flatMap((z, i) => {
    const l = [0.064, 0.072, 0.068, 0.054][i] * (0.9 + t * 0.1);
    if (hook) return bone([0, y - 0.066, z * t], [-s * 0.005, y - 0.066 - l * 0.52, z * t * 1.06], [-s * 0.05, y - 0.066 - l * 0.66, z * t * 1.04], 0.0078 * t * (i === 3 ? 0.86 : 1));
    return bone([0, y - 0.066, z * t], [s * 0.002, y - 0.066 - l * 0.5, z * t * 1.04], [-s * 0.016, y - 0.066 - l * 0.92, z * t * 0.98], 0.0078 * t * (i === 3 ? 0.86 : 1));
  });
  // 親指は横へ開き、物の手前の面を押さえる
  if (hook) return [palm, ...fingers, ...bone([-s * 0.004, y - 0.02, 0.022 * t], [-s * 0.01, y - 0.052, 0.052 * t], [-s * 0.02, y - 0.084, 0.062 * t], 0.0088 * t)];
  return [palm, ...fingers, ...bone([-s * 0.004, y - 0.02, 0.022 * t], [-s * 0.012, y - 0.048, 0.042 * t], [-s * 0.02, y - 0.078, 0.046 * t], 0.0088 * t)];
}

/** 体の動かし方。sit は椅子、desk は机に両手、hang は片手で綱につかまる、squat はしゃがむ */
export type HumanPose = 'stand' | 'sit' | 'desk' | 'hang' | 'squat';
/** 立ったまま見せるしぐさ。wave は大きく手を振る、shout は口に両手を添える、sorry は手を合わせて頭を下げる、fists は胸の前でこぶしを握る、
 * hold は前の物を片手でつかむ、hark は耳に手を当てる、knock は床をこぶしでたたく、
 * easy は腕を下ろす、call は両手を大きく振る、gasp は両手を口元へ上げる、lean は身を乗り出す、think はあごに手を当てる */
export type Gesture = 'none' | 'easy' | 'wave' | 'call' | 'shout' | 'gasp' | 'lean' | 'think' | 'sorry' | 'fists' | 'hold' | 'hark' | 'knock';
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
  hold: { arm: [-0.1, 0.2, -0.5, -0.2], off: [-1.12, 0.06, -0.34, 0] },
  hark: { arm: [-1.3, 0.5, -2.35, -0.1], off: [0.04, 0.13, -0.28, -0.05] },
  knock: { arm: [-0.72, 0.05, -0.3, -0.1], off: [-0.9, 0.1, -1.1, -0.5], bow: 0.5 },
};
/** 動きを減らす設定 */
const STILL = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
interface Limb { a: THREE.Group; b: THREE.Group; /** 足首から先。hooked の人は、手首から先も */ c?: THREE.Group }

/** 乗り手1人。正面は +Z、単位はメートル。歩きは速さから足の運びを決める */
export class HumanView {
  readonly root = new THREE.Group();
  pose: HumanPose = 'stand';
  /** 横を向く、うなずくなど、外から足す頭の向き */
  look = { x: 0, y: 0 };
  act: Gesture = 'none';
  /** 両手をかける所（世界の座標。右手、左手の手首）。hooked の人だけ。届かなければ、そちらへ腕を伸ばす */
  grip: [THREE.Vector3, THREE.Vector3] | null = null;
  /** 涙が流れ始めてからの秒数。weep の顔で 0 を入れると、1粒ずつ流れて消える */
  tears: number | null = null;
  /** まぶしくて、目をつぶっている */
  dazzled = false;
  /** knock で、右のこぶしを床からどれだけ上げるか（m）。0 で床に付く */
  fist = 0;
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
  /** 腰に手を当てる、手を前で重ねる、片手をポケットの口に掛ける、腕を下ろす */
  private readonly stance: 'hip' | 'front' | 'pocket' | 'easy';

  /** hooked は、両手が手首で曲がり、物の縁に指をかけた形の人（grip で、かける所を渡す） */
  constructor(private readonly h: Human, phones = false, hooked = false) {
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
    this.stance = loose && girl ? 'front' : girl ? 'hip' : loose ? 'easy' : 'pocket';
    const pants = suit ? main : over ? '#2f3340' : h.cloth === 'ink' || h.cloth === 'navy' ? '#5b6278' : '#383f54';
    const mat = calm(150, { vertexColors: true, side: THREE.DoubleSide });
    const N = B.neck;
    const chest = CHEST[shape].map(([y, ...r]) => [y * stretch, ...r] as Row);
    // 背の低い人は、体つきも控えめにする
    const m = h.tall === 'low' ? 0.6 : 1;
    const bare = torsoRelief(girl, stretch, 0.95, m);
    const over2 = torsoRelief(girl, stretch, 0.6, m);
    const { seat } = B;
    /** 前の合わせの縁取り。open は開いている角度 */
    const hem = (g: Geo, open: number) => stain(g, trim, (x, _, z) => z > 0 && Math.abs(x) < 0.16 && Math.abs(Math.atan2(x, z)) < open + 0.11);
    /** ズボンの脇の縫い目 */
    const seam = (g: Geo, s: number) => stain(g, deep(pants, 0.74), (x, _, z) => x * s > 0.02 && Math.abs(z + 0.006) < 0.0028);
    /** 胸の下と、わきに入る1段の陰 */
    const shadow = (g: Geo, c: string) => stain(g, deep(c, 0.8), (_, y, z, down) => down > 0.34 && z > 0.02 && y > 0.17 * stretch && y < 0.31 * stretch);
    const fat = (d: number, lo: number, hi: number): Row[] => chest.filter(([y]) => y >= lo && y <= hi).map(([y, w, f, b, z]) => [y, w + d, f + d, b + d, z]);
    const waist = chest[1][1];

    const hip: Geo[] = [cloth(form(girl ? [[-0.085, 0.1, 0.068, 0.09], [-0.04, 0.15, 0.082, 0.107], [0, seat, 0.087, 0.109], [0.045, 0.13, 0.082, 0.096], [0.09, 0.101, 0.073, 0.079]] : [[-0.07, 0.1, 0.082, 0.09], [-0.01, seat, 0.092, 0.104], [0.09, 0.115, 0.084, 0.087]], all((a, y) => (girl ? 0.008 : 0.006) * twin(a, y, Math.PI - 0.5, -0.03, 0.5, 0.05) - 0.008 * hump(turnOf(a, Math.PI), 0.14) * hump(y + 0.03, 0.04), folds(-0.02, 0.03, 0.0016))), over ? trim : pants)];
    const inner = suit ? main : under;
    const shirt = shadow(cloth(form(chest, torsoRelief(girl, stretch, 1, m)), inner), inner);
    // 襟ぐり。女性は鎖骨が見えるまで広く、男性は首に沿って開ける
    const [dip, rim] = girl ? [0.074, 0.62] : [0.058, 0.5];
    const tan = mixed(skin, '#8a3f38', 0.08);
    const scoop = (d: number) => (x: number, y: number, z: number) => z > -0.02 && y > N - dip - d + rim * Math.abs(x) ** 1.35;
    if (!suit) stain(stain(shirt, deep(under, 0.86), scoop(0.011)), tan, scoop(0));
    const up: Geo[] = [shirt];
    const belt = (c: string) => hip.push(cloth(skinOf([[0.052, girl ? 0.134 : 0.13, 0.094, 0.099], [0.088, girl ? 0.113 : 0.123, girl ? 0.084 : 0.092, girl ? 0.086 : 0.093]], 28), c, 0), paint(new THREE.BoxGeometry(0.036, 0.034, 0.014).translate(0, 0.07, 0.096), accent, 0));
    const collar = (lo: number, hi: number, d: number, open: number, c: string) => up.push(cloth(skinOf([[N + lo, 0.092 + d, 0.075 + d, 0.085 + d, -0.01], [N + (lo + hi) / 2, 0.098 + d, 0.082 + d, 0.098 + d, -0.014], [N + hi, 0.088 + d, 0.07 + d, 0.1 + d, -0.02]], 18, open), c, 0));
    if (wear === 'jacket') {
      // 丈を腰骨より上で切り、脚を長く見せる
      const lo = girl ? 0.2 : 0.14;
      belt('#23262d');
      up.push(hem(shadow(cloth(form([[lo - 0.03, waist + 0.018, 0.088, 0.09], ...fat(girl ? 0.016 : 0.022, lo, N - 0.05), [N - 0.02, 0.09, 0.07, 0.08, -0.012]], all(bare, folds(lo + 0.03, 0.05, 0.004), folds(N - 0.1, 0.05, 0.002, 2)), { open: 0.5 }), main), main), 0.5));
      up.push(cloth(skinOf([[lo - 0.055, waist + 0.006, 0.084, 0.088], [lo - 0.02, waist + 0.022, 0.095, 0.099]], 18, 0.5), trim), cloth(skinOf([[lo - 0.024, waist + 0.024, 0.097, 0.101], [lo - 0.01, waist + 0.026, 0.099, 0.103]], 18, 0.5), accent, 0));
      collar(-0.045, 0.035, 0, 0.75, trim);
    } else if (wear === 'over') {
      // 肩が落ちるほど大きい上着。すそは腿まで
      up.push(cloth(form([[-0.075, 0.172, 0.13, 0.142], [0, 0.18, 0.136, 0.146], [0.13, waist + 0.076, 0.132, 0.132], ...fat(0.046, 0.25, N - 0.07), [N - 0.025, 0.1, 0.078, 0.088, -0.012]], all(over2, folds(0.02, 0.07, 0.006), folds(0.2, 0.06, 0.004, 1.5)), { open: 0.36 }), main));
      up.push(cloth(skinOf([[-0.09, 0.172, 0.131, 0.143], [-0.045, 0.179, 0.136, 0.147]], 18, 0.36), accent, 0));
      collar(-0.05, 0.05, 0.016, 0.7, trim);
      up.push(paint(new THREE.BoxGeometry(0.15, 0.03, 0.012).translate(0, 0.27, girl ? -0.13 : -0.148), accent, 0));
    } else if (wear === 'hoodie') {
      up.push(cloth(form([[0.012, seat + 0.006, 0.104, 0.12], [0.05, seat + 0.014, 0.116, 0.126], ...fat(girl ? 0.03 : 0.034, 0.13, N - 0.06), [N - 0.03, 0.088, 0.07, 0.08, -0.008], [N + 0.002, 0.066, 0.054, 0.064, -0.008]], all(torsoRelief(girl, stretch, 0.85, m), folds(0.06, 0.05, 0.005), folds(0.2, 0.05, 0.003, 1))), main));
      up.push(cloth(skinOf([[-0.012, seat + 0.003, 0.102, 0.118], [0.03, seat + 0.01, 0.11, 0.125]], 28), trim));
      // 前の袋と、首の後ろに落ちたフード、差し色のひも
      up.push(cloth(new THREE.CylinderGeometry(0.125, 0.15, 0.085, 7, 1, false, -0.62, 1.24).translate(0, 0.095, -0.018), trim));
      up.push(cloth(skinOf([[N - 0.07, 0.115, 0.05, 0.12, -0.01], [N - 0.02, 0.138, 0.06, 0.148, -0.012], [N + 0.028, 0.105, 0.045, 0.125, -0.014]], 18, 0.85), trim, 0));
      for (const s of [-1, 1]) up.push(paint(new THREE.CylinderGeometry(0.007, 0.007, 0.12 + s * 0.012, 5).rotateX(-0.12).translate(s * 0.034, N - 0.11, girl ? 0.118 : 0.122), accent, 0));
    } else if (wear === 'coat') {
      belt('#23262d');
      up.push(hem(cloth(form([[0.03, seat + (girl ? 0.008 : 0.03), girl ? 0.112 : 0.13, 0.124], [0.08, waist + 0.04, 0.098, 0.1], ...fat(girl ? 0.016 : 0.022, 0.13, N - 0.05), [N - 0.02, 0.092, 0.072, 0.082, -0.012]], all(bare, folds(0.13, 0.04, 0.004)), { open: 0.42 }), main), 0.42));
      collar(-0.05, 0.075, 0.012, 0.62, trim);
      for (const s of [-1, 1]) up.push(paint(new THREE.BoxGeometry(0.02, 0.02, 0.014).translate(s * 0.075, 0.24, girl ? 0.09 : 0.112), accent, 0), paint(new THREE.BoxGeometry(0.02, 0.02, 0.014).translate(s * 0.07, 0.15, girl ? 0.08 : 0.1), accent, 0));
      // 膝下まで届くすそ。歩くと後ろへなびく
      this.tails.add(solid([cloth(form([[-0.52, girl ? 0.235 : 0.24, girl ? 0.17 : 0.198, 0.215, -0.02], [-0.26, girl ? 0.2 : 0.21, girl ? 0.146 : 0.168, 0.17, -0.008], [0, seat + (girl ? 0.014 : 0.038), girl ? 0.114 : 0.134, 0.126]], (a, y) => 0.013 * Math.sin(a * 7 + 0.6) * clamp(-y / 0.45, 0, 1), { open: 0.42, n: 44, step: 0.04 }), main), cloth(form([[-0.535, girl ? 0.241 : 0.246, girl ? 0.175 : 0.203, 0.221, -0.021], [-0.5, girl ? 0.237 : 0.243, girl ? 0.172 : 0.2, 0.217, -0.019]], (a) => 0.013 * Math.sin(a * 7 + 0.6), { open: 0.42, n: 44 }), accent, 0)], mat));
      this.tails.position.y = 0.045;
      this.tails.scale.y = (B.thigh + B.shin) / (BODY[shape].thigh + BODY[shape].shin);
    } else {
      // 操縦服。体に沿う一枚に、濃い当て布と固定帯
      up.push(shadow(cloth(form(fat(0.008, 0, N - 0.05), all(torsoRelief(girl, stretch, 1, m), folds(0.15, 0.035, 0.0022))), main), main), cloth(skinOf([[0.055, girl ? 0.128 : waist + 0.02, 0.09, 0.096], [0.095, girl ? 0.106 : waist + 0.012, 0.085, 0.084]], 28), '#262932', 0));
      const ring = girl ? 0 : 0.019;
      up.push(cloth(form([...fat(0.016, N - 0.09, N - 0.015), [N + 0.002, 0.062 + ring, 0.056 + ring, 0.064 + ring, -0.008], [N + 0.03, 0.058 + ring, 0.052 + ring, 0.062 + ring, -0.01]], torsoRelief(girl, stretch, 0.8, m)), '#2f3340'));
      up.push(cloth(skinOf([[N + 0.016, 0.062 + ring, 0.056 + ring, 0.066 + ring, -0.01], [N + 0.034, 0.062 + ring, 0.056 + ring, 0.066 + ring, -0.01]], 28), accent, 0));
      for (const s of [-1, 1]) {
        const strap = new THREE.CatmullRomCurve3([[0.05, N - 0.05, girl ? 0.072 : 0.082], [0.07, N * 0.78, girl ? 0.096 : 0.116], [0.075, N * 0.64, girl ? 0.116 : 0.122], [0.055, 0.17, 0.094], [0.06, 0.08, 0.092]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z)));
        up.push(paint(new THREE.TubeGeometry(strap, 24, 0.011, 6), accent, 0));
      }
      up.push(paint(new THREE.BoxGeometry(0.06, 0.05, 0.02).translate(0, 0.2, girl ? 0.096 : 0.108), '#c9ccd2', 0), paint(new THREE.BoxGeometry(0.12, 0.17, 0.05).translate(0, 0.27, -0.105), '#2f3340', 0), paint(new THREE.BoxGeometry(0.03, 0.1, 0.02).translate(0, 0.27, -0.135), accent, 0));
      belt('#262932');
    }
    // 詰襟の操縦服では、首の付け根が襟から出ないよう細くする
    const [th0, th1] = suit ? [B.throat[0], B.throat[0] * 0.92] : B.throat;
    up.push(cloth(form([[N - 0.06, th1 * 1.1, th1 * 0.95, th1 * 1.05, -0.004], [N - 0.02, th1 * 1.08, th1, th1 * 1.05], [N + 0.03, th0 * 1.02, th0, th0 * 1.05], [N + 0.1, th0 * 1.06, th0, th0 * 1.1]], (a, y) => 0.0035 * twin(a, y, 0.55 + (y - N) * 5, N + 0.01, 0.22, 0.06) + (girl || suit ? 0 : 0.007) * hump(turnOf(a, 0), 0.25) * hump(y - N - 0.045, 0.014), { n: 24 }), mixed(skin, '#8a3f38', 0.2), 0));
    const bulk = solid(up, mat);
    // 襟や腕の影が、服に四角く落ちるのを防ぐ
    bulk.receiveShadow = false;
    this.torso.add(bulk, this.neck, this.tails);
    this.hips.add(solid(hip, mat), this.torso);
    this.head = buildHead(phones ? { ...h, extra: 'phones' } : h);
    this.head.root.scale.multiplyScalar(HEAD);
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
    const wide = over ? 1.42 : wear === 'hoodie' ? (girl ? 1.18 : 1.06) : suit ? 0.88 : 1.02;
    const glove = suit || wear === 'jacket' ? '#2b2d35' : skin;
    this.arms = [-1, 1].map((s) => {
      const q = t * wide;
      // 肩の丸み、二の腕、ひじのしわ
      const out = s > 0 ? Math.PI / 2 : Math.PI * 1.5;
      const meat = (loose ? 0.4 : 1) * (girl ? 0.5 : 1.35);
      // 手首へ向けて細くする。男性は前腕のひじ側が張る
      const wrist = loose ? 1 : girl ? 0.84 : 0.94;
      const brawn = loose || girl ? 1 : 1.1;
      const upper: Geo[] = [tube([round(-B.upper - 0.02, 0.039 * q), round(-B.upper * 0.5, 0.046 * q), round(-0.03, 0.053 * (1 + (q - 1) * 0.5)), round(-0.004, 0.05 * (1 + (q - 1) * 0.4)), round(0.018, 0.038 * t), round(0.029, 0.018 * t), round(0.032, 0.003)], main, 20, 0.1, all((a, y) => meat * t * (0.006 * hump(turnOf(a, out), 0.9) * hump(y + 0.03, 0.05) + 0.005 * hump(turnOf(a, 0), 0.8) * hump(y + B.upper * 0.5, 0.05) + 0.004 * hump(turnOf(a, Math.PI), 0.8) * hump(y + B.upper * 0.42, 0.05)), folds(-B.upper, 0.045, loose ? 0.007 : 0.0035, s), folds(-0.05, 0.03, 0.002, s * 2)))];
      if (suit) upper.push(tube([round(-0.075, 0.059 * t), round(-0.02, 0.062 * t), round(0.006, 0.054 * t), round(0.026, 0.034 * t), round(0.036, 0.003)], '#2f3340'));
      const cuff = loose ? 0.02 : 0;
      const fore: Geo[] = [
        tube([round(-FORE - cuff, 0.037 * q * wrist), round(-FORE * 0.3, 0.046 * q * brawn), round(0, 0.041 * q), round(0.03, 0.02)], main, 20, 0.1, all(folds(-0.02, 0.035, loose ? 0.006 : 0.003, s + 1), folds(-FORE - cuff + 0.03, 0.035, loose ? 0.006 : 0.0015, s + 3))),
        tube([round(-FORE - cuff - 0.022, 0.037 * q * wrist), round(-FORE - cuff + 0.006, 0.041 * q * wrist)], over ? accent : trim),
        ...(hooked ? [] : handOf(s, t, glove)),
      ];
      if (glove !== skin) fore.push(tube([round(-FORE - 0.03, 0.034 * t), round(-FORE + 0.012, 0.047 * q * wrist)], glove, 20, 0));
      return joint(this.torso, s * (B.shoulder + (over ? 0.012 : 0)), N - 0.09, B.upper, upper, fore);
    });
    if (hooked) this.arms.forEach((limb, i) => {
      const c = new THREE.Group();
      c.position.y = -FORE;
      c.add(solid(handOf(i ? 1 : -1, t, glove === skin ? glove : '#4e587e', true).map((g) => g.translate(0, FORE, 0)), mat));
      limb.b.add(c);
      limb.c = c;
    });
    const k = B.leg * (loose ? 0.88 : suit ? 0.92 : 0.97);
    const big = (loose ? 1.14 : 1) * (girl ? 0.95 : 1.07);
    const { thigh: TH, shin: SH } = B;
    const sole = -SH - SOLE;
    const shoe = loose ? '#f0ebdf' : '#2b2c33';
    this.legs = [-1, 1].map((s) => {
      const upper: Geo[] = [seam(tube(girl ? [[-TH, 0.045 * k, 0.048 * k, 0.046 * k], [-TH * 0.6, 0.061 * k, 0.065 * k, 0.062 * k], [-0.16, 0.077 * k, 0.078 * k, 0.085 * k], [-0.08, 0.08 * k, 0.08 * k, 0.1 * k], [0.02, 0.068 * k, 0.07 * k, 0.096 * k]] : [[-TH, 0.052 * k, 0.054 * k, 0.052 * k], [-TH * 0.55, 0.067 * k, 0.07 * k, 0.066 * k], [-0.08, 0.075 * k, 0.08 * k, 0.085 * k], [0.02, 0.064 * k, 0.07 * k, 0.08 * k]], pants, 30, 0.1, all((a, y) => (loose ? 0.5 : 1) * (girl ? 0.8 : 1.5) * (0.006 * hump(turnOf(a, 0), 0.9) * hump(y + TH * 0.45, 0.1) + 0.004 * hump(turnOf(a, s > 0 ? Math.PI / 2 : Math.PI * 1.5), 0.7) * hump(y + 0.1, 0.08)), folds(-TH + 0.01, 0.05, 0.0035, s), folds(-0.04, 0.04, 0.003, s + 2))), s)];
      if (suit) upper.push(tube([[-TH - 0.03, 0.053 * k, 0.058 * k, 0.045 * k], [-TH + 0.06, 0.058 * k, 0.066 * k, 0.05 * k]], '#2f3340'), tube([round(-0.2, 0.082 * k), round(-0.165, 0.084 * k)], accent, 20, 0));
      const lower: Geo[] = [seam(tube([[-SH + 0.02, (girl ? 0.033 : 0.038) * k, (girl ? 0.036 : 0.042) * k, (girl ? 0.037 : 0.044) * k], [-SH * 0.62, (girl ? 0.039 : 0.044) * k, 0.045 * k, 0.05 * k], [-SH * 0.25, 0.05 * k, 0.046 * k, 0.062 * k, -0.004], [0, (girl ? 0.043 : 0.049) * k, (girl ? 0.047 : 0.053) * k, (girl ? 0.045 : 0.05) * k], [0.03, 0.04 * k, 0.045 * k, 0.04 * k]], pants, 30, 0.1, all((a, y) => 0.005 * hump(turnOf(a, 0), 0.5) * hump(y + 0.005, 0.03) + (girl ? 0.009 : 0.013) * hump(turnOf(a, Math.PI), 0.8) * hump(y + SH * 0.28, 0.07), folds(0, 0.04, 0.0022, s + 4), folds(-SH + 0.07, 0.05, loose ? 0.006 : 0.002, s + 5))), s)];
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
      const limb = joint(this.root, s * B.stand, 0, TH, upper, lower);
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

  /** 見せる所。bust は脚を除いた上半身（狭い所から体を出す場面で使う） */
  show(what: 'all' | 'bust') {
    for (const o of this.hips.children) if (o !== this.torso) o.visible = what === 'all';
    for (const l of this.legs) l.a.visible = what === 'all';
  }

  /** 右のこぶしを、足元の床へ届かせる。ひじは体の外へ逃がす */
  private press(w: number) {
    const { a, b } = this.arms[0];
    this.root.updateMatrixWorld(true);
    const k = this.root.getWorldScale(new THREE.Vector3()).x;
    const to = this.torso.worldToLocal(this.root.localToWorld(new THREE.Vector3(-0.06, 0.055 + this.fist / k, 0.5))).sub(a.position);
    const [u, f] = [-b.position.y, FORE + 0.055];
    const l = clamp(to.length(), 0.08, u + f - 0.004);
    const bend = Math.PI - Math.acos(clamp((u * u + f * f - l * l) / (2 * u * f), -1, 1));
    const reach = new THREE.Vector3(0, -u - f * Math.cos(bend), f * Math.sin(bend)).normalize();
    a.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(reach, to.normalize()), w);
    b.quaternion.slerp(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -bend), w);
  }

  /** 両腕を、渡された所へ届かせ、手のひらを下に、指先を前へ向けて置く。ひじは外の下へ曲がる */
  private hang(grip: [THREE.Vector3, THREE.Vector3]) {
    this.root.updateMatrixWorld(true);
    const V = () => new THREE.Vector3();
    const turn = this.torso.getWorldQuaternion(new THREE.Quaternion());
    const back = turn.clone().invert();
    const face = new THREE.Quaternion().setFromUnitVectors(V().set(0, 0, 1), V().set(0, 0, 1).applyQuaternion(this.root.getWorldQuaternion(new THREE.Quaternion())));
    this.arms.forEach(({ a, b, c }, i) => {
      const s = i ? 1 : -1;
      const u = -b.position.y;
      const to = this.torso.worldToLocal(grip[i].clone()).sub(a.position);
      const d = clamp(to.length(), 0.12, u + FORE - 0.006);
      to.normalize();
      const along = (u * u - FORE * FORE + d * d) / (2 * d);
      const pole = V().set(s * 0.75, -0.8, -0.1).applyQuaternion(face).applyQuaternion(back);
      pole.addScaledVector(to, -pole.dot(to)).normalize();
      const elbow = to.clone().multiplyScalar(along).addScaledVector(pole, Math.sqrt(Math.max(0, u * u - along * along)));
      const fore = to.clone().multiplyScalar(d).sub(elbow).normalize();
      // 二の腕は -Y へ伸び、ひじは X 軸で、前（+Z）へ曲がる
      const y = elbow.clone().normalize().negate();
      const z = fore.clone().addScaledVector(y, -fore.dot(y)).normalize();
      const basis = (p: THREE.Vector3, q: THREE.Vector3) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(p, q), p, q));
      a.quaternion.copy(basis(y, z));
      b.quaternion.setFromAxisAngle(V().set(1, 0, 0), -Math.acos(clamp(-fore.dot(y), -1, 1)));
      // 手は、手のひら（外向きの逆）を下へ。指先は正面へ、少し下がる
      const tip = V().set(0, -0.16, 1).normalize().applyQuaternion(face);
      const side = V().set(0, s, 0);
      side.addScaledVector(tip, -side.dot(tip)).normalize();
      const palm = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, tip.clone().negate(), V().crossVectors(side, tip.clone().negate())));
      c!.quaternion.copy(turn.clone().multiply(a.quaternion).multiply(b.quaternion).invert().multiply(palm));
    });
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
      else if (stance === 'pocket' && s === lead) add(0.3, s * 0.24, -0.62, -s * 0.75);
      else add(0.06, s * 0.13, -0.26, -s * 0.1);
      if (pose === 'sit' || pose === 'desk') {
        still = { thigh: -Math.PI / 2 + 0.04, knee: Math.PI / 2 - 0.04, foot: 0 };
        [out, turn] = [s * 0.09, 0];
        [up, side, bend, roll] = pose === 'desk' ? [-0.62, s * 0.1, -1.0, -s * 0.12] : [-0.42, s * 0.04, -0.85, -s * 0.5];
      } else if (pose === 'hang') {
        still = i ? { thigh: -0.55, knee: 1.0, foot: 0.3 } : { thigh: 0.06, knee: 0.22, foot: 0.35 };
        [out, turn] = [i ? 0.04 : -0.04, 0];
        [up, side, bend, roll] = i ? [0.1, 0.34, -0.35, 0] : [-2.95, 0.02, -0.18, 0];
      }
      if (pose === 'squat') {
        // ひざを抱えるようにしゃがむ。かかとは少し浮く
        still = { thigh: i ? -1.98 : -1.72, knee: i ? 2.46 : 2.62, foot: i ? -0.36 : -0.62 };
        [out, turn] = [s * 0.2, s * 0.12];
        [up, side, bend, roll] = [-0.95, s * 0.06, -0.9, -s * 0.4];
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
      low = Math.max(low, TH * Math.cos(still.thigh) + SH * Math.cos(still.thigh + still.knee) + SOLE + (pose === 'squat' ? 0.05 : 0));
    });
    const hip = low + (tall - low) * go;
    for (const l of legs) l.a.position.y = hip;
    hips.position.y = hip;
    const cock = rest * shift * lead * (stance === 'front' ? 0.4 : 1);
    // 腰は前に出す脚に付いて回り、着いていない側へわずかに落ちる。肩は逆へひねる
    const side = Math.sin(this.phase * Math.PI * 2);
    hips.rotation.set(0, swing * (0.09 + run * 0.05) * go, 0.035 * cock - side * (0.03 + run * 0.02) * go);
    torso.rotation.set((pose === 'desk' ? 0.1 : 0) + (0.03 + run * 0.1 + hard * 0.13) * go - rest * 0.03 + breath * 0.01, -swing * (0.17 + run * 0.13 + hard * 0.06) * go - 0.055 * rest * lead, -0.065 * cock + side * (0.03 + run * 0.02) * go);
    torso.rotation.x += (shown.bow ?? 0) * w + (pose === 'squat' ? 0.34 : 0);
    neck.rotation.set(-torso.rotation.x * (shown.bow ? 0.2 : 0.75) + breath * 0.012 + this.look.x, -(torso.rotation.y + hips.rotation.y) * 0.92 + Math.sin(time * 0.37 + this.beat) * 0.09 * (1 - go) + this.look.y, rest * lead * (girl ? 0.075 : 0.03));
    if (this.shown === 'knock' && w > 0.01) this.press(w);
    // 長い髪とすそは、体より少し遅れて付いてくる
    this.sway += (go * 0.16 + run * 0.4 + breath * 0.015 - this.sway) * damp(6, dt);
    this.head.swing.rotation.set(this.sway + Math.sin(this.phase * Math.PI * 4 - 0.9) * (0.04 + run * 0.06) * go, 0, Math.sin(this.phase * Math.PI * 2 - 0.8) * 0.08 * go - neck.rotation.z * 0.8);
    tails.rotation.x = 0.03 + this.sway * 0.9 + Math.sin(this.phase * Math.PI * 4 - 0.6) * (0.04 + run * 0.05) * go;
    tails.visible = pose !== 'sit' && pose !== 'desk' && pose !== 'squat';
    this.head.blink(this.dazzled || (time + this.beat) % 4.1 < 0.13);
    if (this.tears !== null) {
      this.tears += dt;
      if (this.tears > TEARS || STILL) this.tears = null;
      else if (this.tears > 0) this.head.cry(this.tears);
    }
    if (this.grip) this.hang(this.grip);
    return go > 0.4 && Math.floor(was * 2) !== Math.floor(this.phase * 2);
  }
}
