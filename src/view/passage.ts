import * as THREE from 'three';
import type { Belt } from '../core/belts';
import { makeRng } from '../core/math';
import { PORTAL_RADIUS, wallBetween, type Block, type World } from '../core/world';
import type { Factory } from './factory';
import { armor, box, paint, solid, toon } from './shapes';
import { ground, husk, moving, time } from './yard';

/**
 * 通し場。鳴り町のいちばん高い棟の中で、組みかけが端から端まで通される所。
 * 街の棟と同じ、継ぎ目の無い外皮の内側。光る継ぎ目は帯の通る所にだけあり、帯の来ない行き止まりは暗い。
 * 組む流れ（帯が奥へ）は継ぎ目が若草色に光り、胴だけの体が運ばれる。解く流れ（帯が手前へ）は橙に光り、そろった体が来て、部品を外される
 */
type Geo = THREE.BufferGeometry;
/** roof は天井に付く物。上から見ると消えるので、ドローンの映像に重ならない */
interface Kit { bare: Geo[]; hard: Geo[]; lit: Geo[]; roof: Geo[]; /** 光る継ぎ目の色 */ seam: string }

const SKIN = ['#e2e2cd', '#dadbc3'];
const DIM = ['#56604f', '#50594a'];
const DARK = '#1f2a24';
const RIB = '#66756a';
const LIT = '#d8f06a';
const PART = '#e08a34';
const WARM = '#f2a63c';
const EMBER = '#9a4f1e';
/** 箱のそばの壁 */
const HALF = '#9a9c80';
/** 壁の板1枚の幅、光る継ぎ目の高さ、帯の光が届く距離 */
const PANEL = 8;
const SEAM = 14;
const GLOW = 48;
/** 吊られた体の高さと、流れる速さ、間隔 */
const HANG = 20;
const HIGH = 24.5;
const PACE = 4;
const GAP = 19;
/** この長さに満たない帯の上では、部品を外さない */
const LONG = 150;
/** 部屋の端。この外は見えない */
const WIDE = 103;
const DEEP = 151;

const solidKind = (b: Block) => b.kind === 'hull';
const inside = (list: Block[], x: number, z: number) => list.some((b) => Math.abs(x - b.x) < b.hx && Math.abs(z - b.z) < b.hz);
/** その床の上へ、帯の光が届くか */
function near(world: World, x: number, z: number): boolean {
  // 主の部屋へ続く口の光は、手前の曲がり角まで届く。光る道をたどれば、いつも主へ着く
  const mouths = [...(world.portals ?? []).map((p) => ({ x: p.x, z: p.z, far: GLOW / 2 })), ...world.blocks.filter((b) => b.kind === 'gate').map((b) => ({ x: b.x, z: b.z - 6, far: GLOW * 1.5 }))];
  return mouths.some((p) => Math.hypot(p.x - x, p.z - z) < p.far && !wallBetween(world, { x, y: 20, z }, { x: p.x, y: 20, z: p.z })) || (world.belts ?? []).some((b) => {
    const to = { x: b.x, y: 20, z: Math.max(b.z - b.hz, Math.min(b.z + b.hz, z)) };
    // 流れていく先へは遠くまで、来た側へは半分しか届かない。帯の手前の袋小路が明るくならないように。長い帯の部屋は別
    return Math.hypot(to.x - x, to.z - z) < GLOW * (b.hz * 2 < LONG && (z - to.z) * b.vz < 0 ? 0.5 : 1) && !wallBetween(world, { x, y: 20, z }, to);
  });
}

/** 暗い所に置かれた箱のそばか。そこだけ、ほのかに明るい */
const byCrate = (world: World, x: number, z: number) => world.blocks.some((b) => b.kind === 'crate' && Math.hypot(b.x - x, b.z - z) < 13);

