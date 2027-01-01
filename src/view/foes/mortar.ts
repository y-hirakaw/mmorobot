import * as THREE from 'three';
import type { MechSpec } from '../../core/look';
import { clamp, damp, lerp, wrapAngle } from '../../core/math';
import type { Rig, Shape } from '../frame';
import { held } from '../held';
import type { Mech } from '../mechModel';
import type { Motion } from '../mechMotion';
import { cable, disc, join, loft, move, nozzle, pair, rod, shell, slab } from '../sculpt';
import { armor, axle, box } from '../shapes';
import { forge, wall } from './forge';

/** 転輪。履帯はこの外側をぴんと張って回る。z は前後、y は高さ */
const WHEELS = [{ z: 3.15, y: 1.42, r: 0.72 }, { z: 1.85, y: 0.66, r: 0.5 }, { z: 0.62, y: 0.62, r: 0.46 }, { z: -0.62, y: 0.62, r: 0.46 }, { z: -1.85, y: 0.66, r: 0.5 }, { z: -3.15, y: 1.3, r: 0.68 }];
const SHOES = 34;
/** 履板1枚ぶんの動きを、何コマに分けて見せるか */
const FRAMES = 4;
const WIDE = 1.25;
/** 砲塔の付け根の高さと、砲身を寝かせた角度、起こした角度 */
const RING = 2.95;
const LOW = 0.5;
const HIGH = 1.16;

/** 車輪の外側をつなぐ輪（凸包）を、同じ長さに区切る */
function beltPath(n: number, wheels = WHEELS, gap = 0.1): { z: number; y: number; a: number }[] {
  const pts = wheels.flatMap((w) => Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return [w.z + Math.cos(a) * (w.r + gap), w.y + Math.sin(a) * (w.r + gap)];
  })).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const half = (list: number[][]) => list.reduce<number[][]>((h, p) => {
    while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (p[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (p[0] - h[h.length - 2][0]) <= 0) h.pop();
    return [...h, p];
  }, []).slice(0, -1);
  const hull = [...half(pts), ...half([...pts].reverse())];
  const len = hull.map((p, i) => Math.hypot(hull[(i + 1) % hull.length][0] - p[0], hull[(i + 1) % hull.length][1] - p[1]));
  const all = len.reduce((a, b) => a + b, 0);
  return Array.from({ length: n }, (_, k) => {
    let s = (k / n) * all;
    let i = 0;
    while (s > len[i]) s -= len[i++];
    const [p, q] = [hull[i], hull[(i + 1) % hull.length]];
    const t = s / len[i];
    return { z: lerp(p[0], q[0], t), y: lerp(p[1], q[1], t), a: Math.atan2(q[1] - p[1], q[0] - p[0]) };
  });
}

/** 1コマぶんの履帯。外へ山の付いた履板を並べる */
function belt(shift: number): THREE.BufferGeometry[] {
  const path = beltPath(SHOES * FRAMES);
  return Array.from({ length: SHOES }, (_, i) => {
    const p = path[(i * FRAMES + shift) % path.length];
    const shoe = join([
      loft('dark', [{ y: -0.05, w: WIDE, f: 0.17, e: 9 }, { y: 0.05, w: WIDE, f: 0.17, e: 9 }], 8),
      loft('metal', [{ y: 0.05, w: WIDE * 0.96, f: 0.075, e: 9 }, { y: 0.15, w: WIDE * 0.9, f: 0.03, e: 9 }], 8),
    ]);
    // 輪の外を向ける
    return move(shoe.rotateX(Math.PI), 0, p.y, p.z, -p.a);
  });
}

function wheel(r: number, wide: number): THREE.BufferGeometry[] {
  const n = 5;
  return [disc('frame', r, wide, 'x', 'dark'), disc('sub', r * 0.42, wide * 1.12, 'x', 'metal'), ...Array.from({ length: n }, (_, i) => move(disc('metal', r * 0.13, wide * 1.06, 'x'), 0, Math.sin((i / n) * Math.PI * 2) * r * 0.66, Math.cos((i / n) * Math.PI * 2) * r * 0.66))];
}

