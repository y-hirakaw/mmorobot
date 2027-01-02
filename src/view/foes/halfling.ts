import * as THREE from 'three';
import { damp } from '../../core/math';
import type { MechSpec } from '../../core/look';
import type { Rig, Shape } from '../frame';
import { held } from '../held';
import { asActor } from '../layers';
import type { Mech } from '../mechModel';
import { disc, join, loft, move, pair, rod, slab } from '../sculpt';
import { armor, box } from '../shapes';
import { skeleton } from './skeleton';

/** 部位を付ける所 */
const SOCKET = { armR: [-1.75, 4.1, 0.1], armL: [1.75, 4.1, 0.1], head: [0, 5.35, 0] } as const;
type Slot = keyof typeof SOCKET;
const SLOTS: Slot[] = ['armR', 'armL', 'head'];

export interface Half {
  /** いま付いている部位 */
  has: Record<Slot, boolean>;
  /** 付け始めてからの秒数と、かかる秒数 */
  fit: { slot: Slot; t: number; time: number; /** 付けるのではなく、外している */ off?: boolean } | null;
  /** 抱えている部品を1つ出し、受け口まで運び始める */
  bring(slot: Slot, time: number): void;
  /** 付いている部位を外し、腹の下へしまい始める。付けるときの逆回し */
  take(slot: Slot, time: number): void;
  /** 外すのをやめて、元へ戻す */
  keep(): void;
  /** 外し終えた。断面は残らない */
  shed(slot: Slot): void;
  /** 槌を引く（1）、打ち下ろす（-1）、戻す（0） */
  hammer: number;
  kick: number;
  /** ひざを折って身をかがめる（0〜1）。第4話で、寝ている機体の部位を外す間 */
  squat: number;
  grow(slot: Slot): void;
}
export const halfOf = (m: Mech) => m.root.userData.half as Half;

/** 四角い拍子木のような槌。太い筒で打ち出す */
const hammer = () => join([
  disc('metal', 0.42, 0.9, 'x', 'dark').translate(-0.3, 0, 0),
  loft('frame', [{ y: -1.5, w: 0.62, f: 0.31, e: 5 }, { y: 0.5, w: 0.74, f: 0.37, e: 5 }]).translate(-0.75, 0, 0),
  loft('accent', [{ y: -3.1, w: 1.5, f: 0.95, e: 6 }, { y: -2.9, w: 1.7, f: 1.05, e: 6 }, { y: -1.7, w: 1.7, f: 1.05, e: 6 }, { y: -1.5, w: 1.4, f: 0.9, e: 6 }], 16).translate(-0.75, 0, 0.1),
  loft('dark', [{ y: -3.35, w: 1.3, f: 0.82, e: 6 }, { y: -3.08, w: 1.3, f: 0.82, e: 6 }], 16).translate(-0.75, 0, 0.1),
  move(slab('main', [[-0.5, 0.14], [0.5, 0.14], [0.5, -0.14], [-0.5, -0.14]], 0.08), -0.75, -2.3, 1.16),
]);
/** びょう打ち。太い弾倉の輪と、短く角張った口が3つ */
const riveter = () => join([
  disc('metal', 0.38, 0.8, 'x', 'dark').translate(0.3, 0, 0),
  armorish(1.1, 1.0, 2.2).translate(0.8, -0.1, 0.5),
  disc('dark', 0.85, 0.55, 'x', 'dark').translate(0.8, -0.85, 0.1),
  ...[-0.3, 0, 0.3].map((x) => loft('dark', [{ y: 0, w: 0.24, f: 0.12, e: 5 }, { y: 1.1, w: 0.2, f: 0.1, e: 5 }], 8).rotateX(Math.PI / 2).translate(0.8 + x, 0.05, 1.6)),
]);
const armorish = (w: number, h: number, d: number) => loft('accent', [{ y: -d / 2, w: w * 0.86, f: h * 0.43, e: 6 }, { y: -d / 2 + 0.15, w, f: h / 2, e: 6 }, { y: d / 2 - 0.15, w, f: h / 2, e: 6 }, { y: d / 2, w: w * 0.86, f: h * 0.43, e: 6 }], 14).rotateX(Math.PI / 2);
/** 測り目。横に長い箱に、3つの目 */
const gauge = () => join([
  loft('dark', [{ y: 0, w: 0.5, f: 0.25, e: 5 }, { y: 0.5, w: 0.4, f: 0.2, e: 5 }]),
  loft('accent', [{ y: 0.45, w: 1.9, f: 0.5, e: 6 }, { y: 0.6, w: 2.1, f: 0.56, e: 6 }, { y: 1.15, w: 2.1, f: 0.56, e: 6 }, { y: 1.3, w: 1.8, f: 0.46, e: 6 }], 16),
  move(slab('dark', [[-0.85, 0.2], [0.85, 0.2], [0.85, -0.2], [-0.85, -0.2]], 0.06), 0, 0.88, 0.57),
]);