/** 壁の1面。見える所だけに板を張る。along は左右に伸びる面か、out は面の向き */
function face(k: Kit, world: World, hulls: Block[], b: Block, along: boolean, out: number, top: number, rng: () => number) {
  const [c, half, at] = along ? [b.x, b.hx, b.z + out * b.hz] : [b.z, b.hz, b.x + out * b.hx];
  // ほかの壁の端で切ってから、板の幅に割る
  const cuts = [c - half, c + half, ...hulls.flatMap((h) => (along ? [h.x - h.hx, h.x + h.hx] : [h.z - h.hz, h.z + h.hz])).filter((v) => v > c - half && v < c + half)].sort((p, q) => p - q);
  for (let i = 1; i < cuts.length; i++) {
    const [a, len] = [cuts[i - 1], cuts[i] - cuts[i - 1]];
    const mid = a + len / 2;
    const spot = (s: number, d: number): [number, number] => (along ? [s, at + out * d] : [at + out * d, s]);
    if (len < 0.1 || inside(hulls, ...spot(mid, 0.5)) || Math.abs(spot(mid, 0.5)[0]) > WIDE || Math.abs(spot(mid, 0.5)[1]) > DEEP) continue;
    const n = Math.max(1, Math.round(len / PANEL));
    const w = len / n;
    for (let j = 0; j < n; j++) {
      const s = a + (j + 0.5) * w;
      const on = near(world, ...spot(s, 3));
      const put = (to: Geo[], color: string, wide: number, h: number, thick: number, y: number, d = 0, off = 0, make = box) => {
        const [x, z] = spot(s + off, d);
        to.push(along ? make(color, wide, h, thick, x, y, z) : make(color, thick, h, wide, x, y, z));
      };
      const tone = Math.floor(rng() * 2);
      const skin = on ? SKIN[tone] : byCrate(world, ...spot(s, 1)) ? HALF : DIM[tone];
      // 裾の溝、下の面、継ぎ目、少し張り出した上の面、天井へ丸まる縁
      put(k.bare, DARK, w, 1.4, 0.5, 0.7);
      put(k.bare, skin, w, SEAM - 2.2, 0.9, SEAM / 2 + 0.6);
      put(k.bare, DARK, w, 1.4, 0.4, SEAM + 0.1);
      put(k.bare, skin, w, top - SEAM - 6, 1.8, (top + SEAM) / 2 - 2.2);
      put(k.bare, on ? RIB : DARK, w, 5.4, 3.4, top - 2.5);
      // 光る継ぎ目と、その上を回る細い熱の溝。どちらも角を越えて切れ目なく続く。溝は炉の熱を逃がす所で、帯の来ない所では冷えている
      put(k.bare, DARK, w + 1.9, 1.5, 1.9, top - 9);
      if (on) put(k.lit, k.seam, w + 0.5, 0.34, 0.5, SEAM + 0.1), put(k.lit, EMBER, w + 2, 0.5, 2, top - 9);
    }
  }
}

/** 上を向いた面を省いた箱。上から見下ろすと消える */
function under(color: string, w: number, h: number, d: number, x: number, y: number, z: number): Geo {
  const g = box(color, w, h, d, x, y, z);
  const n = g.getAttribute('normal');
  const keep = Array.from({ length: n.count }, (_, i) => i).filter((i) => n.getY(i) < 0.5);
  for (const name of ['position', 'normal', 'color']) {
    const a = g.getAttribute(name) as THREE.BufferAttribute;
    g.setAttribute(name, new THREE.Float32BufferAttribute(keep.flatMap((i) => [a.getX(i), a.getY(i), a.getZ(i)]), 3));
  }
  return g;
}

