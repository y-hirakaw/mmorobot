import * as THREE from 'three';
import { BED, LANDING, terraceAt, type Terrace } from '../core/terrace';
import { mapDef, type World } from '../core/world';
import { armor, box, paint } from './shapes';

/**
 * コロニーの外側の街区。すり鉢の縁を段に掘り、段の中に住む（docs/memo/colony.md）。
 * 屋根の上は次の段の道と畑なので、真上からは家の数が分からない（W76）
 */
interface Kit { hard: THREE.BufferGeometry[]; lit: THREE.BufferGeometry[] }
const C = { white: '#d8d6c6', pale: '#b9bcae', steel: '#5d6d6b', deep: '#2b3d3f', night: '#182426', warm: '#ffd58a', path: '#a5a996', lawn: '#7c9560', soil: '#5a4c38', wood: '#8a6a45', water: '#3f9199', foam: '#b9efe6' };
const LEAF = ['#6f9a4e', '#4f7f45', '#8bb05c'];
const CLOTH = ['#c8573a', '#d9a441', '#3f7f86', '#ece6d2', '#6b5a7a'];
/** 段ごとの壁の色。下から、白い焼き物、赤みの土壁、くすんだ緑 */
const WALL = [['#dedac8', '#cfcbb8', '#d6cba9'], ['#d9b896', '#cda582', '#dcc7a4'], ['#b9c4ae', '#a9b8a6', '#c6c9b2']];
const TAU = Math.PI * 2;
type Rng = () => number;

