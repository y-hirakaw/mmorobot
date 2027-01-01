import * as THREE from 'three';
import bailer from '../../data/enemies/bailer.json';
import type { MechSpec } from '../../core/look';
import type { Rig, Shape } from '../frame';
import { held } from '../held';
import type { Mech, PartId } from '../mechModel';
import { cable, disc, join, loft, move, nozzle, pair, rod, shell, slab, type Tone } from '../sculpt';
import { armor } from '../shapes';
import { MAIN_ONLY, MARKS, overlay } from '../layers';
import { skeleton } from './skeleton';
import { Loose } from './titan';

const { special: P, parts: PART } = bailer;
/** 下から順の枠。core/foes/bailer の攻撃と同じ順 */
const FRAMES = ['legs', 'armL', 'armR'] as const satisfies readonly PartId[];
const WELLS = 6;
const TIDES = 2;
/** 枠の半分の幅（下、中、上）と、軸の高さ */
const WIDE = [3.1, 2.4, 1.9];
const TALL = 8.1;

export interface Bail {
  /** core の mem をそのまま見る。筋の場所と、輪の半径を読む */
  mem: Record<string, number>;
  loose: number;
  /** 下の枠が沈んで、水を昇らせる用意をする */
  ready(): void;
  /** i 番めの枠を、一度落として引き上げる */
  haul(i: number): void;
}
export const bailOf = (m: Mech) => m.root.userData.bail as Bail;

/** 枠1つ。4本の梁を角の金具で留める。W は半分の幅。どの向きから見ても同じ */
const turned = (...geos: THREE.BufferGeometry[]) => [0, 1, 2, 3].map((i) => join(geos.map((g) => g.clone())).rotateY((i * Math.PI) / 2));
const beams = (W: number, t = 1) => turned(
  loft('main', [{ y: -W + 0.2, w: 0.62 * t, f: 0.36 * t, e: 7 }, { y: -W * 0.5, w: 0.8 * t, f: 0.44 * t, e: 7 }, { y: W * 0.5, w: 0.8 * t, f: 0.44 * t, e: 7 }, { y: W - 0.2, w: 0.62 * t, f: 0.36 * t, e: 7 }], 12).rotateZ(Math.PI / 2).translate(0, 0, W),
  move(slab('sub', [[-W * 0.55, 0.16], [W * 0.55, 0.16], [W * 0.44, -0.16], [-W * 0.44, -0.16]], 0.12), 0, 0, W + 0.34 * t),
);
const corners = (W: number, t = 1) => turned(loft('frame', [{ y: -0.66 * t, w: 0.8 * t, f: 0.4 * t, e: 5, c: 'dark' }, { y: -0.5 * t, w: 1.1 * t, f: 0.55 * t, e: 5 }, { y: 0.5 * t, w: 1.1 * t, f: 0.55 * t, e: 5 }, { y: 0.66 * t, w: 0.8 * t, f: 0.4 * t, e: 5, c: 'dark' }], 16).rotateY(Math.PI / 4).translate(W, 0, W));
/** 枠ごとの役目。下は床を吸う口、中は水を払う長い羽、上は狙って吐く筒 */
const DUTY = [
  () => turned(loft('sub', [{ y: -1.15, w: 3.5, f: 0.85, b: 0.5, e: 6, c: 'dark' }, { y: -1.05, w: 3.9, f: 1.0, b: 0.6, e: 6 }, { y: -0.3, w: 2.6, f: 0.55, b: 0.4, e: 6 }, { y: 0.3, w: 2.1, f: 0.42, b: 0.3, e: 6, c: 'main' }], 20).translate(0, 0, 3.35)),
  () => turned(
    move(slab('sub', [[-1.5, 0], [1.5, 0], [0.9, 2.5], [-0.3, 2.9], [-1.1, 2.3]], 0.16, [0.2, 0.1]), 0, 0.1, 2.5, Math.PI / 2 - 0.16),
    move(slab('dark', [[-1.3, 0], [1.3, 0], [0.7, 2.2], [-0.9, 2.1]], 0.1).rotateY(Math.PI), 0, -0.06, 2.5, Math.PI / 2 - 0.16),
    rod('metal', [-0.2, -0.1, 2.4], [-0.2, -0.5, 4.9], 0.1),
  ),
  () => turned(loft('main', [{ y: -0.9, w: 0.66, f: 0.33, e: 4, c: 'dark' }, { y: -0.7, w: 0.86, f: 0.43, e: 4 }, { y: 0.9, w: 0.74, f: 0.37, e: 4 }, { y: 1.3, w: 1.0, f: 0.5, e: 4, c: 'sub' }, { y: 1.62, w: 1.04, f: 0.52, e: 4, c: 'sub' }, { y: 1.5, w: 0.74, f: 0.37, e: 4, c: 'dark' }], 16).rotateX(0.3).translate(0, 0.35, 2.35)),
];

