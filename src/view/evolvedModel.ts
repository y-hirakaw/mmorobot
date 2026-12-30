import * as THREE from 'three';
import { armor, box, solid, toon, tube } from './shapes';

/** tools/evolve.mjs が出した1体分の数値 */
export interface Genome {
  human: boolean;
  loco: string;
  arm: string;
  mass: number;
  armor: number;
  weapon: number;
  cargo: number;
  eyes: number;
  modules: number;
  boost: number;
  points: number;
  roof: number;
  guard: number;
  /** 胴の幅、高さ、奥行き、胴の下のすき間（m） */
  size: number[];
}
/** 空を飛ぶ機と待ち伏せ機の体つき */
export type Special = 'wire' | 'jet' | 'mother' | 'sleeper' | null;

interface Skin { main: string; sub: string; frame: string; dark: string; glow: string }
// 機械は塗らない。素材の地の色のまま、同じ区画をくり返す。人は色で見分け、継ぎはぎになる
const MACHINE: Skin = { main: '#8b9296', sub: '#5b646b', frame: '#3b4147', dark: '#1d2023', glow: '#ff3d57' };
const HUMAN: Skin = { main: '#e6dfca', sub: '#d9622b', frame: '#34393a', dark: '#1f2324', glow: '#7ff2d8' };

type V = [number, number, number];

/** 2点を結ぶ角柱。先を細くできる */
function beam(color: string, a: V, b: V, r1: number, r2 = r1, sides = 6): THREE.BufferGeometry {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const len = from.distanceTo(to);
  const g = tube(color, r1, len, 0, 0, 0, r2, sides);
  const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), to.clone().sub(from).normalize()));
  return g.applyMatrix4(m.setPosition(from.lerp(to, 0.5)));
}

