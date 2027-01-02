import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Person, type Look } from './story/people';
import { makeRng } from '../core/math';
import { doorOf, mapDef, SHOP_IDS, shopDef, type Block, type ShopId, type World } from '../core/world';
import { asActor, MAIN_ONLY, PARTICLE_DEPTH_HEAD, PARTICLE_DEPTH_TEST, particleDepth } from './layers';
import { terraceAt } from '../core/terrace';
import { buildTerraces } from './terraces';
import { armor, box, paint, solid, toon } from './shapes';

/**
 * 人のコロニー。光学迷彩とジャミングの幕で空から隠れた、すり鉢の底の町。
 * 中央の塔が幕を張り、煙も光も外へ漏らさない。白い焼き物の壁と、深い緑の影、灯りの暖かさで、外の荒野と分ける
 */
const WHITE = '#d8d6c6';
const PALE = '#b9bcae';
const STEEL = '#5d6d6b';
const DEEP = '#2b3d3f';
const NIGHT = '#182426';
const LEAF = ['#6f9a4e', '#4f7f45', '#8bb05c'];
const WARM = '#ffd58a';

type Geo = THREE.BufferGeometry;
/** 形の置き場。lit は光る物 */
interface Kit { hard: Geo[]; lit: Geo[] }

const at = (g: Geo, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) => {
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  return g.translate(x, y, z);
};
/** 縦の柱。r2 は上の太さ */
const pole = (c: string, r: number, h: number, x: number, y: number, z: number, r2 = r, n = 8) => at(paint(new THREE.CylinderGeometry(r2, r, h, n), c), x, y + h / 2, z);
/** 2点を結ぶ棒 */
function bar(c: string, a: number[], b: number[], r: number, n = 5): Geo {
  const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const d = q.clone().sub(p);
  const g = new THREE.CylinderGeometry(r, r, d.length(), n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return paint(g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), c);
}
/** 前から見た輪郭を、奥行き d で押し出す。中心は z = 0 */
function cutout(c: string, pts: number[][], d: number, x = 0, y = 0, z = 0): Geo {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), { depth: d, bevelEnabled: false });
  return paint(g.translate(x, y, z - d / 2), c);
}
const arch = (w: number, h: number, n = 10): number[][] => Array.from({ length: n + 1 }, (_, i) => [-(w / 2) * Math.cos((i / n) * Math.PI), h * Math.sin((i / n) * Math.PI)]);
const ring = (c: string, r: number, t: number, y: number, n = 28) => paint(new THREE.TorusGeometry(r, t, 5, n).rotateX(Math.PI / 2).translate(0, y, 0), c);
/** たるんだ綱を、短い棒でつなぐ */
function rope(k: Kit, a: number[], b: number[], sag: number, lamp?: string) {
  const n = 9;
  const p = (i: number) => a.map((v, j) => v + ((b[j] - v) * i) / n - (j === 1 ? sag * 4 * (i / n) * (1 - i / n) : 0));
  for (let i = 0; i < n; i++) {
    k.hard.push(bar(DEEP, p(i), p(i + 1), 0.09, 4));
    if (lamp && i) k.lit.push(box(lamp, 0.5, 0.6, 0.5, p(i)[0], p(i)[1] - 0.5, p(i)[2]));
  }
}
const bush = (rng: () => number, r: number, x: number, y: number, z: number) => at(paint(new THREE.IcosahedronGeometry(r, 0), LEAF[Math.floor(rng() * 3)], 0.5), x, y, z, rng() * 3);

/** 住まい。上ほど引っ込む段に、庭と灯りの付いた部屋を積む */
function home(k: Kit, b: Block, rng: () => number) {
  const FLOOR = 3.6;
  const n = Math.max(2, Math.round(b.h / FLOOR));
  for (let i = 0; i < n; i++) {
    // 引っ込める向きを、町の中心の側にそろえて段々にする
    const cut = 1 - (i / n) * 0.42;
    const [w, d] = [b.hx * 2 * cut, b.hz * 2 * cut];
    const x = b.x + Math.sign(b.x) * (b.hx - w / 2) * 0.8;
    const z = b.z + Math.sign(b.z) * (b.hz - d / 2) * 0.5;
    const y = i * FLOOR;
    k.hard.push(armor(i % 2 ? PALE : WHITE, w, FLOOR - 0.35, d, x, y + FLOOR / 2, z, 0.98));
    k.hard.push(box(DEEP, w - 0.5, 0.45, d - 0.5, x, y + FLOOR - 0.12, z));
    for (const [half, along] of [[w / 2, true], [d / 2, false]] as const) for (let t = -half + 1.6; t < half - 1; t += 2.6) for (const s of [-1, 1]) {
      const [px, pz] = along ? [x + t, z + s * (d / 2 + 0.03)] : [x + s * (w / 2 + 0.03), z + t];
      const on = rng() < 0.55;
      (on ? k.lit : k.hard).push(box(on ? (rng() < 0.8 ? WARM : '#a8e6dc') : NIGHT, along ? 1.5 : 0.16, 1.5, along ? 0.16 : 1.5, px, y + 1.9, pz));
    }
    // 段の余った所は庭
    if (i) for (let g = 0; g < 4; g++) {
      const gx = b.x - Math.sign(b.x) * (b.hx * (1 - (i / n) * 0.2) - 0.9 - i * 0.4);
      k.hard.push(bush(rng, 0.7 + rng() * 0.5, gx, y + 0.5, z + (g - 1.5) * (d / 4.4)));
    }
  }
  const top = n * FLOOR;
  k.hard.push(pole(STEEL, 0.12, 4, b.x + Math.sign(b.x) * b.hx * 0.6, top, b.z), box(STEEL, 2.6, 0.2, 1.6, b.x + Math.sign(b.x) * 2, top + 0.7, b.z, 1));
}