interface Moving { belts: THREE.Mesh[]; frames: THREE.BufferGeometry[]; wheels: { o: THREE.Object3D; r: number }[]; barrel: THREE.Group; slide: THREE.Group; spade: THREE.Group; up: number }

export function body(spec: MechSpec): Mech {
  const f = forge(spec);
  const { mech: m } = f;
  const { core, armR, head } = m.parts;
  const moving: Moving = { belts: [], frames: [], wheels: [], barrel: null!, slide: null!, spade: null!, up: 0 };

  // 履帯。左右それぞれが、もげると車体から外れる
  for (const [s, leg] of [[-1, m.legR], [1, m.legL]] as const) {
    leg.thigh.position.set(s * 2.3, 0, 0);
    f.add('legs', leg.thigh, [
      // 転輪をつなぐ桁
      move(slab('frame', [[-2.9, 1.0], [-2.3, 0.62], [2.3, 0.62], [2.95, 1.1], [2.5, 1.72], [-2.5, 1.72]], 0.5), 0.25, 0, 0, 0, -Math.PI / 2),
      ...[-1.3, 0, 1.3].map((z) => move(disc('metal', 0.17, WIDE * 0.7, 'x'), 0, 1.66, z)),
    ]);
    for (const w of WHEELS) {
      const o = f.group(leg.thigh, [0, w.y, w.z]);
      f.add('legs', o, wheel(w.r, WIDE * 0.86));
      moving.wheels.push({ o, r: w.r });
    }
    moving.belts.push(f.add('legs', leg.thigh, belt(0)));
    // 履帯の上を覆う泥よけ。前が跳ね上がる
    f.plate('legs', leg.thigh, [
      wall('main', [[-3.5, 0.28], [-3.1, -0.42], [-1.1, -0.62], [1.1, -0.62], [2.6, -0.42], [3.05, 0.02], [4.05, 0.3], [3.95, 0.5], [2.8, 0.56], [-3.3, 0.5]], 0.13, s),
    ], [s * 0.66, 2.02, 0]);
    f.plate('legs', leg.thigh, [
      move(slab('main', [[-0.74, -2.8], [0.74, -2.8], [0.74, 3.35], [-0.74, 3.35]], 0.12, [0.06, 0]), 0, 2.44, 0, -Math.PI / 2),
      move(slab('sub', [[-0.7, -0.5], [0.7, -0.5], [0.62, 0.42], [-0.62, 0.42]], 0.12), 0, 2.3, 3.2, -1.1),
      move(shell('frame', [{ y: -0.2, w: 0.8, f: 0.55, e: 7 }, { y: 0.22, w: 0.74, f: 0.5, e: 7 }], 14), 0, 2.72, -1.9), ...[-0.24, 0.24].map((x) => rod('metal', [x, 2.98, -2.4], [x, 2.98, -1.4], 0.04)),
    ]);
  }
  moving.frames = Array.from({ length: FRAMES }, (_, i) => (i ? f.add('legs', new THREE.Group(), belt(i)).geometry : moving.belts[0].geometry));

  // 車体。くさび形の前面と、低い機関室。体の向きは進む方へ、砲塔は相手へ向く
  m.lower.add(core);
  f.add('core', core, [
    loft('frame', [{ y: 0.72, w: 2.5, f: 2.5, b: 2.7, e: 8 }, { y: 1.5, w: 3.1, f: 3.0, b: 3.2, e: 8 }, { y: 2.5, w: 3.1, f: 2.2, b: 3.1, e: 8 }], 20),
    ...pair(move(disc('metal', 0.3, 0.9), 1.5, 1.42, 3.0)), ...pair(move(disc('metal', 0.3, 0.9), 1.5, 1.3, -3.0)),
    loft('metal', [{ y: 2.5, w: 3.0, f: 1.5, e: 2 }, { y: 2.78, w: 3.0, f: 1.5, e: 2, c: 'dark' }, { y: 2.92, w: 2.7, f: 1.35, e: 2 }], 20),
    ...pair(nozzle([0.7, 1.95, -3.05], [0.12, 0.16, -0.75], 0.32)), ...pair(cable('accent', [1.1, 2.6, -1.4], [1.0, 2.3, -2.9], [0.3, 0.3, 0], 0.07)),
  ]);
  f.plate('core', core, [
    loft('main', [{ y: 1.0, w: 2.4, f: 0.5, b: 0.2, z: 2.7, e: 6 }, { y: 1.55, w: 3.05, f: 0.95, b: 0.2, z: 2.7, e: 6 }, { y: 1.6, w: 2.95, f: 0.9, b: 0.2, z: 2.7, e: 6, c: 'dark' }, { y: 1.65, w: 3.05, f: 0.95, b: 0.2, z: 2.65, e: 6 }, { y: 2.62, w: 2.9, f: 0.1, b: 0.5, z: 1.85, e: 6 }], 20),
    ...pair(move(slab('sub', [[-0.32, 0.2], [0.32, 0.2], [0.44, -0.2], [-0.2, -0.2]], 0.07), 0.72, 2.12, 3.02, -0.75)),
    ...pair(move(disc('dark', 0.2, 0.16, 'z', 'metal'), 1.05, 1.42, 3.62)),
  ]);
  f.plate('core', core, [
    shell('main', [{ y: 1.7, w: 2.9, f: 0.9, b: 1.3, z: -2.0, e: 6 }, { y: 2.6, w: 3.0, f: 0.9, b: 1.2, z: -2.0, e: 6 }, { y: 2.95, w: 2.4, f: 0.5, b: 0.95, z: -2.0, e: 6 }], 18),
    ...[0, 1, 2, 3].map((i) => move(slab('dark', [[-0.85, 0.05], [0.85, 0.05], [0.85, -0.05], [-0.85, -0.05]], 0.06), 0, 2.97, -1.75 - i * 0.28, -Math.PI / 2 + 0.2)),
  ]);
  for (const s of [-1, 1]) f.lamp(core, [0.24, 0.16, 0.08], [s * 1.05, 1.42, 3.72]);
  // 後ろの駐鋤。撃つ前に地面へ突き立てる
  moving.spade = f.group(core, [0, 1.35, -3.35]);
  f.add('core', moving.spade, [
    ...pair(rod('metal', [1.05, 0, 0.3], [1.0, 0.1, -1.35], 0.12, 0.1, 0.17)),
    move(slab('sub', [[-1.5, 0.3], [1.5, 0.3], [1.65, -0.5], [1.05, -0.92], [0.62, -0.55], [-0.62, -0.55], [-1.05, -0.92], [-1.65, -0.5]], 0.14, [0.04, 0.1]), 0, 0.1, -1.42, 0.1, Math.PI),
  ]);

  // 砲塔。両脇の頬板で、太く短い砲身を挟む
  f.add('armR', armR, [
    loft('frame', [{ y: -0.08, w: 2.7, f: 1.35, e: 2 }, { y: 0.24, w: 2.7, f: 1.35, e: 2 }, { y: 0.3, w: 2.3, f: 1.15, e: 2, c: 'metal' }, { y: 0.42, w: 2.2, f: 1.1, e: 2 }], 20),
    move(disc('metal', 0.3, 2.9, 'x'), 0, 1.3, -0.45),
    move(disc('dark', 0.5, 0.9, 'x', 'metal'), 0, 0.72, -1.15), ...pair(cable('accent', [0.5, 0.8, -1.2], [1.1, 0.4, 0.6], [0.5, -0.1, 0], 0.07)),
  ]);
  const cheek: [number, number][] = [[-1.45, 0.1], [1.15, 0.1], [1.35, 0.7], [0.45, 1.75], [-0.6, 2.05], [-1.6, 1.35]];
  for (const s of [-1, 1]) f.plate('armR', armR, [
    wall('main', cheek, 0.24, s),
    wall('sub', cheek.map(([z, y]) => [z * 0.5 - 0.05, (y - 1) * 0.5 + 1.0]), 0.1, s).translate(s * 0.22, 0, 0),
    move(disc('metal', 0.34, 0.2, 'x', 'dark'), s * 0.36, 1.3, -0.45),
  ], [s * 1.12, 0, 0]);
  moving.barrel = f.group(armR, [0, 1.3, -0.45]);
  moving.slide = f.group(moving.barrel);
  f.add('armR', moving.barrel, [
    // 揺り籠と、反動を受ける筒
    loft('frame', [{ y: -0.9, w: 1.3, f: 0.66, e: 5 }, { y: 1.3, w: 1.24, f: 0.62, e: 5 }], 16).rotateX(Math.PI / 2).translate(0, -0.22, 0),
    ...pair(move(disc('metal', 0.15, 2.4, 'z'), 0.52, 0.62, 0.7)),
  ]);
  f.add('armR', moving.slide, [
    loft('main', [
      { y: -1.25, w: 1.0, f: 0.5, e: 3, c: 'dark' }, { y: -1.1, w: 1.5, f: 0.75, e: 3, c: 'frame' }, { y: -0.45, w: 1.62, f: 0.81, e: 3, c: 'frame' }, { y: -0.35, w: 1.3, f: 0.65, e: 2 },
      { y: 1.0, w: 1.26, f: 0.63, e: 2, c: 'dark' }, { y: 1.06, w: 1.42, f: 0.71, e: 2, c: 'sub' }, { y: 1.34, w: 1.42, f: 0.71, e: 2, c: 'dark' }, { y: 1.4, w: 1.26, f: 0.63, e: 2 },
      { y: 2.55, w: 1.34, f: 0.67, e: 2, c: 'metal' }, { y: 2.62, w: 1.66, f: 0.83, e: 2, c: 'frame' }, { y: 3.05, w: 1.78, f: 0.89, e: 2, c: 'metal' }, { y: 3.12, w: 1.66, f: 0.83, e: 2, c: 'dark' }, { y: 3.1, w: 1.2, f: 0.6, e: 2, c: 'dark' }, { y: 2.6, w: 1.1, f: 0.55, e: 2, c: 'dark' },
    ], 18).rotateX(Math.PI / 2),
  ]);
  m.muzzleR.position.set(0, 0, 3.2);
  moving.slide.add(m.muzzleR);

  // 測距儀。横に長い筒の両端に目がある
  head.position.set(1.7, 0, -0.9);
  f.add('head', head, [
    rod('metal', [-0.3, 0.1, 0], [0, 2.3, 0], 0.1, 0.08, 0.17), rod('metal', [-0.55, 0.3, -0.4], [0, 1.7, 0], 0.05), move(disc('frame', 0.2, 0.3, 'y'), 0, 2.3, 0),
  ]);
  f.plate('head', head, [
    move(shell('main', [{ y: -0.95, w: 0.5, f: 0.32, e: 5 }, { y: -0.3, w: 0.62, f: 0.36, e: 5 }, { y: 0.3, w: 0.62, f: 0.36, e: 5 }, { y: 0.95, w: 0.5, f: 0.32, e: 5 }], 14), 0, 2.66, 0, 0, 0, Math.PI / 2),
    ...pair(move(disc('dark', 0.2, 0.16, 'z', 'metal'), 0.68, 2.66, 0.33)),
  ]);
  for (const s of [-1, 1]) f.lamp(head, [0.2, 0.2, 0.06], [s * 0.68, 2.66, 0.43]);

  m.root.userData.moving = moving;
  m.root.userData.lay = 0;
  m.walk = roll;
  return m;
}

