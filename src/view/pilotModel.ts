import * as THREE from 'three';
import { armor, box, solid, toon, tube } from './shapes';

type V = [number, number, number];
type G = THREE.BufferGeometry;

const BONE = '#e6dfca';
const RUST = '#d9622b';
const FRAME = '#34393a';
const DARK = '#1f2324';
const STEEL = '#8b9296';
const SLATE = '#5b646b';
const SAND = '#b9a675';
const MOSS = '#6f7a5c';
const INK = '#3c4a52';

/** a から b へ向けて部品を置く。部品は高さ方向（Y）に長く作っておく。正面はできるだけ +Z に残す */
function along(g: G, a: V, b: V): G {
  const y = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
  const x = new THREE.Vector3().crossVectors(y, new THREE.Vector3(0, 0, 1));
  if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
  x.normalize();
  const z = new THREE.Vector3().crossVectors(x, y);
  return g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2));
}
const len = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

class Kit {
  readonly parts: G[] = [];
  readonly glow = new THREE.MeshBasicMaterial({ color: '#7ff2d8' });
  readonly eyes: THREE.Mesh[] = [];

  add(...g: G[]) {
    this.parts.push(...g);
  }
  /** 骨組みの棒 */
  bar(color: string, a: V, b: V, r1: number, r2 = r1) {
    const t = tube(color, r1, len(a, b), 0, 0, 0, r2, 6).rotateX(-Math.PI / 2);
    this.add(along(t, a, b));
  }
  /** a→b の t0〜t1 を覆う装甲。push は前後のずれ */
  shell(color: string, a: V, b: V, w: number, d: number, t0 = 0.1, t1 = 0.9, taper = 0.8, push = 0) {
    const p = mix(a, b, t0);
    const q = mix(a, b, t1);
    this.add(along(armor(color, w, len(p, q), d, 0, 0, push, taper), p, q));
  }
  joint(p: V, r: number) {
    this.add(tube(DARK, r, r * 2.1, 0, 0, 0, r, 8).rotateY(Math.PI / 2).translate(...p));
  }
  eye(x: number, y: number, z: number, w: number, h: number) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), this.glow);
    m.position.set(x, y, z);
    this.eyes.push(m);
  }
  foot(p: V, w: number, l: number, main = BONE) {
    this.add(box(FRAME, w, 0.3, l, p[0], 0.15, p[2] + l * 0.14, 0.85, 0.8, -0.1), armor(main, w * 0.86, 0.34, l * 0.5, p[0], 0.42, p[2] + l * 0.16, 0.7), box(RUST, w * 0.7, 0.14, 0.2, p[0], 0.3, p[2] + l * 0.58));
  }
  nozzle(p: V, dir: V, r: number) {
    const e: V = [p[0] + dir[0], p[1] + dir[1], p[2] + dir[2]];
    this.bar(DARK, p, e, r * 0.7, r);
    this.bar(SLATE, mix(p, e, 0.75), mix(p, e, 0.9), r * 1.12);
  }
  done(): THREE.Group {
    const g = new THREE.Group();
    g.add(solid(this.parts, toon()), ...this.eyes);
    return g;
  }
}
const both = (f: (k: number) => void) => [-1, 1].forEach(f);

