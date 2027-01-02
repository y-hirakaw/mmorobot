import * as THREE from 'three';
import enemy from '../../data/enemies/layer.json';
import type { World } from '../../core/world';
import { LOWER, THICK, type Plate } from '../../core/plates';
import { damp } from '../../core/math';
import type { MechSpec } from '../../core/look';
import type { Rig, Shape } from '../frame';
import { held } from '../held';
import { asActor, MAIN_ONLY, overlay } from '../layers';
import type { Mech } from '../mechModel';
import { disc, join, loft, move, pair, rod, slab, type Tone, type V } from '../sculpt';
import { armor, box, solid, toon } from '../shapes';
import { cutaway } from '../stage';
import { skeleton } from './skeleton';

const { special: P } = enemy;
const PART = '#e08a34';
/** 床を起こす腕が載る桁の、ふだんの高さと、振りかぶる高さ */
const LOW = 0.95;
const HIGH = 2.5;
const STRIDE = 1.2;
const LIFT = 0.6;
const THIGH = 1.75;
const SHIN = 1.8;

export interface Paver {
  /** 桁を上げる（1）、打ち下ろす（-1）、すくい上げる（2）、戻す（0） */
  arm: number;
  /** その形でいる残り秒数。切れると 0 に戻る */
  left: number;
  /** びょう留めを構えている残り秒数と、撃った反動 */
  aim: number;
  kick: number;
}
export const paverOf = (m: Mech) => m.root.userData.paver as Paver;

const DOWN = new THREE.Vector3(0, -1, 0);
const beam = (tone: Tone, half: number, h: number, d: number) => loft(tone, [{ y: -half, w: h * 0.86, f: d * 0.43, e: 7 }, { y: -half + 0.14, w: h, f: d / 2, e: 7 }, { y: half - 0.14, w: h, f: d / 2, e: 7 }, { y: half, w: h * 0.86, f: d * 0.43, e: 7 }], 14).rotateZ(Math.PI / 2);

/**
 * 敷き手。幅の広い桁に、平たい爪と2つの槌を載せ、前の2本の柱に沿って上げ下げする。
 * 組みかけ（halfling.ts）と同じ槌、びょう打ち、測り目が、左右のそろった1つの体に収まっている
 */