/** 履帯を回し、車体を揺らす。root.userData.lay が 1 の間は砲身を起こす */
function roll(m: Mech, s: Motion, dt: number): boolean {
  const v = m.root.userData.moving as Moving;
  const k = s.scale ?? 1;
  const speed = Math.hypot(s.right, s.forward);
  const on = clamp(speed / 3, 0, 1);
  // 車体は進む向きへ。後ずさりでは前を向けたまま戻る
  let dir = speed > 0.8 ? Math.atan2(-s.right, s.forward) : m.lower.rotation.y;
  let sign = 1;
  if (Math.abs(dir) > Math.PI * 0.55) {
    dir = wrapAngle(dir + Math.PI);
    sign = speed > 0.8 ? -1 : 1;
  }
  m.lower.rotation.y += wrapAngle(dir - m.lower.rotation.y) * damp(2.2, dt);
  if (s.grounded) m.phase += (sign * speed * dt) / k;
  const path = 13.4;
  const step = ((Math.floor((-m.phase / path) * SHOES * FRAMES) % FRAMES) + FRAMES) % FRAMES;
  for (const b of v.belts) if (b.geometry !== v.frames[step]) b.geometry = v.frames[step];
  for (const w of v.wheels) w.o.rotation.x = m.phase / w.r;

  v.up += (m.root.userData.lay - v.up) * damp(m.root.userData.lay ? 4.2 : 2, dt);
  m.recoilR *= 1 - damp(5.5, dt);
  m.crouchVel += (-m.crouch * 150 - m.crouchVel * 11) * dt;
  m.crouch = clamp(m.crouch + m.crouchVel * dt, -0.2, 0.6);
  v.barrel.rotation.x = -lerp(LOW, HIGH, v.up) + m.recoilR * 0.05;
  v.slide.position.z = -m.recoilR * 1.05;
  v.spade.rotation.x = lerp(0.62, -0.42, v.up);

  const rattle = Math.sin(m.phase * 7.3) * 0.035 * on;
  // 片方の履帯が外れても、車体が地面に沈まないようにする
  const lost = m.legL.thigh.parent !== m.parts.legs;
  m.parts.legs.position.y = lost ? 1.1 : 0;
  m.parts.core.position.y = rattle - m.crouch * 0.4;
  m.upper.position.y = RING + rattle - m.crouch * 0.5 + (lost ? 1.1 : 0);
  m.parts.core.rotation.x = Math.sin(m.phase * 1.7) * 0.02 * on;
  m.root.rotation.x += (clamp(s.forward / 60, -0.05, 0.05) - m.recoilR * 0.05 - m.root.rotation.x) * damp(8, dt);
  m.root.rotation.z = 0;
  m.parts.armR.rotation.set(0, 0, 0);
  m.breath += dt;
  m.parts.head.rotation.set(0, Math.sin(m.breath * 0.7) * 0.25 * (1 - v.up), 0);
  return false;
}

