import * as THREE from 'three';
import leveler from '../../data/enemies/leveler.json';
import { damp } from '../../core/math';
import type { MechSpec } from '../../core/look';
import { ACTOR } from '../layers';
import type { Mech, PartId } from '../mechModel';
import { join, loft, rod, slab, type V } from '../sculpt';
import { armor } from '../shapes';
import { both, skeleton } from './skeleton';
import { Loose } from './titan';

const { special: RUN, scale: SCALE } = leveler;
/** 列の並び。core/foes/leveler の ROWS と同じ順 */
export const ROWS = ['armR', 'head', 'armL', 'legs'] as const satisfies readonly PartId[];
/** 梁の高さ、板の下の端と上の端 */
const BEAM = 3.3;
const LOW = -2.9;
const TOP = 3.0;
/** 1つの列に並ぶ板の、左右の位置、前後の長さ、上の端。中ほどの板が長く高い */
const FINS: [number, number, number][] = [[-1.1, 2.4, TOP], [0, 4.4, 5.4], [1.1, 2.4, TOP]];
/** 待つ間に列の高さを入れ替える幅と間隔 */
const SHIFT = 0.55;
const BEAT = 1.9;

interface Lane { strip: Loose; heads: Loose[]; on: boolean }
export interface Level {
  /** 熱を溜める、流す、撃つ前に光る。time は終わるまでの秒数 */
  fill(time: number): void;
  warn(at: { x: number; y: number; z: number }, yaw: number, time: number, rows: boolean[]): void;
  run(): void;
  glow(time: number): void;
  spit(row: number): void;
  ease(): void;
}
export const levelOf = (m: Mech) => m.root.userData.level as Level;

/** 放熱の板。上へ行くほど細く、下は床に向けて広がる。どちらの面も同じ */
const fin = (l: number, top: number): [number, number][] => [[-l * 0.22, top], [l * 0.22, top], [l * 0.34, top - 0.6], [l * 0.4, -1.4], [l * 0.5, -2.1], [l * 0.5, LOW], [-l * 0.5, LOW], [-l * 0.5, -2.1], [-l * 0.4, -1.4], [-l * 0.34, top - 0.6]];

/** 熱のかたまり。足元が明るく、上へ行くほど暗く冷える。高さは1で作り、溜まり具合で伸ばす */
function ember(w: number, d: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, 1, d, 1, 6, 1).translate(0, 0.5, 0);
  const y = g.getAttribute('position');
  const c = new Float32Array(y.count * 3);
  for (let i = 0; i < y.count; i++) {
    const k = (1 - y.getY(i)) ** 1.4;
    c.set([0.3 + 0.7 * k, 0.12 + 0.88 * k, 0.3 + 0.7 * k], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** 床を走る熱の先頭。長さの違う細い舌に分かれ、先は白く、後ろへ行くほど赤く冷めて消える */
function surge(w: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const WHITE = [1, 0.86, 0.6, 0.95];
  const AMBER = [1, 0.45, 0.14, 0.75];
  const RED = [0.7, 0.1, 0.06, 0.4];
  const GONE = [0.35, 0.03, 0.04, 0];
  const quad = (p: number[][], c: number[][]) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...p[i]); col.push(...c[i]); } };
  const n = 11;
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [-w / 2 + (i * w) / n, -w / 2 + ((i + 0.86) * w) / n];
    // 決まった形のばらつき。乱れて見えるが、どの列も同じ
    const k = (i * 7) % n / n;
    const lead = -k * 1.5;
    const cuts = [lead, lead - 0.8 - k, lead - 2.6 - k * 2, lead - 7 - ((i * 4) % n / n) * 6];
    const tones = [WHITE, AMBER, RED, GONE];
    for (let j = 0; j < 3; j++) quad([[x0, 0.05, cuts[j]], [x1, 0.05, cuts[j]], [x1, 0.05, cuts[j + 1]], [x0, 0.05, cuts[j + 1]]], [tones[j], tones[j], tones[j + 1], tones[j + 1]]);
    // 立ちのぼる熱。低く、上で消える
    const h = 0.7 + ((i * 5) % n / n) * 1.3;
    quad([[x0, 0, lead], [x1, 0, lead], [x1, h, lead - 0.5], [x0, h, lead - 0.5]], [AMBER, AMBER, GONE, GONE]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  return g;
}