export function body(spec: MechSpec): Mech {
  const k = skeleton(spec, { accent: PART, metal: '#dfe6cf' });
  const { parts } = k;
  k.put('core', parts.core,
    loft('main', [{ y: 1.9, w: 2.7, f: 0.75, b: 1.0, e: 6 }, { y: 2.7, w: 3.2, f: 0.95, b: 1.4, e: 6 }, { y: 4.2, w: 4.0, f: 1.0, b: 1.6, e: 6 }, { y: 4.95, w: 3.9, f: 0.9, b: 1.45, e: 6 }, { y: 5.2, w: 3.3, f: 0.7, b: 1.2, e: 6 }], 20).translate(0, 0, -0.4),
    loft('dark', [{ y: 1.55, w: 3.0, f: 0.62, b: 0.8, e: 6 }, { y: 2.05, w: 2.9, f: 0.7, b: 0.9, e: 6 }], 16).translate(0, 0, -0.5),
    // 前の2本の柱。桁が、これに沿って上下する
    ...pair(join([
      loft('frame', [{ y: 0.55, w: 0.42, f: 0.24, e: 6 }, { y: 5.3, w: 0.42, f: 0.24, e: 6 }], 10).translate(2.0, 0, 1.35),
      loft('dark', [{ y: 0.6, w: 0.16, f: 0.05, e: 6 }, { y: 5.2, w: 0.16, f: 0.05, e: 6 }], 8).translate(2.0, 0, 1.62),
      rod('frame', [1.5, 4.7, 0.2], [2.0, 4.7, 1.3], 0.22), rod('frame', [1.2, 2.3, 0.1], [2.0, 2.3, 1.3], 0.22),
    ])),
    move(beam('main', 2.35, 0.5, 0.5), 0, 5.3, 1.35),
    // びょう留めを載せる肩と、釣り合わせる反対の肩
    ...pair(loft('sub', [{ y: 4.3, w: 1.0, f: 0.75, e: 6 }, { y: 5.0, w: 1.25, f: 0.85, e: 6 }, { y: 5.25, w: 1.1, f: 0.7, e: 6 }], 14).translate(2.15, 0, -0.35)));
  for (const x of [1, 0, -1]) k.plate('core', parts.core, move(slab(x ? 'sub' : 'main', [[-0.48, 1.25], [0.48, 1.25], [0.48, -0.9], [0.3, -1.15], [-0.3, -1.15], [-0.48, -0.9]], 0.2), x * 1.08, 3.75, -1.92, 0.07, Math.PI));
  k.plate('core', parts.core, move(slab('main', [[-1.3, 0.75], [1.3, 0.75], [1.15, -0.55], [0.7, -0.9], [-0.7, -0.9], [-1.15, -0.55]], 0.2), 0, 3.75, 0.52));
  k.lamp(parts.core, new THREE.BoxGeometry(2.1, 0.14, 0.1), 0, 4.72, 0.56);
  for (const x of [-1, 1]) k.lamp(parts.core, new THREE.BoxGeometry(0.12, 1.5, 0.08), x * 0.54, 3.9, -2.1, 0.07);

  // 床を起こす腕。両端の槌で床を突き、平たい爪で板の縁をすくう
  const fork = parts.armR;
  fork.position.set(0, LOW, 1.9);
  const tine = loft('accent', [{ y: 0, w: 0.95, f: 0.16, b: 0.2, e: 7 }, { y: 1.9, w: 0.95, f: 0.13, b: 0.16, e: 7 }, { y: 2.55, w: 0.8, f: 0.05, b: 0.1, e: 7, c: 'metal' }, { y: 2.7, w: 0.7, f: 0.02, b: 0.05, e: 7, c: 'metal' }], 14).rotateX(Math.PI / 2);
  k.put('armR', fork,
    beam('accent', 2.5, 0.78, 0.62),
    ...[-1.4, 0, 1.4].map((x) => tine.clone().translate(x, -0.62, 0.15)),
    ...[-1.4, 0, 1.4].map((x) => loft('dark', [{ y: -0.72, w: 0.6, f: 0.2, e: 6 }, { y: 0.1, w: 0.6, f: 0.2, e: 6 }], 10).translate(x, 0, 0.32)),
    ...pair(join([
      loft('accent', [{ y: -0.62, w: 1.15, f: 0.78, e: 6 }, { y: -0.48, w: 1.3, f: 0.88, e: 6 }, { y: 0.62, w: 1.3, f: 0.88, e: 6 }, { y: 0.78, w: 1.1, f: 0.74, e: 6 }], 16),
      loft('dark', [{ y: -0.86, w: 1.0, f: 0.68, e: 6 }, { y: -0.6, w: 1.0, f: 0.68, e: 6 }], 16),
      move(slab('main', [[-0.4, 0.14], [0.4, 0.14], [0.4, -0.14], [-0.4, -0.14]], 0.07), 0, 0.15, 0.86),
    ]).translate(2.95, 0, 0.1)),
    ...pair(disc('metal', 0.34, 0.4, 'x', 'dark').translate(2.0, 0.1, -0.42)));

  // びょう留め。組みかけの物を大きくして、肩に据えた
  const gun = parts.armL;
  const GUN: V = [2.15, 5.5, -0.35];
  gun.position.set(...GUN);
  k.put('armL', gun,
    disc('metal', 0.5, 0.5, 'y', 'dark').translate(0, -0.05, 0),
    loft('accent', [{ y: -1.3, w: 1.2, f: 0.5, e: 6 }, { y: -1.1, w: 1.4, f: 0.6, e: 6 }, { y: 1.0, w: 1.4, f: 0.6, e: 6 }, { y: 1.2, w: 1.2, f: 0.5, e: 6 }], 16).rotateX(Math.PI / 2).translate(0, 0.72, 0.1),
    disc('dark', 0.72, 0.6, 'x', 'dark').translate(0, 0.35, -0.75),
    ...[-0.4, 0, 0.4].map((x) => loft('dark', [{ y: 0, w: 0.3, f: 0.15, e: 5 }, { y: 1.15, w: 0.24, f: 0.12, e: 5 }], 8).rotateX(Math.PI / 2).translate(x, 0.76, 1.2)),
    loft('metal', [{ y: 0, w: 1.25, f: 0.1, e: 6 }, { y: 0.16, w: 1.25, f: 0.1, e: 6 }], 10).rotateX(Math.PI / 2).translate(0, 1.38, -0.2));

  // 測り目。板の上から覗く、幅の広い1枚の目
  const eye = parts.head;
  eye.position.set(0, 5.2, -0.1);
  k.put('head', eye,
    loft('dark', [{ y: -0.6, w: 1.0, f: 0.5, e: 6 }, { y: 0.75, w: 0.8, f: 0.4, e: 6 }], 12),
    loft('accent', [{ y: 0.62, w: 2.1, f: 0.66, b: 0.5, e: 6 }, { y: 0.78, w: 2.4, f: 0.78, b: 0.56, e: 6 }, { y: 1.5, w: 2.4, f: 0.78, b: 0.56, e: 6 }, { y: 1.7, w: 2.0, f: 0.6, b: 0.44, e: 6 }], 18),
    move(slab('dark', [[-1.0, 0.24], [1.0, 0.24], [1.0, -0.24], [-1.0, -0.24]], 0.07), 0, 1.15, 0.76));
  for (const x of [-0.62, 0, 0.62]) k.lamp(eye, new THREE.BoxGeometry(0.34, 0.26, 0.08), x, 1.15, 0.85);

  // 脚。ひざを外へ開いて、低く踏ん張る
  const legs = [1, -1].map((x) => {
    const thigh = new THREE.Group();
    const upper = new THREE.Group();
    const lower = new THREE.Group();
    const foot = new THREE.Group();
    thigh.add(upper, lower, foot);
    parts.legs.add(thigh);
    k.put('legs', upper, disc('sub', 0.46, 0.9, 'x', 'dark'), loft('main', [{ y: -THIGH + 0.1, w: 0.8, f: 0.44, e: 6 }, { y: -0.9, w: 1.05, f: 0.58, e: 6 }, { y: -0.15, w: 0.95, f: 0.52, e: 6 }], 14));
    k.put('legs', lower, disc('frame', 0.4, 0.95, 'x', 'dark'), loft('frame', [{ y: -SHIN + 0.1, w: 0.5, f: 0.28, e: 6 }, { y: -0.2, w: 0.6, f: 0.34, e: 6 }], 12), loft('sub', [{ y: -1.35, w: 0.95, f: 0.55, b: 0.3, e: 6 }, { y: -0.45, w: 1.05, f: 0.6, b: 0.34, e: 6 }], 14));
    k.put('legs', foot, loft('dark', [{ y: -1.15, w: 1.25, f: 0.16, e: 6 }, { y: 1.25, w: 1.35, f: 0.16, e: 6 }], 14).rotateX(Math.PI / 2).translate(0, 0.17, 0), loft('main', [{ y: -0.95, w: 1.0, f: 0.2, e: 6 }, { y: -0.2, w: 1.15, f: 0.42, e: 6 }, { y: 1.0, w: 1.15, f: 0.18, e: 6 }], 14).rotateX(Math.PI / 2).translate(0, 0.42, 0), disc('frame', 0.3, 0.8, 'x', 'dark').translate(0, 0.62, -0.15));
    return { thigh, upper, lower, foot, x };
  });

  const paver: Paver = { arm: 0, left: 0, aim: 0, kick: 0 };
  let turn = 0;
  let high = LOW;
  const hip = new THREE.Vector3();
  const ankle = new THREE.Vector3();
  const knee = new THREE.Vector3();
  const pole = new THREE.Vector3();
  const way = new THREE.Vector3();
  /** もげた桁は長いので、斜めに刺さったまま止まらせず、床へ倒して寝かせる */
  let lain = 0;
  const top = new THREE.Vector3();
  const flat = new THREE.Vector3();
  const turnTo = new THREE.Quaternion();
  /** もげた部位が本体の足元に残らないよう、前か、落ちていく横へはじき、重ならない所まで離す */
  const shove = (o: THREE.Object3D, root: THREE.Object3D, clear: number, dt: number) => {
    const holder = o.parent;
    if (!holder || holder === k.body) return;
    const [s, c] = [Math.sin(root.rotation.y), Math.cos(root.rotation.y)];
    top.copy(holder.position).sub(root.position).setY(0);
    const far = top.length();
    if (far >= clear) return;
    // 後ろへは飛ばさない。柱と脚の間を通ってしまう
    flat.set(s, 0, c).multiplyScalar(1.2).addScaledVector(top, 1 / Math.max(1, far));
    if (flat.dot(top.set(s, 0, c)) < 0.4) flat.addScaledVector(top, 1);
    holder.position.addScaledVector(flat.normalize(), Math.min(clear - far, 20 * dt));
  };
  const settle = (root: THREE.Object3D, dt: number) => {
    const holder = fork.parent;
    shove(fork, root, 8.6, dt);
    if (!holder || holder === k.body || lain > 1.5) return;
    top.set(0, 1, 0).applyQuaternion(fork.getWorldQuaternion(turnTo));
    const rest = root.position.y + 0.95 * root.scale.y;
    if (!lain && holder.position.y > rest + 1.6) return;
    lain += dt;
    flat.set(0, Math.sign(top.y) || 1, 0);
    holder.quaternion.premultiply(turnTo.setFromUnitVectors(top, flat).slerp(new THREE.Quaternion(), 1 - damp(7, dt)));
    holder.position.y += (rest - holder.position.y) * damp(7, dt);
  };
  const side = (i: number) => ({ thigh: legs[i].thigh, shin: new THREE.Group(), foot: new THREE.Group() });
  const m = k.done(side(0), side(1), (mech, s, dt) => {
    mech.breath += dt;
    settle(mech.root, dt);
    shove(gun, mech.root, 5.2, dt);
    shove(eye, mech.root, 5.2, dt);
    const pace = Math.hypot(s.right, s.forward);
    const go = Math.min(1, pace / 2.5);
    const before = Math.floor(turn * 2);
    turn += ((s.forward < -0.5 ? -1 : 1) * pace * dt) / (STRIDE * 4 * 1.2);
    paver.left = Math.max(0, paver.left - dt);
    if (!paver.left) paver.arm = 0;
    paver.aim = Math.max(0, paver.aim - dt);
    paver.kick = Math.max(0, paver.kick - dt * 8);
    // 桁を上げる間は伸び上がり、突くときは腰ごと落とす
    const want = { 0: 0.12, 1: -0.12, 2: 0.02, [-1]: 0.55 }[paver.arm] ?? 0.12;
    mech.crouch += (want - mech.crouch) * damp(paver.arm < 0 ? 26 : 9, dt);
    k.body.position.y = -mech.crouch + Math.abs(Math.sin(turn * Math.PI * 2)) * 0.12 * go;
    k.body.rotation.x = paver.arm < 0 ? 0.07 : paver.arm === 1 ? -0.05 : 0;
    k.body.rotation.z = Math.sin(turn * Math.PI * 2) * 0.025 * go;
    parts.legs.position.y = -k.body.position.y;
    const level = paver.arm === 1 ? HIGH : paver.arm === 2 ? 2.1 : paver.arm < 0 ? LOW + 0.4 : LOW + Math.sin(mech.breath * 1.6) * 0.04;
    high += (level - high) * damp(paver.arm < 0 ? 44 : paver.arm === 2 ? 20 : 8, dt);
    // 桁は地面より下へ潜らせない
    fork.position.y = Math.max(high, 0.88 - k.body.position.y);
    fork.rotation.x += ((paver.arm === 2 ? -0.35 : 0) - fork.rotation.x) * damp(14, dt);
    gun.position.z = GUN[2] - paver.kick * 0.35;
    gun.rotation.x += ((paver.aim > 0 ? 0.1 : -0.06) - gun.rotation.x) * damp(9, dt);
    eye.position.y = 5.2 + (paver.arm === 1 ? 0.25 : 0);
    // 足は、着いている間は床の上で動かさず、体だけが進む
    const dir = Math.atan2(-s.right, s.forward * 1);
    for (const l of legs) {
      const u = (((turn + (l.x > 0 ? 0 : 0.5)) % 1) + 1) % 1;
      const back = u < 0.5;
      const at = (back ? 1 - u * 4 : (u - 0.5) * 4 - 1) * STRIDE * 0.6 * go;
      const sign = s.forward < -0.5 ? -1 : 1;
      hip.set(l.x * 1.25, 2.35 + k.body.position.y, -0.7);
      ankle.set(l.x * 2.15 + Math.sin(dir) * at * sign, 0.62 + (back ? 0 : Math.sin((u - 0.5) * Math.PI * 2) * LIFT * go), -0.85 + Math.cos(dir) * at * sign);
      l.foot.position.set(ankle.x, ankle.y - 0.62, ankle.z + 0.15);
      l.foot.rotation.y = l.x * 0.22;
      way.copy(ankle).sub(hip);
      const d = Math.min(way.length(), (THIGH + SHIN) * 0.99);
      way.normalize();
      pole.set(l.x * 1.1, 0.1, 0.75);
      pole.addScaledVector(way, -pole.dot(way)).normalize();
      const cos = (THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d);
      knee.copy(hip).addScaledVector(way, THIGH * cos).addScaledVector(pole, THIGH * Math.sqrt(Math.max(0, 1 - cos * cos)));
      l.upper.position.copy(hip);
      l.upper.quaternion.setFromUnitVectors(DOWN, pole.copy(knee).sub(hip).normalize());
      l.lower.position.copy(knee);
      l.lower.quaternion.setFromUnitVectors(DOWN, pole.copy(ankle).sub(knee).normalize());
    }
    return go > 0.3 && Math.floor(turn * 2) !== before;
  });
  m.root.userData.paver = paver;
  return Object.assign(m, { kneels: true, stumps: { armR: [0, 1.6, 1.5] as V, armL: [2.15, 5.35, -0.35] as V, head: [0, 5.25, -0.1] as V, legs: [1.25, 2.2, -0.7] as V }, stumpSize: { armR: 0.8, armL: 0.7, head: 0.6 } });
}

