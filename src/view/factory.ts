import * as THREE from 'three';
import { makeRng } from '../core/math';
import type { Block, World } from '../core/world';
import { PLACE_COLOR } from './lootView';
import { armor, box, paint, solid, toon } from './shapes';

/**
 * 無人で動き続ける機械の工場。屋内のダンジョンに使う。
 * 四角い広間は組み立ての工程、丸い部屋は鋳込み。床の帯と灯りの色で、進む先と危ない物を分ける
 */
const WALL = '#6d6a63';
const PANEL = '#827d72';
const DARK = '#2c2b2a';
const STEEL = '#5a5f60';
const RUST = '#7a4a30';
const YELLOW = '#d9a531';
const HOT = '#ff8a2c';
/** 主の部屋の口。移動ポイントの色とそろえる */
const LAIR = PLACE_COLOR.lair;
const PALE = '#ffe9c0';
const GREEN = '#8ff0c0';

type Geo = THREE.BufferGeometry;
/** bare は影を落とさない壁と床、hard は機械、lit は光る物 */
interface Kit { bare: Geo[]; hard: Geo[]; lit: Geo[] }
export interface Factory { group: THREE.Group; update(time: number): void }

const post = (c: string, r: number, h: number, x: number, y: number, z: number, r2 = r, n = 12) => paint(new THREE.CylinderGeometry(r2, r, h, n).translate(x, y + h / 2, z), c);
/** 横に寝かせた管。along が x なら左右、z なら前後 */
const pipe = (c: string, r: number, len: number, x: number, y: number, z: number, along: 'x' | 'z') => {
  const g = new THREE.CylinderGeometry(r, r, len, 8);
  if (along === 'x') g.rotateZ(Math.PI / 2);
  else g.rotateX(Math.PI / 2);
  return paint(g.translate(x, y, z), c);
};
/** 下だけを向いた天井。上から見下ろす映像の邪魔をしない */
const lid = (c: string, w: number, d: number, y: number) => paint(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2).translate(0, y, 0), c);

/** 壁。両面に羽目板と、下の汚れた帯、上を走る管 */
function wall(k: Kit, b: Block, top: number, rng: () => number) {
  const wide = b.hx > b.hz;
  const len = (wide ? b.hx : b.hz) * 2;
  const thick = (wide ? b.hz : b.hx) * 2;
  const put = (c: string, l: number, h: number, t: number, s: number, y: number, off: number, to = k.bare) => to.push(wide ? box(c, l, h, t, b.x + s, y, b.z + off) : box(c, t, h, l, b.x + off, y, b.z + s));
  put(WALL, len, top, thick, 0, top / 2, 0);
  for (const side of [-1, 1]) {
    // 部屋の外を向いた面は、誰も見ない
    if (Math.abs(wide ? b.z + side * b.hz : b.x + side * b.hx) > Math.abs(wide ? b.z : b.x) && b.hx + b.hz > 40) continue;
    const f = (side * thick) / 2;
    put(DARK, len, 1.5, 0.3, 0, 0.75, f);
    const n = Math.max(1, Math.round(len / 7));
    const w = len / n;
    for (let i = 0; i < n; i++) {
      const s = -len / 2 + (i + 0.5) * w;
      put(rng() < 0.2 ? RUST : PANEL, w - 0.6, 7, 0.24, s, 5.6, f);
      put(PANEL, w - 0.6, 5.4, 0.24, s, 12.6, f);
      put(STEEL, 0.7, top, 0.7, s - w / 2, top / 2, f);
      if (rng() < 0.3) put(DARK, 2.6, 3.2, 0.3, s, 5.4, f + side * 0.05);
      if (rng() < 0.45) put(rng() < 0.7 ? PALE : GREEN, 1.6, 0.35, 0.3, s, 9.4, f + side * 0.1, k.lit);
    }
    for (const [y, r, c] of [[16.4, 0.5, RUST], [17.7, 0.34, STEEL], [18.7, 0.24, YELLOW]] as const) k.bare.push(pipe(c, r, len, wide ? b.x : b.x + f + side * 0.7, y, wide ? b.z + f + side * 0.7 : b.z, wide ? 'x' : 'z'));
  }
  // 通り口に面した端は、黄色と黒の縞で縁取る
  if (len < 50) for (const e of [-1, 1]) for (let i = 0; i < 10; i++) put(i % 2 ? DARK : YELLOW, 0.24, 1.2, thick + 0.3, (e * len) / 2, 0.6 + i * 1.2, 0);
}