/** 笠：上からの攻撃を受け流す大きな笠と、細い体 */
function kasa() {
  const k = new Kit();
  both((s) => {
    const hip: V = [s * 0.62, 4.3, 0], knee: V = [s * 0.95, 2.4, s * 0.55 + 0.25], ankle: V = [s * 1.1, 0.5, s * 0.5 - 0.35];
    k.bar(FRAME, hip, knee, 0.24, 0.2); k.bar(FRAME, knee, ankle, 0.2, 0.15);
    k.shell(BONE, hip, knee, 0.62, 0.72, 0.18, 0.85, 1.15); k.shell(BONE, knee, ankle, 0.72, 0.8, 0.04, 0.82, 0.62, 0.05);
    k.joint(knee, 0.26); k.foot([ankle[0], 0, ankle[2]], 0.62, 1.7);
    const sh: V = [s * 1.15, 6.5, 0], el: V = [s * 1.65, 5.05, -0.1], ha: V = [s * 1.45, 3.75, 0.75];
    k.bar(FRAME, sh, el, 0.17); k.bar(FRAME, el, ha, 0.17); k.joint(el, 0.2);
    k.shell(SAND, sh, el, 0.55, 0.65, 0.0, 0.62, 0.8); k.shell(BONE, el, ha, 0.52, 0.58, 0.1, 0.85, 1.1);
    k.add(box(DARK, 0.36, 0.4, 0.4, ...ha));
    // 腰から下がる長い布のような板
    k.add(along(armor(SAND, 0.8, 2.3, 0.2, 0, 0, 0, 0.75), [s * 1.0, 2.5, -0.75], [s * 0.7, 4.7, -0.4]), along(armor(RUST, 0.5, 1.5, 0.16, 0, 0, 0, 0.8), [s * 1.35, 3.1, 0.05], [s * 0.95, 4.6, 0]));
  });
  k.add(armor(FRAME, 1.2, 0.7, 0.8, 0, 4.4, 0), armor(DARK, 0.75, 0.9, 0.65, 0, 5.05, 0), armor(BONE, 1.7, 1.3, 1.15, 0, 6.0, 0.05, 1.15, 0.9), armor(SAND, 0.6, 0.8, 0.4, 0, 5.9, 0.6, 1.2));
  k.add(box(RUST, 0.16, 0.7, 0.1, 0.45, 6.05, 0.62), armor(DARK, 0.6, 0.6, 0.62, 0, 7.0, 0.1));
  k.eye(0, 7.0, 0.43, 0.46, 0.09);
  // 笠。前を下げてかぶる
  const hat: G[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const p = armor(i % 3 === 0 ? SAND : BONE, 1.28, 2.45, 0.13, 0, 0, 0, 0.16, 1).rotateX(-1.13).translate(0, 0, 1.12).rotateY(a);
    hat.push(p);
  }
  hat.push(tube(RUST, 0.32, 0.4, 0, 0, 0, 0.12, 8).rotateX(-Math.PI / 2).translate(0, 0.72, 0));
  k.add(...hat.map((g) => g.rotateX(0.14).translate(0, 7.62, 0.05)));
  // 背の長い得物
  k.bar(DARK, [1.5, 2.4, -0.8], [-1.35, 7.0, -0.8], 0.13, 0.11); k.bar(STEEL, [-1.35, 7.0, -0.8], [-2.45, 8.75, -0.8], 0.24, 0.03);
  return k.done();
}

