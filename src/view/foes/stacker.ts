import * as THREE from 'three';
import { SIDE } from '../../core/foes/stacker';
import { damp } from '../../core/math';
import type { MechSpec } from '../../core/look';
import type { Rig, Shape } from '../frame';
import { held } from '../held';
import type { Mech } from '../mechModel';
import { cable, join, loft, move, pair, shell, slab, type Tone } from '../sculpt';
import { armor } from '../shapes';
import { skeleton } from './skeleton';
import { Loose } from './titan';
import stacker from '../../data/enemies/stacker.json';

const H = SIDE / 2;
const calmTone = new THREE.Color('#4aa9a8');
const keyTone = new THREE.Color('#ff9a3c');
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
const clamp = (skin: Tone = 'main', tip: Tone = 'sub') => {
  const leaf = () => slab(skin, [[-1.5, 0.12], [-0.75, -0.62], [-0.1, -1.5], [0.12, -1.5], [0.12, 0.12], [-1.5, 0.12]], 0.14);
  const mark = () => move(slab(tip, [[-0.84, -0.06], [-0.5, -0.4], [-0.06, -0.84], [-0.06, -0.06]], 0.08), 0, 0, 0.1);
  const face = () => join([leaf(), mark()]);
  // 水から張り出す大きさにして、つまんでいる所だと分かるようにする
  return join([face(), face().rotateY(Math.PI / 2).scale(1, 1, -1), face().rotateX(-Math.PI / 2).scale(1, 1, -1), loft('dark', [{ y: -0.2, w: 0.44, f: 0.22, e: 6 }, { y: 0.16, w: 0.44, f: 0.22, e: 6 }, { y: 0.24, w: 0.3, f: 0.15, e: 6 }], 8)]).scale(1.3, 1.3, 1.3);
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
  const sweep = new Loose(bar, new THREE.MeshBasicMaterial({ color: '#ffd08a', transparent: true, opacity: 0.55, depthWrite: false, fog: false }), 0);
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
    for (const c of corners) c.o.position.copy(c.at).multiplyScalar(H * (1.01 + wob * 0.25));
    const warn = mem.phase === 2 && mem.slot === 0 && mem.pile === 1;
    // 倒れきるまで消さない
    const band = warn || (mem.phase === 3 && mem.slot === 0);
    edge.show(band);
    sweep.show(band);
    if (band) {
      const wide = SIDE * s * P.width * 2;
      const t = warn ? Math.min(1, 1 - mem.left / P.stand) : 1;
      at4.makeRotationY(mem.aim).setPosition(mem.x, mem.ground + 0.1, mem.z);
      edge.matrix.copy(at4).multiply(size4.makeScale(wide, 0.02, mem.high));
      // 満ちきったら倒れる
      sweep.matrix.copy(at4).setPosition(mem.x, mem.ground + 0.14, mem.z).multiply(size4.makeScale(wide * 0.9, 0.02, Math.max(0.01, mem.high * t)));
    }
    // 塔のいちばん下は、撃つと崩れる所。倒れきるまで橙のまま脈打つ（マガネが重ねて見せる印）
    const key = mem.slot === 0 && mem.pile === 1 && mem.phase >= 1 && mem.phase <= 3 ? 0.85 + 0.15 * Math.sin(mech.breath * 16) : 0;
    wet.color.copy(calmTone).lerp(keyTone, key);
    wet.opacity = 0.8 + Math.min(0.2, Math.abs(wob));
    return false;
  });
  m.root.add(edge, sweep);
  m.root.userData.stack = stack;
  for (const list of Object.values(m.plates)) for (const p of list) p.userData.keep = true;
  return Object.assign(m, { kneels: true, limbs: corners.map((c) => c.o) });
}