/** 縦に積んだ畑。育つ光がもれる */
function farm(k: Kit, b: Block, rng: () => number) {
  const n = Math.floor(b.h / 3);
  k.hard.push(pole(WHITE, b.hx + 0.6, 1.4, b.x, 0, b.z, b.hx + 0.2, 10), pole(STEEL, 0.9, b.h, b.x, 0, b.z, 0.9, 8));
  for (let i = 0; i < n; i++) {
    const y = 1.6 + i * 3;
    k.hard.push(pole(PALE, b.hx, 0.5, b.x, y, b.z, b.hx, 10));
    k.lit.push(pole('#ffb7e2', b.hx - 0.5, 0.18, b.x, y - 0.14, b.z, b.hx - 0.5, 10));
    for (let g = 0; g < 11; g++) {
      const a = (g / 11) * Math.PI * 2 + i;
      k.hard.push(bush(rng, 0.75 + rng() * 0.45, b.x + Math.sin(a) * (b.hx - 0.9), y + 0.9, b.z + Math.cos(a) * (b.hx - 0.9)));
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    k.hard.push(pole(WHITE, 0.22, b.h, b.x + Math.sin(a) * (b.hx + 0.1), 0, b.z + Math.cos(a) * (b.hx + 0.1)));
  }
  k.hard.push(pole(WHITE, b.hx + 0.2, 1.1, b.x, b.h, b.z, 1.4, 10));
}

/** 施設の外側。扉のある面を +Z に向けて作る。w は間口、d は奥行き。中は少しだけ奥まで見える */
function hall(k: Kit, w: number, d: number, h: number, color: string, mouth: number, tall: number) {
  const side = (w - mouth) / 2;
  const deep = 6;
  const f = d / 2;
  k.hard.push(
    armor(WHITE, w, h, d - deep, 0, h / 2, -deep / 2, 0.97, 0.97),
    ...[-1, 1].map((s) => armor(WHITE, side, h, deep + 0.6, s * (w / 2 - side / 2), h / 2, f - deep / 2, 0.97, 1)),
    armor(PALE, w, h - tall, deep + 0.6, 0, tall + (h - tall) / 2, f - deep / 2, 0.97, 1),
    box(NIGHT, mouth, tall, 0.4, 0, tall / 2, f - deep + 0.3), box(DEEP, mouth, 0.16, deep, 0, 0.1, f - deep / 2),
    box(DEEP, w + 0.7, 1, d + 0.7, 0, 0.5, 0),
  );
  // 入口を縁取る、その施設の色の光
  k.lit.push(box(color, mouth + 0.5, 0.3, 0.3, 0, tall, f + 0.4), ...[-1, 1].map((s) => box(color, 0.3, tall, 0.3, s * (mouth / 2 + 0.1), tall / 2, f + 0.4)), box(color, mouth * 0.8, 0.12, 0.2, 0, tall - 0.4, f - deep + 0.6));
}

const HALL: Record<ShopId, (k: Kit, w: number, d: number, h: number, c: string, rng: () => number) => void> = {
  // 工房。炉の光と、腕の付いた作業台。煙突の代わりに、熱を吸う管が屋根に並ぶ
  forge(k, w, d, h, c) {
    hall(k, w, d, h, c, 10, 8);
    const f = d / 2;
    k.lit.push(box('#ffb04a', 2.6, 1.6, 0.5, 0, 2, f - 5.3), box('#fff0b8', 1.4, 0.8, 0.6, 0, 2, f - 5.2));
    k.hard.push(armor(DEEP, 4.4, 1.2, 2.4, 0, 0.8, f - 2.6), box(STEEL, 3.6, 0.3, 1.8, 0, 1.6, f - 2.6));
    for (const s of [-1, 1]) {
      const p = [[s * 4, 0.3, f - 2.4], [s * 4.1, 3.6, f - 3], [s * 2.4, 5.6, f - 2.4], [s * 1.1, 3, f - 2.4]];
      for (let i = 0; i < 3; i++) k.hard.push(bar(i ? WHITE : STEEL, p[i], p[i + 1], 0.42 - i * 0.08, 6), at(paint(new THREE.IcosahedronGeometry(0.62 - i * 0.08, 0), DEEP), p[i + 1][0], p[i + 1][1], p[i + 1][2]));
      k.lit.push(box(c, 0.3, 0.5, 0.3, p[3][0], p[3][1] - 0.4, p[3][2]));
    }
    for (let i = 0; i < 6; i++) {
      const x = -w / 2 + 2.6 + i * ((w - 5.2) / 5);
      k.hard.push(at(cutout(i % 2 ? STEEL : DEEP, arch(d * 0.62, 3.2, 8).concat(arch(d * 0.62 - 1.6, 2.4, 8).reverse()), 0.9), x, h, -1, Math.PI / 2));
    }
    k.hard.push(pole(PALE, 1.7, h + 3, w / 2 + 1, 0, -d / 4, 1.7, 10), pole(DEEP, 1.8, 0.6, w / 2 + 1, h - 2, -d / 4, 1.8, 10));
    k.lit.push(pole(c, 1.76, 0.4, w / 2 + 1, h, -d / 4, 1.76, 10));
  },
  // 交易所。低くて横に開いた店先。重なる幌、積んだ荷、値段の流れる板
  trade(k, w, d, h, c, rng) {
    hall(k, w, d, h, c, 12, 5.6);
    const f = d / 2;
    for (let i = 0; i < 3; i++) for (let s = 0; s < 8; s++) {
      const g = box(s % 2 ? WHITE : ['#d9a441', '#c8873a', '#d9a441'][i], (w + 1) / 8, 0.25, 4 - i * 0.5);
      k.hard.push(at(g, -(w + 1) / 2 + ((s + 0.5) * (w + 1)) / 8, 6.2 + i * 1.3, f + 1.6 - i * 1.4, 0, 0.32));
    }
    k.hard.push(...[-1, 1].map((s) => pole(DEEP, 0.18, 5.6, s * (w / 2), 0, f + 3)));
    k.hard.push(armor('#8a6a45', 9, 1.1, 1.2, 0, 0.75, f - 1.2));
    for (let i = 0; i < 9; i++) k.lit.push(box(rng() < 0.6 ? c : '#a8e6dc', 0.5 + rng() * 1, 0.42, 0.14, -5 + i * 1.2, 4.6 - (i % 2) * 0.7, f - 5.3));
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const e = 1.5 + rng() * 0.5;
      k.hard.push(armor(['#8a6a45', STEEL, '#a4532f'][i % 3], e, e, e, s * (w / 2 - 1 - (i % 3) * 1.8), e / 2 + (i > 2 ? 1.7 : 0), f + 1.2 + (i % 2) * 0.3));
    }
    k.hard.push(armor(PALE, w * 0.6, 2.4, d * 0.5, -1, h + 1.1, -2, 0.9), pole(STEEL, 0.14, 6, w / 2 - 2, h, -3));
    k.lit.push(box(WARM, w * 0.5, 0.8, 0.1, -1, h + 1.2, -2 + d * 0.25));
  },
  // 倉庫。番号の付いた箱を棚に積み、屋根の上を吊り具が走る
  depot(k, w, d, h, c, rng) {
    hall(k, w, d, h, c, 9, 7.5);
    const f = d / 2;
    const tone = ['#3f6f8c', '#c9c6b4', '#4c7f7a', '#8c9698'];
    for (const s of [-1, 1]) for (let y = 0; y < 4; y++) for (let i = 0; i < 2; i++) k.hard.push(armor(tone[Math.floor(rng() * 4)], 2.2, 2.4, 4.6, s * (w / 2 - 1.4 - i * 2.35 + 0.6), 1.4 + y * 2.55, f + 1.2 - i * 0.2));
    for (let y = 0; y < 2; y++) for (let i = 0; i < 3; i++) k.hard.push(armor(tone[(i + y) % 4], 2.4, 2.4, 2, -2.7 + i * 2.7, 1.5 + y * 2.6, f - 4.6));
    for (const s of [-1, 1]) k.hard.push(...[-1, 1].map((q) => pole(STEEL, 0.4, 5.4, s * (w / 2 - 1), h, q * (d / 2 - 1.4))), box(STEEL, 0.9, 0.9, d + 2, s * (w / 2 - 1), h + 5.6, 1));
    k.hard.push(box(WHITE, w, 1.3, 1.6, 0, h + 6.6, 3), bar(DEEP, [2, h + 6, 3], [2, h + 3.4, 3], 0.14), armor(tone[0], 3, 2.4, 4.4, 2, h + 2.4, 3));
    k.lit.push(box(c, w * 0.6, 0.3, 0.12, 0, h + 6.7, 3.86));
  },
  // 格納庫。丸屋根の下に、整備中の機体の骨組みが立つ
  hangar(k, w, d, h, c) {
    const f = d / 2;
    const body = h - 6;
    k.hard.push(
      ...[-1, 1].map((s) => armor(WHITE, 3, body, d, s * (w / 2 - 1.5), body / 2, 0, 0.98, 1)),
      box(PALE, w, body + 4, 1, 0, (body + 4) / 2, -f + 0.5),
      at(cutout(WHITE, arch(w, 6.4).concat(arch(w - 2, 5.4).reverse()), d), 0, body - 0.2, 0),
      box(DEEP, w + 0.7, 1, d + 0.7, 0, 0.5, 0), box(NIGHT, w - 6, 0.2, d, 0, 0.98, 0),
    );
    for (let i = 0; i < 4; i++) k.hard.push(at(cutout(STEEL, arch(w + 0.8, 6.9).concat(arch(w - 0.6, 5.8).reverse()), 0.7), 0, body - 0.2, -f + 1.5 + i * ((d - 3) / 3)));
    k.lit.push(cutout(c, arch(w - 2, 5.4).concat(arch(w - 2.8, 5).reverse()), 0.3, 0, body - 0.2, f + 0.2), ...[-1, 1].map((s) => box(c, 0.3, body, 0.3, s * (w / 2 - 3), body / 2, f + 0.2)));
    // 立っている骨組み
    const z = -1;
    k.hard.push(
      armor(STEEL, 3, 2.6, 1.8, 0, 7.2, z, 1.25), armor(DEEP, 1.7, 1, 1.4, 0, 5.3, z), armor(PALE, 1.1, 1.1, 1.2, 0, 9.2, z, 0.8),
      ...[-1, 1].flatMap((s) => [bar(DEEP, [s * 0.6, 5, z], [s * 1.2, 2.9, z + 0.5], 0.34, 6), bar(PALE, [s * 1.2, 2.9, z + 0.5], [s * 1.3, 1, z], 0.44, 6), bar(DEEP, [s * 2, 7.8, z], [s * 2.5, 5.7, z], 0.32, 6), bar(PALE, [s * 2.5, 5.7, z], [s * 2.3, 3.9, z + 0.6], 0.38, 6)]),
      ...[-1, 1].flatMap((s) => [pole(STEEL, 0.2, 9, s * 4, 0, z - 1.6), box(STEEL, 1.8, 0.2, 3, s * 4.3, 4.6, z), box(STEEL, 1.8, 0.2, 3, s * 4.3, 7.4, z)]),
    );
    k.lit.push(box(c, 0.7, 0.2, 0.2, 0, 9.2, z + 0.64), ...[-1, 1].map((s) => box(WARM, 0.4, 0.4, 2.4, s * (w / 2 - 3.2), body - 1, 1)));
  },
};