/** 荷背：頭より高い荷台を背負い、前かがみで立つ */
function porter() {
  const k = new Kit();
  both((s) => {
    const hip: V = [s * 0.85, 3.7, -0.2], knee: V = [s * 1.25, 2.1, 0.75], ankle: V = [s * 1.3, 0.55, -0.15];
    k.bar(FRAME, hip, knee, 0.36); k.bar(FRAME, knee, ankle, 0.34);
    k.shell(MOSS, hip, knee, 1.05, 1.1, 0.05, 0.85, 1.05); k.shell(MOSS, knee, ankle, 1.2, 1.35, 0.0, 0.88, 1.12);
    k.joint(knee, 0.42); k.add(box(RUST, 0.7, 0.4, 0.2, knee[0], knee[1] + 0.05, knee[2] + 0.62, 0.8)); k.foot([ankle[0], 0, ankle[2]], 1.15, 2.1, MOSS);
    const sh: V = [s * 1.75, 5.55, 0.55], el: V = [s * 2.25, 4.1, 0.65], ha: V = [s * 1.85, 2.75, 1.7];
    k.bar(FRAME, sh, el, 0.3); k.bar(FRAME, el, ha, 0.28); k.joint(el, 0.34);
    k.add(armor(MOSS, 1.15, 1.0, 1.3, sh[0] + s * 0.15, sh[1] + 0.12, sh[2], 0.75)); k.shell(s > 0 ? STEEL : MOSS, el, ha, 0.95, 1.0, 0.05, 0.88, 1.12);
    for (const f of [-0.25, 0, 0.25]) k.bar(DARK, [ha[0] + f, ha[1], ha[2]], [ha[0] + f * 1.2, ha[1] - 0.55, ha[2] + 0.4], 0.11, 0.07);
    // 肩ひも代わりの太い梁
    k.bar(FRAME, [s * 0.75, 5.2, 0.9], [s * 0.85, 7.4, -0.9], 0.14); k.bar(FRAME, [s * 0.85, 7.4, -0.9], [s * 0.9, 3.6, -1.2], 0.12);
  });
  k.add(armor(FRAME, 1.9, 0.9, 1.2, 0, 3.8, -0.2), armor(MOSS, 2.5, 1.9, 1.7, 0, 5.0, 0.35, 0.86, 0.8), armor(SAND, 1.3, 0.9, 0.5, 0, 4.75, 1.15, 0.8), box(DARK, 1.5, 0.34, 0.3, 0, 5.62, 1.12));
  for (const x of [-0.42, 0, 0.42]) k.eye(x, 5.62, 1.29, 0.2, 0.2);
  // 荷台。奪った部品や箱をくくり付ける
  k.add(box(FRAME, 2.6, 0.16, 1.7, 0, 5.35, -1.55), box(FRAME, 2.6, 0.16, 1.7, 0, 7.5, -1.55));
  k.add(armor(RUST, 1.2, 1.0, 1.4, -0.62, 6.0, -1.55, 1), armor(SAND, 1.1, 0.8, 1.4, 0.65, 5.9, -1.55, 1), armor(STEEL, 1.0, 0.95, 1.3, 0.6, 6.85, -1.5, 0.85), armor(SAND, 1.15, 0.75, 1.3, -0.6, 6.95, -1.55, 1));
  k.add(armor(SLATE, 0.9, 0.7, 2.6, -0.5, 8.0, -1.3, 0.8)); k.bar(DARK, [-0.5, 8.05, 0], [-0.5, 8.3, 2.2], 0.17, 0.14); k.bar(FRAME, [-0.5, 8.27, 1.95], [-0.5, 8.31, 2.35], 0.24);
  for (let i = 0; i < 3; i++) k.bar(STEEL, [0.35 + i * 0.32, 7.6, -1.9], [0.45 + i * 0.36, 9.2 - i * 0.35, -2.1], 0.08, 0.05);
  both((s) => k.nozzle([s * 0.6, 4.6, -1.0], [s * 0.1, -0.75, -0.4], 0.32));
  return k.done();
}