/** 槽。胴の窓から中の光が見える */
function tank(k: Kit, b: Block, top: number) {
  const r = b.hx;
  k.hard.push(post(DARK, r + 0.3, 1, b.x, 0, b.z), post(STEEL, r - 0.2, b.h - 2, b.x, 1, b.z, r - 0.2, 14), post(PANEL, r - 0.2, 1.6, b.x, b.h - 1.2, b.z, r * 0.4, 14));
  for (const y of [2, b.h * 0.45, b.h - 2.2]) k.hard.push(post(RUST, r, 0.5, b.x, y, b.z, r, 14));
  k.hard.push(post(STEEL, 0.8, top - b.h, b.x, b.h, b.z, 0.8, 8), box(YELLOW, 0.3, b.h - 1, 1.1, b.x - Math.sign(b.x) * r, b.h / 2, b.z + 1.8));
  k.lit.push(box(HOT, 0.4, 3.4, 0.7, b.x - Math.sign(b.x) * (r - 0.1), b.h * 0.7, b.z), box(HOT, 0.7, 3.4, 0.4, b.x, b.h * 0.7, b.z - Math.sign(b.z) * (r - 0.1)));
}

/** 棚。組み上がる前の、群れの殻が並ぶ */
function rack(k: Kit, b: Block, rng: () => number) {
  for (const x of [-1, 1]) for (const z of [-1, 0, 1]) k.hard.push(box(YELLOW, 0.4, b.h, 0.4, b.x + x * (b.hx - 0.2), b.h / 2, b.z + z * (b.hz - 0.2)));
  for (let y = 0.6; y < b.h; y += 3) {
    k.hard.push(box(STEEL, b.hx * 2, 0.3, b.hz * 2, b.x, y, b.z));
    for (let z = -b.hz + 1.6; z < b.hz - 1; z += 2.7) if (rng() < 0.82) {
      k.hard.push(armor(rng() < 0.3 ? RUST : PANEL, 3.4, 1.3, 1.9, b.x, y + 0.85, b.z + z, 0.7, 0.6), box(DARK, 3.6, 0.4, 1.2, b.x, y + 0.5, b.z + z));
      if (rng() < 0.25) k.lit.push(box('#ff5a3c', 0.2, 0.25, 0.4, b.x - Math.sign(b.x) * 1.75, y + 0.9, b.z + z));
    }
  }
}

/** 打ち抜き機。返すのは、上下する塊の置き場所 */
function press(k: Kit, b: Block): number[] {
  for (const s of [-1, 1]) {
    k.hard.push(armor(STEEL, 2, b.h, b.hz * 2, b.x + s * (b.hx - 1), b.h / 2, b.z, 0.9, 0.9), box(YELLOW, 0.2, 3, 1.4, b.x + s * b.hx, 3.4, b.z));
    k.hard.push(post(PANEL, 0.4, b.h - 6, b.x + s * 1.6, 4, b.z, 0.4, 8));
  }
  k.hard.push(armor(RUST, b.hx * 2 + 0.6, 3.4, b.hz * 2 + 0.6, b.x, b.h - 1.7, b.z, 0.92), armor(DARK, b.hx * 2 - 1, 2.2, b.hz * 2, b.x, 1.1, b.z, 0.96));
  k.lit.push(box(HOT, b.hx * 2 - 4.6, 0.3, 3, b.x, 2.3, b.z), ...[-1, 1].map((s) => box(GREEN, 0.5, 0.5, 0.2, b.x + s * 3, b.h - 1.8, b.z - b.hz - 0.35)));
  return [b.x, b.z];
}