/** 施設の屋根の上に浮く、光の印 */
const SIGN: Record<ShopId, () => Geo[]> = {
  forge: () => [box('#ffffff', 3, 1.5, 1.5, 0, 0.9, 0), box('#ffffff', 0.6, 3, 0.6, 0, -1.2, 0), box('#ffffff', 0.8, 1.1, 1.1, 1.7, 0.9, 0, 0.6)],
  trade: () => [paint(new THREE.TorusGeometry(1.7, 0.34, 6, 18), '#ffffff', 0), box('#ffffff', 1.1, 1.1, 0.5).rotateZ(Math.PI / 4)],
  depot: () => [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [box('#ffffff', 3.2, 0.34, 0.34, 0, a * 1.45, b * 1.45), box('#ffffff', 0.34, 3.2, 0.34, a * 1.45, 0, b * 1.45), box('#ffffff', 0.34, 0.34, 3.2, a * 1.45, b * 1.45, 0)])),
  hangar: () => [cutout('#ffffff', [[-1.5, 1.2], [-0.8, 1.7], [0.8, 1.7], [1.5, 1.2], [1.5, 0.5], [-1.5, 0.5]], 1.2), cutout('#ffffff', [[-1.4, -0.1], [1.4, -0.1], [0.9, -1.5], [-0.9, -1.5]], 1.2), box('#ffffff', 0.3, 1.5, 0.3, 1.7, 1.9, 0)],
};