/** 踵：小さな上半身と、噴射器を抱えた大きな脚 */
function runner() {
  const k = new Kit();
  both((s) => {
    const hip: V = [s * 0.7, 4.5, 0.1], knee: V = [s * 1.15, 3.15, 1.35], hock: V = [s * 1.25, 1.65, -0.75], toe: V = [s * 1.3, 0.35, 0.25];
    k.bar(FRAME, hip, knee, 0.34); k.bar(FRAME, knee, hock, 0.3, 0.26); k.bar(FRAME, hock, toe, 0.24, 0.18);
    k.shell(BONE, hip, knee, 0.95, 1.25, 0.0, 0.92, 1.2); k.joint(knee, 0.36); k.joint(hock, 0.32);
    // ふくらはぎの噴射器が、この機体の主役
    k.shell(INK, knee, hock, 1.2, 1.5, 0.02, 0.98, 1.05, -0.35); k.shell(BONE, knee, hock, 0.85, 0.5, 0.0, 0.8, 0.8, 0.5);
    k.nozzle([s * 1.25, 2.15, -1.35], [s * 0.1, -0.35, -0.85], 0.46); k.nozzle([s * 1.7, 2.7, -0.75], [s * 0.2, -0.4, -0.6], 0.24);
    k.add(along(armor(RUST, 0.18, 1.7, 0.95, 0, 0, 0, 0.55), [s * 1.92, 1.8, -1.0], [s * 1.75, 3.4, 0.1]));
    k.shell(BONE, hock, toe, 0.62, 0.7, 0.05, 0.75, 0.8); k.foot([toe[0], 0, toe[2] - 0.1], 0.75, 1.5);
    const sh: V = [s * 1.05, 6.45, 0.35], el: V = [s * 1.5, 5.3, -0.25], ha: V = [s * 1.3, 4.6, 1.0];
    k.bar(FRAME, sh, el, 0.17); k.bar(FRAME, el, ha, 0.16); k.joint(el, 0.2);
    k.add(armor(INK, 0.6, 0.62, 0.95, sh[0] + s * 0.12, sh[1] + 0.05, sh[2], 0.6, 0.8, -0.15)); k.shell(BONE, el, ha, 0.46, 0.5, 0.05, 0.9, 1.1);
    k.add(box(DARK, 0.34, 0.45, 1.1, ha[0], ha[1], ha[2] + 0.3)); k.bar(FRAME, [ha[0], ha[1] + 0.08, ha[2] + 0.8], [ha[0], ha[1] + 0.08, ha[2] + 1.7], 0.09);
  });
  k.add(armor(FRAME, 1.3, 0.8, 1.0, 0, 4.7, 0.1), armor(DARK, 0.7, 0.6, 0.6, 0, 5.25, 0.2), armor(BONE, 1.45, 1.05, 1.5, 0, 6.05, 0.45, 0.75, 0.62, -0.15), armor(INK, 0.7, 0.5, 1.0, 0, 5.85, 0.95, 0.7, 0.6, -0.2));
  k.add(armor(BONE, 0.52, 0.5, 1.05, 0, 6.85, 0.7, 0.55, 0.6, -0.2), box(RUST, 0.1, 0.55, 0.8, 0, 7.15, 0.3, 1, 0.3, -0.35));
  both((s) => k.eye(s * 0.17, 6.85, 1.2, 0.13, 0.1));
  return k.done();
}

/** 鐘：肩を持たず、釣り鐘のような外装から腕と脚が出る */
function bell() {
  const k = new Kit();
  both((s) => {
    const hip: V = [s * 0.75, 3.2, 0], knee: V = [s * 0.95, 1.9, 0.3], ankle: V = [s * 1.05, 0.5, -0.1];
    k.bar(FRAME, hip, knee, 0.32); k.bar(FRAME, knee, ankle, 0.3); k.shell(FRAME, hip, knee, 0.75, 0.8, 0, 0.9, 1); k.shell(INK, knee, ankle, 0.95, 1.05, 0.05, 0.9, 1.15); k.joint(knee, 0.35); k.foot([ankle[0], 0, ankle[2]], 1.0, 1.8, INK);
    const sh: V = [s * 1.35, 5.0, 0.3], el: V = [s * 2.35, 3.9, 0.5], ha: V = [s * 2.15, 2.5, 1.5];
    k.bar(DARK, sh, el, 0.24); k.bar(DARK, el, ha, 0.22); k.joint(el, 0.3); k.shell(INK, el, ha, 0.95, 1.05, 0.0, 0.95, 1.3);
    k.add(box(RUST, 0.8, 0.14, 0.9, ...mix(el, ha, 0.75))); k.bar(FRAME, ha, [ha[0], ha[1] - 0.35, ha[2] + 0.75], 0.24, 0.2);
  });
  // 釣り鐘。段ごとに少しずつ広がる板を重ねる
  const rows: [number, number, number, string][] = [[3.55, 1.95, 0.95, BONE], [4.45, 1.78, 0.95, INK], [5.3, 1.6, 0.95, BONE], [6.1, 1.34, 0.9, INK], [6.8, 1.02, 0.75, BONE]];
  for (const [y, r, h, c] of rows) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 10;
      // 正面は開けて、中の操縦席を見せる
      if (y > 3.9 && y < 5.9 && Math.cos(a) > 0.8) continue;
      k.add(armor(c, r * 0.72, h, 0.26, 0, 0, 0, 0.86).rotateX(-0.2).translate(0, y, r).rotateY(a));
    }
  }
  k.add(box(DARK, 1.7, 3.4, 1.7, 0, 5.0, 0), armor(RUST, 0.75, 1.0, 0.4, 0, 4.7, 1.0, 0.8), armor(BONE, 1.15, 0.6, 1.15, 0, 7.35, 0, 0.5));
  both((s) => k.eye(s * 0.24, 5.75, 1.12, 0.12, 0.55));
  k.bar(FRAME, [0.5, 7.4, -0.3], [0.62, 9.0, -0.6], 0.06, 0.03);
  both((s) => k.nozzle([s * 0.7, 3.5, -1.5], [s * 0.15, -0.6, -0.5], 0.36));
  return k.done();
}