/** ひざの高さ（股から） */
const KNEE = -1.4;
/** かがんだときに下がる高さ。core/foes/halfling.ts の当たりの高さとそろえる */
const LOW = 1.35;

/** 組みかけ。梁だけの箱が、太い4本の脚で歩く。付ける間だけ、受け口が光る */
export function body(spec: MechSpec): Mech {
  const k = skeleton(spec, { accent: '#e08a34', metal: '#dfe6cf' });
  // 胴。角柱を組んだ籠と、中に見える芯
  const posts = [-1, 1].flatMap((x) => [-1, 1].map((z) => rod('frame', [x * 1.25, 2.5, z * 0.95], [x * 1.25, 5.1, z * 0.95], 0.17)));
  k.put('core', k.parts.core, ...posts,
    ...[2.55, 5.1].map((y) => loft('main', [{ y: y - 0.2, w: 3.0, f: 1.25, e: 7 }, { y: y + 0.2, w: 3.0, f: 1.25, e: 7 }], 16)),
    loft('sub', [{ y: 2.7, w: 1.5, f: 0.7, e: 5 }, { y: 3.0, w: 1.7, f: 0.8, e: 5 }, { y: 4.5, w: 1.7, f: 0.8, e: 5 }, { y: 4.9, w: 1.3, f: 0.6, e: 5 }], 14),
    ...[3.25, 3.75, 4.25].map((y) => loft('dark', [{ y, w: 1.78, f: 0.84, e: 5 }, { y: y + 0.14, w: 1.78, f: 0.84, e: 5 }], 14)));
  for (const z of [-1, 1]) k.plate('core', k.parts.core, move(slab('main', [[-1.0, 0.85], [1.0, 0.85], [1.0, -0.2], [0.5, -0.75], [-0.5, -0.75], [-1.0, -0.2]], 0.16), 0, 4.0, z * 1.14, 0, z < 0 ? Math.PI : 0));

  const rings = Object.fromEntries(SLOTS.map((s) => {
    const [x, y, z] = SOCKET[s];
    const o = new THREE.Group();
    const g = new THREE.TorusGeometry(0.5, 0.11, 4, 8);
    k.lamp(o, g, 0, 0, 0, s === 'head' ? Math.PI / 2 : 0, s === 'head' ? 0 : Math.PI / 2);
    o.position.set(x * 0.98, y, z);
    k.parts.core.add(o);
    return [s, o];
  })) as Record<Slot, THREE.Group>;

  const legs = [-1, 1].flatMap((x) => [-1, 1].map((z) => {
    const hip = new THREE.Group();
    hip.position.set(x * 1.15, 2.6, z * 0.75);
    k.put('legs', hip, disc('metal', 0.34, 0.5, 'x', 'dark'), loft('main', [{ y: -1.5, w: 0.62, f: 0.34, e: 6 }, { y: -0.2, w: 0.78, f: 0.42, e: 6 }], 12), disc('metal', 0.26, 0.62, 'x', 'dark').translate(0, KNEE, 0));
    // ひざから下。歩くときは伸ばしたまま、かがむときだけ折る
    const knee = new THREE.Group();
    knee.position.y = KNEE;
    hip.add(knee);
    k.put('legs', knee, loft('frame', [{ y: -2.35 - KNEE, w: 0.4, f: 0.22, e: 5 }, { y: 0, w: 0.44, f: 0.24, e: 5 }], 10));
    const foot = new THREE.Group();
    foot.position.y = -2.35 - KNEE;
    knee.add(foot);
    k.put('legs', foot, loft('dark', [{ y: -0.25, w: 0.95, f: 0.55, e: 6 }, { y: 0.05, w: 0.8, f: 0.46, e: 6 }], 12));
    return { hip, knee, foot, x, z, step: (x * z > 0 ? 0 : 0.5) };
  }));
  const side = (x: number) => {
    const thigh = new THREE.Group();
    thigh.add(...legs.filter((l) => l.x === x).map((l) => l.hip));
    k.parts.legs.add(thigh);
    return { thigh, shin: new THREE.Group(), foot: new THREE.Group() };
  };

  let mech: Mech;
  const make = (s: Slot, part: 'core' | Slot) => {
    const [x, y, z] = SOCKET[s];
    const o = new THREE.Group();
    o.position.set(x, y, z);
    k.put(part, o, s === 'armR' ? hammer() : s === 'armL' ? riveter() : gauge());
    if (s === 'head') for (const dx of [-0.55, 0, 0.55]) k.lamp(o, new THREE.BoxGeometry(0.26, 0.2, 0.06), dx, 0.88, 0.66);
    return o;
  };
  /** 付ける途中の部品。腹の下から出て、外を回り、最後に受け口へはまる */
  const coming: Partial<Record<Slot, THREE.Group>> = {};
  const FROM = new THREE.Vector3(0, 1.3, 2.6);
  const way = new THREE.Vector3();
  const half: Half = {
    has: { armR: false, armL: false, head: false }, fit: null, hammer: 0, kick: 0, squat: 0,
    bring(slot, time) {
      half.fit = { slot, t: 0, time };
      half.hammer = 0;
      if (!coming[slot]) k.body.add(coming[slot] = asActor(make(slot, 'core')) as THREE.Group);
    },
    take(slot, time) {
      half.bring(slot, time);
      half.fit!.off = true;
      mech.parts[slot].visible = false;
    },
    keep() {
      if (half.fit?.off) mech.parts[half.fit.slot].visible = true;
      half.fit = null;
    },
    shed(slot) {
      half.fit = null;
      half.has[slot] = false;
      mech.parts[slot].removeFromParent();
      mech.parts[slot] = new THREE.Group();
    },
    grow(s) {
      const old = mech.parts[s];
      old.removeFromParent();
      const o = make(s, s);
      mech.parts[s] = o;
      k.body.add(asActor(o));
      half.has[s] = true;
    },
  };
  let pull = 0;
  let turn = 0;
  mech = k.done(side(1), side(-1), (m, s, dt) => {
    m.breath += dt;
    const speed = Math.hypot(s.right, s.forward);
    const before = Math.floor(turn * 2);
    turn += (s.forward < 0 ? -1 : 1) * speed * dt / 7;
    const go = Math.min(1, speed / 4);
    for (const l of legs) {
      const a = (turn + l.step) * Math.PI * 2;
      // 前の脚は前へ、後ろの脚は後ろへ、ひざを張り出す
      const fold = half.squat * l.z;
      l.hip.rotation.x = Math.sin(a) * 0.5 * go - fold * 1.12;
      l.knee.rotation.x = fold * 1.95;
      l.foot.rotation.x = -fold * 0.83;
      l.hip.position.y = 2.6 + Math.max(0, Math.cos(a)) * 0.4 * go;
    }
    // 付けている間は腰を落とす
    const low = half.fit ? 1 : 0;
    m.crouch += (low * 0.7 - m.crouch) * damp(9, dt);
    k.body.rotation.x = half.squat * 0.36;
    k.body.position.y = -m.crouch - half.squat * LOW + Math.abs(Math.sin(turn * Math.PI * 2)) * 0.16 * go;
    for (const r of SLOTS) {
      const now = half.fit?.slot === r ? half.fit : null;
      // 空いた受け口は、付けている間だけ光る。光り続けると、撃てる所に見える
      rings[r].visible = !!now;
      if (now) rings[r].scale.setScalar(1.15 + 0.35 * Math.sin(now.t * 26));
      const o = coming[r];
      if (!o) continue;
      o.visible = !!now;
      if (!now) continue;
      const u = now.off ? 1 - Math.min(1, now.t / now.time) : Math.min(1, now.t / now.time);
      // 0.75 までに外側へ回し、少し止めてから、一気にはめる
      const out = Math.min(1, u / 0.7);
      const push = Math.max(0, (u - 0.86) / 0.14) ** 2;
      const [x, y, z] = SOCKET[r];
      const gap = (1 - push) * 1.7;
      way.set(x + Math.sign(x) * gap, y + (x ? 0 : gap), z + 0.1);
      const e = out * out * (3 - 2 * out);
      o.position.lerpVectors(FROM, way, e);
      o.position.x += Math.sign(x) * Math.sin(e * Math.PI) * 1.2;
      o.position.z += Math.sin(e * Math.PI) * 0.8;
      o.rotation.set(0, (1 - e) * 2.6, (1 - e) * 1.2);
      o.scale.setScalar(0.45 + 0.55 * Math.min(1, out * 1.6));
    }
    if (half.fit && (half.fit.t += dt) > half.fit.time + 0.3) half.keep();
    pull += (half.hammer - pull) * damp(half.hammer < 0 ? 34 : 10, dt);
    m.parts.armR.rotation.x = half.has.armR ? -half.squat * 1.25 - pull * (pull > 0 ? 1.9 : 0.9) * (1 - half.squat * 0.45) : 0;
    half.kick = Math.max(0, half.kick - dt * 7);
    m.parts.armL.position.z = SOCKET.armL[2] - half.kick * 0.5;
    return go > 0.3 && Math.floor(turn * 2) !== before;
  });
  mech.root.userData.half = half;
  const at = (s: Slot, n: number): [number, number, number] => [SOCKET[s][0] * n, SOCKET[s][1], SOCKET[s][2]];
  const begin: Mech['begin'] = (has) => SLOTS.forEach((s) => has(s) && half.grow(s));
  return Object.assign(mech, { begin, kneels: true, stumps: { armR: at('armR', 0.9), armL: at('armL', 0.9), head: at('head', 1), legs: [1, 2.5, 0] as [number, number, number] }, stumpSize: { armR: 0.6, armL: 0.6, head: 0.5 } });
}

