import * as THREE from 'three';
import bailer from '../../data/enemies/bailer.json';
import { damp } from '../../core/math';
import type { MechSpec } from '../../core/look';
import type { Rig, Shape } from '../frame';
import { held } from '../held';
import type { Mech, PartId } from '../mechModel';
import { cable, disc, join, loft, move, nozzle, pair, rod, shell, slab, type Tone } from '../sculpt';
import { armor } from '../shapes';
import { skeleton } from './skeleton';
import { Loose } from './titan';

const { special: P, parts: PART } = bailer;
/** 下から順の枠。core/foes/bailer の攻撃と同じ順 */
const FRAMES = ['legs', 'armL', 'armR'] as const satisfies readonly PartId[];
const WELLS = 6;
const TIDES = 2;
/** 枠の半分の幅と、軸の高さ */
const WIDE = 2.5;
const TALL = 8.3;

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

/** 枠1つ。4本の梁を角の金具で留め、内側に水を受ける羽を並べる。どの向きから見ても同じ */
const frame = () => {
  const side = () => join([
    loft('main', [{ y: -WIDE + 0.2, w: 0.62, f: 0.36, e: 7 }, { y: -WIDE * 0.5, w: 0.74, f: 0.42, e: 7 }, { y: WIDE * 0.5, w: 0.74, f: 0.42, e: 7 }, { y: WIDE - 0.2, w: 0.62, f: 0.36, e: 7 }], 12).rotateZ(Math.PI / 2),
    ...[-1, 0, 1].map((n) => move(slab('sub', [[-0.56, 0.24], [0.56, 0.24], [0.42, -0.2], [-0.42, -0.2]], 0.1), n * 1.25, 0, 0.36)),
    ...[-1.5, -0.5, 0.5, 1.5].map((n) => move(slab('dark', [[-0.34, 0.3], [0.34, 0.3], [0.16, -0.5], [-0.16, -0.5]], 0.1, [0.5, 0]), n, -0.1, -0.5, 0.5, Math.PI)),
  ]).translate(0, 0, WIDE);
  const corner = () => join([
    loft('sub', [{ y: -0.6, w: 0.9, f: 0.45, e: 5, c: 'dark' }, { y: -0.48, w: 1.16, f: 0.58, e: 5 }, { y: 0.48, w: 1.16, f: 0.58, e: 5 }, { y: 0.6, w: 0.9, f: 0.45, e: 5, c: 'dark' }], 16),
    move(slab('accent', [[-0.12, 0.34], [0.12, 0.34], [0.12, -0.34], [-0.12, -0.34]], 0.06), 0, 0, 0.58),
  ]).rotateY(Math.PI / 4).translate(WIDE, 0, WIDE);
  return [0, 1, 2, 3].flatMap((i) => [side(), corner()].map((g) => g.rotateY((i * Math.PI) / 2)));
};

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
  const tones = [0.5, 0.75, 1.15, 0.85, 0.55, 0.35];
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
    const all = frame();
    k.plate(id, o, ...all.filter((_, n) => n % 2 === 0));
    k.put(id, o, ...all.filter((_, n) => n % 2 === 1));
    for (let n = 0; n < 4; n++) k.lamp(o, new THREE.BoxGeometry(0.9, 0.1, 0.08), Math.sin((n * Math.PI) / 2) * (WIDE + 0.5), 0.42, Math.cos((n * Math.PI) / 2) * (WIDE + 0.5), 0, (n * Math.PI) / 2);
    o.position.y = PART[id].offset[1];
    return { id, o, y: PART[id].offset[1], drop: 0, vel: 0, kick: 0, i };
  });
  // 天辺の受け皿。四方へ開いた、逆さの四角錐
  const tray = new THREE.Group();
  parts.head.add(tray);
  k.put('head', tray, loft('frame', [{ y: -0.7, w: 2.2, f: 1.1, e: 7, c: 'dark' }, { y: -0.45, w: 2.6, f: 1.3, e: 7 }, { y: 0.1, w: 3.4, f: 1.7, e: 7 }, { y: 0.2, w: 3.0, f: 1.5, e: 7, c: 'dark' }], 24));
  k.plate('head', tray, ...[0, 1, 2, 3].map((i) => slab('sub', [[-1.1, -0.5], [1.1, -0.5], [1.9, 0.62], [1.2, 0.95], [-1.2, 0.95], [-1.9, 0.62]], 0.16, [0.14, 0.05]).rotateX(0.62).translate(0, 0.2, 1.9).rotateY((i * Math.PI) / 2)));
  tray.position.y = PART.head.offset[1];

  const wetGeo = pipe();
  const wetMat = () => new THREE.MeshBasicMaterial({ color: '#63cfc7', vertexColors: true, transparent: true, opacity: 0.44, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const ringGeo = new THREE.RingGeometry(0.93, 1, 40).rotateX(-Math.PI / 2);
  const discGeo = new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2);
  const flat = (c: string, o: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, fog: false });
  const wells = Array.from({ length: WELLS }, () => ({ out: new Loose(wetGeo, wetMat(), 0), core: new Loose(wetGeo, new THREE.MeshBasicMaterial({ color: '#dffaf4', vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, fog: false }), 0), rim: new Loose(ringGeo, flat('#ffb066', 0.9), 0), fill: new Loose(discGeo, flat('#ffb066', 0.4), 0) }));
  const surgeGeo = surge();
  const tides = Array.from({ length: TIDES }, () => new Loose(surgeGeo, new THREE.MeshBasicMaterial({ color: '#8fe6dd', vertexColors: true, transparent: true, opacity: 0.9, side: THREE.DoubleSide, fog: false }), 0));

  const at = new THREE.Matrix4();
  const size = new THREE.Matrix4();
  const lay = (l: Loose, x: number, y: number, z: number, r: number, h: number, turn = 0) => l.matrix.copy(at.makeRotationY(turn).setPosition(x, y, z)).multiply(size.makeScale(r, h, r));
  const bail: Bail = {
    mem: {}, loose: 0,
    ready: () => void (rings[0].kick = 1),
    haul: (i) => void (rings[i].vel = -16),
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
      r.kick *= 1 - damp(2, dt);
      // 桶を手渡すように、下から順に少しずつ上下する。乱れると傾いて落ちる
      const idle = bail.loose ? -0.5 - r.i * 0.25 : 0.5 * Math.sin(mech.breath * 1.9 - r.i * 1.3);
      const want = idle - (r.i === 0 && low ? 0.8 : 0) - r.kick * 0.4;
      r.vel += ((want - r.drop) * 60 - r.vel * 9) * dt;
      r.drop = Math.max(-1.5, Math.min(1, r.drop + r.vel * dt));
      r.o.position.y = r.y + r.drop;
      const tilt = bail.loose * 0.16;
      r.o.rotation.set(tilt * (r.i - 1), 0, tilt * (r.i % 2 ? -1 : 1));
    }
    inner.scale.x = inner.scale.z = 0.95 * (1 + 0.05 * Math.sin(mech.breath * 9));
    inner.rotation.y -= dt * 2.4;
    tray.rotation.y = 0.02 * Math.sin(mech.breath * 1.3);
    // 床の印と、昇る水
    wells.forEach((w, i) => {
      const on = i < (mem.n ?? 0);
      const warn = on && mem.phase === 1;
      const flow = on && mem.phase === 2;
      const [x, z] = [mem[`x${i}`] ?? 0, mem[`z${i}`] ?? 0];
      w.rim.show(warn);
      w.fill.show(warn);
      w.out.show(flow);
      w.core.show(flow);
      if (warn) {
        lay(w.rim, x, 0.13, z, P.well, 1);
        lay(w.fill, x, 0.1, z, Math.max(0.01, P.well * Math.min(1, 1 - mem.left / P.warn)), 1);
      }
      if (flow) {
        const t = P.flow - mem.left;
        const grow = Math.min(1, t / 0.16) * Math.min(1, Math.max(0.02, mem.left / 0.35));
        const r = P.well * (0.86 + 0.06 * Math.sin(mech.breath * 13 + i)) * (0.6 + 0.4 * grow);
        lay(w.out, x, 0, z, r, 25 * grow, mech.breath * 3 + i);
        lay(w.core, x, 0, z, r * 0.45, 27 * grow, -mech.breath * 5);
      }
    });
    tides.forEach((l, i) => {
      const r = mem[`tide${i}`] ?? 0;
      l.show(r > 0);
      if (r > 0) lay(l, root.position.x, 0, root.position.z, r, P.low * 1.05, i * 0.4);
    });
    return false;
  });
  m.root.add(...wells.flatMap((w) => [w.out, w.core, w.rim, w.fill]), ...tides);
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
      r.both('shin',
        shell('loot', [{ y: -K * 0.96, w: 0.94 * L, f: 0.5 * L, b: 0.54 * L, e: 5 }, { y: -K * 0.6, w: 0.8 * L, f: 0.42 * L, b: 0.46 * L, e: 5 }, { y: -K * 0.1, w: 0.62 * L, f: 0.38 * L, b: 0.34 * L, e: 5 }], 18),
        move(slab('lootMark', [[-0.13, K * 0.3], [0.13, K * 0.3], [0.2, -K * 0.3], [-0.2, -K * 0.3]], 0.09, [0.4, 0]), 0, -K * 0.52, 0.45 * L),
        hoop(0.52 * L, 0.56 * L, 0.11).translate(0, -K * 0.3, -0.02), hoop(0.6 * L, 0.64 * L, 0.12).translate(0, -K * 0.82, -0.02),
        nozzle([0, -K * 0.62, -0.56 * L], [0, -0.3, -0.16], 0.17 * L));
    },
  },
  shoulder: {
    // 枠をそのまま肩に載せ、中に四角い水を吊る
    frameShoulder: (r: Rig, S: Shape) => r.both('shoulder',
      move(join([
        hoop(0.62, 0.66, 0.13).translate(0, 0.38, 0), hoop(0.56, 0.6, 0.12).translate(0, -0.3, 0),
        ...[-1, 1].flatMap((x) => [-1, 1].map((z) => rod('metal', [x * 0.56, -0.3, z * 0.6], [x * 0.62, 0.38, z * 0.66], 0.05))),
        loft('lootMark', [{ y: -0.24, w: 0.86, f: 0.46, e: 6 }, { y: -0.16, w: 0.96, f: 0.5, e: 6 }, { y: 0.24, w: 0.96, f: 0.5, e: 6 }, { y: 0.34, w: 0.84, f: 0.44, e: 6 }], 18),
        move(shell('loot', [{ y: -0.08, w: 1.16, f: 0.62, e: 6 }, { y: 0.12, w: 1.0, f: 0.54, e: 6 }, { y: 0.2, w: 0.5, f: 0.28, e: 6 }], 18), 0, 0.5, 0),
      ]), 0.34 * S.limb, 0.2, 0, 0, 0, -0.16)),
  },
  head: {
    // 受け皿を後ろ頭に背負い、縁を頭の上と左右へのぞかせる
    trayHead: (r: Rig) => r.add('head',
      move(join([
        loft('loot', [{ y: -0.14, w: 0.5, f: 0.26, e: 6, c: 'dark' }, { y: 0, w: 0.62, f: 0.32, e: 6 }, { y: 0.1, w: 0.5, f: 0.26, e: 6, c: 'lootMark' }], 16),
        ...[0, 1, 2, 3].map((i) => slab('loot', [[-0.24, -0.1], [0.24, -0.1], [0.44, 0.22], [0.26, 0.34], [-0.26, 0.34], [-0.44, 0.22]], 0.05, [0.3, 0.1]).rotateX(0.75).translate(0, 0.08, 0.34).rotateY((i * Math.PI) / 2)),
      ]), 0, 0.34, -0.34, -1.05)),
  },
  armR: {
    // 雨筒。四角い筒を3つの枠で束ね、口から水がのぞく
    rainTube: (r: Rig, S: Shape) => {
      held(r, S, 'R', join([
        loft('loot', [{ y: -0.9, w: 0.5, f: 0.26, e: 7, c: 'dark' }, { y: -0.78, w: 0.66, f: 0.34, e: 7 }, { y: 1.7, w: 0.72, f: 0.37, e: 7 }, { y: 1.74, w: 0.56, f: 0.29, e: 7, c: 'dark' }, { y: 1.5, w: 0.5, f: 0.26, e: 7, c: 'lootMark' }], 18),
        ...[-0.4, 0.5, 1.4].map((y) => hoop(0.42, 0.44, 0.09).translate(0, y, 0)),
        ...pair(slab('lootMark', [[-0.06, -0.5], [0.06, -0.5], [0.06, 0.5], [-0.06, 0.5]], 0.05).rotateY(Math.PI / 2).translate(0.38, 0.1, 0)),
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