// ── 起こした板 ──

const RED = '#ff5a3c';
const TEAL = '#8ff7df';
/** 起きるのにかかる秒数。行き過ぎて、戻って止まる */
const RISE = 0.17;
/** 床の割れ目が残る秒数 */
const CRACK = 1.1;
const seen = new THREE.Vector3();
const back = new THREE.Quaternion();
const [W, H] = [P.half, P.h];

/** 立てた板。手前（-Z）が床の面、奥（+Z）が骨組みの裏。下の縁が蝶番 */
function slabGeo(): THREE.BufferGeometry[] {
  const face = '#6a7a6c';
  const cell = (x: number, w: number, y: number, h: number, c: string) => armor(c, w - 0.16, h - 0.16, 0.34, x, y, -0.38);
  return [
    box('#222d27', W * 2, H, 0.6, 0, H / 2, 0),
    ...[[-3, 3, 1.55, 3.1, face], [0, 3, 1.55, 3.1, '#606f63'], [3, 3, 1.55, 3.1, face], [-2.25, 4.5, 4.55, 2.9, '#606f63'], [2.25, 4.5, 4.55, 2.9, face]].map(([x, w, y, h, c]) => cell(x as number, w as number, y as number, h as number, c as string)),
    // 裏は、縦横の骨と、床下へ差さっていた足
    ...[-4.1, -1.4, 1.4, 4.1].map((x) => armor('#8fa085', 0.5, H - 0.1, 0.42, x, H / 2, 0.34)),
    ...[0.5, 2.9, 5.5].map((y) => armor('#7f8f76', W * 2 - 0.1, 0.42, 0.34, 0, y, 0.34)),
    ...[-2.75, 0, 2.75].map((x) => box('#141b17', 1.9, 1.5, 0.08, x, 4.2, 0.33)),
    ...[-3.2, 0, 3.2].map((x) => armor('#c9d2b8', 1.1, 0.5, 1.15, x, 0.28, 0)),
  ];
}
/** 留めたあとに付く、びょうの頭と、根元の突っ張り */
function pinGeo(): THREE.BufferGeometry[] {
  return [
    ...[-3.4, 0, 3.4].flatMap((x) => [1.1, 2.9, 4.7].map((y) => armor('#eef3da', 0.62, 0.62, 0.4, x, y, -0.68, 0.8, 0.9))),
    ...[-3.4, 3.4].flatMap((x) => [-1, 1].map((z) => armor('#dfe6cf', 0.4, 1.7, 1.5, x, 0.85, z * 1.0, 1, 0.3, z * -0.5))),
  ];
}
/** 床の四角い枠。中心が蝶番の側で、+Z へ伸びる */
const frameGeo = () => solid([box('#ffffff', W * 2, 0.04, 0.34, 0, 0, H - 0.17), ...[-1, 1].map((x) => box('#ffffff', 0.34, 0.04, H, x * (W - 0.17), 0, H / 2)), ...[-1, 1].map((x) => box('#ffffff', 0.2, 0.04, 2.2, x * (W - 1.5), 0, H - 1.6).rotateY(0))], new THREE.MeshBasicMaterial()).geometry;