export const gear = {
  armR: {
    /** 組みかけの槌に、握りを付けた物 */
    press: (r: Rig, S: Shape) => {
      held(r, S, 'R', join([
        loft('frame', [{ y: -1.2, w: 0.2, f: 0.1, e: 4 }, { y: 3.4, w: 0.26, f: 0.13, e: 4 }], 10), disc('metal', 0.15, 0.1, 'y').translate(0, -1.2, 0),
        loft('loot', [{ y: 2.9, w: 1.2, f: 0.95, e: 6 }, { y: 3.1, w: 1.45, f: 1.15, e: 6 }, { y: 4.3, w: 1.45, f: 1.15, e: 6 }, { y: 4.5, w: 1.2, f: 0.95, e: 6 }], 16),
        ...[0, Math.PI].map((a) => loft('dark', [{ y: 0, w: 0.95, f: 0.5, e: 6 }, { y: 0.35, w: 0.95, f: 0.5, e: 6 }], 14).rotateX(Math.PI / 2).translate(0, 3.7, 1.05).rotateY(a)),
        ...pair(move(slab('accent', [[-0.3, 0.1], [0.3, 0.1], [0.3, -0.1], [-0.3, -0.1]], 0.05), 0.74, 3.7, 0, 0, Math.PI / 2)),
      ]).rotateX(Math.PI / 2), 0, 0.42, 4.2);
      r.hold.R = 'sword';
    },
  },
  armL: {
    /** びょう打ち。3つの口から順に打つ */
    riveter: (r: Rig, S: Shape) => {
      held(r, S, 'L', join([
        loft('loot', [{ y: -1.0, w: 0.72, f: 0.36, e: 6 }, { y: -0.85, w: 0.86, f: 0.43, e: 6 }, { y: 0.8, w: 0.86, f: 0.43, e: 6 }, { y: 0.95, w: 0.7, f: 0.35, e: 6 }], 14),
        ...[-0.24, 0, 0.24].map((x) => loft('dark', [{ y: 0.9, w: 0.18, f: 0.09, e: 5 }, { y: 1.9, w: 0.16, f: 0.08, e: 5 }], 8).translate(x, 0, 0)),
        disc('lootMark', 0.62, 0.42, 'x', 'dark').translate(0, 0, -0.66), ...pair(rod('metal', [0.36, -0.6, 0.2], [0.36, 0.7, 0.2], 0.05)),
      ]).rotateX(Math.PI / 2), 0.45, 0.2, 1.9);
    },
  },
};

/** 組み残し。びょうの残った梁の切れ端 */
export const mat = ([a, b, c]: string[]) => [
  armor(a, 1.7, 0.5, 0.5, 0, 0.1, 0, 0.94), armor(b, 0.5, 0.5, 1.5, -0.45, 0.45, 0.1, 0.94),
  ...[-0.6, 0, 0.6].map((x) => box(c, 0.16, 0.14, 0.16, x, 0.42, 0)),
];