/** 3本の短い砲身を束ねた臼砲。太さで重く見せ、後ろに弾倉を背負う */
/** 砲身の束。3本と、リーダーの5本 */
const bundle = (at: [number, number][]) => {
  const tube = () => loft('main', [{ y: -0.2, w: 0.5, f: 0.25, e: 2, c: 'frame' }, { y: 0.2, w: 0.52, f: 0.26, e: 2, c: 'loot' }, { y: 0.95, w: 0.5, f: 0.25, e: 2, c: 'metal' }, { y: 1.0, w: 0.6, f: 0.3, e: 2, c: 'lootMark' }, { y: 1.2, w: 0.62, f: 0.31, e: 2, c: 'metal' }, { y: 1.24, w: 0.56, f: 0.28, e: 2, c: 'dark' }, { y: 1.23, w: 0.38, f: 0.19, e: 2, c: 'dark' }, { y: 0.9, w: 0.34, f: 0.17, e: 2, c: 'dark' }], 14);
  return join([
    ...at.map(([x, z]) => move(tube(), x, 0, -z)),
    shell('loot', [{ y: -0.85, w: 1.0, f: 0.46, b: 0.56, e: 4 }, { y: -0.3, w: 1.26, f: 0.56, b: 0.68, e: 4 }, { y: -0.26, w: 1.18, f: 0.52, b: 0.64, e: 4, c: 'dark' }, { y: -0.22, w: 1.26, f: 0.56, b: 0.68, e: 4 }, { y: 0.24, w: 1.16, f: 0.5, b: 0.6, e: 4 }], 20),
    disc('lootMark', 0.64, 0.12, 'y', 'metal').translate(0, 0.62, 0.05),
    move(disc('metal', 0.42, 0.5, 'x', 'dark'), 0, -0.86, -0.1), ...pair(rod('metal', [0.52, -0.5, -0.3], [0.56, 0.7, -0.24], 0.06)),
  ]).rotateX(Math.PI / 2);
};