export function buildEvolved(g: Genome, special: Special = null): THREE.Group {
  const root = new THREE.Group();
  const s = g.human ? HUMAN : MACHINE;
  const mat = toon();
  const glow = new THREE.MeshBasicMaterial({ color: s.glow });
  const parts: THREE.BufferGeometry[] = [];
  const eyes: THREE.Mesh[] = [];
  const add = (...x: THREE.BufferGeometry[]) => parts.push(...x);
  const eye = (x: number, y: number, z: number, r: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(r * 2, r * 1.3, r * 2), glow);
    m.position.set(x, y, z);
    eyes.push(m);
  };
  const [w, h, d, clear] = g.size;
  const L = Math.cbrt(w * h * d);

  if (special) flyer(special);
  else if (g.loco === 'fly') claw();
  else ground();

  function finish() {
    root.add(solid(parts, mat), ...eyes);
    return root;
  }
  return finish();

  // ---- 地上の機体
  function ground() {
    const base = clear;
    const mid = base + h / 2;
    const legs = g.loco.startsWith('leg') ? Number(g.loco[3]) : 0;
    if (g.human) hull(base, mid);
    else segments(base, mid);
    if (legs === 2 && g.human) humanLegs(base);
    else if (legs) spread(legs, base);
    else if (g.loco === 'track') tracks(base);
    else wheels(base);
    weapon(base, mid);
    roof(base + h);
    if (g.cargo > 0.2) for (let i = -1; i <= 1; i++) add(armor(s.sub, w * 0.86, h * 0.62, d * 0.27, 0, base + h * 1.22, i * d * 0.3, 1), box(s.dark, w * 0.9, 0.08, d * 0.04, 0, base + h * 1.22, i * d * 0.3 + d * 0.13));
  }

  /** 機械の胴。前後の区別がない同じ区画を、いちばん長い向きに並べる */
  function segments(base: number, mid: number) {
    const n = Math.max(1, g.modules);
    const tall = h > w * 1.4;
    const gap = 0.05;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5;
      const k = 1 - Math.abs(t) * 0.45;
      if (tall) add(armor(i % 2 ? s.sub : s.main, w * k, (h / n) * (1 - gap * 2), d * k, 0, mid + t * h, 0, 0.92));
      else add(armor(i % 2 ? s.sub : s.main, w, h * k, (d / n) * (1 - gap), 0, mid, t * d, 0.8, 0.96));
    }
    add(tall ? box(s.dark, w * 0.5, h * 1.02, d * 0.5, 0, mid, 0) : box(s.dark, w * 0.7, h * 0.5, d * 1.02, 0, mid, 0));
    // 目を1か所に集めない。どこを壊されても見えている
    for (let i = 0; i < g.eyes; i++) {
      const a = i * 2.4;
      const y = base + h * (0.25 + (0.6 * (i + 0.5)) / g.eyes);
      const r = Math.max(0.018, L * 0.035);
      const x = Math.sin(a);
      const z = Math.cos(a);
      const edge = 0.5 / Math.max(Math.abs(x), Math.abs(z));
      eye(x * edge * w * 0.98, y, z * edge * d * 0.98, r);
    }
  }

  /** 人の胴。操縦席があり、前がある */
  function hull(base: number, mid: number) {
    add(box(s.dark, w * 0.8, h * 0.7, d * 0.75, 0, mid, 0));
    add(armor(s.main, w * 0.78, h * 0.62, d * 0.42, 0, mid + h * 0.06, d * 0.27, 0.72, 0.6, -0.12));
    const thick = 0.1 + g.armor * 0.9;
    for (const k of [-1, 1]) {
      add(armor(s.main, w * thick, h * 0.85, d * 0.8, k * w * 0.45, mid, -d * 0.02, 0.8));
      add(box(s.sub, w * thick * 1.06, h * 0.12, d * 0.5, k * w * 0.45, mid + h * 0.12, -d * 0.02));
    }
    add(box('#24343a', w * 0.36, h * 0.17, 0.1, 0, mid + h * 0.24, d * 0.4), box(s.frame, w * 0.42, 0.06, 0.14, 0, mid + h * 0.34, d * 0.38));
    add(box(s.sub, w * 0.2, h * 0.2, 0.12, 0, mid - h * 0.12, d * 0.49));
    // 乗り降りのはしごと手すり
    for (let i = 0; i < 4; i++) add(box(s.frame, w * 0.16, 0.04, 0.06, w * 0.26, base + 0.1 + (i * h) / 6, d * 0.47));
    add(beam(s.frame, [-w * 0.3, base + h + 0.02, -d * 0.3], [-w * 0.34, base + h + 1.7, -d * 0.36], 0.03));
    for (let i = 0; i < g.eyes; i++) eye(((i - (g.eyes - 1) / 2) * w * 0.7) / Math.max(1, g.eyes - 1), base + h * 1.04, d * 0.16, L * 0.036);
    if (g.boost > 0.02) {
      for (const k of [-1, 1]) add(armor(s.main, w * 0.26, h * 0.62, d * 0.3, k * w * 0.26, mid + h * 0.1, -d * 0.5, 0.8), tube(s.dark, w * 0.12, d * 0.2, k * w * 0.26, mid - h * 0.16, -d * 0.62, w * 0.09));
    }
    // 取り付け口。拾った機械の部品を、色の違うまま付ける
    const spots: V[] = [[-0.62, 0.3, 0.1], [0.62, 0.3, 0.1], [-0.6, -0.25, -0.2], [0.6, -0.25, -0.2], [-0.3, 0.62, -0.25], [0.3, 0.62, -0.25]];
    for (let i = 0; i < g.points; i++) {
      const [x, y, z] = spots[i];
      const at: V = [x * w, mid + y * h, z * d];
      add(tube(s.dark, L * 0.09, L * 0.1, ...at));
      const c = i % 2 ? MACHINE.main : MACHINE.sub;
      if (i < 2) add(armor(c, L * 0.38, L * 0.4, L * 0.52, at[0] + Math.sign(x) * L * 0.12, at[1], at[2], 0.85));
      else if (i < 4) add(box(s.frame, L * 0.22, L * 0.3, L * 0.24, at[0] + Math.sign(x) * L * 0.08, at[1], at[2]), box(s.sub, L * 0.23, L * 0.05, L * 0.25, at[0] + Math.sign(x) * L * 0.08, at[1] + 0.05, at[2]));
      else add(armor(c, L * 0.3, L * 0.26, L * 0.6, at[0], at[1], at[2], 0.8), tube(s.dark, L * 0.05, L * 0.3, at[0], at[1], at[2] + L * 0.36));
    }
  }

  /** 胴の周りに足を広げる。膝は胴より高く上がる */
  function spread(n: number, base: number) {
    const r = L * (g.human ? 0.085 : 0.06);
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const row = Math.floor(i / 2);
      const rows = n / 2;
      const t = rows > 1 ? row / (rows - 1) - 0.5 : 0;
      const hip: V = [side * w * 0.46, base + h * 0.35, t * d * 0.85];
      const knee: V = [side * (w * 0.5 + clear * 0.36), base + h * (g.human ? 0.5 : 0.95), t * (d + clear * 0.55)];
      const foot: V = [side * (w * 0.5 + clear * 0.52), 0, t * (d + clear * 1.05)];
      const ankle: V = [foot[0], clear * 0.08, foot[2]];
      add(beam(s.frame, hip, knee, r * 1.25, r), beam(s.main, knee, ankle, r * 1.15, r * 0.5));
      add(box(s.dark, r * 3, r * 3, r * 3, ...knee), box(s.dark, r * 3, r * 2.6, r * 3, ...hip));
      if (g.human) add(box(s.sub, r * 5.5, clear * 0.05, r * 6.5, foot[0], clear * 0.03, foot[2] + r, 0.7), armor(s.main, r * 3.6, clear * 0.34, r * 3.6, (knee[0] + foot[0]) / 2, clear * 0.52, (knee[2] + foot[2]) / 2, 0.8));
      else add(beam(s.dark, ankle, [foot[0], 0, foot[2]], r * 0.6, r * 0.12));
    }
  }

  /** 2本の脚。人の足に近い作り */
  function humanLegs(base: number) {
    const r = L * 0.14;
    add(armor(s.frame, w * 0.62, h * 0.22, d * 0.5, 0, base - h * 0.02, 0));
    for (const k of [-1, 1]) {
      const x = k * w * 0.3;
      add(beam(s.frame, [x, base, 0], [x * 1.15, base * 0.52, d * 0.14], r * 0.8), beam(s.frame, [x * 1.15, base * 0.52, d * 0.14], [x * 1.2, base * 0.08, -d * 0.04], r * 0.7));
      add(armor(s.main, r * 2.3, base * 0.38, r * 2.5, x * 1.08, base * 0.76, d * 0.09, 1.1), armor(s.main, r * 2.7, base * 0.4, r * 2.8, x * 1.18, base * 0.29, d * 0.07, 0.8));
      add(box(s.sub, r * 1.7, base * 0.09, 0.2, x * 1.16, base * 0.52, d * 0.14 + r * 1.2, 0.7), box(s.dark, r * 2, r * 1.6, r * 2, x * 1.15, base * 0.52, d * 0.14));
      add(box(s.frame, r * 2.7, base * 0.07, r * 5, x * 1.2, base * 0.035, r * 0.8, 0.8, 0.75));
    }
  }

  function tracks(base: number) {
    const big = g.mass > 60;
    const pods = big ? 4 : 2;
    const len = big ? d * 0.46 : d * 1.12;
    const tall = Math.max(base * 1.5, h * 0.42);
    for (let i = 0; i < pods; i++) {
      const x = (i % 2 ? 1 : -1) * w * 0.56;
      const z = big ? (i < 2 ? 1 : -1) * d * 0.28 : 0;
      add(armor(s.dark, w * 0.24, tall, len, x, tall / 2, z, 1, 0.78));
      add(box(s.sub, w * 0.2, tall * 0.2, len * 0.8, x, tall * 0.98, z));
      const n = Math.max(6, Math.round(len / 0.45));
      for (let k = 0; k < n; k++) add(box(s.frame, w * 0.26, 0.06 * L * 0.4, (len / n) * 0.5, x, 0.03, z - len / 2 + ((k + 0.5) * len) / n));
      for (let k = 0; k < 4; k++) {
        add(box(s.frame, w * 0.26, tall * 0.34, tall * 0.34, x, tall * 0.42, z - len * 0.33 + k * len * 0.22));
      }
    }
    add(box(s.frame, w * 1.05, base * 0.5, d * 0.5, 0, base * 0.95, 0));
  }

  function wheels(base: number) {
    const r = Math.max(base * 1.15, L * 0.27);
    const n = 3;
    for (let i = 0; i < n; i++) {
      for (const k of [-1, 1]) {
        const z = (i / (n - 1) - 0.5) * d * 0.95;
        const t = tube(s.dark, r, w * 0.22, 0, 0, 0, r, 10).rotateY(Math.PI / 2).translate(k * w * 0.58, r, z);
        const c = tube(s.sub, r * 0.45, w * 0.24, 0, 0, 0, r * 0.45, 8).rotateY(Math.PI / 2).translate(k * w * 0.58, r, z);
        add(t, c, beam(s.frame, [k * w * 0.3, base + h * 0.25, z * 0.8], [k * w * 0.52, r, z], L * 0.05));
      }
    }
  }

  function weapon(base: number, mid: number) {
    const size = Math.cbrt(Math.max(0.0001, g.weapon * g.mass));
    const top = base + h;
    if (g.arm === 'claw' && g.weapon > 0.01) {
      // 人は2本の腕、機械は前後どちらにも向く腕を持つ
      const set: [number, number][] = g.human ? [[-1, 1], [1, 1]] : g.mass > 60 ? [[-1, 1], [1, 1], [-0.35, 1], [0.35, 1]] : [[-1, 1], [1, 1], [-1, -1], [1, -1]];
      const reach = Math.max(size * 2, L * 1.05);
      const r = Math.max(size * 0.17, L * 0.05);
      for (const [x, z] of set) {
        const a: V = [x * w * 0.52, mid + h * (g.human ? 0.22 : 0.05), z * d * (g.human ? 0.1 : 0.46)];
        const b: V = [x * (w * 0.6 + reach * 0.28), mid + (g.human ? -h * 0.4 : reach * 0.28), z * (d * 0.32 + reach * 0.3)];
        const c: V = [x * (w * 0.5 + reach * 0.12), mid - reach * (g.human ? 0.42 : 0.2), z * (d * 0.45 + reach * 0.75)];
        add(beam(s.frame, a, b, r * 1.2, r), beam(g.human ? s.main : s.sub, b, c, r * 1.3, r), box(s.dark, r * 2.8, r * 2.8, r * 2.8, ...b));
        if (g.human) add(armor(s.main, L * 0.42, L * 0.36, L * 0.46, a[0] + x * L * 0.1, a[1] + L * 0.08, a[2], 0.8), box(s.sub, L * 0.44, L * 0.07, L * 0.3, a[0] + x * L * 0.1, a[1] + L * 0.05, a[2]));
        for (const f of [-1, 0, 1]) {
          const tip: V = [c[0] + f * reach * 0.13, c[1] - reach * 0.12, c[2] + z * reach * 0.34];
          add(beam('#c9cdd0', [c[0] + f * r * 0.9, c[1], c[2]], tip, r * 0.55, r * 0.08, 4));
        }
      }
    } else if (g.arm === 'long' && g.weapon > 0.01) {
      const len = L * (g.human ? 2.1 : 1.9);
      const r = size * 0.14;
      const y = top + size * 0.35;
      const x = g.human ? w * 0.42 : 0;
      add(armor(s.sub, size * 0.9, size * 0.7, size * 1.3, x, y, -d * 0.12, 0.85));
      add(beam(s.dark, [x, y, d * 0.05], [x, y + len * 0.2, len], r * 1.3, r * 0.8, 8), beam(s.frame, [x, y + len * 0.17, len * 0.86], [x, y + len * 0.2, len * 1.01], r * 1.6, r * 1.6, 8));
      for (const k of [-1, 1]) add(beam(s.frame, [x + k * size * 0.4, y - size * 0.1, -d * 0.1], [x + k * r, y + len * 0.09, len * 0.45], r * 0.35));
      if (!g.human) for (const k of [-1, 1]) add(armor(s.main, size * 0.5, size * 0.55, size * 1.1, k * w * 0.36, y, -d * 0.2, 0.85));
    } else if (g.arm === 'jam') {
      // 高い柱と輪。電波を出す面を、できるだけ高い所へ上げる
      const tall = h * 0.75;
      add(beam(s.frame, [0, top, 0], [0, top + tall, 0], L * 0.08, L * 0.03, 6));
      for (let i = 0; i < 4; i++) {
        const ring = new THREE.TorusGeometry(L * (0.42 - i * 0.07), L * 0.025, 4, 12).rotateX(Math.PI / 2).translate(0, top + tall * (0.25 + i * 0.22), 0).toNonIndexed();
        ring.deleteAttribute('uv');
        ring.computeVertexNormals();
        const n = ring.getAttribute('position').count;
        const c = new THREE.Color('#c7bd5a');
        ring.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, k) => c.toArray()[k % 3]), 3));
        add(ring);
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2 + i;
          const q = L * (0.42 - i * 0.07);
          add(beam(s.frame, [0, top + tall * (0.2 + i * 0.22), 0], [Math.sin(a) * q, top + tall * (0.25 + i * 0.22), Math.cos(a) * q], L * 0.012));
        }
      }
      eye(0, top + tall, 0, L * 0.05);
    }
    if (g.human && g.loco.startsWith('leg') && g.arm !== 'claw' && g.weapon > 0.01) {
      for (const k of [-1, 1]) add(armor(s.main, L * 0.34, L * 0.32, L * 0.4, k * w * 0.62, mid + h * 0.2, 0, 0.8), beam(s.frame, [k * w * 0.62, mid + h * 0.1, 0], [k * w * 0.7, mid - h * 0.5, d * 0.35], L * 0.06), beam(s.dark, [k * w * 0.7, mid - h * 0.5, d * 0.35], [k * w * 0.62, mid - h * 0.52, d * 0.85], L * 0.075, L * 0.04));
    }
  }

  /** 上から来る無人機への備え。機械は重ねた鱗、人は溶接した格子 */
  function roof(top: number) {
    const lift = g.cargo > 0.2 ? h * 0.62 : 0;
    const y = top + lift;
    const under = g.arm === 'long' || g.arm === 'jam';
    if (g.roof > 0.5 && !under) {
      if (g.human) {
        const Y = y + h * 0.42;
        const W = w * 0.72;
        const D = d * 0.72;
        const r = 0.035;
        for (let i = 0; i <= 5; i++) add(beam(s.frame, [-W + (i * W * 2) / 5, Y, -D], [-W + (i * W * 2) / 5, Y, D], r, r, 4), beam(s.frame, [-W, Y, -D + (i * D * 2) / 5], [W, Y, -D + (i * D * 2) / 5], r, r, 4));
        for (const a of [-1, 1]) for (const b of [-1, 1]) add(beam(s.frame, [a * W, Y, b * D], [a * w * 0.38, y - 0.05, b * d * 0.34], 0.05, 0.05, 4));
      } else {
        for (let i = 0; i < 4; i++) add(armor(i % 2 ? s.main : s.sub, w * (1.12 - i * 0.12), h * 0.1, d * 0.42, 0, y + h * (0.05 + i * 0.06), d * (0.36 - i * 0.24), 0.92));
      }
    }
    // 空を撃つ小さな砲
    const n = Math.min(4, Math.round(g.guard * 40));
    for (let i = 0; i < n; i++) {
      const x = (i % 2 ? 1 : -1) * w * 0.42;
      const z = (i < 2 ? 1 : -1) * d * 0.4;
      const q = L * 0.075;
      add(box(s.dark, q * 2, q * 1.8, q * 2, x, y + h * 0.1, z), beam(s.frame, [x, y + h * 0.12, z], [x * 1.25, y + h * 0.12 + q * 4, z * 1.25], q * 0.35, q * 0.35, 4));
    }
  }

  // ---- 空の機体
  function rotor(x: number, y: number, z: number, r: number) {
    add(tube(s.dark, r * 0.16, r * 0.3, 0, 0, 0, r * 0.16, 6).rotateX(Math.PI / 2).translate(x, y, z), box('#6d757a', r * 2, 0.01 + r * 0.03, r * 0.16, x, y + r * 0.16, z), box('#6d757a', r * 0.16, 0.01 + r * 0.03, r * 2, x, y + r * 0.17, z));
  }
  /** 数で襲う小型機。つかんで切る */
  function claw() {
    const y = 1.3;
    segments(y, y + h / 2);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const p: V = [a * w * 1.25, y + h * 0.75, b * w * 1.25];
      add(beam(s.frame, [a * w * 0.4, y + h * 0.6, b * d * 0.35], p, w * 0.06));
      rotor(p[0], p[1], p[2], w * 0.72);
    }
    for (const a of [-1, 0, 1]) add(beam(s.sub, [a * w * 0.3, y + 0.03, d * 0.25], [a * w * 0.55, y - h * 0.35, d * 0.62], w * 0.05), beam('#c9cdd0', [a * w * 0.55, y - h * 0.35, d * 0.62], [a * w * 0.25, y - h * 0.62, d * 0.95], w * 0.05, 0.005, 4));
  }

  function flyer(kind: NonNullable<Special>) {
    if (kind === 'wire') {
      // 糸を繰り出す大きな巻き枠が、体の半分を占める
      const y = 1.2;
      add(armor(s.main, 0.26, 0.16, 0.6, 0, y, 0.1, 0.8), box(s.dark, 0.2, 0.1, 0.5, 0, y - 0.1, 0.1));
      const drum = tube('#d6d0b4', 0.2, 0.34, 0, 0, 0, 0.2, 12).translate(0, y - 0.05, -0.42);
      add(drum, tube(s.frame, 0.24, 0.03, 0, y - 0.05, -0.25, 0.24, 12), tube(s.frame, 0.24, 0.03, 0, y - 0.05, -0.6, 0.24, 12));
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        add(beam(s.frame, [a * 0.1, y, b * 0.2], [a * 0.46, y + 0.06, b * 0.46], 0.022));
        rotor(a * 0.46, y + 0.07, b * 0.46, 0.27);
      }
      let last: V = [0, y - 0.05, -0.62];
      for (let i = 1; i <= 9; i++) {
        const p: V = [Math.sin(i * 0.5) * 0.12, Math.max(0.02, y - 0.05 - i * i * 0.017), -0.62 - i * 0.17];
        add(beam('#f1ecd4', last, p, 0.008, 0.008, 4));
        last = p;
      }
      eye(0.07, y + 0.02, 0.42, 0.028);
      eye(-0.07, y + 0.02, 0.42, 0.028);
      add(tube('#c9cdd0', 0.05, 0.22, 0, y - 0.13, 0.42, 0.01, 6));
    } else if (kind === 'jet') {
      const y = 1.9;
      add(tube(s.main, 0.3, 2.6, 0, y, 0, 0.3, 8), tube(s.sub, 0.3, 0.8, 0, y, 1.7, 0.03, 8), tube(s.dark, 0.24, 0.3, 0, y, -1.42, 0.2, 8));
      add(armor(s.dark, 0.42, 0.24, 0.9, 0, y + 0.32, -0.45, 0.8));
      for (const k of [-1, 1]) {
        const wing = box(s.sub, 1.7, 0.05, 1.5, 0, 0, 0);
        const p = wing.getAttribute('position');
        for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) p.setZ(i, p.getZ(i) * 0.25 - 0.95);
        wing.computeVertexNormals();
        if (k < 0) wing.rotateZ(Math.PI);
        add(wing.translate(k * 1.05, y - 0.05, -0.15));
        add(beam(s.frame, [k * 0.1, y + 0.2, -1.05], [k * 0.55, y + 0.75, -1.45], 0.06, 0.03, 4));
      }
      eye(0, y - 0.18, 1.5, 0.05);
      eye(0, y + 0.2, 1.4, 0.05);
    } else if (kind === 'mother') {
      const y = 3.2;
      for (let i = 0; i < 5; i++) add(armor(i % 2 ? s.sub : s.main, 1.5 - Math.abs(i - 2) * 0.16, 0.9 - Math.abs(i - 2) * 0.1, 0.9, 0, y, (i - 2) * 0.95, 0.8));
      add(box(s.dark, 0.9, 0.5, 4.8, 0, y - 0.1, 0));
      for (const a of [-1, 1]) for (const z of [-1.7, 0, 1.7]) {
        add(beam(s.frame, [a * 0.6, y + 0.2, z], [a * 2.0, y + 0.5, z], 0.09, 0.06));
        rotor(a * 2.0, y + 0.52, z, 0.95);
      }
      // 腹に抱えた子機
      for (const a of [-1, 1]) for (let i = 0; i < 4; i++) {
        const x = a * 0.42;
        const z = -1.5 + i * 1.0;
        if (a > 0 && i === 2) continue;
        add(armor(s.sub, 0.34, 0.24, 0.5, x, y - 0.68, z, 0.8), beam(s.frame, [x, y - 0.56, z], [x, y - 0.35, z], 0.03));
        for (const b of [-1, 1]) add(box('#6d757a', 0.5, 0.02, 0.06, x, y - 0.55, z + b * 0.22));
        eye(x, y - 0.68, z + 0.27, 0.03);
      }
      add(armor(s.sub, 0.34, 0.24, 0.5, 1.2, y - 1.7, 1.5, 0.8), box('#6d757a', 0.8, 0.02, 0.07, 1.2, y - 1.55, 1.3), box('#6d757a', 0.8, 0.02, 0.07, 1.2, y - 1.55, 1.7));
      eye(1.2, y - 1.7, 1.77, 0.03);
      for (let i = 0; i < 6; i++) eye((i % 2 ? 1 : -1) * 0.7, y + 0.1, -2 + i * 0.8, 0.05);
    } else {
      // 瓦礫に紛れて羽をたたみ、目だけを出す
      const rubble = ['#7a6b4d', '#6b5b41', '#8d7a55'];
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4;
        const r = 0.25 + (i % 4) * 0.16;
        add(box(rubble[i % 3], 0.34 + (i % 3) * 0.12, 0.14 + (i % 2) * 0.1, 0.36, Math.sin(a) * r, 0.08 + (i % 3) * 0.05, Math.cos(a) * r, 0.7));
      }
      add(armor(s.main, 0.42, 0.16, 0.5, 0, 0.27, 0, 0.7), armor(s.sub, 0.3, 0.1, 0.34, 0, 0.38, 0, 0.7));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.6;
        add(beam(s.frame, [Math.sin(a) * 0.2, 0.3, Math.cos(a) * 0.2], [Math.sin(a) * 0.5, 0.42, Math.cos(a) * 0.5], 0.025), beam('#6d757a', [Math.sin(a) * 0.5, 0.42, Math.cos(a) * 0.5], [Math.sin(a) * 0.62, 0.05, Math.cos(a) * 0.62], 0.03, 0.012, 4));
      }
      add(beam(s.frame, [0, 0.4, 0], [0, 0.74, 0], 0.018));
      eye(0, 0.76, 0.02, 0.035);
    }
  }
}

/** 大きさを比べるための人 */
export function buildPerson(): THREE.Group {
  const g = new THREE.Group();
  g.add(solid([box('#3a3a3c', 0.4, 0.8, 0.3, 0, 0.4, 0), box('#c8573a', 0.55, 0.7, 0.35, 0, 1.1, 0, 0.8), box('#c99b78', 0.28, 0.3, 0.28, 0, 1.62, 0)], toon()));
  return g;
}