/** 弧の形の台。上の面と、内と外の面 */
function arc(c: string, r0: number, r1: number, y0: number, y1: number, a0: number, a1: number, shade = 0.1): THREE.BufferGeometry {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 0.085));
  const p: number[] = [];
  const at = (r: number, y: number, a: number) => [Math.sin(a) * r, y, Math.cos(a) * r];
  const quad = (A: number[], B: number[], D: number[], E: number[]) => p.push(...A, ...B, ...D, ...A, ...D, ...E);
  for (let i = 0; i < n; i++) {
    const [a, b] = [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n];
    quad(at(r0, y1, a), at(r1, y1, a), at(r1, y1, b), at(r0, y1, b));
    if (y1 - y0 < 0.05) continue;
    quad(at(r0, y0, a), at(r0, y1, a), at(r0, y1, b), at(r0, y0, b));
    quad(at(r1, y0, b), at(r1, y1, b), at(r1, y1, a), at(r1, y0, a));
  }
  // 両端。坂の蹴上げや、畝の切れ目になる
  if (y1 - y0 >= 0.05) {
    quad(at(r0, y0, a0), at(r1, y0, a0), at(r1, y1, a0), at(r0, y1, a0));
    quad(at(r1, y0, a1), at(r0, y0, a1), at(r0, y1, a1), at(r1, y1, a1));
  }
  return paint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), c, shade);
}
/** 坂の側板。下は床まで、上は踏み面の少し上を、坂と同じ傾きで通る */
function stringer(c: string, r0: number, r1: number, q: { a: number[]; h: number[] }): THREE.BufferGeometry {
  const n = 10;
  const p: number[] = [];
  const at = (r: number, i: number, top: boolean) => {
    const a = q.a[0] + ((q.a[1] - q.a[0]) * i) / n;
    return [Math.sin(a) * r, top ? q.h[0] + ((q.h[1] - q.h[0]) * i) / n + 0.42 : q.h[0], Math.cos(a) * r];
  };
  // 坂の向きで面の表が入れ替わる
  const quad = (...v: number[][]) => p.push(...(q.a[1] > q.a[0] ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).flatMap((i) => v[i]));
  for (let i = 0; i < n; i++) {
    quad(at(r0, i, false), at(r0, i, true), at(r0, i + 1, true), at(r0, i + 1, false));
    quad(at(r1, i + 1, false), at(r1, i + 1, true), at(r1, i, true), at(r1, i, false));
    quad(at(r0, i, true), at(r1, i, true), at(r1, i + 1, true), at(r0, i + 1, true));
  }
  quad(at(r0, n, false), at(r0, n, true), at(r1, n, true), at(r1, n, false));
  return paint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), c, 0);
}
/** 中心を向いて r に立つ物を、向き a へ回す */
const turn = (g: THREE.BufferGeometry, r: number, a: number) => g.translate(0, 0, r).rotateY(a);
/** 中心の側だけを向いた板。窓や扉の面に使う */
const pane = (c: string, w: number, h: number, x: number, y: number, z: number) => paint(new THREE.PlaneGeometry(w, h).rotateY(Math.PI).translate(x, y, z), c, 0.06);
const bush = (rng: Rng, r: number, x: number, y: number, z: number) => paint(new THREE.IcosahedronGeometry(r, 0), LEAF[Math.floor(rng() * 3)], 0.5).rotateY(rng() * 3).translate(x, y, z);
const near = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** 1軒ぶんの前。put に渡す形は、壁の面が z = 0、手前（中心の側）が負 */
type Put = (g: THREE.BufferGeometry, lit?: boolean) => void;
function front(put: Put, rng: Rng, w: number, y: number, h: number, tone: string[], bare: boolean) {
  const s = rng() < 0.5 ? -1 : 1;
  const wall = tone[Math.floor(rng() * 3)];
  // 天井は上の段の道のすぐ下に止める。同じ高さだと、道に横じまが出る
  put(box(wall, w, h - 0.06, 1.6, 0, y + h / 2 - 0.03, 0.8));
  if (bare) return;
  const cloth = CLOTH[Math.floor(rng() * 5)];
  const light = rng() < 0.8;
  const window = (x: number, hi: number, ww = 1.5, hh = 1.5, z = -0.04) => {
    put(box(C.white, ww + 0.5, 0.18, 0.34, x, hi - hh / 2 - 0.1, z - 0.1));
    put(pane(light || rng() < 0.4 ? C.warm : C.night, ww, hh, x, hi, z - 0.02), light);
  };
  // 扉。枠と、上の灯り
  const door = (x: number, z = -0.04) => {
    put(box(C.deep, 1.9, 2.9, 0.2, x, y + 1.45, z));
    put(pane(cloth, 1.4, 2.6, x, y + 1.3, z - 0.13));
    put(box(C.warm, 0.34, 0.34, 0.3, x, y + 3.2, z - 0.2), true);
  };
  const pot = (x: number, z = -0.8, r = 0.55) => {
    put(box(C.wood, r * 1.5, 0.7, r * 1.5, x, y + 0.35, z, 1.2));
    put(bush(rng, r * 1.15, x, y + 1.1, z));
  };
  const bench = (x: number) => {
    put(box(C.wood, 2.1, 0.16, 0.7, x, y + 0.65, -0.9));
    put(box(C.deep, 1.5, 0.58, 0.3, x, y + 0.29, -0.9));
  };
  const kind = Math.floor(rng() * 5);
  if (kind === 0) {
    // 日よけの布の下に、腰掛け
    door(s * 2.7);
    window(-s * 1, y + 2.1, 2.4);
    put(box(cloth, 5, 0.14, 2.5, -s * 0.9, y + 3.7, -1.15));
    for (const x of [-3.2, 1.4]) put(box(C.wood, 0.16, 3.6, 0.16, -s * 0.9 + x + 0.9, y + 1.8, -2.2));
    bench(-s * 1.1);
    pot(s * 1.3, -0.7, 0.4);
  } else if (kind === 1) {
    // 張り出した2階と、手すりからこぼれる緑
    door(s * 1.8);
    pot(s * 3.4);
    const top = Math.min(y + h - 0.4, y + 6.2);
    put(box(tone[(tone.indexOf(wall) + 1) % 3], 4.2, top - y - 3.1, 1.5, -s * 1.9, (top + y + 3.1) / 2, -0.75));
    window(-s * 2.9, y + 4.5, 1.1, 1.2, -1.53);
    window(-s * 1, y + 4.5, 1.1, 1.2, -1.53);
    put(box(C.wood, 4.4, 0.3, 1.9, -s * 1.9, y + 3.1, -0.9));
    put(bush(rng, 0.7, -s * 3.4, y + 3.3, -1.7));
  } else if (kind === 2) {
    // 2本の竿に渡した洗濯物
    door(-s * 2.9);
    pot(s * 3.4, -0.7, 0.45);
    put(box(C.warm, 0.4, 0.5, 0.4, s * 3.9, y + 4, -1.5), true);
    window(-s * 0.6, y + 2.1);
    window(s * 1.5, y + 2.1);
    put(box(C.wood, 6.2, 0.12, 0.12, s * 0.9, y + 4.3, -1.5));
    for (const x of [-3, 3]) put(box(C.steel, 0.14, 0.14, 1.6, s * 0.9 + x, y + 4.3, -0.75));
    let x = -2.6;
    for (let i = 0; i < 4; i++) {
      const wide = 0.9 + rng() * 0.6;
      put(box(CLOTH[Math.floor(rng() * 5)], wide, 1 + rng() * 0.8, 0.08, s * 0.9 + x + wide / 2, y + 3.6, -1.5));
      x += wide + 0.22;
    }
  } else if (kind === 3) {
    // 壁を伝う蔦と、大きな明かり取り
    door(s * 0.4);
    window(-s * 2.5, y + 2.4, 2, 2.4);
    put(box(LEAF[1], 1.7, h - 0.6, 0.3, s * 3, y + h / 2 + 0.3, -0.12, 1.3));
    put(bush(rng, 1, s * 2.9, y + h - 1.2, -0.5));
    put(bush(rng, 0.8, s * 3.3, y + 1.6, -0.4));
  } else {
    // 戸を開けた仕事場。作業台と、積んだ箱
    put(box(C.deep, 4.6, 3.5, 0.2, s * 0.9, y + 1.75, -0.02));
    put(pane('#e9a75a', 4, 3.1, s * 0.9, y + 1.55, -0.14), true);
    put(box(cloth, 4.9, 1, 0.16, s * 0.9, y + 3.5, -0.35));
    put(box(C.wood, 2.4, 1, 0.9, s * 1.3, y + 0.5, -0.9));
    put(box(C.steel, 1.1, 1.1, 1.1, -s * 2.6, y + 0.55, -0.8));
    put(box(CLOTH[1], 0.9, 0.9, 0.9, -s * 2.5, y + 1.55, -0.8));
  }
  if (rng() < 0.45) put(box(C.steel, 0.24, h - 1, 0.24, -s * (w / 2 - 0.25), y + h / 2, -0.15));
}