/** 昇る水。縦の筋が幾本もねじれながら昇り、上の縁はちぎれる */
function pipe(): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(1, 1, 1, 48, 10, true).translate(0, 0.5, 0);
  const p = g.getAttribute('position');
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const a = Math.atan2(p.getX(i), p.getZ(i));
    const vein = Math.sin(a * 7 + y * 5) + 0.7 * Math.sin(a * 11 - y * 3);
    const k = 0.62 + y * 0.12 + (vein > 0.9 ? 0.75 : vein > 0 ? 0.16 : 0) + (y < 0.12 ? 0.4 : 0);
    c.set([k * 0.72, k, k * 0.97], i * 3);
    const r = 1 + 0.18 * (1 - y) ** 4 + 0.35 * Math.max(0, y - 0.82) * 5;
    p.setXYZ(i, p.getX(i) * r, y > 0.99 ? y + 0.05 * vein : y, p.getZ(i) * r);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
/** 床を払う輪。前へ倒れ込む波頭と、後ろのなだらかな背。半径1、高さ1 */
function surge(): THREE.BufferGeometry {
  const n = 72;
  const rows = [[1.0, 0], [1.012, 0.55], [1.0, 1], [0.975, 0.82], [0.93, 0.3], [0.88, 0]];
  const tones = [0.5, 0.8, 2.2, 1.1, 0.5, 0.3];
  const pos: number[] = [];
  const col: number[] = [];
  const at = (k: number, i: number) => {
    const a = (i / n) * Math.PI * 2;
    const h = rows[k][1] * (1 + 0.13 * Math.sin(i * 2.1) + 0.09 * Math.sin(i * 5.3));
    return [Math.sin(a) * rows[k][0], h, Math.cos(a) * rows[k][0]];
  };
  for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < n; i++) for (const [q, j] of [[k, i], [k + 1, i], [k + 1, i + 1], [k, i], [k + 1, i + 1], [k, i + 1]]) {
    pos.push(...at(q, j));
    col.push(tones[q] * 0.72, tones[q], tones[q] * 0.97);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** 釣瓶。床から天辺まで通った4本の軌条を、同じ形の四角い枠が3つ、順に上り下りする。真ん中を水が昇り続ける */
export function body(spec: MechSpec): Mech {
  const k = skeleton(spec, { accent: '#d7e2dc', metal: '#8fa09f' });
  const { parts } = k;
  const R = 1.55;
  const ends = [[R, R], [R, -R], [-R, -R], [-R, R]];
  k.put('core', parts.core,
    ...ends.map(([x, z]) => rod('metal', [x, 0, z], [x, TALL, z], 0.19)),
    ...[0.35, 2.8, 5.0, 7.2].flatMap((y) => [0, 1, 2, 3].map((i) => loft('frame', [{ y: -R, w: 0.22, f: 0.11, e: 6 }, { y: R, w: 0.22, f: 0.11, e: 6 }], 8).rotateZ(Math.PI / 2).translate(0, y, R).rotateY((i * Math.PI) / 2))),
    // 床に据わる座。水を吸う口が四方に開く
    loft('frame', [{ y: -0.05, w: 6.6, f: 3.3, e: 7, c: 'dark' }, { y: 0.25, w: 6.6, f: 3.3, e: 7 }, { y: 0.5, w: 5.6, f: 2.8, e: 7, c: 'sub' }, { y: 0.62, w: 5.2, f: 2.6, e: 7, c: 'dark' }], 28),
  );
  k.plate('core', parts.core, ...[0, 1, 2, 3].map((i) => slab('main', [[-1.1, 0.5], [1.1, 0.5], [1.5, -0.1], [-1.5, -0.1]], 0.3, [0.1, 0.1]).translate(0, 0.35, 3.1).rotateY((i * Math.PI) / 2)));
  // 昇り続ける水
  const inner = new THREE.Mesh(pipe(), new THREE.MeshBasicMaterial({ color: '#58c4bd', vertexColors: true, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
  inner.scale.set(0.95, TALL + 0.6, 0.95);
  parts.core.add(inner);

  const rings = FRAMES.map((id, i) => {
    const o = new THREE.Group();
    parts[id].add(o);
    const W = WIDE[i];
    k.plate(id, o, ...DUTY[i]());
    k.plate(id, o, ...beams(W));
    k.put(id, o, ...corners(W));
    // 働く番の枠だけが、橙に光る
    const light = new THREE.MeshBasicMaterial({ color: '#9ff4e6' });
    for (let n = 0; n < 4; n++) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(W * 1.1, 0.2, 0.12), light);
      lamp.position.set(Math.sin((n * Math.PI) / 2) * (W + 0.42), 0.34, Math.cos((n * Math.PI) / 2) * (W + 0.42));
      lamp.rotation.y = (n * Math.PI) / 2;
      o.add(lamp);
    }
    o.position.y = PART[id].offset[1];
    return { id, o, y: PART[id].offset[1], drop: 0, vel: 0, work: 0, light, i };
  });
  // 中の枠の四隅から、四角い水を吊る。長さも大きさもそろっていない
  const cubeMat = new THREE.MeshBasicMaterial({ color: '#4fc0b9', transparent: true, opacity: 0.82 });
  const edgeMat = new THREE.MeshBasicMaterial({ color: '#c9fff6' });
  const pails = [[1.5, 0.75], [0.7, 0.5], [2.1, 0.95], [1.0, 0.6]].map(([drop, h], n) => {
    const p = new THREE.Group();
    const a = (n * Math.PI) / 2;
    const r = WIDE[1] * 1.42;
    p.position.set(Math.sin(a) * r, -0.3, Math.cos(a) * r);
    rings[1].o.add(p);
    const y = -drop - h;
    k.put('armL', p, rod('dark', [0, 0.2, 0], [0, -drop, 0], 0.07), ...[-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [rod('dark', [0, -drop + 0.35, 0], [x * h, y + h, z * h], 0.05), ...[-1, 1].map((v) => loft('sub', [{ y: -0.2, w: 0.42, f: 0.21, e: 5 }, { y: 0.2, w: 0.42, f: 0.21, e: 5 }], 10).translate(x * h, y + v * h, z * h))])));
    const water = new THREE.Mesh(new THREE.BoxGeometry(h * 2, h * 2, h * 2), cubeMat);
    const shine = new THREE.Mesh(new THREE.BoxGeometry(h * 0.16, h * 1.2, h * 2.03), edgeMat);
    water.position.y = y;
    shine.position.set(h * 0.55, y + h * 0.1, 0);
    p.add(water, shine);
    return p;
  });
  // 天辺の受け皿。いちばん大きく張り出し、汲み上げた四角い水を載せる
  const tray = new THREE.Group();
  parts.head.add(tray);
  k.put('head', tray, loft('frame', [{ y: -1.0, w: 2.2, f: 1.1, e: 7, c: 'dark' }, { y: -0.7, w: 2.8, f: 1.4, e: 7 }, { y: 0, w: 4.6, f: 2.3, e: 7 }, { y: 0.16, w: 4.2, f: 2.1, e: 7, c: 'dark' }], 24), ...turned(rod('metal', [1.0, -1.5, 1.0], [2.9, 0.7, 2.9], 0.14)));
  k.plate('head', tray, ...turned(slab('sub', [[-1.9, -0.7], [1.9, -0.7], [3.5, 0.9], [2.7, 1.45], [-2.7, 1.45], [-3.5, 0.9]], 0.2, [0.16, 0.05]).rotateX(0.8).translate(0, 0.35, 2.75)));
  k.plate('head', tray, ...turned(slab('main', [[-1.2, 0], [1.2, 0], [1.7, 0.8], [-1.7, 0.8]], 0.2, [0.1, 0.06]).rotateX(0.8).translate(0, 0.3, 3.0)));
  const pool = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 3.6), cubeMat);
  const shine = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.5, 3.64), edgeMat);
  pool.position.y = 1.3;
  shine.position.set(1.15, 1.35, 0);
  tray.add(pool, shine);
  tray.position.y = PART.head.offset[1];

  const wetGeo = pipe();
  const wet = (color: string, opacity: number) => overlay(new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const ringGeo = new THREE.RingGeometry(0.93, 1, 40).rotateX(-Math.PI / 2);
  const discGeo = new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2);
  const flat = (c: string, o: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, fog: false });
  const wells = Array.from({ length: WELLS }, () => ({ out: new Loose(wetGeo, wet('#63cfc7', 0.5), MAIN_ONLY), core: new Loose(wetGeo, wet('#dffaf4', 0.3), MAIN_ONLY), low: new Loose(wetGeo, wet('#ffb066', 0.5), MAIN_ONLY), map: new Loose(discGeo, flat('#a6fff2', 0.9), MARKS), rim: new Loose(ringGeo, flat('#ffb066', 0.9), 0), fill: new Loose(discGeo, flat('#ffb066', 0.4), 0) }));
  // 目の前をふさぐ水は薄くする。カメラから16m先までの線に近い筋が当たる
  const [eye, way, spot] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const w of wells) for (const l of [w.out, w.core]) {
    const m = l.material as THREE.MeshBasicMaterial;
    const full = m.opacity;
    l.onBeforeRender = (_r, _s, cam) => {
      eye.setFromMatrixPosition(cam.matrixWorld).setY(0);
      cam.getWorldDirection(way).setY(0).normalize();
      spot.setFromMatrixPosition(l.matrixWorld).setY(0).sub(eye);
      const along = Math.max(0, Math.min(16, spot.dot(way)));
      const off = spot.addScaledVector(way, -along).length();
      m.opacity = full * (0.28 + 0.72 * Math.max(0, Math.min(1, (off - P.well * 0.9) / 3)));
    };
  }
  const surgeGeo = surge();
  const tides = Array.from({ length: TIDES }, () => new Loose(surgeGeo, new THREE.MeshBasicMaterial({ color: '#8fe6dd', vertexColors: true, transparent: true, opacity: 0.9, side: THREE.DoubleSide, fog: false }), 0));

  const at = new THREE.Matrix4();
  const size = new THREE.Matrix4();
  const lay = (l: Loose, x: number, y: number, z: number, r: number, h: number, turn = 0) => l.matrix.copy(at.makeRotationY(turn).setPosition(x, y, z)).multiply(size.makeScale(r, h, r));
  const bail: Bail = {
    mem: {}, loose: 0,
    ready: () => void (rings[0].work = P.warn),
    haul: (i) => void Object.assign(rings[i], { vel: i ? -26 : 24, work: 0.7 }),
  };
  const attached = (o: THREE.Object3D, root: THREE.Object3D) => {
    let p: THREE.Object3D | null = o;
    while (p && p !== root) p = p.parent;
    return p === root;
  };
  const limb = () => ({ thigh: new THREE.Group(), shin: new THREE.Group(), foot: new THREE.Group() });
  const m = k.done(limb(), limb(), (mech, _, dt) => {
    mech.breath += dt;
    const { root } = mech;
    root.rotation.set(0, 0, 0);
    const { mem } = bail;
    const low = mem.phase === 1;
    for (const r of rings) {
      if (!attached(r.o, root)) continue;
      r.work = Math.max(0, r.work - dt);
      r.light.color.set(r.work > 0 ? '#ff8a3a' : '#9ff4e6');
      // 桶を手渡すように、下から順に少しずつ上下する。乱れると傾いて落ちる
      const idle = bail.loose ? -0.5 - r.i * 0.25 : 0.5 * Math.sin(mech.breath * 1.9 - r.i * 1.3);
      const want = idle - (r.i === 0 && low ? 0.75 : 0);
      r.vel += ((want - r.drop) * 60 - r.vel * 6) * dt;
      r.drop = Math.max(-1.5, Math.min(1.1, r.drop + r.vel * dt));
      r.o.position.y = r.y + r.drop;
      const tilt = bail.loose * 0.16;
      r.o.rotation.set(tilt * (r.i - 1), r.i === 1 ? Math.PI / 4 : 0, tilt * (r.i % 2 ? -1 : 1));
    }
    inner.scale.x = inner.scale.z = 0.95 * (1 + 0.05 * Math.sin(mech.breath * 9));
    inner.rotation.y -= dt * 2.4;
    pails.forEach((q, n) => q.rotation.set(0.07 * Math.sin(mech.breath * 1.5 + n * 2), 0.1 * Math.sin(mech.breath * 0.7 + n), rings[1].vel * 0.02));
    // 床の印と、昇る水
    wells.forEach((w, i) => {
      const on = i < (mem.n ?? 0);
      const warn = on && mem.phase === 1;
      const flow = on && mem.phase === 2;
      const [x, z] = [mem[`x${i}`] ?? 0, mem[`z${i}`] ?? 0];
      w.rim.show(warn);
      w.fill.show(warn);
      w.low.show(warn);
      w.out.show(flow);
      w.core.show(flow);
      w.map.show(flow);
      if (warn) {
        lay(w.rim, x, 0.13, z, P.well, 1);
        // 足元の印は自機に隠れるので、縁から腰の高さまで立ち上げる
        lay(w.low, x, 0, z, P.well * 0.94, 1.6 + 2.6 * (1 - mem.left / P.warn), mech.breath * 2);
        lay(w.fill, x, 0.1, z, Math.max(0.01, P.well * Math.min(1, 1 - mem.left / P.warn)), 1);
      }
      if (flow) {
        const t = P.flow - mem.left;
        const grow = Math.min(1, t / 0.16) * Math.min(1, Math.max(0.02, mem.left / 0.35));
        const r = P.well * (0.86 + 0.06 * Math.sin(mech.breath * 13 + i)) * (0.6 + 0.4 * grow);
        lay(w.out, x, 0, z, r, 27 * grow, mech.breath * 3 + i);
        lay(w.map, x, 30, z, P.well, 1);
        lay(w.core, x, 0, z, r * 0.45, 29 * grow, -mech.breath * 5);
      }
    });
    tides.forEach((l, i) => {
      const r = mem[`tide${i}`] ?? 0;
      l.show(r > 0);
      if (r > 0) lay(l, root.position.x, 0, root.position.z, r, P.low * 1.05, i * 0.4);
    });
    return false;
  });
  m.root.add(...wells.flatMap((w) => [w.out, w.core, w.low, w.map, w.rim, w.fill]), ...tides);
  for (const list of Object.values(m.plates)) for (const p of list) p.userData.keep = true;
  m.root.userData.bail = bail;
  return Object.assign(m, { kneels: true, limbs: [], stumps: Object.fromEntries([...FRAMES, 'head' as const].map((id) => [id, [0, PART[id].offset[1], 0]])) as Mech['stumps'] });
}