/** これから板が立つ所の、薄い枠。床の印が自機に隠れても、高さで分かる */
const ghostGeo = () => solid([...[-1, 1].map((x) => box('#ffffff', 0.3, H, 0.3, x * (W - 0.15), H / 2, 0)), box('#ffffff', W * 2, 0.3, 0.3, 0, H - 0.15, 0), ...[-1, 1].map((x) => box('#ffffff', 0.12, H, 0.12, x * 1.5, H / 2, 0))], new THREE.MeshBasicMaterial()).geometry;
/** 印。先の尖った、くの字の矢印を2つ重ねる。+Y を指す。画面に正対させて使う */
const arrowGeo = () => solid([0, 1.1].flatMap((z) => [-1, 1].map((x) => box('#ffffff', 1.9, 0.1, 0.55).rotateY(x * 0.75).translate(x * 0.62, 0, z))).map((g) => g.rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial()).geometry;
/** はね上げる床のふちから立つ、低い幕 */
const skirtGeo = () => solid([box('#ffffff', W * 2, 1, 0.06, 0, 0.5, H), box('#ffffff', W * 2, 1, 0.06, 0, 0.5, 0), ...[-1, 1].map((x) => box('#ffffff', 0.06, 1, H, x * W, 0.5, H / 2))], new THREE.MeshBasicMaterial()).geometry;
/** 起きた板のまわりに走る、床の割れ目 */
const crackGeo = () => {
  const bits: THREE.BufferGeometry[] = [];
  const spike = (x: number, z: number, a: number, l: number) => {
    const g = new THREE.BufferGeometry();
    const at = (u: number, v: number) => [x + Math.cos(a) * u - Math.sin(a) * v, 0, z + Math.sin(a) * u + Math.cos(a) * v];
    // 途中で一度折れる
    g.setAttribute('position', new THREE.Float32BufferAttribute([...at(0, -0.55), ...at(l * 0.5, 0.5), ...at(0, 0.55), ...at(l * 0.42, 0.75), ...at(l * 0.5, 0.1), ...at(l, -0.35)], 3));
    bits.push(g);
  };
  for (let i = 0; i < 7; i++) spike(-W + 0.4 + i * 1.4, H, Math.PI / 2 + Math.sin(i * 2.3) * 0.5, 2.2 + (i % 3) * 1.1);
  for (let i = 0; i < 4; i++) for (const x of [-1, 1]) spike(x * W, 0.8 + i * 1.5, (x > 0 ? 0 : Math.PI) + Math.sin(i * 1.7 + x) * 0.5, 2 + ((i + 1) % 3));
  return join(bits);
};
/** 自機の胸の高さから、画面の横と縦へ離す長さ */
const ARROW = { y: 5.6, wide: 4.4, tall: 2.6 };

interface Entry { root: THREE.Group; ghost: THREE.Mesh; haze: THREE.Mesh; skirt: THREE.Mesh; arrow: THREE.Mesh; crack: THREE.Mesh; shade: THREE.Mesh; thin: THREE.MeshBasicMaterial; veil: THREE.MeshBasicMaterial; split: THREE.MeshBasicMaterial; lid: THREE.Group; slab: THREE.Mesh; mat: THREE.MeshToonMaterial; pins: THREE.Mesh; pit: THREE.Mesh; marks: THREE.Group; fill: THREE.Mesh; bar: THREE.Mesh; seam: THREE.Mesh; line: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial }

/** 起こした板の一覧を、そのまま形にする。毎コマ、描く前に土地の板を読む */
export class PlateView extends THREE.Group {
  private readonly pool: Entry[] = [];
  private geo: { ghost: THREE.BufferGeometry; arrow: THREE.BufferGeometry; skirt: THREE.BufferGeometry; crack: THREE.BufferGeometry; slab: THREE.BufferGeometry; pins: THREE.BufferGeometry; pit: THREE.BufferGeometry; frame: THREE.BufferGeometry } | null = null;
  constructor(private readonly world: () => World, private readonly where: (id: number) => { x: number; y?: number; z: number } | null, private readonly camera: THREE.Camera) {
    super();
    this.frustumCulled = false;
  }

  private entry(i: number): Entry {
    const old = this.pool[i];
    if (old) return old;
    this.geo ??= {
      slab: solid(slabGeo(), toon()).geometry, pins: solid(pinGeo(), toon()).geometry, frame: frameGeo(), ghost: ghostGeo(), arrow: arrowGeo(), skirt: skirtGeo(), crack: crackGeo(),
      pit: solid([box('#0e1411', W * 2 - 0.1, 0.02, H, 0, 0, H / 2), ...[-3, -1, 1, 3].map((x) => box('#34423a', 0.35, 0.03, H, x, 0.01, H / 2)), ...[1.5, 4.5].map((z) => box('#4d5d50', W * 2 - 0.1, 0.04, 0.3, 0, 0.01, z)), box('#8b9a80', W * 2 + 0.5, 0.16, 0.3, 0, 0.04, H + 0.1), ...[-1, 1].map((x) => box('#8b9a80', 0.3, 0.16, H + 0.4, x * (W + 0.1), 0.04, H / 2)), box('#5f6f60', W * 2 + 0.3, 0.2, 1.4, 0, 0.03, 0)], toon()).geometry,
    };
    const through = () => {
      // 自機とカメラのあいだに来た板は、建物と同じようにくり抜く。板は動くので、世界の座標に直して測る
      const m = cutaway(toon());
      const cut = m.onBeforeCompile;
      m.onBeforeCompile = (sh, r) => {
        cut.call(m, sh, r);
        sh.vertexShader = sh.vertexShader.replace('vAt = position;', 'vAt = (modelMatrix * vec4(position, 1.0)).xyz;');
        // 横に立つ板は欠けさせず、背中に付いた板は足元まで抜く
        sh.fragmentShader = sh.fragmentShader.replace('along < 0.86', 'along < 0.94').replace('< 7.5', '< 6.0');
      };
      return m;
    };
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material, shade = true) => Object.assign(new THREE.Mesh(g, m), { castShadow: shade, receiveShadow: shade, frustumCulled: false });
    const line = overlay(new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.95, depthWrite: false, fog: false }));
    const soft = overlay(new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.28, depthWrite: false, fog: false }));
    const plain = (opacity: number, color = RED) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const [thin, veil, split] = [overlay(plain(0.5)), overlay(plain(0.1)), plain(0.9, '#0a0f0c')];
    const mat = through();
    const e: Entry = {
      root: new THREE.Group(), lid: new THREE.Group(), slab: mesh(this.geo.slab, mat), mat, pins: mesh(this.geo.pins, through()), pit: mesh(this.geo.pit, toon(), false), marks: new THREE.Group(),
      fill: mesh(new THREE.PlaneGeometry(W * 2, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), soft, false), bar: mesh(new THREE.BoxGeometry(W * 2, 0.05, 0.7), line, false), seam: mesh(new THREE.PlaneGeometry(0.5, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), line, false), line, soft, thin, veil, split,
      ghost: mesh(this.geo.ghost, thin, false), haze: mesh(new THREE.PlaneGeometry(W * 2, H).translate(0, H / 2, 0), veil, false), skirt: mesh(this.geo.skirt, veil, false),
      // 矢印は、自機の陰になる側でも見えるよう、手前の物に隠さない
      arrow: mesh(this.geo.arrow, Object.assign(plain(0.9), { depthTest: false }), false), crack: mesh(this.geo.crack, split, false),
      shade: mesh(new THREE.PlaneGeometry(W * 2 + 0.5, 3).rotateX(-Math.PI / 2).translate(0, 0.14, -0.7), plain(0.42, '#050806'), false),
    };
    e.marks.add(e.ghost, e.haze, e.skirt);

    e.lid.add(e.slab, e.pins);
    // 建物の層では、くり抜いた所の奥行きが動く物に合わず、後ろの自機が欠ける
    asActor(e.lid);
    e.marks.add(mesh(this.geo.frame, line, false), e.fill, e.bar);
    e.marks.traverse((o) => o.layers.set(MAIN_ONLY));
    e.seam.layers.set(MAIN_ONLY);
    e.arrow.layers.set(MAIN_ONLY);
    e.arrow.renderOrder = 9;
    e.root.add(e.lid, e.pit, e.marks, e.crack, e.shade);
    this.add(e.root, e.seam, e.arrow);
    this.pool[i] = e;
    return e;
  }

  private show(e: Entry, p: Plate) {
    e.root.visible = true;
    e.root.position.set(p.x, 0, p.z);
    e.root.rotation.y = Math.atan2(p.ux, p.uz);
    e.root.scale.set(p.half / W, 1, 1);
    e.lid.scale.y = e.pit.scale.z = e.crack.scale.z = p.h / H;
    e.marks.children[0].scale.z = p.h / H;
    e.arrow.visible = false;
    const age = p.t - p.mark;
    const on = p.up;
    e.marks.visible = !on && !p.down;
    e.lid.visible = e.pit.visible = e.shade.visible = on;
    e.crack.visible = on && age < CRACK && !p.down;
    const from = this.where(p.by);
    e.seam.visible = e.marks.visible && !!from;
    if (e.marks.visible) {
      const k = Math.min(1, p.t / p.mark);
      // 起きる直前は、速く点滅する
      const lit = k < 0.72 || Math.sin(p.t * 46) > -0.1;
      for (const m of [e.line, e.soft]) m.color.set(p.by < 0 ? TEAL : RED);
      e.line.opacity = lit ? 0.95 : 0.35;
      const flip = p.role === 'flip';
      for (const m of [e.thin, e.veil]) m.color.copy(e.line.color);
      // 立つ枠は、起きる瞬間へ向けて濃くなる
      // 自機とカメラのあいだに立つ枠は、面を塗らない。画面の下が赤く埋まる
      const me = this.where(-1);
      const eye = this.camera.position;
      const near = !flip && !!me && (p.x - me.x) * (eye.x - me.x) + (p.z - me.z) * (eye.z - me.z) > 40;
      e.ghost.visible = e.haze.visible = !flip;
      e.skirt.visible = flip;
      e.ghost.scale.y = e.haze.scale.y = p.h / H;
      e.thin.opacity = (0.22 + 0.7 * k * k) * (lit ? 1 : 0.5) * (near ? 0.6 : 1);
      e.veil.opacity = flip ? 0.16 + 0.2 * k : (near ? 0 : 0.04 + 0.16 * k * k);
      e.skirt.scale.set(1, 0.8 + 2.8 * k, p.h / H);
      this.point(e, p, k, lit);
      e.marks.position.y = 0.16;
      e.fill.scale.z = Math.max(0.01, k * p.h);
      if (from) {
        // 起こす機械から、床の継ぎ目を伝って線が走る
        const [x, z] = [p.x - from.x, p.z - from.z];
        e.seam.position.set(from.x, 0.15, from.z);
        e.seam.rotation.y = Math.atan2(x, z);
        e.seam.scale.z = Math.max(0.01, Math.hypot(x, z) * Math.min(1, p.t / 0.28));
      }
      return;
    }
    if (!on) return;
    // 倒れるときは、初めゆっくり、終わりに速く
    const u = Math.min(1, age / RISE);
    const fall = p.down ? Math.min(1, p.down / (LOWER * 0.8)) ** 2 : 0;
    const over = u < 1 ? 1 - u * u * 1.08 : -0.08 * Math.exp(-(age - RISE) * 9) * Math.cos((age - RISE) * 30);
    // 留めていない板は、細かく揺れ続ける
    const loose = p.pinned || p.down ? 0 : Math.sin(age * 9) * 0.014;
    const lean = (p.down ? fall : over + loose) * (Math.PI / 2);
    e.lid.rotation.x = lean;
    e.lid.position.y = -0.44 * Math.sin(Math.max(0, lean));
    e.pit.position.y = 0.13;
    e.crack.position.y = 0.17;
    e.split.opacity = 0.9 * Math.min(1, (CRACK - age) * 2.5);
    e.shade.scale.z = Math.max(0.01, 1 - Math.abs(Math.sin(lean)));
    e.pins.visible = p.pinned;
    const most = p.hp * (p.pinned ? 1.6 : 1);
    const worn = p.block ? 1 - Math.max(0, p.block.hp! / most) : 0;
    e.mat.color.setScalar(1 - worn * 0.5);
  }

  /** 画面の外や、自機の後ろで起きる板へ、自機のまわりから矢印を向ける */
  private point(e: Entry, p: Plate, k: number, lit: boolean) {
    const me = this.where(-1);
    if (p.role !== 'wall' || p.by < 0 || !me) return;
    seen.set(p.x, p.h * 0.5, p.z).project(this.camera);
    if (seen.z < 1 && Math.abs(seen.x) < 0.82 && Math.abs(seen.y) < 0.82) return;
    // 床に寝かせると、低い視点からは潰れて読めない。画面に向けて立て、奥を上、手前を下にする
    const { quaternion: q } = this.camera;
    const beat = 1 + Math.sin(k * Math.PI * 5) * 0.06;
    seen.set(p.x - me.x, 0, p.z - me.z).applyQuaternion(back.copy(q).invert());
    const a = Math.atan2(seen.x, -seen.z);
    e.arrow.visible = true;
    e.arrow.quaternion.copy(q).multiply(back.setFromAxisAngle(seen.set(0, 0, 1), -a));
    e.arrow.position.copy(seen.set(Math.sin(a) * ARROW.wide * beat, Math.cos(a) * ARROW.tall * beat, 0).applyQuaternion(q)).add(seen.set(me.x, (me.y ?? 0) + ARROW.y, me.z));
    // 画面の端で切れたり、下の体力の欄に重なったりしない所まで寄せる
    seen.copy(e.arrow.position).project(this.camera);
    seen.x = Math.max(-0.82, Math.min(0.82, seen.x));
    seen.y = Math.max(-0.42, seen.y);
    e.arrow.position.copy(seen.unproject(this.camera));
    e.arrow.scale.setScalar(0.72);
    Object.assign(e.arrow.material as THREE.MeshBasicMaterial, { opacity: lit ? 0.55 + 0.4 * k : 0.3 });
  }

  /** 留める前の板どうしを結んでおく、細い光の糸（W62）。すべて留まると消える */
  private readonly threads: THREE.Mesh[] = [];
  private tieUp(list: Plate[]) {
    const open = list.filter((p) => p.by >= 0 && p.role === 'wall' && p.up && !p.down);
    let n = 0;
    for (let i = 1; i < open.length; i++) {
      const [a, b] = [open[i - 1], open[i]];
      if (a.by !== b.by || (a.pinned && b.pinned)) continue;
      // となり合う板の、いちばん近い上の角どうし
      const ends = [-1, 1].flatMap((q) => [-1, 1].map((k) => [[a.x + a.uz * a.half * q, a.h * 0.86, a.z - a.ux * a.half * q], [b.x + b.uz * b.half * k, b.h * 0.86, b.z - b.ux * b.half * k]]));
      const [from, to] = ends.sort((u, v) => Math.hypot(u[0][0] - u[1][0], u[0][2] - u[1][2]) - Math.hypot(v[0][0] - v[1][0], v[0][2] - v[1][2]))[0];
      const m = (this.threads[n] ??= this.thread());
      n++;
      m.visible = true;
      m.position.set(from[0], from[1], from[2]);
      m.scale.z = Math.max(0.3, Math.hypot(to[0] - from[0], to[2] - from[2]));
      m.rotation.y = Math.atan2(to[0] - from[0], to[2] - from[2]);
    }
    for (const m of this.threads.slice(n)) m.visible = false;
  }
  private thread() {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: '#d8f06a', fog: false }));
    m.layers.set(MAIN_ONLY);
    Object.assign(m.material, { depthWrite: false });
    overlay(m.material);
    this.add(m);
    return m;
  }

  override updateMatrixWorld(force?: boolean) {
    const list = this.world().plates ?? [];
    list.forEach((p, i) => this.show(this.entry(i), p));
    this.tieUp(list);
    for (const e of this.pool.slice(list.length)) e.root.visible = e.seam.visible = e.arrow.visible = false;
    super.updateMatrixWorld(force);
  }
}
/** 板1枚の厚み。欠片の大きさに使う */
export const SLAB = THICK * 2;
/** 崩れた板の欠片 */
export const shard = (w: number, h: number) => solid([armor('#6a7a6c', w, h, SLAB * 0.6, 0, 0, -0.1), box('#8fa085', w * 0.3, h * 0.9, SLAB * 0.5, w * 0.2, 0, 0.25)], toon());