/** 床の高さに開いた、大きな口。次の部屋へ続く。奥は暗く、縁だけが光る */
export function mouth(k: Pick<Kit, 'bare' | 'lit'>, x: number, z: number, dir: number, w: number, h: number, color: string, deep = 0) {
  if (!deep) {
    // 奥へ続く通路を、平らな面に描く。同じ形の枠が小さく、暗くなっていく
    k.bare.push(box(DARK, w, h, 0.6, x, h / 2, z));
    const at = (i: number) => 0.78 ** i;
    for (let i = 1; i < 6; i++) {
      const [u, y0] = [at(i), (1 - at(i)) * h * 0.32];
      const d = z - dir * (0.3 + i * 0.05);
      k.bare.push(box(['#1b2520', '#18211c', '#141c18', '#101713', '#0b100d'][i - 1], w * u, h * u, 0.06, x, y0 + (h * u) / 2, d));
      const edge = `#${new THREE.Color(color).multiplyScalar(0.5 * 0.72 ** i).getHexString()}`;
      k.lit.push(box(edge, w * u, 0.22 * u, 0.06, x, y0 + h * u, d - dir * 0.03), ...[-1, 1].map((q) => box(edge, 0.22 * u, h * u, 0.06, x + (q * w * u) / 2, y0 + (h * u) / 2, d - dir * 0.03)), box(edge, w * u, 0.14 * u, 0.06, x, y0, d - dir * 0.03));
    }
  } else {
    // 本当に奥へ掘る。床の帯と、同じ間隔の枠が奥まで続き、突き当たりは暗い
    k.bare.push(box('#0b100d', w, h, 0.4, x, h / 2, z + dir * deep), box('#141c18', w, 0.14, deep, x, 0.1, z + (dir * deep) / 2), box('#1b2520', w, 0.5, deep, x, h - 0.2, z + (dir * deep) / 2));
    for (let d = 4; d < deep; d += 5) {
      const dim = (v: number) => `#${new THREE.Color(color).multiplyScalar(v * (1 - d / (deep + 4))).getHexString()}`;
      k.bare.push(...[-1, 1].map((q) => box(RIB, 1, h, 1.2, x + q * (w / 2 - 0.4), h / 2, z + dir * d)), box(RIB, w, 1, 1.2, x, h - 0.8, z + dir * d));
      k.lit.push(box(dim(0.8), w - 2, 0.3, 0.3, x, h - 1.5, z + dir * (d - 0.5)), ...[-1, 1].map((q) => box(dim(0.8), 0.3, h - 2, 0.3, x + q * (w / 2 - 1.1), h / 2 - 1, z + dir * (d - 0.5))), box(dim(0.5), 4, 0.1, 0.9, x, 0.22, z + dir * d));
    }
  }
  k.bare.push(...[-1, 1].map((s) => armor(RIB, 2.6, h + 2, 3, x + s * (w / 2 + 1), (h + 2) / 2, z - dir)), armor(RIB, w + 7, 3, 3.4, x, h + 1.4, z - dir));
  k.lit.push(box(color, w, 0.5, 0.6, x, h - 0.2, z - dir * 1.9), ...[-1, 1].map((s) => box(color, 0.5, h, 0.6, x + s * (w / 2 - 0.2), h / 2, z - dir * 1.9)));
}

/** ばらされた胴を寝かせて積んだ山。身を隠せる */
function heap(k: Kit, b: Block) {
  k.hard.push(armor(DARK, b.hx * 2, 0.9, b.hz * 2, b.x, 0.45, b.z, 0.97));
  const cols = Math.max(1, Math.round((b.hx * 2) / 5.4));
  const w = (b.hx * 2) / cols;
  for (let row = 0; row < 2; row++) for (let i = 0; i < cols - row; i++) {
    const x = b.x - b.hx + w * (i + 0.5 + row / 2);
    const y = 1.9 + row * 2;
    k.hard.push(armor('#46544c', w - 0.5, 1.9, b.hz * 1.7, x, y, b.z), box('#7f8f76', w - 0.2, 0.4, 0.6, x, y + 0.5, b.z - b.hz * 0.5), box('#7f8f76', w - 0.2, 0.4, 0.6, x, y + 0.5, b.z + b.hz * 0.5),
      ...[-1, 1].map((q) => box(DARK, 1.5, 1.1, 0.4, x, y, b.z + q * b.hz * 0.86)));
  }
}