/** 片腕：奪った巨大な腕を片側に付け、体を傾けて釣り合いを取る */
function onearm() {
  const k = new Kit();
  both((s) => {
    const hip: V = [s * 0.7, 4.0, 0], knee: V = [s * (s > 0 ? 1.35 : 1.0), 2.25, s > 0 ? 0.3 : 0.6], ankle: V = [s * (s > 0 ? 1.75 : 1.1), 0.5, s > 0 ? -0.35 : 0.1];
    k.bar(FRAME, hip, knee, 0.28); k.bar(FRAME, knee, ankle, 0.26);
    k.shell(BONE, hip, knee, 0.8, 0.9, 0.08, 0.86, 1.1); k.shell(BONE, knee, ankle, 0.95, 1.05, 0.02, 0.86, 0.72); k.joint(knee, 0.32); k.foot([ankle[0], 0, ankle[2]], 0.85, 1.85);
  });
  k.add(armor(FRAME, 1.5, 0.75, 1.0, 0, 4.1, 0), armor(DARK, 0.9, 0.8, 0.8, 0.05, 4.8, 0), armor(BONE, 1.9, 1.4, 1.4, 0.12, 5.85, 0.05, 0.95, 0.8), armor(RUST, 0.55, 0.75, 0.4, 0.15, 5.7, 0.72, 0.8));
  k.add(armor(BONE, 0.68, 0.62, 0.8, 0.35, 6.95, 0.1, 0.7), box(RUST, 0.12, 0.6, 0.5, 0.35, 7.4, -0.05, 1, 0.4, -0.2));
  k.eye(0.35, 6.93, 0.52, 0.48, 0.1);
  // 細い自前の腕
  const sh: V = [1.35, 6.25, 0], el: V = [2.0, 4.95, -0.2], ha: V = [1.8, 3.85, 0.7];
  k.bar(FRAME, sh, el, 0.17); k.bar(FRAME, el, ha, 0.17); k.joint(el, 0.21); k.add(armor(BONE, 0.7, 0.7, 0.8, 1.5, 6.3, 0, 0.7)); k.shell(BONE, el, ha, 0.5, 0.55, 0.05, 0.9, 1.1);
  k.add(box(DARK, 0.32, 0.42, 1.3, ha[0], ha[1] - 0.05, ha[2] + 0.4)); k.bar(FRAME, [ha[0], ha[1], ha[2] + 1.0], [ha[0], ha[1], ha[2] + 1.9], 0.09);
  // 機械から奪った腕。色も太さも合っていない
  const S: V = [-1.75, 6.35, -0.1], E: V = [-3.0, 4.1, -0.3], H: V = [-2.7, 1.7, 0.95];
  k.bar(DARK, [-0.8, 6.1, 0], S, 0.4); k.bar(DARK, S, E, 0.42, 0.36); k.bar(DARK, E, H, 0.4, 0.5); k.joint(S, 0.62); k.joint(E, 0.58);
  k.add(armor(STEEL, 1.7, 1.45, 1.9, -2.0, 6.75, -0.1, 0.72)); k.shell(SLATE, S, E, 1.05, 1.2, 0.25, 0.85, 1); k.shell(STEEL, E, H, 1.45, 1.6, 0.0, 0.52, 1.1); k.shell(SLATE, E, H, 1.6, 1.75, 0.55, 0.92, 1.05);
  for (let i = 0; i < 4; i++) k.eye(-3.0 + (i % 2) * 0.35, 3.45 - i * 0.42, 0.62 + i * 0.17, 0.12, 0.12);
  for (const f of [-0.5, 0, 0.5]) { const q: V = [H[0] + f * 1.2, 1.0, H[2] + 0.55]; k.bar(DARK, [H[0] + f, H[1], H[2]], q, 0.2); k.bar('#c9cdd0', q, [H[0] + f * 0.8, 0.2, H[2] + 1.15], 0.17, 0.03); }
  // 溶接した継ぎ目と、釣り合いのおもり
  for (let i = 0; i < 4; i++) k.add(box(RUST, 0.1, 0.5, 0.12, -1.25 + (i % 2) * 0.12, 6.0 + i * 0.22, 0.5 - i * 0.25));
  k.add(armor(INK, 0.95, 1.5, 0.8, 0.75, 5.7, -1.0, 0.85)); k.nozzle([0.75, 5.0, -1.1], [0.05, -0.7, -0.3], 0.34);
  return k.done();
}