/** 幕を張る塔。根元の太い白い柱から、細い芯が天井まで伸びる */
function spire(k: Kit, b: Block, top: number) {
  k.hard.push(pole(WHITE, 7.4, 3, b.x, 0, b.z, 6.6, 12), pole(DEEP, 6, 1, b.x, 3, b.z, 6, 12), pole(WHITE, 5.6, 9, b.x, 4, b.z, 3, 12), pole(STEEL, 2.6, 1.4, b.x, 13, b.z, 2.6, 12), pole(WHITE, 2.4, 18, b.x, 14.4, b.z, 1.5, 12), pole(DEEP, 1.7, 1, b.x, 32.4, b.z, 1.7, 12), pole(WHITE, 1.3, top - 37, b.x, 33.4, b.z, 0.5, 10), pole(STEEL, 1.5, 2, b.x, top - 4, b.z, 0.3, 8));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    k.hard.push(at(cutout(i % 2 ? PALE : WHITE, [[2, 0], [8.6, 0], [7.6, 3], [3.4, 13], [2.2, 13]], 0.9), b.x, 0, b.z, a));
    const [s, c] = [Math.sin(a + 0.52), Math.cos(a + 0.52)];
    k.lit.push(bar('#9ff3e2', [b.x + s * 5.75, 4.2, b.z + c * 5.75], [b.x + s * 3.1, 12.8, b.z + c * 3.1], 0.13, 4), bar('#9ff3e2', [b.x + s * 2.45, 14.6, b.z + c * 2.45], [b.x + s * 1.55, 32, b.z + c * 1.55], 0.09, 4));
  }
}