export function buildTerraces(k: Kit, world: World, rng: Rng, R: number) {
  const t: Terrace = world.terrace!;
  const gates = world.portals!.map((p) => Math.atan2(p.x, p.z)).sort((a, b) => a - b);
  const [lo, hi] = t.steps;
  const half = (r: number) => Math.asin(t.cut / r);
  const spans = gates.map((g, i) => [g + half(94), (gates[i + 1] ?? gates[0] + TAU) - half(94)]);
  const inside = (a: number, [p, q]: number[], m = 0) => near(a, (p + q) / 2) < Math.abs(q - p) / 2 + m;
  const field = (a: number, m = 0) => t.fields.some((f) => inside(a, f, m));
  const put = (r: number, a: number): Put => (g, lit) => void (lit ? k.lit : k.hard).push(turn(g, r, a));

  /** 段に掘った家の並び。坂と滝の所は壁だけにする */
  const street = (r: number, y: number, h: number, tone: string[], open: (a: number) => boolean) => {
    const n = Math.round((TAU * r) / 8.6);
    const w = (TAU * r) / n + 0.3;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU;
      if (!open(a)) continue;
      const own = 4.6 / r;
      const bare = t.ramps.some((q) => Math.abs(q.r[1] - r) < 6 && q.h[1] > y && q.h[0] <= y && inside(a, q.a, own * 0.7)) || (r < R && t.falls.some((f) => near(f, a) < own + 0.04)) || t.decks.some((d) => r === hi.from && near(d.a, a) < 0.1);
      front(put(r, a), rng, w, y, h, tone, bare);
    }
  };
  /** 段の縁の低い壁。畑の緑が、ところどころ外へこぼれる */
  const lip = (r: number, y: number, a: number, b: number) => {
    k.hard.push(arc(C.white, r - 0.35, r + 0.5, y - 0.45, y + 0.5, a, b));
    for (let s = a + 0.03; s < b - 0.02; s += 0.055 + rng() * 0.07) {
      if (t.falls.some((f) => near(f, s) < 0.06) || t.ramps.some((q) => q.h[1] === y && near(q.a[1], s) < 0.05)) continue;
      const g = bush(rng, 0.6 + rng() * 0.45, 0, 0, 0).scale(1.7, 0.85, 0.9);
      k.hard.push(turn(g.translate(0, y + 0.25 - rng() * 0.5, -0.35), r, s));
    }
  };

  // 水路。門の前は橋、段から落ちる滝が注ぐ
  k.lit.push(arc(C.water, t.water[0], t.water[1], 0.05, 0.06, 0, TAU, 0));
  for (const r of [t.water[0] - 0.4, t.water[1]]) for (const [a, b] of spans) k.hard.push(arc(C.white, r, r + 0.5, 0, 0.55, a, b));
  for (let i = 0; i < 70; i++) {
    const a = rng() * TAU;
    const r = t.water[0] + 0.5 + rng() * 4;
    k.lit.push(arc(C.foam, r, r + 0.16, 0.08, 0.09, a, a + 0.03, 0));
  }
  const mid = (t.water[0] + t.water[1]) / 2;
  for (const g of gates) {
    const on = put(mid, g);
    on(box(C.pale, t.cut * 2, 0.16, 7, 0, 0.02, 0));
    for (const s of [-1, 1]) {
      on(armor(C.white, 1, 1.5, 7.6, s * (t.cut + 0.4), 0.75, 0));
      for (const z of [-3, 3]) on(box(C.warm, 0.6, 0.7, 0.6, s * (t.cut + 0.4), 1.9, z), true);
    }
  }

  // 1段目。門の前だけ切り通しにする
  street(lo.from, 0, lo.h, WALL[0], (a) => gates.every((g) => near(a, g) > half(lo.from) + 0.035));
  for (const [a, b] of spans) {
    k.hard.push(arc(C.path, lo.from, hi.from, lo.h - 0.3, lo.h, a, b));
    lip(lo.from, lo.h, a, b);
  }
  for (const g of gates) for (const s of [-1, 1]) {
    const side = put((lo.from + hi.from) / 2 - 0.3, g);
    side(box(WALL[0][2], 2.4, lo.h - 0.06, hi.from - lo.from + 1, s * (t.cut + 1.2), lo.h / 2 - 0.03, 0));
    side(box(LEAF[1], 0.3, 2.6, 3.4, s * (t.cut - 0.05), lo.h - 1.5, 1));
    side(box(C.foam, 0.2, 0.25, 9, s * (t.cut - 0.05), 1.4, 0), true);
    put(hi.from - 0.1, g)(box(C.night, 12, hi.h, 0.3, s * 6, hi.h / 2, 0));
  }
  // 門の脇。家1軒に足りない所を、左右の端まで壁と蔦で埋める
  for (const [s, y, tone] of [[lo, 0, WALL[0]], [hi, lo.h, WALL[1]]] as const) for (const g of gates) for (const q of [-1, 1]) {
    const [a, b] = [g + q * half(s.from), g + q * (half(s.from) + 0.16)].sort((m, n) => m - n);
    k.hard.push(arc(tone[0], s.from + 0.14, s.from + 1.6, y, s.h - 0.06, a, b));
  }
  // 2段目と、縁の家
  street(hi.from, lo.h, hi.h - lo.h, WALL[1], (a) => gates.every((g) => near(a, g) > half(hi.from) + 0.03));
  for (const g of gates) put(hi.from, g)(box(WALL[1][0], 30, hi.h - lo.h, 0.5, 0, (hi.h + lo.h) / 2, 0.6));
  k.hard.push(arc(C.path, hi.from, R + 5, hi.h - 0.3, hi.h, 0, TAU));
  lip(hi.from, hi.h, 0, TAU);
  street(R + 2.2, hi.h, 6.4, WALL[2], () => true);
  // 縁の家の屋根も庭にし、後ろの壁へ蔦を這わせる
  k.hard.push(arc(C.lawn, R + 1.9, R + 4, hi.h + 6.1, hi.h + 6.7, 0, TAU));
  for (let a = 0; a < TAU; a += 0.06 + rng() * 0.06) {
    const on = put(R + 2.6, a);
    on(bush(rng, 0.8 + rng() * 0.6, 0, 0, 0).scale(1.9, 0.9, 1).translate(0, hi.h + 6.9, 0));
    if (rng() < 0.45) on(box(LEAF[1], 1.5 + rng() * 2, 2.2, 0.5, 0, hi.h + 7.4, 1.5, 0.6));
  }

  // 坂。幅の広い段々と、外側の手すり
  for (const q of t.ramps) {
    const end = q.a[1] + Math.sign(q.a[1] - q.a[0]) * LANDING;
    const [m, n] = [q.a[1], end].sort((a, b) => a - b);
    k.hard.push(arc(C.pale, q.r[0], q.r[1], q.h[0], q.h[1], m, n), arc(C.wood, q.r[0], q.r[0] + 0.16, q.h[1] + 1, q.h[1] + 1.2, m, n));
    // 段々の端を隠す、斜めの側板。2段目の上の坂は、裏も見えるので両側に付ける
    const side = WALL[q.h[0] ? 1 : 0][1];
    k.hard.push(stringer(side, q.r[0] - 0.14, q.r[0] + 0.1, q));
    if (q.r[0] >= hi.from) k.hard.push(stringer(side, q.r[1] - 0.1, q.r[1] + 0.14, q));
    // 坂に沿って上がる手すり
    const at = (f: number, lift: number) => { const a = q.a[0] + (q.a[1] - q.a[0]) * f; return new THREE.Vector3(Math.sin(a) * (q.r[0] + 0.1), q.h[0] + (q.h[1] - q.h[0]) * f + lift, Math.cos(a) * (q.r[0] + 0.1)); };
    const stick = (p: THREE.Vector3, to: THREE.Vector3, w: number) => {
      const way = to.clone().sub(p);
      const g = new THREE.BoxGeometry(w, way.length(), w).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()));
      return paint(g.translate((p.x + to.x) / 2, (p.y + to.y) / 2, (p.z + to.z) / 2), C.wood, 0.1);
    };
    for (let i = 0; i < 6; i++) k.hard.push(stick(at(i / 6, 1.1), at((i + 1) / 6, 1.1), 0.2), stick(at((i + 0.5) / 6, 0), at((i + 0.5) / 6, 1.1), 0.18));
  }
  for (const q of t.ramps) for (let i = 0; i < 12; i++) {
    const [a, b] = [i / 12, (i + 1) / 12].map((f) => q.a[0] + (q.a[1] - q.a[0]) * f).sort((m, n) => m - n);
    const y = q.h[0] + ((q.h[1] - q.h[0]) * (i + 0.5)) / 12;
    const side = WALL[q.h[0] ? 1 : 0][2];
    k.hard.push(arc(C.pale, q.r[0], q.r[1], y - 0.3, y, a, b), arc(side, q.r[0] + 0.04, q.r[1], q.h[0], y - 0.3, a, b, 0));
    if (i % 3 === 1) k.lit.push(arc(C.warm, q.r[0] - 0.2, q.r[0] - 0.12, y - 0.6, y - 0.4, a, b, 0));
  }

  // 坂の下の物置。扉と灯り
  for (const q of t.ramps) for (const f of [0.66, 0.84]) {
    const at = put(q.r[0] - 0.16, q.a[0] + (q.a[1] - q.a[0]) * f);
    at(box(C.deep, 1.9, 2.7, 0.12, 0, q.h[0] + 1.35, 0));
    at(pane(CLOTH[f > 0.7 ? 0 : 2], 1.4, 2.4, 0, q.h[0] + 1.2, -0.1));
    at(box(C.warm, 0.34, 0.34, 0.3, 1.5, q.h[0] + 2.4, -0.1), true);
  }

  // 段の上。畑は葉の畝のあいだに育つ光、ほかは草地と庭
  for (const [s, rows] of [[lo, [2.4, 4.6]], [hi, [2.4, 4.6, 6.8]]] as const) {
    for (const [a, b] of t.fields) {
      k.hard.push(arc(C.soil, s.from + BED[0], s.from + (s === lo ? BED[1] : BED[2]), s.h, s.h + 0.1, a, b));
      for (const d of rows) {
        for (let q = a; q < b - 0.05; q += 0.1) k.hard.push(arc(LEAF[Math.floor(rng() * 3)], s.from + d, s.from + d + 1.4, s.h + 0.1, s.h + 0.8 + rng() * 0.6, q + 0.004, q + 0.086, 0.5));
        k.lit.push(arc('#ffb7e2', s.from + d + 1.65, s.from + d + 1.9, s.h + 0.1, s.h + 0.16, a, b, 0));
      }
    }
    // 草地と、庭の植え込み、腰掛け
    const n = 64;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU;
      const free = [-0.05, 0, 0.05].every((m) => terraceAt(world, Math.sin(a + m) * (s.from + 3.5), Math.cos(a + m) * (s.from + 3.5)) === s.h);
      const stand = mapDef('town').berth!.at.some(([x, z]) => Math.hypot(x, z) > s.from && near(Math.atan2(x, z), a) < 0.09);
      if (!free || field(a, 0.05) || (s === lo && stand) || t.falls.some((f) => near(f, a) < 0.1) || t.ramps.some((q) => q.h[1] === s.h && near(q.a[1], a) < 0.08)) continue;
      k.hard.push(arc(C.lawn, s.from + 1.6, s.from + 5, s.h, s.h + 0.1, a - 0.049, a + 0.049));
      const at = put(s.from + 3.2, a);
      const kind = rng();
      if (kind < 0.35) {
        at(box('#6b5a45', 0.5, 2.6, 0.5, 0, s.h + 1.3, 0, 0.7));
        at(bush(rng, 1.7, 0, s.h + 3.4, 0));
        at(bush(rng, 1.1, 1, s.h + 2.7, 0.5));
      } else if (kind < 0.75) for (const x of [-1.6, 0, 1.7]) at(bush(rng, 0.6 + rng() * 0.6, x, s.h + 0.6, rng() - 0.5));
      else {
        at(box(C.wood, 2.4, 0.18, 0.8, 0, s.h + 0.7, 0));
        at(box(C.deep, 1.7, 0.6, 0.35, 0, s.h + 0.3, 0));
        at(box(CLOTH[i % 5], 3.4, 0.14, 2.8, 0, s.h + 3.4, 0));
        for (const x of [-1.5, 1.5]) at(box(C.wood, 0.16, 3.4, 0.16, x, s.h + 1.7, 0));
      }
    }
  }

  // 滝。2段目の樋から、1段目の水の道を通って水路へ
  for (const a of t.falls) {
    const [up, flat, low] = [put(hi.from, a), put((hi.from + lo.from) / 2, a), put(lo.from, a)];
    for (const [on, y0, y1] of [[up, lo.h, hi.h], [low, 0, lo.h]] as const) {
      const h = y1 - y0;
      for (let i = 0; i < 5; i++) on(box(i % 2 ? C.foam : '#8fd8d2', 1.45, h + 0.5 - (i % 3) * 0.3, 0.2, (i - 2) * 1.45, y0 + h / 2 + 0.2, -0.7 - (i % 2) * 0.15), true);
      on(box('#e8fff9', 8, 0.35, 1.6, 0, y0 + 0.15, -1.3), true);
      for (const s of [-1, 1]) on(box(C.white, 0.9, h + 1.3, 1.6, s * 4.1, y0 + h / 2 + 0.4, -0.5));
    }
    flat(box(C.water, 7.2, 0.1, hi.from - lo.from, 0, lo.h + 0.05, 0), true);
    low(box(C.water, 7.2, 0.08, 6, 0, 0.06, -3), true);
    for (const s of [-1, 1]) flat(box(C.white, 0.4, 0.5, hi.from - lo.from, s * 3.8, lo.h + 0.2, 0));
    up(box(C.water, 7.2, 0.1, 3, 0, hi.h + 0.05, 1), true);
  }

  // 見晴らし台
  for (const d of t.decks) {
    const [x, z] = [Math.sin(d.a) * d.at, Math.cos(d.a) * d.at];
    const drum = (c: string, r: number, y: number, h: number, r2 = r) => k.hard.push(paint(new THREE.CylinderGeometry(r2, r, h, 14), c).translate(x, y + h / 2, z));
    drum(WALL[1][2], d.r - 0.4, lo.h, d.h - lo.h - 1.2, d.r - 1);
    drum(C.deep, d.r - 0.2, d.h - 1.2, 0.5);
    drum(C.pale, d.r, d.h - 0.7, 0.7);
    // 坂の上がり口だけ、手すりを空ける
    const way = t.ramps.find((q) => q.h[1] === d.h)!;
    const mouth = Math.atan2(Math.sin(way.a[1]) * 102.3 - x, Math.cos(way.a[1]) * 102.3 - z);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      if (near(a, mouth) < 0.5) continue;
      k.hard.push(box(C.steel, 0.2, 1.3, 0.2, 0, d.h + 0.65, d.r - 0.3).rotateY(a).translate(x, 0, z));
      if (near(a + TAU / 16, mouth) >= 0.5) k.hard.push(box(C.white, 3.1, 0.18, 0.24, 0, d.h + 1.3, d.r - 0.45).rotateY(a + TAU / 32).translate(x, 0, z));
    }
    // 街を見る筒と、腰掛け
    for (const [turned, far] of [[-0.35, 5.6], [0.35, 5.6]]) k.hard.push(...[box(C.deep, 0.3, 1.3, 0.3, 0, d.h + 0.65, far), box(C.wood, 0.5, 0.5, 1.5, 0, d.h + 1.5, far)].map((g) => g.rotateY(d.a + Math.PI + turned).translate(x, 0, z)));
    k.hard.push(box(C.wood, 3, 0.18, 0.9, 4.6, d.h + 0.7, -1).rotateY(d.a).translate(x, 0, z), box(C.deep, 2.2, 0.6, 0.4, 4.6, d.h + 0.3, -1).rotateY(d.a).translate(x, 0, z));
    k.lit.push(paint(new THREE.CylinderGeometry(d.r - 0.75, d.r - 0.75, 0.4, 14, 1, true), C.warm, 0).translate(x, d.h - 2.2, z));
  }

  // 外の段の待機場所。機体をまたぐ門の形の吊り具と、工具の棚
  for (const [x, z] of mapDef('town').berth!.at) {
    const r = Math.hypot(x, z);
    if (r < lo.from) continue;
    const on = put(r, Math.atan2(x, z));
    const y = terraceAt(world, x, z);
    for (const s of [-1, 1]) {
      on(armor(C.steel, 0.8, 12, 1.2, s * 4.4, y + 6, 1.2));
      on(box(C.warm, 0.3, 2.4, 0.2, s * 3.9, y + 7, 0.6), true);
    }
    on(armor(C.white, 10, 1.2, 1.8, 0, y + 12.2, 1.2));
    on(box(C.deep, 0.16, 1.6, 0.16, 1.6, y + 10.9, 1.2));
    on(box(CLOTH[x > 0 ? 0 : 2], 1.7, 3, 0.1, -2.6, y + 10.1, 0.2));
    on(armor(C.wood, 1.2, 1.5, 2.6, 4.4, y + 0.75, 3.4));
    on(box(CLOTH[1], 1, 0.5, 1.6, 4.4, y + 1.7, 3.4));
  }
}