/** 柱。鋳込みの間を支える */
function pillar(k: Kit, b: Block, top: number) {
  const r = b.hx;
  k.hard.push(post(DARK, r + 1, 1.4, b.x, 0, b.z, r + 0.5, 8), post(STEEL, r, top, b.x, 0, b.z, r * 0.9, 8), post(RUST, r + 0.25, 1, b.x, 9, b.z, r + 0.25, 8), post(DARK, r, 5, b.x, top - 5, b.z, r + 2.6, 8));
  for (let i = 0; i < 6; i++) k.hard.push(post(i % 2 ? DARK : YELLOW, r + 0.12, 0.8, b.x, 1.4 + i * 0.8, b.z, r + 0.12, 8));
  k.lit.push(post(HOT, r + 0.1, 0.4, b.x, 10.6, b.z, r + 0.1, 8));
}

/** 出入口の枠。奥へ進む口と、外へ出る口を色で分ける */
function door(k: Kit, x: number, z: number, dir: number, color: string) {
  const w = 13;
  const h = 12;
  k.bare.push(box(DARK, w, h, 0.3, x, h / 2, z), ...[-1, 1].map((s) => armor(STEEL, 1.8, h + 1.4, 2.2, x + s * (w / 2 + 0.6), (h + 1.4) / 2, z - dir * 0.6)), armor(STEEL, w + 3, 2, 2.2, x, h + 1, z - dir * 0.6));
  k.lit.push(box(color, w - 0.6, 0.4, 0.4, x, h - 0.3, z - dir * 0.7), ...[-1, 1].map((s) => box(color, 0.4, h, 0.4, x + s * (w / 2 - 0.3), h / 2, z - dir * 0.7)));
  for (let i = 0; i < 4; i++) k.bare.push(box(STEEL, w - 1.4, 0.3, 0.2, x, 1.8 + i * 2.6, z - dir * 0.25));
}

/** 床。敷いた鉄板を1枚ずつ色を変える */
function plates(k: Kit, size: number, inside: (x: number, z: number) => boolean, rng: () => number) {
  const g: THREE.BufferGeometry[] = [];
  for (let x = -66; x <= 72; x += size) for (let z = -66; z <= 72; z += size) {
    if (!inside(x, z)) continue;
    const c = new THREE.Color('#57544d').multiplyScalar(0.84 + Math.floor(rng() * 4) * 0.09);
    g.push(paint(new THREE.PlaneGeometry(size - 0.12, size - 0.12).rotateX(-Math.PI / 2).translate(x, 0.01, z), `#${c.getHexString()}`));
  }
  k.bare.push(...g, paint(new THREE.PlaneGeometry(150, 150).rotateX(-Math.PI / 2).translate(0, -0.02, 0), '#26231f'));
}
const strip = (c: string, w: number, d: number, x: number, z: number, y = 0.03) => paint(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z), c);

/** 運ばれていく部品の流れ。[z、流れる向き] */
const BELTS = [[2, 1], [-30, -1], [40, 1]];