export const gear = {
  armR: {
    /** 長い柄の先に、床の縁へ差し込む平たい舌を付けた梃 */
    pryBar: (r: Rig, S: Shape) => {
      held(r, S, 'R', join([
        loft('frame', [{ y: -1.5, w: 0.2, f: 0.1, e: 4 }, { y: 3.0, w: 0.28, f: 0.14, e: 4 }], 10), disc('metal', 0.17, 0.12, 'y').translate(0, -1.5, 0),
        // 支えになる太いこぶ。槌の側でもある
        loft('loot', [{ y: 2.4, w: 0.95, f: 0.5, b: 0.85, e: 6 }, { y: 2.55, w: 1.15, f: 0.6, b: 1.0, e: 6 }, { y: 3.45, w: 1.15, f: 0.6, b: 1.0, e: 6 }, { y: 3.65, w: 0.9, f: 0.5, b: 0.8, e: 6 }], 16),
        loft('dark', [{ y: 0, w: 0.75, f: 0.38, e: 6 }, { y: 0.28, w: 0.75, f: 0.38, e: 6 }], 14).rotateX(-Math.PI / 2).translate(0, 3.0, -0.95),
        // 先へ反った、幅の広い舌
        loft('loot', [{ y: 3.5, w: 1.0, f: 0.24, e: 7 }, { y: 4.6, w: 1.35, f: 0.17, z: 0.1, e: 7 }, { y: 5.6, w: 1.5, f: 0.11, z: 0.42, e: 7, c: 'metal' }, { y: 6.2, w: 1.4, f: 0.03, z: 0.75, e: 7, c: 'metal' }], 14),
        ...pair(move(slab('lootMark', [[-0.34, 0.1], [0.34, 0.1], [0.34, -0.1], [-0.34, -0.1]], 0.05), 0.6, 3.0, -0.2, 0, Math.PI / 2)),
      ]).rotateX(Math.PI / 2), 0, 0.42, 4.2);
      r.hold.R = 'sword';
    },
  },
  armL: {
    /** 前腕の下に槌、先に2本の平たい爪。槌で床を突いて板を起こす */
    floorLifter: (r: Rig, S: Shape) => {
      held(r, S, 'L', join([
        loft('loot', [{ y: -1.15, w: 0.8, f: 0.4, e: 6 }, { y: -0.95, w: 1.0, f: 0.5, e: 6 }, { y: 0.55, w: 1.0, f: 0.5, e: 6 }, { y: 0.75, w: 0.8, f: 0.4, e: 6 }], 16),
        ...pair(join([
          loft('lootMark', [{ y: 0.55, w: 0.4, f: 0.1, e: 7 }, { y: 1.9, w: 0.4, f: 0.08, e: 7 }, { y: 2.45, w: 0.32, f: 0.02, e: 7, c: 'metal' }], 12).translate(0.32, 0, 0.28),
          rod('metal', [0.58, -0.85, 0.05], [0.58, 0.75, 0.05], 0.09), disc('dark', 0.2, 0.24, 'x', 'metal').translate(0.58, -0.85, 0.05),
        ])),
        // 床を突く槌
        loft('dark', [{ y: 0.42, w: 0.66, f: 0.34, e: 6 }, { y: 0.7, w: 0.66, f: 0.34, e: 6 }], 14).rotateX(Math.PI / 2).translate(0, 0.05, 0),
        loft('loot', [{ y: 0.66, w: 0.95, f: 0.5, e: 6 }, { y: 0.78, w: 1.1, f: 0.58, e: 6 }, { y: 1.35, w: 1.1, f: 0.58, e: 6 }, { y: 1.47, w: 0.92, f: 0.48, e: 6 }], 16).rotateX(Math.PI / 2).translate(0, 0.05, 0),
        move(slab('lootMark', [[-0.3, 0.5], [0.3, 0.5], [0.3, -0.5], [-0.3, -0.5]], 0.07), 0, -0.2, -0.48, 0, Math.PI),
      ]).rotateX(Math.PI / 2), 0.4, 0.25, 2.1);
    },
  },
};

/** 起こした床板。びょうの頭が残る、角の欠けた板 */
export const mat = ([a, b, c]: string[]) => [
  armor(a, 1.9, 0.26, 1.4, 0, 0, 0, 0.97), armor(b, 0.9, 0.16, 0.62, -0.42, 0.2, 0.3, 0.95), armor(b, 0.8, 0.16, 0.62, 0.48, 0.2, 0.3, 0.95), armor(b, 1.75, 0.16, 0.6, 0, 0.2, -0.36, 0.95),
  ...[[-0.75, -0.36], [0.75, -0.36], [-0.75, 0.3], [0.78, 0.3]].map(([x, z]) => box(c, 0.16, 0.12, 0.16, x, 0.34, z)),
];