/** 外套：重ねた板を長い上着のようにまとう */
function coat() {
  const k = new Kit();
  both((s) => {
    const hip: V = [s * 0.6, 4.3, 0], knee: V = [s * 0.8, 2.35, 0.45], ankle: V = [s * 0.95, 0.5, 0];
    k.bar(FRAME, hip, knee, 0.24); k.bar(FRAME, knee, ankle, 0.22); k.shell(INK, hip, knee, 0.68, 0.75, 0.1, 0.88, 1.1); k.shell(INK, knee, ankle, 0.75, 0.85, 0.02, 0.88, 0.75); k.joint(knee, 0.28); k.foot([ankle[0], 0, ankle[2]], 0.68, 1.75, INK);
    // 裾。後ろへ流れる
    for (let i = 0; i < 4; i++) {
      const a = 0.95 + i * 0.56;
      const top: V = [s * Math.sin(a) * 0.92, 5.0, Math.cos(a) * 0.72];
      const low: V = [s * Math.sin(a) * (1.75 + i * 0.1), 1.35 + (3 - i) * 0.32, Math.cos(a) * 1.35 - 0.45 - i * 0.12];
      k.add(along(armor(i % 2 ? BONE : SAND, 1.12, len(top, low), 0.2, 0, 0, 0, 0.6), low, top), along(box(RUST, 0.9, 0.12, 0.24), mix(low, top, 0.05), mix(low, top, 0.09)));
    }
    const sh: V = [s * 1.3, 6.55, 0], el: V = [s * 1.95, 5.15, -0.15], ha: V = [s * 1.65, 3.9, 0.85];
    k.bar(FRAME, sh, el, 0.19); k.bar(FRAME, el, ha, 0.18); k.joint(el, 0.22);
    // 袖。肘から先へ広がる
    for (let i = 0; i < 3; i++) k.shell(i % 2 ? SAND : BONE, sh, el, 0.72 + i * 0.12, 0.85 + i * 0.12, -0.12 + i * 0.3, 0.26 + i * 0.3, 0.8);
    k.shell(BONE, el, ha, 0.6, 0.66, 0.02, 0.92, 1.35); k.add(box(DARK, 0.36, 0.4, 0.4, ...ha));
  });
  k.add(armor(FRAME, 1.15, 0.7, 0.8, 0, 4.4, 0), armor(DARK, 0.8, 0.8, 0.65, 0, 5.0, 0), armor(BONE, 1.75, 1.45, 1.15, 0, 6.0, 0.02, 1.1, 0.9), box(DARK, 0.3, 1.5, 0.14, 0, 5.95, 0.58), box(RUST, 1.5, 0.24, 0.9, 0, 5.05, 0));
  // 立てた襟と、その奥の顔
  both((s) => k.add(along(armor(SAND, 0.75, 1.15, 0.16, 0, 0, 0, 0.8), [s * 0.62, 6.55, -0.1], [s * 0.78, 7.6, 0.2])));
  k.add(armor(SAND, 1.2, 1.15, 0.16, 0, 7.05, -0.5, 1.15), armor(DARK, 0.62, 0.8, 0.66, 0, 7.15, 0.05, 0.75));
  k.eye(0, 7.25, 0.36, 0.1, 0.42); k.eye(0, 7.25, 0.36, 0.42, 0.08);
  k.add(box(DARK, 0.4, 0.6, 2.4, -1.65, 3.85, 1.4)); k.bar(FRAME, [-1.65, 3.95, 2.5], [-1.65, 3.95, 4.1], 0.12);
  return k.done();
}