/** 外周の壁と、幕を持ち上げる支え */
function rim(k: Kit, R: number) {
  const n = 44;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const w = ((R + 6) * Math.PI * 2) / n + 0.8;
    k.hard.push(
      armor(i % 2 ? WHITE : PALE, w, 9, 4, 0, 4.5, R + 6, 1, 0.8, 0.8).rotateY(a),
      armor(DEEP, w, 3, 3, 0, 10.4, R + 7, 1, 0.9, 0.6).rotateY(a),
      cutout(STEEL, [[-1.6, 0], [2.4, 0], [3.4, 13], [1.4, 13]], 1, 0, 0, 0).rotateY(-Math.PI / 2).translate(0, 0, R + 4.6).rotateY(a + Math.PI / n),
    );
    if (i % 2) k.lit.push(box('#9ff3e2', w * 0.6, 0.24, 0.3, 0, 9.1, R + 4.4).rotateY(a));
    else k.lit.push(box(WARM, 1.2, 0.6, 0.3, 0, 5.4, R + 3.9).rotateY(a));
  }
}

/** 外へ出る門の向きと、街の真ん中からの距離。移動ポイントごとに1つ */
interface Door { turn: number; far: number }
/** 外へ出る門。幕が波打つ。+Z 向きに組んでから回す */
function gate(to: Kit, { turn, far: z }: Door) {
  const k: Kit = { hard: [], lit: [] };
  for (const s of [-1, 1]) {
    k.hard.push(at(cutout(WHITE, [[0, 0], [6, 0], [5, 13], [1.4, 19], [-1.6, 19], [0.4, 12]].map(([x, y]) => [s * x, y]), 5), s * 9, 0, z), armor(DEEP, 7, 2.4, 7, s * 12, 1.2, z), box(STEEL, 1, 10, 5.4, s * 13, 6, z));
    k.lit.push(box('#9ff3e2', 0.3, 11, 0.3, s * 9.2, 6.4, z - 2.7), box(WARM, 1.6, 0.5, 0.3, s * 12, 3.2, z - 3.3));
  }
  k.hard.push(armor(PALE, 17, 2.4, 4.4, 0, 18.4, z), box(DEEP, 12, 1, 5, 0, 19.8, z));
  k.lit.push(box('#9ff3e2', 13, 0.35, 0.3, 0, 17.6, z - 2.3));
  to.hard.push(...k.hard.map((g) => g.rotateY(turn)));
  to.lit.push(...k.lit.map((g) => g.rotateY(turn)));
}

/** 六角の升目。x に縁からの近さ、yz に升の中心 */
const HEX = `
  vec3 hex(vec2 p){
    vec2 s = vec2(1.0, 1.7320508);
    vec4 c = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
    vec4 h = vec4(p - c.xy * s, p - (c.zw + 0.5) * s);
    vec4 k = dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, c.xy) : vec4(h.zw, c.zw + 0.5);
    vec2 q = abs(k.xy);
    return vec3(0.5 - max(dot(q, s * 0.5), q.x), k.zw * s);
  }
  float tileRand(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }`;
const veilMat = (body: string, extra: Record<string, THREE.IUniform> = {}) => new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  uniforms: { sceneDepth: particleDepth.map, useDepth: particleDepth.on, time: { value: 0 }, ...extra },
  vertexShader: 'varying vec3 at; void main(){ at = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `${PARTICLE_DEPTH_HEAD} varying vec3 at; uniform float time; uniform vec2 from; ${HEX} void main(){ ${PARTICLE_DEPTH_TEST} ${body}
    #include <colorspace_fragment>
  }`,
});

/** 床。白い石畳に、輪と放射の目地。真ん中は六角 */
function floorOf(R: number): THREE.Mesh {
  const m = toon({ vertexColors: false, color: '#a3aa9c' });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vGround; ${HEX}`).replace('#include <color_fragment>', `#include <color_fragment>
      vec2 g = vGround;
      float px = length(fwidth(g));
      float r = length(g);
      float fine = 1.0 - smoothstep(0.12, 0.5, px);
      vec3 tone = vec3(0.86, 0.88, 0.84);
      vec3 h = hex(g / 3.2);
      vec2 cell = floor(vec2(r / 5.0, atan(g.x, g.y) * 7.0));
      float street = 1.0 - step(12.0, abs(g.x));
      if (r < 20.0) {
        tone *= 0.9 + 0.16 * tileRand(h.yz);
        tone *= 1.0 - (1.0 - smoothstep(0.02, 0.06, h.x)) * 0.4 * fine;
      } else if (street > 0.5) {
        vec2 t = abs(fract(g / vec2(6.0, 4.0)) - 0.5);
        tone *= 0.94 + 0.1 * tileRand(floor(g / vec2(6.0, 4.0)));
        tone *= 1.0 - step(0.475, max(t.x, t.y)) * 0.32 * fine;
      } else {
        tone *= vec3(0.74, 0.8, 0.72) * (0.92 + 0.16 * tileRand(cell));
        tone *= 1.0 - step(0.95, fract(r / 5.0)) * 0.3;
      }
      // 広場の縁と、通りの縁
      tone *= 1.0 - step(abs(r - 20.0), 0.35) * 0.55;
      tone *= 1.0 - step(abs(abs(g.x) - 12.0), 0.25) * step(20.0, r) * 0.5;
      diffuseColor.rgb *= tone;`);
  };
  const f = new THREE.Mesh(new THREE.CircleGeometry(R, 64).rotateX(-Math.PI / 2).translate(0, 0.03, 0), m);
  f.receiveShadow = true;
  return f;
}