/** 角の金具で留めた、四角い枠の輪。装備に使う小さな物 */
const hoop = (w: number, d: number, t: number, bar: Tone = 'loot', knob: Tone = 'dark') => join([
  ...[-1, 1].map((s) => loft(bar, [{ y: -w, w: t * 1.3, f: t * 0.6, e: 6 }, { y: w, w: t * 1.3, f: t * 0.6, e: 6 }], 8).rotateZ(Math.PI / 2).translate(0, 0, s * d)),
  ...[-1, 1].map((s) => loft(bar, [{ y: -d, w: t * 1.3, f: t * 0.6, e: 6 }, { y: d, w: t * 1.3, f: t * 0.6, e: 6 }], 8).rotateX(Math.PI / 2).translate(s * w, 0, 0)),
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => loft(knob, [{ y: -t, w: t * 2, f: t, e: 5 }, { y: t, w: t * 2, f: t, e: 5 }], 10).translate(x * w, 0, z * d))),
]);

export const gear = {
  legs: {
    // ひざ下を2つの枠が抱え、間を水が昇る
    wellBoots: (r: Rig, S: Shape) => {
      const [L, K] = [S.limb, S.shin];
      // 内側の辺は作らず、コの字にして、左右の脚がぶつからないようにする
      const brace = (y: number, w: number, d: number) => join([
        loft('loot', [{ y: -w * 0.6, w: 0.16, f: 0.09, e: 6 }, { y: w, w: 0.2, f: 0.1, e: 6 }], 8).rotateZ(-Math.PI / 2).translate(0, y, d),
        loft('loot', [{ y: -d * 0.9, w: 0.2, f: 0.1, e: 6 }, { y: d, w: 0.2, f: 0.1, e: 6 }], 8).rotateX(Math.PI / 2).translate(w, y, 0),
        ...[1, -0.9].map((z) => loft('dark', [{ y: -0.15, w: 0.24, f: 0.12, e: 5 }, { y: 0.15, w: 0.24, f: 0.12, e: 5 }], 10).translate(w, y, z * d)),
      ]);
      r.both('shin',
        shell('frame', [{ y: -K * 0.98, w: 0.86 * L, f: 0.46 * L, b: 0.5 * L, e: 4 }, { y: -K * 0.55, w: 0.74 * L, f: 0.4 * L, b: 0.44 * L, e: 4 }, { y: -K * 0.08, w: 0.56 * L, f: 0.34 * L, b: 0.3 * L, e: 4 }], 18),
        move(slab('loot', [[-0.2, K * 0.46], [0.16, K * 0.52], [0.3, K * 0.1], [0.22, -K * 0.4], [-0.3, -K * 0.3], [-0.26, K * 0.08]], 0.11, [0.35, 0.05]), 0.02, -K * 0.46, 0.46 * L),
        move(slab('lootMark', [[-0.07, K * 0.26], [0.07, K * 0.3], [0.1, -K * 0.22], [-0.1, -K * 0.18]], 0.14, [0.35, 0]), 0, -K * 0.5, 0.47 * L),
        brace(-K * 0.34, 0.46 * L, 0.44 * L), brace(-K * 0.8, 0.54 * L, 0.52 * L),
        nozzle([0.1, -K * 0.62, -0.5 * L], [0.1, -0.34, -0.2], 0.19 * L));
    },
  },
  shoulder: {
    // 上が広く下の細い、外へ傾いた水の塊。枠は前と外の2辺だけが抱える
    frameShoulder: (r: Rig, S: Shape) => r.both('shoulder',
      move(join([
        loft('lootMark', [{ y: -0.7, w: 0.3, f: 0.2, e: 4 }, { y: -0.1, w: 0.72, f: 0.42, e: 5 }, { y: 0.42, w: 1.02, f: 0.58, e: 5 }, { y: 0.5, w: 0.9, f: 0.5, e: 5 }], 18),
        move(shell('loot', [{ y: -0.1, w: 1.2, f: 0.66, e: 5 }, { y: 0.1, w: 1.06, f: 0.6, e: 5 }, { y: 0.34, w: 0.36, f: 0.2, e: 4 }], 18), 0.02, 0.5, 0, 0, 0, 0.1),
        move(slab('loot', [[-0.5, 0.5], [0.56, 0.62], [0.72, 0.1], [0.2, -0.9], [-0.02, -0.96], [0.1, -0.1], [-0.46, 0.14]], 0.13, [0.1, 0.12]), 0.04, 0, 0.56, 0.12),
        move(slab('loot', [[-0.6, 0.56], [0.6, 0.56], [0.5, 0.2], [0.12, -1.02], [-0.16, -1.02], [-0.5, 0.2]], 0.13, [0.1, 0.12]), 0.6, 0, 0, 0, Math.PI / 2),
        ...[0.6, -0.56].map((z) => loft('dark', [{ y: -0.2, w: 0.3, f: 0.15, e: 5 }, { y: 0.2, w: 0.34, f: 0.17, e: 5 }], 10).translate(0.58, 0.42, z)),
      ]), 0.4 * S.limb, 0.24, 0, 0, 0, -0.3)),
  },
  head: {
    // 割れた受け皿。2枚は耳の上から後ろへ流れ、1枚は額の庇になる
    trayHead: (r: Rig) => {
      const leaf = slab('loot', [[-0.16, -0.16], [0.14, -0.2], [0.3, 0.3], [0.2, 0.78], [0.02, 0.9], [-0.1, 0.4]], 0.07, [0.2, 0.1]);
      const vein = slab('lootMark', [[-0.02, 0], [0.07, 0], [0.14, 0.42], [0.08, 0.6], [0.05, 0.3]], 0.09, [0.2, 0]);
      r.add('head',
        ...pair(move(join([leaf, vein, slab('dark', [[-0.14, -0.14], [0.14, -0.16], [0.24, 0.3], [0.1, 0.78], [-0.04, 0.4]], 0.05).rotateY(Math.PI).translate(0.05, 0, -0.03)]), 0.33, 0.28, -0.1, -0.85, 1.15, 0.1)),
        move(slab('loot', [[-0.26, 0], [0.26, 0], [0.16, 0.26], [0, 0.36], [-0.16, 0.26]], 0.07, [0.3, 0.1]), 0, 0.44, 0.28, -0.9),
        move(disc('dark', 0.13, 0.9, 'x', 'lootMark'), 0, 0.3, -0.06));
    },
  },
  armR: {
    // 雨筒。四角い筒を3つの枠で束ね、口から水がのぞく
    rainTube: (r: Rig, S: Shape) => {
      held(r, S, 'R', join([
        loft('frame', [{ y: -1.0, w: 0.7, f: 0.4, e: 6, c: 'dark' }, { y: -0.86, w: 0.94, f: 0.52, e: 6 }, { y: -0.1, w: 0.9, f: 0.5, e: 6 }, { y: 0.15, w: 0.52, f: 0.27, e: 6 }, { y: 1.3, w: 0.48, f: 0.25, e: 6 }], 18),
        loft('loot', [{ y: 1.1, w: 0.56, f: 0.29, e: 6, c: 'dark' }, { y: 1.2, w: 0.7, f: 0.36, e: 6 }, { y: 1.9, w: 1.16, f: 0.6, e: 6 }, { y: 1.96, w: 0.96, f: 0.5, e: 6, c: 'dark' }, { y: 1.5, w: 0.6, f: 0.3, e: 6, c: 'dark' }], 18),
        loft('lootMark', [{ y: -0.72, w: 0.98, f: 0.54, e: 6 }, { y: -0.3, w: 0.97, f: 0.54, e: 6 }], 18), hoop(0.34, 0.34, 0.1).translate(0, 0.75, 0),
        ...pair(slab('loot', [[-0.3, -0.9], [0.24, -0.9], [0.3, 0.1], [0.1, 0.5], [-0.14, 0.3]], 0.1, [0.2, 0.1]).rotateY(Math.PI / 2).translate(0.47, -0.05, 0)),
        ...pair(slab('lootMark', [[-0.05, -0.5], [0.05, -0.5], [0.05, 0.5], [-0.05, 0.5]], 0.05).rotateY(Math.PI / 2).translate(0.27, 0.72, 0)),
        cable('dark', [0, -0.8, -0.2], [0, -0.1, -0.62], [0, -0.3, -0.3], 0.07), move(disc('metal', 0.2, 0.24, 'x', 'lootMark'), 0, -0.1, -0.6),
      ]).rotateX(Math.PI / 2), 0.36, 0.3, 1.9);
    },
    // 潮薙ぎ。長い柄の先に、波頭のように前へ倒れた刃
    tideGlaive: (r: Rig, S: Shape) => {
      const leaf = (t: Tone, pts: [number, number][], d: number) => join([slab(t, pts, d), slab(t, pts.map(([x, y]): [number, number] => [-x, y]), d).rotateY(Math.PI)]);
      held(r, S, 'R', join([
        loft('frame', [{ y: -2.3, w: 0.17, f: 0.085 }, { y: 4.1, w: 0.19, f: 0.095 }], 10),
        ...[-1.3, 0.8, 2.2].map((y) => move(loft('dark', [{ y: -0.18, w: 0.27, f: 0.135, e: 3 }, { y: 0.18, w: 0.27, f: 0.135, e: 3 }], 10), 0, y, 0)),
        hoop(0.3, 0.2, 0.08).translate(0.05, 3.9, 0),
        leaf('loot', [[-0.2, 4.0], [0.4, 4.1], [0.78, 5.2], [0.86, 6.3], [0.6, 7.2], [0.1, 7.9], [0.3, 6.9], [0.2, 5.8], [-0.14, 4.9]], 0.12),
        leaf('metal', [[0.42, 4.2], [0.62, 4.3], [1.0, 5.2], [1.1, 6.35], [0.78, 7.35], [0.06, 8.15], [0.58, 7.2], [0.84, 6.3], [0.76, 5.2]], 0.05),
        leaf('lootMark', [[0.1, 4.5], [0.24, 4.6], [0.44, 5.6], [0.44, 6.5], [0.32, 5.7]], 0.15),
        loft('metal', [{ y: -2.7, w: 0.07, f: 0.035 }, { y: -2.3, w: 0.24, f: 0.12, e: 3 }], 10),
      ]).rotateY(-Math.PI / 2).rotateX(Math.PI / 2), 0, 0.42, 3.2);
      r.hold.R = 'sword';
    },
  },
};

/** 素材の絵。水の残った、四角い枠 */
export const mat = ([a, b, c]: string[]): THREE.BufferGeometry[] => [
  armor(b, 1.3, 0.5, 1.3, 0, 0, 0, 0.96, 0.96),
  ...[-0.85, 0.85].flatMap((s) => [armor(a, 2, 0.36, 0.34, 0, 0, s), armor(a, 0.34, 0.36, 2, s, 0, 0)]),
  ...[-0.85, 0.85].flatMap((x) => [-0.85, 0.85].map((z) => armor(c, 0.5, 0.56, 0.5, x, 0, z))),
];