/** 曲がり角の目印。角ごとに違う、街の仕組みの大きな物 */
const MARKS: Record<string, (k: Kit, b: Block) => void> = {
  /** 敷く前の帯を巻いた束。立てて置く */
  spool(k, b) {
    const r = b.h / 2;
    const wound = '#3b4a40';
    const roll = (c: string, rad: number, len: number, x = 0) => k.hard.push(paint(new THREE.CylinderGeometry(rad, rad, len, 18).rotateZ(Math.PI / 2).translate(b.x + x, r, b.z), c));
    roll(wound, r - 0.5, b.hx * 2 - 2);
    for (const q of [-1, 1]) roll(RIB, r, 0.9, q * (b.hx - 0.5)), roll(DARK, r * 0.42, 0.5, q * (b.hx - 0.1));
    // 巻いた帯の矢羽根と、床へ垂れた端
    for (let i = 0; i < 18; i++) if (i % 3 === 0) for (const q of [-1, 1]) k.lit.push(box('#8f9f3c', 4.4, 0.3, 0.8).rotateY(q * 0.5).translate(b.x + q * 2, r * 2 - 0.5, b.z).applyMatrix4(new THREE.Matrix4().makeTranslation(0, r, b.z).multiply(new THREE.Matrix4().makeRotationX((i / 18) * Math.PI * 2)).multiply(new THREE.Matrix4().makeTranslation(0, -r, -b.z))));
    k.hard.push(box('#2b372f', b.hx * 2 - 3, 0.3, 7, b.x, 0.2, b.z - 7));
  },
  /** 街の棟の口から伸びる腕と同じ物。道へ乗り出し、橙の部品を高く掲げて止まっている */
  jib(k, b) {
    k.hard.push(armor(RIB, b.hx * 2, 4, b.hz * 2, b.x, 2, b.z, 0.8), armor('#8f9c84', 4.4, b.h - 4, 4.4, b.x, b.h / 2 + 2, b.z, 0.75), armor(DARK, 6.5, 5, 6.5, b.x, b.h, b.z));
    k.hard.push(armor('#8f9c84', 19, 3, 3.2, b.x + 9, b.h + 1, b.z), box(DARK, 3.2, 4.6, 3.8, b.x + 18, b.h, b.z), box(RIB, 1.1, 4, 1.1, b.x + 18, b.h - 4, b.z));
    for (const q of [-1, 1]) k.hard.push(box('#b9c6a4', 0.7, 4.5, 2.4, b.x + 18 + q * 3.4, b.h - 6.6, b.z), box('#b9c6a4', 3.6, 0.8, 2.4, b.x + 18 + q * 1.8, b.h - 4.8, b.z));
    k.hard.push(armor(PART, 5.8, 4.4, 5, b.x + 18, b.h - 7.6, b.z));
  },
  /** こぼれて積もった、橙の部品の山 */
  spill(k, b) {
    const rng = makeRng(23);
    for (let i = 0; i < 44; i++) {
      const u = i / 44;
      const a = i * 2.4;
      const d = (1 - u) ** 0.7;
      const g = armor(i % 5 ? PART : '#b9682a', 3.4, 1.9, 2.3).rotateZ((rng() - 0.5) * 0.9).rotateY(rng() * 6);
      k.hard.push(g.translate(b.x + Math.sin(a) * d * (b.hx - 1.4), 1 + u * (b.h - 2), b.z + Math.cos(a) * d * (b.hz - 1.4)));
    }
  },
  /** 帯の端で詰まり、縦に重なった体 */
  jam(k, b) {
    const lie: [number, number, number][] = [[0, 1.57, 0.1], [0.9, 1.35, 0.2], [2.2, 0.35, -0.3]];
    lie.forEach(([turn, tip, roll], i) => {
      for (const g of husk()) k.hard.push(g.rotateX(tip).rotateZ(roll).rotateY(turn).translate(b.x + (i % 2 ? 0.8 : -0.4), 2.6 + i * 4.4, b.z));
    });
  },
};