export function buildFactory(world: World, seed: number, cutaway: <T extends THREE.Material>(m: T) => T): Factory {
  const rng = makeRng(seed);
  const k: Kit = { bare: [], hard: [], lit: [] };
  const top = world.ceiling!;
  const round = world.blocks.some((b) => b.kind === 'pillar');
  const rams: number[][] = [];
  for (const b of world.blocks) {
    if (b.kind === 'crate') continue;
    if (b.kind === 'wall') wall(k, b, top, rng);
    else if (b.kind === 'tank') tank(k, b, top);
    else if (b.kind === 'rack') rack(k, b, rng);
    else if (b.kind === 'press') rams.push(press(k, b));
    else pillar(k, b, top);
  }
  const R = world.radius;
  if (round) {
    // 丸い部屋。外周の壁、炉へ続く溝、天井の軌道
    plates(k, 6, (x, z) => Math.hypot(x, z) < R + 6, rng);
    const n = 35;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const w = ((R + 3) * Math.PI * 2) / n + 0.4;
      const turn = (g: Geo) => g.rotateY(a).translate(Math.sin(a) * (R + 3), 0, Math.cos(a) * (R + 3));
      const south = Math.abs(a - Math.PI) < 0.12;
      k.bare.push(turn(box(WALL, w, top, 2, 0, top / 2, 0)), turn(box(DARK, w, 2, 0.6, 0, 1, -1)), turn(box(STEEL, 1, top, 1.4, w / 2, top / 2, -1)));
      if (south) continue;
      k.bare.push(turn(box(i % 3 ? PANEL : RUST, w - 1.4, 8, 0.4, 0, 7, -1.1)), turn(box(PANEL, w - 1.4, 9, 0.4, 0, 18, -1.1)));
      if (i % 4 === 1) k.lit.push(turn(box(HOT, 1.2, 14, 0.4, 0, 12, -1.4)));
      else if (i % 2) k.lit.push(turn(box(PALE, 2, 0.4, 0.4, 0, 12.3, -1.4)));
      k.bare.push(turn(pipe(RUST, 0.7, w, 0, 25, -1.9, 'x')), turn(pipe(STEEL, 0.4, w, 0, 26.6, -1.7, 'x')));
    }
    // 左右の壁の、作りかけの群れが出てくる口
    for (const s of [-1, 1]) for (const z of [-15, 5, 25]) {
      const x = s * Math.sqrt((R + 1.6) ** 2 - z * z);
      k.bare.push(box(DARK, 1.6, 4.4, 5, x, 2.2, z), box(YELLOW, 1.8, 0.6, 5.8, x, 4.7, z));
      k.lit.push(box('#ff5a3c', 0.5, 0.3, 4.4, x - s * 1.1, 4.1, z));
    }
    const o = { x: 0, z: 9 };
    k.bare.push(paint(new THREE.RingGeometry(13, 14, 40).rotateX(-Math.PI / 2).translate(o.x, 0.04, o.z), YELLOW), paint(new THREE.CircleGeometry(9, 32).rotateX(-Math.PI / 2).translate(o.x, 0.03, o.z), DARK));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.39;
      const g = strip(HOT, 0.9, 20, 0, 25, 0.05).rotateY(a).translate(o.x, 0, o.z);
      const c = new THREE.Vector3(Math.sin(a) * 25 + o.x, 0, Math.cos(a) * 25 + o.z);
      if (c.length() < R - 6) k.lit.push(g);
    }
    k.bare.push(paint(new THREE.CircleGeometry(R + 4, 36).rotateX(Math.PI / 2).translate(0, top, 0), '#3b3733'));
    for (const r of [8, 33]) k.bare.push(paint(new THREE.TorusGeometry(r, 0.7, 5, 36).rotateX(Math.PI / 2).translate(o.x, top - 1, o.z * (r > 10 ? 0.4 : 1)), RUST));
    for (let i = 0; i < 4; i++) k.bare.push(box(STEEL, 1.6, 2, R * 2 - 4, 0, top - 1.4, 0).rotateY((i * Math.PI) / 4));
    door(k, 0, -R - 1.6, -1, GREEN);
  } else {
    plates(k, 5, (x, z) => Math.abs(x) < 41 && Math.abs(z) < 65, rng);
    k.bare.push(lid('#3a3936', 80, 128, top));
    for (let z = -56; z <= 56; z += 14) {
      k.bare.push(box(STEEL, 76, 1.8, 1.2, 0, top - 0.9, z));
      for (const x of [-22, 0, 22]) {
        k.bare.push(box(DARK, 6.4, 0.5, 1.6, x, top - 2.6, z + 5));
        k.lit.push(box(PALE, 6, 0.2, 1.1, x, top - 2.9, z + 5));
      }
    }
    k.bare.push(pipe(RUST, 0.8, 124, -12, top - 3, 0, 'z'), pipe(YELLOW, 0.4, 124, -10.4, top - 2.6, 0, 'z'), pipe(STEEL, 1.2, 124, 13, top - 3.4, 0, 'z'));
    // 床の帯は、出口から奥の扉まで続く
    const way = [[0, -54], [0, -34], [-13, -26], [-13, -12], [-13, 12], [17, 14], [17, 30], [0, 38], [0, 54]];
    way.slice(1).forEach(([x, z], i) => {
      const [a, b] = way[i];
      const len = Math.hypot(x - a, z - b);
      for (let t = 1.5; t < len - 0.5; t += 3) k.bare.push(strip(YELLOW, 0.5, 1.7, 0, 0, 0.04).rotateY(Math.atan2(x - a, z - b)).translate(a + ((x - a) * t) / len, 0, b + ((z - b) * t) / len));
    });
    for (const [z] of BELTS) k.bare.push(box(DARK, 76, 0.3, 3.2, 0, 0.15, z), ...[-1, 1].map((s) => box(YELLOW, 76, 0.4, 0.24, 0, 0.2, z + s * 1.7)));
    door(k, 0, -61.8, -1, GREEN);
    door(k, 0, 61.8, 1, LAIR);
  }

  const group = new THREE.Group();
  const mat = cutaway(toon());
  const walls = solid(k.bare, mat);
  walls.name = 'walls';
  walls.castShadow = false;
  const hard = solid(k.hard, mat);
  const lit = solid(k.lit, cutaway(new THREE.MeshBasicMaterial({ vertexColors: true })));
  lit.castShadow = lit.receiveShadow = false;
  group.add(walls, hard, lit);

  const ram = rams.map(([x, z]) => {
    const m = solid([armor(YELLOW, 5.2, 2.6, 6, 0, 1.3, 0, 0.9), box(DARK, 5, 0.6, 5.6, 0, 0, 0)], mat);
    m.position.set(x, 0, z);
    group.add(m);
    return m;
  });
  const n = round ? 0 : 42;
  const goods = new THREE.InstancedMesh(armor(PANEL, 2.2, 1.1, 1.7, 0, 0.55, 0, 0.7, 0.6), toon(), Math.max(1, n));
  goods.count = n;
  goods.castShadow = true;
  goods.frustumCulled = false;
  group.add(goods);
  const at = new THREE.Matrix4();
  return {
    group,
    update(time) {
      // 溜めて、一気に落ち、ゆっくり戻る
      ram.forEach((m, i) => {
        const t = (time * 0.45 + i / 3) % 1;
        m.position.y = 2.9 + 5.2 * (t < 0.08 ? 1 - t / 0.08 : t < 0.25 ? 0 : t < 0.8 ? (t - 0.25) / 0.55 : 1);
      });
      for (let i = 0; i < n; i++) {
        const [z, dir] = BELTS[i % 3];
        const x = ((((Math.floor(i / 3) / 14) * 76 + time * 2.4) % 76) - 38) * dir;
        goods.setMatrixAt(i, at.makeTranslation(x, 0.3, z));
      }
      if (n) goods.instanceMatrix.needsUpdate = true;
    },
  };
}