/** 門から施設の扉まで、床を走る色の線 */
function guides(k: Kit, gateZ: number) {
  SHOP_IDS.forEach((id) => {
    const d = doorOf(id);
    const s = Math.sign(d.x);
    // 同じ側へ曲がる2本は、奥へ行くほうを外側に置くと交わらない
    const far = d.z < 10;
    const x = s * (far ? 7.4 : 8.6);
    const c = shopDef(id).color;
    const z0 = gateZ - 8;
    k.lit.push(box(c, 0.4, 0.05, z0 - d.z, x, 0.07, (z0 + d.z) / 2), box(c, Math.abs(d.x - x) + 0.4, 0.05, 0.4, (d.x + x) / 2, 0.07, d.z));
    for (let z = z0 - 3; z > d.z; z -= 9) k.lit.push(cutout(c, [[-0.7, 0.5], [0, -0.5], [0.7, 0.5], [0.7, 0.05], [0, -0.95], [-0.7, 0.05]], 0.05).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(x, 0.09, z));
    for (const e of [-1, 1]) k.lit.push(box(c, 0.4, 0.05, 5, d.x - s * 1.2, 0.07, d.z + e * 2.7));
  });
}

/** 町の人。裾の長い服で、足元は見えない */
const FOLK: Look[] = [['#c8573a', '#5a3a34', 'bun', 'robe'], ['#3f7f86', '#2b3d3f', 'short', 'coat'], ['#d9a441', '#6a5a44', 'hood', 'robe'], ['#ece6d2', '#3f6f6c', 'short', 'robe'], ['#6b5a7a', '#d09a48', 'bun', 'coat'], ['#7f9a5a', '#4a4f3a', 'hood', 'robe']].map(([robe, trim, head, wear], i) => ({ robe, trim, head, wear, skin: ['#e2b48e', '#c98f68', '#d9a985'][i % 3], hair: ['#2b2422', '#5a4232', '#b9b4a8'][(i * 2) % 3] }) as Look);
/** 動かない1つの形にまとめる。同じ人を何人も、まとめて描くため */
function stillOf(p: Person): THREE.BufferGeometry {
  p.root.updateMatrixWorld(true);
  const list: THREE.BufferGeometry[] = [];
  p.root.traverse((o) => o instanceof THREE.Mesh && list.push(o.geometry.clone().applyMatrix4(o.matrixWorld)));
  return mergeGeometries(list);
}

interface Walker { y?: number; /** 立ち話をしている人の向き */ face?: number; r: number; a: number; v: number; x: number; z0: number; z1: number; ring: boolean }

export interface Colony {
  group: THREE.Group;
  update(time: number): void;
  /** 歩いている人を写すか */
  crowd?(on: boolean): void;
}