/** 均し。同じ板の束が4つ、1本の梁に並んで浮いている。頭も脚も前後も無い */
export function body(spec: MechSpec): Mech {
  const k = skeleton(spec, { accent: '#c9dcf2', metal: '#7d869c' });
  const { parts } = k;
  const X = leveler.parts.armL.offset[0] * 2;

  // 梁。列と列のあいだに、同じ継ぎ手が並ぶ
  const along = (g: THREE.BufferGeometry, x: number) => g.rotateZ(-Math.PI / 2).translate(x, BEAM, 0);
  const beam = along(loft('frame', [{ y: -X * 1.5, w: 0.7, f: 0.45, e: 8 }, { y: X * 1.5, w: 0.7, f: 0.45, e: 8 }], 12), 0);
  const joint = (x: number) => along(loft('sub', [{ y: -0.62, w: 1.1, f: 0.6, e: 6, c: 'dark' }, { y: -0.5, w: 1.7, f: 0.95, e: 6 }, { y: -0.1, w: 1.7, f: 0.95, e: 6, c: 'dark' }, { y: 0.1, w: 1.7, f: 0.95, e: 6 }, { y: 0.5, w: 1.7, f: 0.95, e: 6, c: 'dark' }, { y: 0.62, w: 1.1, f: 0.6, e: 6 }], 16), x);
  k.put('core', parts.core, beam, ...[-X, 0, X].map(joint));

  const rows = ROWS.map((id, i) => {
    const o = id === 'legs' ? k.limb().thigh : parts[id];
    if (id === 'legs') parts.legs.add(o);
    const home = new THREE.Vector3((i - 1.5) * X, BEAM, 0);
    o.position.copy(home);
    // 板を束ねる横木。上下2段で、前と後ろに同じだけ出る
    k.put(id, o, ...[-1, 1].flatMap((s) => [-1.75, 1.95].map((y) => rod('frame', [-1.5, y, s * 0.8], [1.5, y, s * 0.8], 0.17))), loft('dark', [{ y: -1.5, w: 1.3, f: 0.75, e: 8 }, { y: 1.5, w: 1.3, f: 0.75, e: 8 }], 12).rotateZ(-Math.PI / 2));
    for (const [x, l, top] of FINS) {
      // 板は左右を向く。冷えた上の縁だけが白い
      const turn = (g: THREE.BufferGeometry) => both(g).rotateY(Math.PI / 2).translate(x, 0, 0);
      k.plate(id, o, turn(slab('main', fin(l, top), 0.13)), turn(slab('sub', [[-l * 0.23, top + 0.08], [l * 0.23, top + 0.08], [l * 0.355, top - 0.62], [-l * 0.355, top - 0.62]], 0.17)));
    }
    // 板のあいだに溜まる熱。下から満ちて、流すと引いていく
    const heat = new THREE.MeshBasicMaterial({ color: spec.colors.glow, vertexColors: true });
    const g = new THREE.Group();
    g.position.y = LOW;
    for (const x of [-0.55, 0.55]) g.add(new THREE.Mesh(ember(0.5, 1.9).translate(x, 0, 0), heat));
    o.add(g);
    return { id, o, g, heat, home, kick: 0 };
  });

  // 床の筋。機体に重ならないよう、地面と同じ層に描く。前後へ同じだけ伸び、熱の先頭が両側へ走る
  const flat = new THREE.MeshBasicMaterial({ color: '#ff5a3c', vertexColors: true, transparent: true, depthWrite: false, fog: false });
  const hot = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const w = RUN.half * 2;
  const L = RUN.length;
  const quad = (x: number, a: number, alpha: number) => {
    const g = new THREE.PlaneGeometry(a, L * 2).rotateX(-Math.PI / 2).translate(x, 0, 0);
    return g.setAttribute('color', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => [1, 1, 1, alpha]), 4));
  };
  const strip = join([quad(0, w * 0.82, 0.24), quad(-w * 0.44, w * 0.06, 0.95), quad(w * 0.44, w * 0.06, 0.95)]);
  const front = surge(w * 0.9);
  const lanes: Lane[] = ROWS.map(() => ({ strip: new Loose(strip, flat, 0), heads: [1, -1].map(() => new Loose(front, hot, ACTOR)), on: false }));

  const at = { x: 0, y: 0, z: 0, yaw: 0 };
  /** いまの溜まり具合、向かう先と、そこへ着くまでの秒数 */
  let full = 0.1;
  let goal = 0.1;
  let left = 1;
  let phase: 'fill' | 'warn' | 'run' | 'glow' = 'fill';
  let clock = 0;
  let far = 0;
  const to = (v: number, time: number) => [goal, left] = [v, Math.max(0.01, time)];
  const level: Level = {
    fill: (time) => { phase = 'fill'; to(0.95, time); },
    warn: (p, yaw, time, on) => {
      phase = 'warn';
      Object.assign(at, p, { yaw });
      on.forEach((v, i) => (lanes[i].on = v));
      to(0.06, time);
      clock = 0;
    },
    run: () => { phase = 'run'; far = 0; },
    glow: () => { phase = 'glow'; },
    spit: (i) => { rows[i].kick = 1; },
    ease: () => { phase = 'fill'; for (const l of lanes) l.on = false; to(0.06, 0.1); },
  };

  const cold = new THREE.Color('#a32a1c');
  const warm = new THREE.Color(spec.colors.glow);
  const white = new THREE.Color('#ffe2b0');
  const dead = new THREE.Color('#1c141c');
  const turn = new THREE.Matrix4();
  const shift = new THREE.Matrix4();
  const grow = new THREE.Matrix4();
  const m = k.done({ thigh: rows[3].o as THREE.Group, shin: new THREE.Group(), foot: new THREE.Group() }, { thigh: new THREE.Group(), shin: new THREE.Group(), foot: new THREE.Group() }, (mech, _, dt) => {
    mech.breath += dt;
    clock += dt;
    mech.root.rotation.x = mech.root.rotation.z = 0;
    full += (goal - full) * Math.min(1, dt / left);
    left = Math.max(dt, left - dt);
    mech.crouchVel += (-mech.crouch * 90 - mech.crouchVel * 12) * dt;
    mech.crouch = Math.max(-0.3, Math.min(0.9, mech.crouch + mech.crouchVel * dt));
    k.body.position.y = -mech.crouch * 0.4;
    const beat = Math.floor(mech.breath / BEAT);
    rows.forEach((r, i) => {
      // もげた列は冷めていくだけで、動きは残骸の側に任せる
      if (!attached(r.o, mech.root)) {
        r.heat.color.lerp(dead, damp(0.8, dt));
        return;
      }
      r.kick *= 1 - damp(7, dt);
      // 待つ間は列ごとに高さを替え、流すときはすべて床へ下ろしてそろえる
      const y = phase === 'fill' ? ((beat + i) % 2 ? SHIFT : -SHIFT) * 0.6 : phase === 'glow' ? SHIFT : -0.95;
      r.o.position.y += (r.home.y + y - r.kick * 0.5 - r.o.position.y) * damp(phase === 'warn' ? 10 : 6, dt);
      r.o.rotation.set(0, 0, 0);
      r.g.scale.y = (TOP - LOW - 0.5) * full;
      r.heat.color.copy(cold).lerp(warm, Math.min(1, full * 1.5));
      if (phase === 'glow') r.heat.color.lerp(white, 0.5 + 0.5 * Math.sin(clock * 30));
      r.heat.color.lerp(white, r.kick);
    });
    if (phase === 'run') far = Math.min(L, far + RUN.front * dt);
    lanes.forEach((l, i) => {
      // もいだ列の筋は、走っている途中でもその場で消える
      if (!attached(rows[i].o, mech.root)) l.on = false;
      l.strip.show(l.on && (phase === 'run' || clock < 0.5 || Math.sin(clock * 42) > -0.3));
      turn.makeRotationY(at.yaw).setPosition(at.x, at.y + 0.14, at.z);
      const x = rows[i].home.x * SCALE;
      // 筋は、機体の下から外へ伸びていく
      const reach = phase === 'warn' ? Math.min(1, clock / 0.45) : 1;
      l.strip.matrix.copy(turn).multiply(shift.makeTranslation(x, 0, 0)).multiply(grow.makeScale(1, 1, reach));
      l.heads.forEach((h, n) => {
        h.show(l.on && phase === 'run' && far < L);
        h.matrix.copy(turn).multiply(shift.makeTranslation(x, 0, far * (n ? -1 : 1))).multiply(grow.makeRotationY(n ? Math.PI : 0));
      });
    });
    return false;
  });
  for (const l of lanes) m.root.add(l.strip, ...l.heads);
  for (const list of Object.values(m.plates)) for (const p of list) p.userData.keep = true;
  m.root.userData.level = level;
  const end = (i: number): V => [rows[i].home.x, BEAM, 0];
  return Object.assign(m, { kneels: true, limbs: [], stumps: { armR: end(0), head: end(1), armL: end(2), legs: end(3) } });
}

function attached(o: THREE.Object3D, root: THREE.Object3D): boolean {
  let p: THREE.Object3D | null = o;
  while (p && p !== root) p = p.parent;
  return p === root;
}

/** 素材の絵。重なった薄い板と、束ねる横木 */
export const mat = ([a, b, c]: string[]): THREE.BufferGeometry[] => [
  ...[-0.66, 0, 0.66].map((x, i) => armor(i === 1 ? a : b, 0.2, 2.3 - Math.abs(x) * 0.6, 1.5, x, 0, 0, 1, 0.8)),
  armor(c, 1.9, 0.22, 0.24, 0, -0.5, 0.5),
  armor(c, 1.9, 0.22, 0.24, 0, 0.5, 0.45),
];