/** 荒野に口を開けた、工場の入口。扉は -X を向く */
export function hatch(b: Block): { hard: Geo[]; lit: Geo[] } {
  const f = b.x - b.hx;
  const hard = [
    armor(WALL, b.hx * 2 + 4, b.h, b.hz * 2, b.x + 2, b.h / 2, b.z, 0.86, 0.86), box(DARK, 0.5, 8.4, 13, f + 0.2, 4.2, b.z),
    ...[-1, 1].map((s) => armor(PANEL, 5, b.h + 1.4, 3, f, (b.h + 1.4) / 2, b.z + s * 8.2, 0.7, 0.9)), armor(PANEL, 5.4, 2.4, 19, f, 10, b.z, 0.7, 0.98),
    ...[-1, 1].map((s) => armor(RUST, 9, 3.4, 1.8, f - 5, 1.7, b.z + s * 9.4, 0.7, 0.8)),
    post(STEEL, 1.5, 17, b.x + 4, 0, b.z - 6, 1.2, 10), post(STEEL, 1.1, 13.5, b.x + 4, 0, b.z - 2, 0.9, 10), post(RUST, 1.7, 1, b.x + 4, 14, b.z - 6, 1.7, 10),
    ...Array.from({ length: 9 }, (_, i) => box(i % 2 ? DARK : YELLOW, 0.3, 0.9, 2.1, f - 2.1, 9.9, b.z - 8.4 + i * 2.1)),
  ];
  const lit = [box(HOT, 0.4, 0.4, 13, f - 0.2, 8.2, b.z), ...[-1, 1].map((s) => box(HOT, 0.4, 8, 0.4, f - 0.2, 4, b.z + s * 6.4))];
  return { hard, lit };
}
