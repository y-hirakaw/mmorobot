import * as THREE from 'three';
import { SIDE } from '../../core/foes/stacker';
import { damp } from '../../core/math';
import type { MechSpec } from '../../core/look';
import type { Rig, Shape } from '../frame';
import { held } from '../held';
import type { Mech } from '../mechModel';
import { cable, disc, join, loft, move, pair, slab } from '../sculpt';
import { armor } from '../shapes';
import { skeleton } from './skeleton';
import { Loose } from './titan';
import stacker from '../../data/enemies/stacker.json';

const H = SIDE / 2;
export interface Stack {
  /** core の mem をそのまま見る。塔の傾きと、乗っているかを読む */
  mem: Record<string, number>;
  /** 着いたときに、ぷるんと揺らす */
  jolt(k: number): void;
}
export const stackOf = (m: Mech) => m.root.userData.stack as Stack;

/** 四角い水。縁ほど明るく、面はわずかにふくらむ */
function water(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(2, 2, 2, 4, 4, 4);
  const p = g.getAttribute('position');
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)];
    const rim = v.filter((n) => Math.abs(n) > 0.95).length > 1 ? 1 : 0;
    const k = 0.55 + rim * 0.4 + 0.08 * v[1];
    c.set([k * 0.8, k, k * 0.98], i * 3);
    const puff = 1 + 0.05 * (1 - Math.max(...v.map((n) => Math.abs(n) % 1)));
    p.setXYZ(i, v[0] * puff, v[1] * puff, v[2] * puff);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
/** 角の金具。3枚の板が直角に合わさり、水の角をつまむ。(+,+,+) の角に作り、向きを変えて8つ置く */
const clamp = () => {
  const leaf = () => slab('main', [[-1.5, 0.12], [-0.75, -0.62], [-0.1, -1.5], [0.12, -1.5], [0.12, 0.12], [-1.5, 0.12]], 0.14);
  const mark = () => move(slab('sub', [[-0.84, -0.06], [-0.5, -0.4], [-0.06, -0.84], [-0.06, -0.06]], 0.08), 0, 0, 0.1);
  const face = () => join([leaf(), mark()]);
  return join([face(), face().rotateY(Math.PI / 2).scale(1, 1, -1), face().rotateX(-Math.PI / 2).scale(1, 1, -1), loft('dark', [{ y: -0.2, w: 0.44, f: 0.22, e: 6 }, { y: 0.16, w: 0.44, f: 0.22, e: 6 }, { y: 0.24, w: 0.3, f: 0.15, e: 6 }], 8)]);
};

/** 積み子。四角い水を、8つの角の金具だけで持っている。脚は無く、1面ずつ転がって進む */
export function body(spec: MechSpec): Mech {
  const k = skeleton(spec, { accent: '#d7e2dc', metal: '#8fa09f' });
  const roll = new THREE.Group();
  k.parts.core.add(roll);
  const wet = new THREE.MeshBasicMaterial({ color: '#4aa9a8', vertexColors: true, transparent: true, opacity: 0.84 });
  const cube = new THREE.Mesh(water(), wet);
  roll.add(cube);
  const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => {
    const o = new THREE.Group();
    // 反転させず回すだけで、どの角にも向ける
    const aim = new THREE.Matrix4().makeBasis(new THREE.Vector3(x, 0, 0), new THREE.Vector3(0, y, 0), new THREE.Vector3(0, 0, z));
    k.put('core', o, clamp().applyMatrix4(aim));
    (o.children[0] as THREE.Mesh).material = Object.assign(((o.children[0] as THREE.Mesh).material as THREE.Material), { side: THREE.DoubleSide });
    roll.add(o);
    return { o, at: new THREE.Vector3(x, y, z) };
  })));

  // 倒れ込む所の床に、出る前から帯を引く。塔の下の1体だけが出す
  const bar = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5);
  const edge = new Loose(bar, new THREE.MeshBasicMaterial({ color: '#ffb066', transparent: true, opacity: 0.34, depthWrite: false, fog: false }), 0);
  const sweep = new Loose(bar, new THREE.MeshBasicMaterial({ color: '#8ff4e8', transparent: true, opacity: 0.55, depthWrite: false, fog: false }), 0);
  const P = stacker.special;
  const at4 = new THREE.Matrix4();
  const size4 = new THREE.Matrix4();
  let turn = 0;
  let wob = 0;
  let vel = 0;
  const last = new THREE.Vector3(NaN);
  const stack: Stack = { mem: {}, jolt: (n) => void (vel += n) };
  const m = k.done({ thigh: new THREE.Group(), shin: new THREE.Group(), foot: new THREE.Group() }, { thigh: new THREE.Group(), shin: new THREE.Group(), foot: new THREE.Group() }, (mech, _, dt) => {
    mech.breath += dt;
    const { root } = mech;
    root.rotation.x = root.rotation.z = 0;
    const { mem } = stack;
    const s = root.scale.x;
    const gone = Number.isNaN(last.x) ? 0 : Math.hypot(root.position.x - last.x, root.position.z - last.z) / s;
    last.copy(root.position);
    const before = Math.floor(turn);
    if (mem.pile) turn += (Math.round(turn) - turn) * damp(18, dt);
    else if (gone > 0.002 && gone < 3) turn += gone / SIDE;
    // 止まったら、近いほうの面を下にして落ち着く
    else turn += (Math.round(turn) - turn) * damp(7, dt);
    if (Math.floor(turn) !== before && !mem.pile) vel += 2.2;
    const a = (turn - Math.floor(turn)) * (Math.PI / 2);
    const tip = mem.pile ? (mem.th ?? 0) : 0;
    roll.rotation.x = a + tip;
    // 角を軸に転がるので、途中で背が高くなる
    roll.position.set(0, H * Math.SQRT2 * Math.sin(Math.PI / 4 + a), 0);
    vel += (-wob * 130 - vel * 9) * dt;
    wob = Math.max(-0.3, Math.min(0.3, wob + vel * dt));
    const puff = 0.03 * Math.sin(mech.breath * 4.2);
    cube.scale.set(H * 0.93 * (1 + wob * 0.5 + puff), H * 0.93 * (1 - wob + puff), H * 0.93 * (1 + wob * 0.5 - puff));
    for (const c of corners) c.o.position.copy(c.at).multiplyScalar(H * (0.97 + wob * 0.25));
    const warn = mem.phase === 2 && mem.slot === 0 && mem.pile === 1;
    edge.show(warn);
    sweep.show(warn);
    if (warn) {
      const wide = SIDE * s * P.width * 2;
      const t = Math.min(1, 1 - mem.left / P.stand);
      at4.makeRotationY(mem.aim).setPosition(mem.x, mem.ground + 0.1, mem.z);
      edge.matrix.copy(at4).multiply(size4.makeScale(wide, 0.02, mem.high));
      // 満ちきったら倒れる
      sweep.matrix.copy(at4).setPosition(mem.x, mem.ground + 0.14, mem.z).multiply(size4.makeScale(wide * 0.9, 0.02, Math.max(0.01, mem.high * t)));
    }
    wet.opacity = 0.8 + Math.min(0.2, Math.abs(wob));
    return false;
  });
  m.root.add(edge, sweep);
  m.root.userData.stack = stack;
  // 転がると上下が入れ替わるので、頭の飾りは付けず、大きさと金具の色で階級を見せる
  m.root.userData.bare = true;
  for (const list of Object.values(m.plates)) for (const p of list) p.userData.keep = true;
  return Object.assign(m, { kneels: true, limbs: corners.map((c) => c.o) });
}