/** 町を1つ組む。walls は、カメラの手前をくり抜くための材質 */
export function buildColony(world: World, seed: number, cutaway: <T extends THREE.Material>(m: T) => T): Colony {
  const rng = makeRng(seed);
  const group = new THREE.Group();
  const k: Kit = { hard: [], lit: [] };
  const R = world.radius;
  const doors: Door[] = (world.portals ?? []).map((p) => ({ turn: Math.atan2(p.x, p.z), far: Math.hypot(p.x, p.z) + 5 }));
  // 施設へ導く線は、最初の門から引く
  const gateZ = doors[0].far;
  const { base, rise } = mapDef('town').roof!;
  const TOP = base + rise;
  const signs: THREE.Object3D[] = [];
  const mast = world.blocks.find((b) => b.kind === 'spire')!;
  for (const b of world.blocks) {
    if (b.kind === 'home') home(k, b, rng);
    else if (b.kind === 'farm') farm(k, b, rng);
    else if (b.kind === 'spire') spire(k, b, TOP);
    else if (SHOP_IDS.includes(b.kind as ShopId)) {
      const id = b.kind as ShopId;
      const own: Kit = { hard: [], lit: [] };
      const { color } = shopDef(id);
      HALL[id](own, b.hz * 2, b.hx * 2, b.h, color, rng);
      const turn = -Math.sign(b.x) * (Math.PI / 2);
      for (const g of [...own.hard, ...own.lit]) at(g, b.x, 0, b.z, turn);
      k.hard.push(...own.hard);
      k.lit.push(...own.lit);
      const sign = solid(SIGN[id](), new THREE.MeshBasicMaterial({ color, vertexColors: true }));
      sign.castShadow = sign.receiveShadow = false;
      sign.position.set(b.x - Math.sign(b.x) * b.hx * 0.5, b.h + 4.4, b.z);
      if (id === 'depot') sign.position.y += 5.4;
      signs.push(sign);
      group.add(sign);
    }
  }
  // 外周の壁は、いちばん上の段に立つ
  const top = world.terrace!.steps.at(-1)!.h;
  const edge: Kit = { hard: [], lit: [] };
  rim(edge, R);
  for (const key of ['hard', 'lit'] as const) k[key].push(...edge[key].map((g) => g.translate(0, top, 0)));
  buildTerraces(k, world, rng, R);
  for (const d of doors) gate(k, d);
  guides(k, gateZ);
  // 塔から町へ渡した管と、通りをまたぐ灯り
  const roof = (id: ShopId) => world.blocks.find((b) => b.kind === id)!;
  for (const id of ['depot', 'hangar'] as const) rope(k, [mast.x, 13.6, mast.z], [roof(id).x, roof(id).h, roof(id).z - 6], 3);
  for (const b of world.blocks) if (b.kind === 'farm') rope(k, [mast.x, 13.6, mast.z], [b.x, b.h, b.z], 2);
  rope(k, [roof('forge').x + 7, 13, 34], [roof('trade').x - 7, 11.5, 34], 2.6, WARM);
  rope(k, [roof('forge').x + 7, 13, 21], [roof('trade').x - 7, 11.5, 21], 2.6, WARM);
  rope(k, [roof('hangar').x + 9, 14, 2], [roof('forge').x + 6, 13, 20], 2, WARM);
  rope(k, [roof('depot').x - 8, 14, 2], [roof('trade').x - 6, 11, 20], 2, WARM);
  // 通りの植え込みと灯り。機体の通る所と、門番と荷運びの立つ所には置かない
  for (const s of [-1, 1]) for (const z of [42, 50]) {
    k.hard.push(armor(WHITE, 2.6, 1, 6.4, s * 16, 0.5, z), pole(DEEP, 0.16, 6.4, s * 16, 0, z + 4.4), box(DEEP, 1.6, 0.2, 0.3, s * 15.4, 6.4, z + 4.4));
    k.lit.push(box(WARM, 0.9, 0.22, 0.6, s * 14.9, 6.2, z + 4.4));
    for (let i = 0; i < 4; i++) k.hard.push(bush(rng, 0.9 + rng() * 0.5, s * 16 + (rng() - 0.5), 1.4, z - 2.3 + i * 1.5));
  }

  const walls = solid(k.hard, cutaway(toon()));
  walls.name = 'walls';
  const lit = solid(k.lit, cutaway(new THREE.MeshBasicMaterial({ vertexColors: true })));
  lit.castShadow = lit.receiveShadow = false;
  group.add(walls, lit, floorOf(R + 7));

  // 塔のまわりを回る輪。ここから幕が広がる
  const halos = [[16, 5.4, 0.3], [34, 3.8, 0.24], [46, 2.6, 0.2]].map(([y, r, t], i) => {
    const h = new THREE.Group();
    const body = solid([ring(WHITE, r, t, 0), ...[0, 1, 2].map((n) => armor(DEEP, 1.5, 0.9, 1, 0, 0, r).rotateY((n * Math.PI * 2) / 3))], toon());
    const glow = solid([0, 1, 2].map((n) => box('#c9fff4', 0.8, 0.3, 0.3, 0, 0, r + 0.55).rotateY((n * Math.PI * 2) / 3)), new THREE.MeshBasicMaterial({ vertexColors: true }));
    glow.castShadow = false;
    h.add(body, glow);
    h.position.set(mast.x, y, mast.z);
    h.userData.spin = (i % 2 ? -1 : 1) * (0.25 + i * 0.12);
    group.add(h);
    return h;
  });

  // 幕。外の景色を映す升と、映しきれずにちらつく升。塔から波が広がる
  const dome = veilMat(`
    float r = length(at.xz);
    vec2 p = at.xz / max(r, 0.001) * atan(r, at.y + 0.2) * 1.0;
    vec3 h = hex(p * 15.0);
    float id = tileRand(h.yz);
    float d = length(at.xz - from);
    float wave = pow(0.5 + 0.5 * sin(d * 0.085 - time * 0.9), 14.0);
    float line = 1.0 - smoothstep(0.02, 0.055, h.x);
    float slow = 0.5 + 0.5 * sin(time * (0.25 + id * 0.5) + id * 40.0);
    // 外の荒野の色を映している升
    vec3 sand = mix(vec3(0.42, 0.38, 0.27), vec3(0.27, 0.33, 0.31), id);
    float show = step(0.62, id) * (0.16 + 0.12 * slow);
    float torn = step(0.965, tileRand(h.yz + floor(time * 3.0 + id * 9.0) * 0.37));
    float low = smoothstep(0.0, 0.35, at.y);
    vec3 c = mix(sand, vec3(0.5, 0.95, 0.86), clamp(line * 0.85 + wave * 0.6 + torn, 0.0, 1.0));
    float a = show + line * (0.16 + wave * 0.5) + wave * 0.1 + torn * 0.22;
    gl_FragColor = vec4(c, min(0.8, a) * (0.55 + 0.45 * low));`, { from: { value: new THREE.Vector2(mast.x / (R + 7), mast.z / (R + 7)).multiplyScalar(R + 7) } });
  dome.vertexShader = `varying vec3 at; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); at = vec3(w.x, position.y * ${(R + 7).toFixed(1)}, w.z); gl_Position = projectionMatrix * viewMatrix * w; }`;
  dome.fragmentShader = dome.fragmentShader.replace('float low = smoothstep(0.0, 0.35, at.y);', `float low = smoothstep(0.0, 20.0, at.y);`);
  const veil = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 20, 0, Math.PI * 2, 0, Math.PI / 2), dome);
  veil.scale.set(R + 7, rise, R + 7);
  veil.position.y = base;
  // 門の幕
  const curtain = veilMat(`
    vec3 h = hex(at.xy * 0.55);
    float wave = 0.5 + 0.5 * sin(at.y * 0.7 - time * 2.2 + sin(at.x * 0.5 + time) * 1.6);
    float line = 1.0 - smoothstep(0.03, 0.09, h.x);
    float edge = smoothstep(9.0, 7.0, abs(at.x));
    gl_FragColor = vec4(mix(vec3(0.36, 0.42, 0.33), vec3(0.62, 1.0, 0.92), line * 0.6 + wave * 0.35), (0.22 + line * 0.35 + wave * 0.2) * edge);`, { from: { value: new THREE.Vector2() } });
  const sheet = new THREE.PlaneGeometry(18.4, 17.4).translate(0, 8.7, 0);
  const sheets = doors.map((d) => {
    const m = new THREE.Mesh(sheet, curtain);
    m.position.set(Math.sin(d.turn) * (d.far + 0.6), 0, Math.cos(d.turn) * (d.far + 0.6));
    m.rotation.y = d.turn;
    return m;
  });
  for (const m of [veil, ...sheets]) {
    m.layers.set(MAIN_ONLY);
    m.frustumCulled = false;
    m.renderOrder = 2;
    group.add(m);
  }

  // 人。機体の足元を避け、通りの端と外周の道を歩く
  const folk = FOLK.map((look) => stillOf(new Person(look)));
  const walkers: Walker[] = Array.from({ length: 54 }, (_, i) => ({ ring: i % 3 === 0, r: 46 + rng() * 3 - (i % 2) * 22, a: rng() * Math.PI * 2, v: (rng() < 0.5 ? -1 : 1) * (1 + rng() * 0.9), x: (i % 2 ? 1 : -1) * (13.4 + rng() * 5), z0: 16, z1: 52 }));
  for (let i = 0; i < 10; i++) {
    const s = world.terrace!.steps[i % 2];
    walkers.push({ ring: true, y: s.h, r: s.from + 1.5 + rng() * 6, a: rng() * Math.PI * 2, v: (rng() < 0.5 ? -1 : 1) * (1 + rng() * 0.9), x: 0, z0: 0, z1: 0 });
  }
  // 家の前で立ち話をする2人組。[向き、真ん中からの距離、段の高さ]
  for (const [a, r, y] of [[0.74, 85.6, 0], [-0.78, 85.6, 0], [1.78, 85.4, 0], [-1.72, 85.4, 0], [0.96, 97.6, 6], [-0.94, 97.4, 6], [1.82, 97.6, 6]]) for (const s of [-1, 1]) {
    walkers.push({ ring: true, y, r, a: a + (s * 0.75) / r, v: 0, x: 0, z0: 0, z1: 0, face: a - (s * Math.PI) / 2 });
  }
  const crowds = folk.map((g) => {
    const m = new THREE.InstancedMesh(g, toon(), Math.ceil(walkers.length / folk.length));
    m.castShadow = true;
    m.frustumCulled = false;
    group.add(asActor(m));
    return m;
  });
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const one = new THREE.Vector3(1, 1, 1);
  const pos = new THREE.Vector3();
  const open = (x: number, z: number) => !world.blocks.some((b) => Math.abs(x - b.x) < b.hx + 0.8 && Math.abs(z - b.z) < b.hz + 0.8);

  return {
    group,
    crowd: (on) => crowds.forEach((m) => { m.visible = on; }),
    update(time) {
      halos.forEach((h) => (h.rotation.y = time * h.userData.spin));
      signs.forEach((s, i) => {
        s.rotation.y = time * 0.7 + i;
        s.position.y += Math.sin(time * 1.6 + i) * 0.004;
      });
      dome.uniforms.time.value = curtain.uniforms.time.value = time;
      walkers.forEach((w, i) => {
        let yaw: number;
        if (w.ring) {
          const a = w.a + (time * w.v) / w.r;
          pos.set(Math.sin(a) * w.r, 0, Math.cos(a) * w.r);
          yaw = w.face ?? a + (w.v > 0 ? Math.PI / 2 : -Math.PI / 2);
        } else {
          const span = w.z1 - w.z0;
          const s = (((w.a * 30 + time * Math.abs(w.v)) % (span * 2)) + span * 2) % (span * 2);
          pos.set(w.x, 0, w.z0 + (s < span ? s : span * 2 - s));
          yaw = s < span ? 0 : Math.PI;
        }
        pos.y = Math.abs(Math.sin(time * 5 + i)) * (w.v ? 0.08 : 0);
        const held = !w.y || terraceAt(world, pos.x, pos.z) === w.y;
        pos.y += w.y ?? 0;
        q.setFromAxisAngle(up, yaw);
        crowds[i % folk.length].setMatrixAt(Math.floor(i / folk.length), m4.compose(pos, q, held && open(pos.x, pos.z) ? one : one.clone().setScalar(0.001)));
      });
      for (const m of crowds) m.instanceMatrix.needsUpdate = true;
    },
  };
}