/** 爪で抱えた水。水は角を落とした塊で、外から曲がった爪がつかむ */
const gripped = (w: number, h: number, claws: number[]) => join([
  loft('lootMark', [{ y: -h * 0.5, w: w * 0.62, f: w * 0.31, e: 4 }, { y: -h * 0.34, w, f: w * 0.5, e: 5 }, { y: h * 0.3, w, f: w * 0.5, e: 5 }, { y: h * 0.5, w: w * 0.6, f: w * 0.3, e: 4 }], 20),
  ...claws.flatMap((a) => {
    // 根元、外へ張る所、先で内へ曲がる所の3枚
    const g = join([
      move(slab('loot', [[-0.16, -0.3], [0.16, -0.3], [0.2, 0.3], [-0.2, 0.3]].map(([x, y]) => [x * w, y * h] as [number, number]), 0.12 * w, [0.4, 0.05]), 0, -h * 0.28, w * 0.5),
      move(slab('loot', [[-0.2, -0.28], [0.2, -0.28], [0.12, 0.3], [0, 0.46], [-0.12, 0.3]].map(([x, y]) => [x * w, y * h] as [number, number]), 0.1 * w, [0.4, 0.05]), 0, h * 0.24, w * 0.46, -0.34),
      move(slab('dark', [[-0.05, -0.2], [0.05, -0.2], [0.03, 0.34], [-0.03, 0.34]].map(([x, y]) => [x * w, y * h] as [number, number]), 0.06 * w), 0, h * 0.1, w * 0.6, -0.16),
    ]);
    return [g.rotateY(a)];
  }),
]);
/** 四角い水と、外を向いた角の金具。敵の体をそのまま小さくした物 */
const pinched = (h: number) => join([
  loft('lootMark', [{ y: -h * 0.94, w: h * 1.7, f: h * 0.85, e: 6 }, { y: -h * 0.8, w: h * 1.9, f: h * 0.95, e: 7 }, { y: h * 0.8, w: h * 1.9, f: h * 0.95, e: 7 }, { y: h * 0.94, w: h * 1.7, f: h * 0.85, e: 6 }], 20),
  // 鏡写しにすると面が裏返るので、縦の軸で回して外側の4つの角へ
  ...[0, -Math.PI / 2].flatMap((a) => [0, Math.PI].map((z) => {
    const g = clamp('loot', 'dark').scale(h * 0.46, h * 0.46, h * 0.46).translate(h, h, h);
    if (z) g.rotateX(Math.PI / 2);
    return a ? (z ? g.rotateX(Math.PI / 2) : g.rotateX(-Math.PI / 2)) : g;
  })),
]);
export const gear = {
  armL: {
    // 角水投げ。短い筒の先で、4本の爪が水の塊をつかむ
    cubeHurler: (r: Rig, S: Shape) => held(r, S, 'L', join([
      loft('loot', [{ y: -0.8, w: 0.5, f: 0.25, e: 5 }, { y: -0.6, w: 0.76, f: 0.38, e: 5 }, { y: -0.1, w: 0.8, f: 0.4, e: 5 }, { y: -0.06, w: 0.6, f: 0.3, e: 5, c: 'dark' }, { y: 0.2, w: 0.6, f: 0.3, e: 5, c: 'dark' }, { y: 0.24, w: 0.84, f: 0.42, e: 5, c: 'lootMark' }, { y: 0.34, w: 0.84, f: 0.42, e: 5, c: 'lootMark' }], 16),
      move(gripped(0.74, 0.9, [0.785, 2.356, 3.927, 5.498]), 0, 0.82, 0),
      ...pair(cable('dark', [0.3, -0.6, -0.2], [0.38, 0.2, -0.26], [0.14, 0, -0.1], 0.06)),
    ]).rotateX(Math.PI / 2), 0.5, 0.2, 1.6),
  },
  shoulder: {
    // 角留めの肩。肩の外へ張り出した四角い水を、敵と同じ角の金具で留める
    cornerGuard: (r: Rig, S: Shape) => r.both('shoulder',
      move(shell('loot', [{ y: -0.2, w: 0.6, f: 0.46 }, { y: 0.12, w: 0.58, f: 0.44 }, { y: 0.3, w: 0.34, f: 0.26 }], 18), 0.16, 0.14, 0, 0, 0, -0.1),
      move(pinched(0.42), 0.5 * S.limb, 0.3, 0, 0, 0, -0.3),
    ),
  },
};

/** 素材の絵。角の金具が2つ残った、四角い水のかけら */
export const mat = ([a, b, c]: string[]): THREE.BufferGeometry[] => [
  armor(b, 1.4, 1.4, 1.4, 0, 0, 0, 0.96, 0.96), armor(a, 0.6, 0.6, 0.6, 0.55, 0.55, 0.55), armor(a, 0.6, 0.6, 0.6, -0.55, -0.55, 0.55), armor(c, 0.3, 0.3, 0.3, 0.55, 0.55, 0.9),
];