/** 角の金具で留めた、小さな四角い水。装備に使う */
const block = (s: number) => join([
  loft('accent', [{ y: -s, w: s * 2, f: s, e: 14 }, { y: s, w: s * 2, f: s, e: 14 }], 16),
  ...[-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => loft('loot', [{ y: -s * 0.3, w: s * 0.62, f: s * 0.31, e: 12 }, { y: s * 0.3, w: s * 0.62, f: s * 0.31, e: 12 }], 8).translate(x * s * 0.84, y * s * 0.84, z * s * 0.84)))),
]);
export const gear = {
  armL: {
    // 角水投げ。短い筒の先で、四角い水を3本の爪がつかむ
    cubeHurler: (r: Rig, S: Shape) => held(r, S, 'L', join([
      loft('loot', [{ y: -0.7, w: 0.5, f: 0.25, e: 5 }, { y: -0.5, w: 0.8, f: 0.4, e: 5 }, { y: 0.2, w: 0.86, f: 0.43, e: 5 }, { y: 0.24, w: 0.66, f: 0.33, e: 5, c: 'dark' }, { y: 0.5, w: 0.62, f: 0.31, e: 5, c: 'dark' }, { y: 0.54, w: 0.94, f: 0.47, e: 5, c: 'lootMark' }, { y: 0.66, w: 0.94, f: 0.47, e: 5, c: 'lootMark' }], 16),
      move(block(0.5), 0, 1.3, 0, 0, 0.5),
      ...pair(cable('dark', [0.3, -0.5, -0.2], [0.42, 0.5, -0.3], [0.16, 0, -0.12], 0.06)),
      ...pair(move(disc('metal', 0.1, 1.1, 'y'), 0.46, 0.1, 0.1)),
    ]).rotateX(Math.PI / 2), 0.36, 0.3, 2.1),
  },
  shoulder: {
    cornerGuard: (r: Rig, S: Shape) => r.both('shoulder', move(block(0.42), 0.44 * S.limb, 0.3, 0, 0, 0, -0.16), move(loft('loot', [{ y: -0.2, w: 0.5, f: 0.4 }, { y: 0.1, w: 0.46, f: 0.36 }]), 0.16, 0.1, 0)),
  },
};

/** 素材の絵。角の金具が2つ残った、四角い水のかけら */
export const mat = ([a, b, c]: string[]): THREE.BufferGeometry[] => [
  armor(b, 1.4, 1.4, 1.4, 0, 0, 0, 0.96, 0.96), armor(a, 0.6, 0.6, 0.6, 0.55, 0.55, 0.55), armor(a, 0.6, 0.6, 0.6, -0.55, -0.55, 0.55), armor(c, 0.3, 0.3, 0.3, 0.55, 0.55, 0.9),
];