/** 検め台。門の走るレールと、その端の受け、体を載せる台の枠。台は帯と同じ高さで、踏んでも当たらない */
function bench(k: Kit, docks: Block[], b: Belt) {
  for (const d of docks) {
    const far = b.z - b.hz - 2;
    const [mid, len] = [(d.z + far) / 2, d.z - far];
    // レール。2本の溝の間に歯が並ぶ
    k.hard.push(box('#141b17', 5.4, 0.12, len, d.x, 0.06, mid), ...[-1, 1].map((q) => box(RIB, 0.7, 0.34, len, d.x + q * 2.1, 0.17, mid)));
    for (let z = far + 1.5; z < d.z - 4; z += 3) k.hard.push(box('#3a4a40', 2.6, 0.22, 1.2, d.x, 0.11, z));
    // 走ってきた門を受ける、ばねの入った枠
    k.hard.push(armor(RIB, d.hx * 2, d.h, d.hz * 2, d.x, d.h / 2, d.z, 0.86), ...[2.4, 5.4].flatMap((y) => [armor(DARK, 3.4, 1.8, 2.4, d.x, y, d.z - d.hz - 0.9), box('#8f9c84', 1.2, 0.9, 3, d.x, y, d.z - d.hz - 2)]));
    k.lit.push(box(k.seam, d.hx * 1.5, 0.3, 0.3, d.x, d.h - 1.1, d.z - d.hz - 0.05));
  }
  // 帯の両わきの縁と、寸法を測る刻み。縁から外は、流されない
  for (const q of [-1, 1]) {
    k.hard.push(box(RIB, 0.8, 0.3, b.hz * 2, b.x + q * (b.hx + 0.5), 0.15, b.z));
    for (let i = 0, z = b.z - b.hz + 2; z < b.z + b.hz; z += 4, i++) k.lit.push(box(i % 5 ? '#5f6f34' : LIT, i % 5 ? 0.9 : 2, 0.08, 0.35, b.x + q * (b.hx + (i % 5 ? 1.5 : 2)), 0.05, z));
  }
  // 端の当て板が入っている溝
  for (const q of [-1, 1]) k.hard.push(box('#0e1411', b.hx * 2 + 1, 0.1, 2.2, b.x, 0.14, b.z + q * (b.hz - 1)));
}

/** 体に付く3つの部品。組みかけ（view/foes/halfling.ts）の槌、びょう打ち、測り目を、吊られた体の大きさにそろえる */
const PIECES: { at: [number, number, number]; geos: () => Geo[] }[] = [
  { at: [0, 4.3, 0], geos: () => [armor(PART, 3.6, 1.5, 1.8, 0, 0, 0), box(DARK, 2.8, 0.6, 0.3, 0, 0, 0.9)] },
  { at: [-3.9, 0.4, 0], geos: () => [box('#7f8f76', 1, 3.6, 1, 0, 1, 0), armor(PART, 2.5, 2.7, 3.2, 0, -1.8, 0), box(DARK, 2.1, 0.5, 2.8, 0, -3.3, 0)] },
  { at: [3.9, 1, 0], geos: () => [armor(PART, 2, 2, 3.8, 0, 0, 0.6), box(DARK, 1.6, 0.8, 1.4, 0, 0, 2.9), box(DARK, 1, 1.7, 1.7, 0.2, -1.4, -0.4)] },
];

interface Row { b: Belt; x: number; slot: number; /** 部品を外す所。帯の始まりからの距離 */ take: number[] }