export const gear = {
  armL: { mortar: (r: Rig, S: Shape) => held(r, S, 'L', bundle([[0, 0.28], [-0.29, -0.2], [0.29, -0.2]]), 0.42, 0.25, 1.5),
    'mortar@leader': (r: Rig, S: Shape) => held(r, S, 'L', bundle([0, 1, 2, 3, 4].map((i) => [Math.sin(i * 1.2566) * 0.5, Math.cos(i * 1.2566) * 0.5])).scale(1.12, 1.12, 1.12), 0.5, 0.25, 1.7) },
  legs: {
    // すねの外側に吊った小さな履帯。後ろで車輪をつなぐ
    track: (r: Rig, S: Shape) => {
      const L = S.limb;
      const K = S.shin;
      const rows = [{ z: 0.1, y: -K * 0.12, r: 0.13 }, { z: 0.34, y: -K * 0.9, r: 0.17 }, { z: -0.34, y: -K * 0.9, r: 0.17 }];
      const path = beltPath(24, rows, 0.07);
      const x = 0.42 * L;
      r.both('shin',
        ...path.map((p) => move(join([loft('dark', [{ y: -0.04, w: 0.36, f: 0.08, e: 8 }, { y: 0.04, w: 0.36, f: 0.08, e: 8 }], 8), loft('metal', [{ y: 0.04, w: 0.34, f: 0.035, e: 8 }, { y: 0.09, w: 0.32, f: 0.015, e: 8 }], 8)]).rotateX(Math.PI), x, p.y, p.z, -p.a)),
        ...rows.map((w) => move(disc('lootMark', w.r, 0.24, 'x', 'metal'), x, w.y, w.z)),
        move(slab('loot', [[-0.3, -K * 0.82], [0.3, -K * 0.82], [0.16, -K * 0.2], [0.04, -K * 0.2]], 0.07), x + 0.1, 0, 0, 0, Math.PI / 2),
        move(shell('loot', [{ y: -K * 0.72, w: 0.56 * L, f: 0.34 * L, b: 0.2 * L, k: 0.05 }, { y: -K * 0.4, w: 0.6 * L, f: 0.4 * L, b: 0.2 * L, k: 0.06 }, { y: -K * 0.06, w: 0.46 * L, f: 0.34 * L, b: 0.18 * L }], 16), 0, 0, 0),
        rod('metal', [0, -K * 0.5, 0], [x, -K * 0.5, 0], 0.07),
      );
    },
  },
};

/** 履板。歯の付いた板を2枚、軸でつなぐ */
export const mat = ([a, b, c]: string[]) => [
  ...[-0.48, 0.48].flatMap((z) => [armor(a, 1.9, 0.34, 0.8, 0, 0, z, 0.94), box(b, 1.7, 0.3, 0.2, 0, 0.28, z, 0.9, 0.4)]),
  axle(c, 0.16, 2.1, 0, 0, 0), axle(b, 0.2, 0.3, -0.6, 0, 0), axle(b, 0.2, 0.3, 0.6, 0, 0),
];