/** 長手：腕が地面に届き、両手をついて走れる */
function longhand() {
  const k = new Kit();
  both((s) => {
    const hip: V = [s * 0.6, 4.2, -0.6], knee: V = [s * 1.0, 2.75, 0.45], ankle: V = [s * 1.05, 0.55, -0.9];
    k.bar(FRAME, hip, knee, 0.24); k.bar(FRAME, knee, ankle, 0.22, 0.17); k.shell(SAND, hip, knee, 0.75, 0.9, 0.05, 0.9, 1.1); k.shell(SAND, knee, ankle, 0.7, 0.85, 0.02, 0.8, 0.6); k.joint(knee, 0.29); k.foot([ankle[0], 0, ankle[2]], 0.72, 1.6, SAND);
    const sh: V = [s * 1.5, 6.6, 0.5], el: V = [s * 2.6, 3.95, 0.3], ha: V = [s * 2.2, 0.95, 1.75];
    k.bar(FRAME, sh, el, 0.24); k.bar(FRAME, el, ha, 0.24, 0.3); k.joint(sh, 0.42); k.joint(el, 0.36);
    k.add(armor(DARK, 1.0, 0.95, 1.15, sh[0] + s * 0.18, sh[1] + 0.2, sh[2], 0.7)); k.shell(SAND, sh, el, 0.7, 0.8, 0.22, 0.86, 1);
    k.shell(DARK, el, ha, 1.0, 1.15, 0.0, 0.5, 1.0); k.shell(SAND, el, ha, 1.12, 1.25, 0.46, 0.96, 1.2); k.add(along(box(RUST, 1.2, 0.16, 1.34), mix(el, ha, 0.72), mix(el, ha, 0.76)));
    for (const f of [-0.3, 0, 0.3]) k.bar(DARK, [ha[0] + f, ha[1], ha[2]], [ha[0] + f * 1.4, 0.12, ha[2] + 0.55], 0.15, 0.09);
    k.nozzle([s * 0.55, 5.9, -1.0], [s * 0.25, -0.25, -0.8], 0.36);
  });
  k.add(armor(FRAME, 1.15, 0.75, 0.9, 0, 4.3, -0.55), armor(DARK, 0.75, 1.0, 0.75, 0, 5.0, -0.25), along(armor(SAND, 2.0, 1.6, 1.4, 0, 0, 0, 1.1, 0.8), [0, 5.3, -0.1], [0, 6.75, 0.35]), armor(DARK, 1.0, 0.7, 0.5, 0, 6.05, 0.95, 0.8));
  k.add(armor(SAND, 0.7, 0.5, 1.15, 0, 6.95, 1.05, 0.7, 0.75, -0.15), box(RUST, 0.72, 0.1, 0.6, 0, 7.15, 1.0));
  for (let i = 0; i < 4; i++) k.eye(-0.21 + i * 0.14, 6.93, 1.62, 0.08, 0.14);
  return k.done();
}