export function buildPassage(world: World, seed: number, cutaway: <T extends THREE.Material>(m: T) => T): Factory {
  const rng = makeRng(seed);
  const undo = (world.belts ?? []).some((b) => b.vz < 0);
  const k: Kit = { bare: [], hard: [], lit: [], roof: [], seam: undo ? WARM : LIT };
  const top = world.ceiling!;
  const hulls = world.blocks.filter(solidKind);
  for (const b of hulls) for (const along of [true, false]) for (const out of [-1, 1]) face(k, world, hulls, b, along, out, top, rng);
  // 部屋の前後の端は、壁の並びの外
  const [lo, hi] = [-1, 1].map((q) => q * 150);
  for (const q of [-1, 1]) {
    const end = { kind: 'hull', x: 0, z: q * 154, hx: 104, hz: 4, h: 40 };
    face(k, world, hulls, end, true, -q, top, rng);
  }
  for (const b of world.blocks) {
    if (b.kind === 'heap') heap(k, b);
    else if (MARKS[b.kind!]) MARKS[b.kind!](k, b);
    // 主の部屋へ続く口
    else if (b.kind === 'gate') mouth(k, b.x, b.z - b.hz - 1.8, 1, b.hx * 2 - 6, 24, k.seam);
  }
  for (const p of world.portals ?? []) {
    const dir = Math.sign(p.z);
    // 大きな口が、もう描いてある所には重ねない
    if (world.blocks.some((b) => b.kind === 'gate' && Math.hypot(b.x - p.x, b.z - p.z) < 20)) continue;
    const from = { x: p.x, y: 5, z: p.z };
    const wall = wallBetween(world, from, { ...from, z: p.z + dir * 60 });
    mouth(k, p.x, (wall ? p.z + dir * 60 * wall.t : dir > 0 ? hi : lo) - dir * 0.8, dir, PORTAL_RADIUS * 2 + 6, 13, k.seam);
  }

  // 壁の厚みの上の面。部屋の中からは見えず、ドローンの映像で道の形を見せる
  for (const b of hulls) k.roof.push(paint(new THREE.PlaneGeometry(b.hx * 2, b.hz * 2).rotateX(-Math.PI / 2).translate(b.x, top + 0.2, b.z), DARK));
  // 天井。下だけを向いた面と、同じ間隔の梁
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(216, 320).rotateX(Math.PI / 2).translate(0, top, 0), toon({ vertexColors: false, color: '#2f3a32' }));
  for (let z = -144; z <= 144; z += 16) k.roof.push(under(DARK, 206, 1.8, 2, 0, top - 0.9, z), under(RIB, 206, 0.5, 3, 0, top - 1.9, z));

  const rows: Row[] = [];
  const claws: { x: number; z: number; row: Row; at: number }[] = [];
  const list = world.belts ?? [];
  // 主の部屋では、門が天井近くまで使うので、体を吊って運ばない
  const docks = world.blocks.filter((b) => b.kind === 'dock');
  if (docks.length) bench(k, docks, list[0]);
  list.forEach((b, slot) => {
    // 帯の両端。板が床へもぐる口
    for (const q of [-1, 1]) {
      k.hard.push(armor(RIB, b.hx * 2 + 1.6, 0.5, 1.8, b.x, 0.15, b.z + q * b.hz, 0.96, 0.6));
      k.lit.push(box(LIT, b.hx * 2, 0.16, 0.3, b.x, 0.44, b.z + q * b.hz));
    }
    // 通りが広ければ、奥へ運ぶ体は2列
    const side = [-1, 1].map((q) => (wallBetween(world, { x: b.x, y: 20, z: b.z }, { x: b.x + q * 60, y: 20, z: b.z })?.t ?? 1) * 60);
    const wide = Math.min(...side) > 20 && b.vz > 0;
    const long = b.hz * 2 > LONG;
    for (const x of docks.length ? [] : wide ? [-13, 13] : [0]) {
      const row: Row = { b, x: b.x + x, slot, take: b.vz > 0 ? [] : long ? [0.3, 0.44, 0.58].map((f) => (f + (slot % 2) * 0.07) * b.hz * 2) : [1e9, 1e9, 1e9] };
      rows.push(row);
      const z = (d: number) => b.z + Math.sign(b.vz) * (d - b.hz);
      k.roof.push(under(DARK, 1.2, 1.4, b.hz * 2, row.x, top - 4, b.z), under(RIB, 2.2, 0.4, b.hz * 2, row.x, top - 4.9, b.z));
      // 体が下りてくる穴と、上がっていく穴
      for (const q of [-1, 1]) k.roof.push(under('#0d1410', 9, 0.3, 11, row.x, top - 0.1, b.z + q * (b.hz - 4)), ...[-1, 1].map((w) => under(RIB, 0.8, 1, 11, row.x + w * 4.8, top - 0.4, b.z + q * (b.hz - 4))));
      if (b.vz < 0 && long) for (const d of row.take) {
        claws.push({ x: row.x, z: z(d), row, at: d });
        k.roof.push(under(RIB, 15, 2.6, 4, row.x, top - 2.6, z(d)), under(DARK, 15.4, 0.8, 2, row.x, top - 4.2, z(d)));
        k.lit.push(box(WARM, 11, 0.4, 0.3, row.x, top - 2.6, z(d) - 2.1), box(WARM, 11, 0.4, 0.3, row.x, top - 2.6, z(d) + 2.1));
      }
    }
  });

  const group = new THREE.Group();
  const walls = solid(k.bare, cutaway(toon()));
  walls.name = 'walls';
  walls.castShadow = walls.frustumCulled = false;
  // 壁の厚みの中。壁をくり抜いた所から部屋の外が見えないよう、内側を暗い1色でふさぐ。自機の前だけは、壁と同じに抜く
  const ends = [-1, 1].flatMap((q) => [{ x: 0, z: q * 172, hx: 150, hz: 20 }, { x: q * 128, z: 0, hx: 25, hz: 192 }]);
  const core = solid([...hulls, ...ends].map((b) => box('#ffffff', b.hx * 2 - 1.2, top - 2.6, b.hz * 2 - 1.2, b.x, (top - 2.2) / 2, b.z)), cutaway(new THREE.MeshBasicMaterial({ color: '#0e1411', side: THREE.BackSide, fog: false })));
  core.castShadow = core.receiveShadow = core.frustumCulled = false;
  group.add(core);
  const lit = solid(k.lit, cutaway(new THREE.MeshBasicMaterial({ vertexColors: true })));
  lit.castShadow = lit.receiveShadow = lit.frustumCulled = false;
  const beams = solid(k.roof, cutaway(toon()));
  beams.castShadow = beams.frustumCulled = false;
  group.add(ground(), walls, lit, roof, beams);
  if (list.length) group.add(moving(list));
  if (k.hard.length) {
    const hard = solid(k.hard, cutaway(toon()));
    hard.frustumCulled = false;
    group.add(hard);
  }

  const put = new THREE.Object3D();
  const many = (geos: Geo[], n: number) => {
    const one = solid(geos, toon());
    const m = new THREE.InstancedMesh(one.geometry, one.material, Math.max(1, n));
    m.count = n;
    m.castShadow = true;
    m.frustumCulled = false;
    group.add(m);
    return m;
  };
  const bodies = rows.flatMap((row) => {
    const n = Math.floor((row.b.hz * 2) / GAP);
    return Array.from({ length: n }, (_, i) => ({ row, at: (i * row.b.hz * 2) / n, sway: rng() * 6 }));
  });
  const whole = bodies.filter((h) => h.row.b.vz < 0);
  // 広い部屋の吊られた体は、床の敵と紛れないよう、高く、暗くする
  const hang = undo ? HIGH : HANG;
  const torso = many([...husk(), box(DARK, 0.4, 9, 0.4, 0, 7, 0)], bodies.length);
  const pieces = PIECES.map((p) => many(p.geos(), whole.length));
  if (undo) for (const [m, c] of [[torso, '#717a71'], ...pieces.map((p) => [p, '#b3aca3'] as const)] as const) (m.material as THREE.MeshToonMaterial).color.set(c);
  const arms = many([box('#8f9c84', 0.9, 9, 1.2, 0, 4.5, 0), box(DARK, 1.8, 1.6, 2.2, 0, 0, 0), box(PART, 0.5, 2, 2.4, -0.8, -0.9, 0)], claws.length * 2);
  const glint = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: '#fff0b8' }), Math.max(1, claws.length * 4));
  glint.count = claws.length * 4;
  glint.frustumCulled = false;
  group.add(glint);
  // 行き止まりの箱のまわりの床だけ、ほのかに明るい。壊すと消える
  const crates = world.blocks.filter((b) => b.kind === 'crate');
  const pools = crates.map((b) => {
    const g = new THREE.CircleGeometry(8, 24).rotateX(-Math.PI / 2);
    const p = g.getAttribute('position');
    const c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) < 1) c.set([0.42, 0.3, 0.12], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    o.position.set(b.x, 0.06, b.z);
    group.add(o);
    return o;
  });
  const set = (m: THREE.InstancedMesh, n: number, scale = 1) => {
    put.scale.setScalar(scale);
    put.updateMatrix();
    m.setMatrixAt(n, put.matrix);
  };

  const update = (t: number) => {
    time.value = t;
    pools.forEach((o, i) => void (o.visible = world.blocks.includes(crates[i])));
    bodies.forEach((h) => {
      const { b, x } = h.row;
      const len = b.hz * 2;
      const u = (h.at + t * PACE) % len;
      const dir = Math.sign(b.vz);
      const z = b.z + dir * (u - b.hz);
      // 両端では、天井の穴から下り、天井の穴へ上がる
      const edge = Math.max(0, 1 - Math.min(u, len - u) / 14);
      const y = hang + edge * edge * 30;
      const swing = Math.sin(t * 1.3 + h.sway) * 0.05;
      put.position.set(x, y, z);
      put.rotation.set(0, dir > 0 ? 0 : Math.PI, swing);
      set(torso, bodies.indexOf(h));
      if (dir > 0) return;
      const n = whole.indexOf(h);
      PIECES.forEach((p, i) => {
        const past = (u - h.row.take[i]) / PACE;
        // 外された部品は、帯へ落ちて、体より先に流れていく
        const v = h.row.take[i] + Math.abs(b.vz) * past;
        if (past <= 0) {
          put.position.set(x - p.at[0], y + p.at[1], z);
          put.rotation.set(0, Math.PI, swing);
        } else {
          put.position.set(x - p.at[0] * Math.max(0.5, 1 - past), Math.max(1.5, y + p.at[1] - 22 * past * past), b.z + dir * (v - b.hz));
          put.rotation.set(Math.min(1, past) * 1.5, i * 1.3 + h.sway, 0);
        }
        set(pieces[i], n, past > 0 && v > len - 1 ? 0 : 1);
      });
    });
    claws.forEach((c, n) => {
      // いちばん近い体までの距離。来る前に開き、来た所で挟み、外して上がる
      const len = c.row.b.hz * 2;
      const gap = Math.min(...bodies.filter((h) => h.row === c.row).map((h) => Math.abs(((h.at + t * PACE) % len) - c.at)));
      const shut = Math.max(0, 1 - gap / 4.5);
      for (const q of [-1, 1]) {
        put.position.set(c.x + q * (7.6 - shut * 2.6), hang + 1.6 + (1 - shut) * 3.4, c.z);
        put.rotation.set(0, q < 0 ? Math.PI : 0, 0);
        set(arms, n * 2 + (q > 0 ? 1 : 0));
      }
      for (let i = 0; i < 4; i++) {
        const f = gap < 1.6 ? (t * 3 + i / 4) % 1 : 1;
        const w = i * 2.4 + Math.floor(t * 3) * 1.7;
        put.position.set(c.x + Math.cos(w) * (3 + f * 3), hang + 2 + f * 2 - f * f * 7, c.z + Math.sin(w) * (1 + f * 3));
        put.rotation.set(0, 0, 0);
        set(glint, n * 4 + i, 0.55 * (1 - f));
      }
    });
    for (const m of [torso, ...pieces, arms, glint]) m.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { group, update };
}