/** 槍：大砲を背骨にして、体ごと狙う */
function lance() {
  const k = new Kit();
  both((s) => {
    const hip: V = [s * 0.75, 4.0, 0], knee: V = [s * 1.2, 2.45, s > 0 ? 1.0 : -0.1], ankle: V = [s * 1.45, 0.5, s > 0 ? 0.75 : -1.5];
    k.bar(FRAME, hip, knee, 0.3); k.bar(FRAME, knee, ankle, 0.28); k.shell(RUST, hip, knee, 0.85, 0.95, 0.05, 0.88, 1.1); k.shell(BONE, knee, ankle, 0.95, 1.1, 0.0, 0.88, 0.8); k.joint(knee, 0.34); k.foot([ankle[0], 0, ankle[2]], 0.9, 1.95);
  });
  k.add(armor(FRAME, 1.45, 0.8, 1.0, 0, 4.1, 0), armor(DARK, 0.9, 0.8, 0.8, 0, 4.8, 0.05), armor(BONE, 1.7, 1.35, 1.35, 0.1, 5.75, 0.15, 0.9, 0.75), armor(RUST, 0.6, 0.7, 0.4, 0.25, 5.6, 0.85, 0.8));
  k.add(armor(BONE, 0.6, 0.55, 0.75, 0.55, 6.75, 0.35, 0.7)); k.eye(0.55, 6.75, 0.74, 0.4, 0.1); k.add(box(DARK, 0.2, 0.24, 0.5, 0.86, 6.85, 0.5));
  // 右肩から後ろの尾まで貫く砲
  const T: V = [-0.95, 6.0, -3.1], M: V = [-0.95, 6.7, 1.0], N: V = [-0.95, 7.15, 4.7];
  k.bar(DARK, T, M, 0.42, 0.46); k.bar(DARK, M, N, 0.34, 0.2); k.bar(RUST, mix(M, N, 0.8), mix(M, N, 0.86), 0.32); k.bar(FRAME, mix(M, N, 0.94), N, 0.33);
  k.shell(BONE, T, M, 1.05, 1.1, 0.42, 1.0, 0.85); k.shell(INK, T, M, 1.25, 1.2, 0.02, 0.36, 0.8);
  both((s) => k.add(along(armor(BONE, 0.14, 1.7, 0.7, 0, 0, 0, 0.5), [-0.95 + s * 0.6, 5.9, -2.9], [-0.95 + s * 1.25, 6.9, -3.6])));
  k.nozzle([-0.95, 5.95, -3.3], [0, -0.1, -0.7], 0.42);
  // 両手で砲を抱える
  const s1: V = [-1.2, 5.95, 0.3], e1: V = [-2.0, 5.05, 1.0], h1: V = [-1.1, 6.15, 1.9];
  const s2: V = [1.3, 6.05, 0.2], e2: V = [1.75, 5.0, 1.35], h2: V = [-0.5, 5.95, 2.6];
  for (const [a, b, c] of [[s1, e1, h1], [s2, e2, h2]] as V[][]) { k.bar(FRAME, a, b, 0.2); k.bar(FRAME, b, c, 0.18); k.joint(b, 0.24); k.shell(BONE, b, c, 0.55, 0.6, 0.05, 0.75, 1); k.add(box(DARK, 0.4, 0.4, 0.45, ...c)); }
  k.add(armor(BONE, 1.0, 1.25, 1.15, 1.6, 6.15, 0.2, 0.72), box(RUST, 0.12, 0.8, 0.8, 2.08, 6.1, 0.2));
  return k.done();
}

export const PILOTS = {
  kasa: { name: '笠', build: kasa }, coat: { name: '外套', build: coat }, runner: { name: '踵', build: runner }, bell: { name: '釣鐘', build: bell },
  onearm: { name: '片腕', build: onearm }, porter: { name: '荷背', build: porter }, longhand: { name: '長手', build: longhand }, lance: { name: '槍', build: lance },
};
