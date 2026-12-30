import * as THREE from 'three';
import type { MechSpec } from '../../core/look';
import { clamp, damp } from '../../core/math';
import type { Rig, Shape } from '../frame';
import { held } from '../held';
import type { Mech } from '../mechModel';
import type { Motion } from '../mechMotion';
import { along, cable, disc, join, loft, move, pair, rod, shell, slab } from '../sculpt';
import { armor, axle, box } from '../shapes';
import { forge, wall } from './forge';

/** ももとすねの長さ、足を置く半径、立つ高さ */
const THIGH = 4.1;
const SHIN = 4.5;
const REACH = 3.3;
const HIP = 6.5;
/** 狙うときに腰を落とす量 */
const KNEEL = 1.0;
const SOLE = 0.22;
/** 脚の向き。前に2本、後ろに1本 */
const AT = [-0.85, 0.85, Math.PI];
/** 1周で進む距離と、足が地面にある割合 */
const CYCLE = 6.4;
const STAND = 0.64;

interface Leg { thigh: THREE.Group; shin: THREE.Group; foot: THREE.Group; at: number; home: THREE.Vector3; hip: THREE.Vector3; down: boolean }

export function sniperBody(spec: MechSpec): Mech {
  const f = forge(spec);
  const { mech: m } = f;
  const { legs, core, armR, head } = m.parts;

  f.add('legs', legs, [
    loft('frame', [{ y: -0.45, w: 0.8, f: 0.4, e: 2.4 }, { y: -0.1, w: 1.5, f: 0.75, e: 2.4 }, { y: 0.2, w: 1.5, f: 0.75, e: 2.4 }, { y: 0.45, w: 0.9, f: 0.45, e: 2.4, c: 'metal' }], 16),
  ]);
  const third = f.group(legs);
  const shin = f.group(third);
  const trio = [m.legR, m.legL, { thigh: third, shin, foot: f.group(shin) }];
  const list: Leg[] = trio.map((leg, i) => {
    const at = AT[i];
    const out = new THREE.Vector3(Math.sin(at), 0, Math.cos(at));
    leg.thigh.position.copy(out).multiplyScalar(0.55);
    leg.thigh.rotation.order = 'YXZ';
    leg.shin.position.y = -THIGH;
    leg.foot.position.y = -SHIN;
    // もも。関節から先へ、鳥の脚のように細る
    f.add('legs', leg.thigh, [disc('metal', 0.32, 0.62), loft('frame', [{ y: -THIGH, w: 0.26, f: 0.15, e: 2.6 }, { y: -0.2, w: 0.42, f: 0.24, e: 2.6 }], 10), rod('metal', [0, -0.3, -0.3], [0, -THIGH * 0.62, -0.24], 0.06, 0.06, 0.1)]);
    f.plate('legs', leg.thigh, [
      shell('main', [{ y: -2.5, w: 0.42, f: 0.24, b: 0.26, e: 3 }, { y: -1.0, w: 0.72, f: 0.4, b: 0.3, k: 0.06, e: 3 }, { y: -0.95, w: 0.64, f: 0.35, b: 0.27, e: 3, c: 'dark' }, { y: -0.9, w: 0.72, f: 0.4, b: 0.3, k: 0.06, e: 3 }, { y: -0.1, w: 0.62, f: 0.36, b: 0.24, e: 3 }], 14),
    ]);
    f.add('legs', leg.shin, [disc('metal', 0.27, 0.5), move(disc('sub', 0.17, 0.56), 0, 0, 0), loft('frame', [{ y: -SHIN, w: 0.2, f: 0.11, e: 2.6 }, { y: 0, w: 0.3, f: 0.17, e: 2.6 }], 10)]);
    f.plate('legs', leg.shin, [
      shell('main', [{ y: -3.2, w: 0.28, f: 0.18, b: 0.14, e: 3 }, { y: -0.9, w: 0.46, f: 0.32, b: 0.18, k: 0.05, e: 3 }, { y: 0.35, w: 0.3, f: 0.2, b: 0.1, e: 3 }], 12),
      move(slab('sub', [[-0.07, 0.6], [0.07, 0.6], [0.05, -0.8], [-0.05, -0.8]], 0.04), 0, -1.0, 0.33),
    ]);
    // 三つに開いた爪
    f.add('legs', leg.foot, [disc('metal', 0.17, 0.34), ...[-0.75, 0, 0.75].map((a) => move(loft('frame', [{ y: 0, w: 0.24, f: 0.1, b: 0.08, e: 4 }, { y: 0.75, w: 0.2, f: 0.07, e: 4 }, { y: 1.0, w: 0.05, f: 0.02, e: 4, c: 'metal' }], 8).rotateX(Math.PI / 2).rotateY(a), 0, -0.1, 0)), rod('frame', [0, 0, 0], [0, -0.1, -0.55], 0.08, 0.05)]);
    return { ...leg, at, home: out.clone().multiplyScalar(REACH + 0.55), hip: leg.thigh.position.clone(), down: true };
  });

  // 胴。前後に細長く、後ろへ尾羽のような板を流す
  f.add('core', core, [
    disc('metal', 0.5, 0.5, 'y'),
    loft('frame', [{ y: -1.7, w: 0.5, f: 0.3, e: 3 }, { y: -0.6, w: 1.0, f: 0.5, e: 3 }, { y: 0.9, w: 1.0, f: 0.5, e: 3 }, { y: 1.7, w: 0.5, f: 0.3, e: 3 }], 14).rotateX(Math.PI / 2).translate(0, 1.05, -0.2),
    ...pair(cable('accent', [0.4, 0.4, 0.6], [0.4, 0.8, -1.6], [0.3, -0.3, 0], 0.06)),
  ]);
  const hull = (s: number) => shell('main', [{ y: -2.0, w: 0.34, f: 0.3, b: 0.34, x: s * 0.24, e: 3 }, { y: -0.7, w: 0.72, f: 0.6, b: 0.62, x: s * 0.46, e: 3 }, { y: -0.66, w: 0.64, f: 0.54, b: 0.56, x: s * 0.46, e: 3, c: 'dark' }, { y: -0.62, w: 0.72, f: 0.6, b: 0.62, x: s * 0.46, e: 3 }, { y: 0.9, w: 0.6, f: 0.52, b: 0.5, x: s * 0.42, e: 3 }, { y: 2.0, w: 0.2, f: 0.16, b: 0.2, x: s * 0.16, e: 3 }], 14).rotateX(Math.PI / 2).translate(0, 1.1, -0.1);
  f.plate('core', core, [hull(-1)]);
  f.plate('core', core, [hull(1)]);
  f.plate('core', core, [
    move(slab('sub', [[-0.34, -1.5], [0.34, -1.5], [0.42, 0.4], [0.12, 1.7], [-0.12, 1.7], [-0.42, 0.4]], 0.12, [0.4, 0.02]), 0, 1.62, -0.3, -Math.PI / 2),
  ]);
  // 尾羽。長さをずらした3枚
  f.plate('core', core, ([[0, 3.4, 0.34], [0.3, 2.7, 0.26], [-0.3, 2.7, 0.26]] as const).map(([x, l, w]) => along(slab(x ? 'main' : 'sub', [[-w * 0.5, -l / 2], [w * 0.5, -l / 2], [w, l * 0.15], [0.03, l / 2], [-w, l * 0.15]], 0.08), [x * 0.8, 1.2, -1.6], [x * 3.2, 2.35 - Math.abs(x), -1.6 - l * 0.95])));

  // 首と頭。鷺のように長く曲がった首の先に、大きな単眼を載せる
  head.position.set(0.35, 1.5, 0.5);
  const neck: [number, number, number][] = [[0, 0, 0], [0, 0.75, -0.42], [0, 1.5, -0.4], [0, 2.1, 0.05]];
  f.add('head', head, [
    ...neck.slice(1).map((p, i) => rod('frame', neck[i], p, 0.17 - i * 0.02, 0.15 - i * 0.02)), ...neck.map((p) => move(disc('metal', 0.2, 0.34), ...p)),
    cable('accent', [0.14, 0.1, -0.1], [0.12, 2.0, -0.1], [0, 0, -0.75], 0.05),
  ]);
  f.plate('head', head, [
    // 前へ細く伸びる頭と、後ろへ流れる冠
    loft('main', [{ y: -0.75, w: 0.34, f: 0.2, b: 0.26, e: 3 }, { y: -0.2, w: 0.78, f: 0.42, b: 0.44, e: 3 }, { y: 0.5, w: 0.8, f: 0.44, b: 0.44, e: 3 }, { y: 0.54, w: 0.72, f: 0.38, b: 0.38, e: 3, c: 'dark' }, { y: 0.6, w: 0.84, f: 0.44, b: 0.44, e: 2.4, c: 'sub' }, { y: 1.05, w: 0.76, f: 0.38, b: 0.38, e: 2, c: 'metal' }, { y: 1.08, w: 0.6, f: 0.3, e: 2, c: 'dark' }, { y: 0.98, w: 0.5, f: 0.25, e: 2, c: 'dark' }], 16).rotateX(Math.PI / 2).translate(0, 2.35, 0.2),
    along(slab('sub', [[-0.12, -1.0], [0.12, -1.0], [0.16, 0], [0, 1.1], [-0.16, 0]], 0.07), [0, 2.7, -0.2], [0, 3.2, -2.1]),
  ]);
  f.add('head', head, [...pair(wall('main', [[-0.5, 0.06], [0.45, 0.16], [0.5, -0.1], [-0.4, -0.12]], 0.08, 1).translate(0.4, 2.45, 0.3)), rod('metal', [0.3, 2.6, 0.2], [0.42, 3.7, -0.3], 0.03, 0.012)]);
  const eye = f.lamp(head, [0.34, 0.34, 0.08], [0, 2.33, 1.26]);
  eye.rotation.z = Math.PI / 4;

  // 長銃。体の右に吊り、銃身は体の3倍近く伸びる
  armR.position.set(-1.15, 0.9, 0.2);
  const slide = f.group(armR);
  f.add('armR', armR, [disc('metal', 0.3, 0.9), rod('frame', [1.0, 0.15, -0.2], [0, 0, 0], 0.2, 0.17), loft('frame', [{ y: -0.6, w: 0.5, f: 0.24, e: 5 }, { y: 2.0, w: 0.42, f: 0.2, e: 5 }], 12).rotateX(Math.PI / 2).translate(0, -0.24, 0)]);
  f.add('armR', slide, [
    loft('frame', [{ y: -2.3, w: 0.2, f: 0.32, b: 0.18, e: 4 }, { y: -1.7, w: 0.3, f: 0.34, b: 0.2, e: 4 }, { y: -0.6, w: 0.5, f: 0.3, b: 0.32, e: 4 }, { y: 1.7, w: 0.46, f: 0.26, b: 0.28, e: 4 }], 14).rotateX(Math.PI / 2),
    loft('metal', [{ y: 1.6, w: 0.34, f: 0.17, e: 2 }, { y: 3.4, w: 0.3, f: 0.15, e: 2, c: 'dark' }, { y: 3.44, w: 0.38, f: 0.19, e: 2, c: 'sub' }, { y: 3.7, w: 0.38, f: 0.19, e: 2, c: 'dark' }, { y: 3.74, w: 0.26, f: 0.13, e: 2 }, { y: 6.6, w: 0.22, f: 0.11, e: 2, c: 'dark' }, { y: 6.64, w: 0.46, f: 0.2, e: 4 }, { y: 6.85, w: 0.46, f: 0.2, e: 4, c: 'dark' }, { y: 6.9, w: 0.34, f: 0.16, e: 4 }, { y: 7.05, w: 0.46, f: 0.2, e: 4 }, { y: 7.3, w: 0.42, f: 0.18, e: 4 }], 12).rotateX(Math.PI / 2),
    ...pair(rod('metal', [0.2, -0.22, 3.4], [0.16, -0.16, 5.6], 0.045)),
  ]);
  f.plate('armR', slide, [
    shell('main', [{ y: -1.2, w: 0.62, f: 0.3, b: 0.46, e: 4 }, { y: 0.4, w: 0.66, f: 0.3, b: 0.48, e: 4 }, { y: 0.44, w: 0.58, f: 0.26, b: 0.42, e: 4, c: 'dark' }, { y: 0.48, w: 0.66, f: 0.3, b: 0.48, e: 4 }, { y: 2.3, w: 0.44, f: 0.2, b: 0.34, e: 4 }], 14).rotateX(Math.PI / 2),
    wall('sub', [[-0.9, 0.14], [0.6, 0.14], [0.8, -0.08], [-0.7, -0.08]], 0.06, -1).translate(-0.32, 0.05, 0),
  ]);
  f.plate('armR', slide, [move(disc('sub', 0.34, 0.4, 'x', 'dark'), 0, -0.42, 0.5), move(disc('metal', 0.1, 0.5, 'x'), 0, -0.42, 0.5)]);
  m.muzzleR.position.set(0, 0, 7.4);
  slide.add(m.muzzleR);

  Object.assign(m.root.userData, { legs: list, slide, aim: 0, low: 0 });
  m.walk = stalk;
  return m;
}

const foot = new THREE.Vector3();

/** 三脚の歩き。足は地面に置いたまま体が進み、1本ずつ持ち上げて前へ運ぶ */
function stalk(m: Mech, s: Motion, dt: number): boolean {
  const u = m.root.userData as { legs: Leg[]; slide: THREE.Group; aim: number; low: number };
  const k = s.scale ?? 1;
  const speed = Math.hypot(s.right, s.forward) / k;
  const amount = s.grounded ? clamp(speed / 3, 0, 1) : 0;
  const dir = { x: speed > 0.1 ? -s.right / k / speed : 0, z: speed > 0.1 ? s.forward / k / speed : 1 };
  m.phase += (speed * dt) / CYCLE;
  m.breath += dt * 1.3;
  u.low += (u.aim - u.low) * damp(u.aim ? 5 : 4, dt);
  m.recoilR *= 1 - damp(4.5, dt);
  m.crouchVel += (-m.crouch * 130 - m.crouchVel * 12) * dt;
  m.crouch = clamp(m.crouch + m.crouchVel * dt, -0.25, 1);

  const bob = Math.sin(m.phase * Math.PI * 6) * 0.13 * amount + Math.sin(m.breath) * 0.05;
  const hip = HIP + bob - KNEEL * u.low - m.crouch * 0.9;
  let stepped = false;
  u.legs.forEach((l, i) => {
    const t = (((m.phase + i / 3) % 1) + 1) % 1;
    const half = (CYCLE * STAND) / 2;
    let go: number;
    let lift = 0;
    if (t < STAND) go = half - (t / STAND) * half * 2;
    else {
      const w = (t - STAND) / (1 - STAND);
      go = -half + (w * w * (3 - 2 * w)) * half * 2;
      lift = Math.sin(w * Math.PI) * 1.5;
    }
    const down = t < STAND;
    if (down && !l.down && amount > 0.3) stepped = true;
    l.down = down;
    const wide = 1 + 0.16 * u.low;
    foot.set(l.home.x * wide + dir.x * go * amount, SOLE + lift * amount, l.home.z * wide + dir.z * go * amount);
    if (!s.grounded) foot.y += 1.4 + Math.sin(m.breath * 5 + i * 2) * 0.5;
    // 股から足首へ、膝を外へ張り出して届かせる
    const x = foot.x - l.hip.x;
    const z = foot.z - l.hip.z;
    const h = hip - foot.y;
    const r = Math.hypot(x, z);
    const d = clamp(Math.hypot(r, h), SHIN - THIGH + 0.2, (THIGH + SHIN) * 0.998);
    const lean = Math.atan2(r, h);
    const up = lean + Math.acos(clamp((THIGH ** 2 + d * d - SHIN ** 2) / (2 * THIGH * d), -1, 1));
    const low = lean - Math.acos(clamp((SHIN ** 2 + d * d - THIGH ** 2) / (2 * SHIN * d), -1, 1));
    l.thigh.rotation.set(-up, Math.atan2(x, z), 0);
    l.shin.rotation.x = up - low;
    l.foot.rotation.x = low;
  });
  m.parts.legs.position.y = hip;
  m.upper.position.y = hip + 0.15;
  m.upper.rotation.y = 0;
  m.root.rotation.x += (clamp(s.forward / 60, -1, 1) * 0.16 - m.recoilR * 0.09 - m.root.rotation.x) * damp(8, dt);
  m.root.rotation.z += (clamp(s.right / 60, -1, 1) * 0.12 - m.root.rotation.z) * damp(8, dt);
  m.parts.armR.rotation.set(m.recoilR * -0.1 + 0.05 * (1 - u.low), 0, 0);
  u.slide.position.z = -m.recoilR * 1.3;
  // 歩いている間は鳥のように首を振り、狙うと銃に頬を寄せる
  m.parts.head.rotation.set(Math.sin(m.phase * Math.PI * 6) * 0.07 * amount + 0.1 * u.low, Math.sin(m.breath * 0.4) * 0.2 * (1 - u.low), 0.16 * u.low);
  return stepped;
}

/** 細く長い銃身に、大きな照準器を載せた銃 */
const lance = () => join([
  loft('frame', [{ y: -0.95, w: 0.14, f: 0.26, b: 0.1, e: 4 }, { y: -0.75, w: 0.18, f: 0.26, b: 0.12, e: 4 }, { y: -0.3, w: 0.22, f: 0.15, b: 0.17, e: 4 }, { y: 0.75, w: 0.24, f: 0.14, b: 0.18, e: 4 }], 14),
  shell('loot', [{ y: -0.1, w: 0.3, f: 0.12, b: 0.24, e: 4 }, { y: 0.5, w: 0.32, f: 0.12, b: 0.25, e: 4 }, { y: 0.53, w: 0.27, f: 0.1, b: 0.21, e: 4, c: 'dark' }, { y: 0.56, w: 0.32, f: 0.12, b: 0.25, e: 4 }, { y: 1.35, w: 0.2, f: 0.08, b: 0.15, e: 4 }], 16),
  loft('metal', [{ y: 1.2, w: 0.14, f: 0.07, e: 2 }, { y: 2.0, w: 0.13, f: 0.065, e: 2, c: 'lootMark' }, { y: 2.12, w: 0.13, f: 0.065, e: 2 }, { y: 3.5, w: 0.1, f: 0.05, e: 2, c: 'dark' }, { y: 3.52, w: 0.22, f: 0.09, e: 4 }, { y: 3.64, w: 0.22, f: 0.09, e: 4, c: 'dark' }, { y: 3.67, w: 0.16, f: 0.07, e: 4 }, { y: 3.74, w: 0.22, f: 0.09, e: 4 }, { y: 3.88, w: 0.2, f: 0.08, e: 4 }], 12),
  move(disc('metal', 0.1, 0.85, 'y', 'dark'), 0, 0.3, -0.42), move(disc('lootMark', 0.14, 0.16, 'y', 'dark'), 0, 0.72, -0.42), ...[0.08, 0.52].map((y) => rod('frame', [0, y, -0.2], [0, y, -0.4], 0.04)),
  move(slab('lootMark', [[-0.1, 0], [0.1, 0], [0.14, 0.34], [-0.06, 0.34]], 0.1), 0.05, 0.5, 0.1, Math.PI / 2),
  ...pair(rod('metal', [0.08, 1.7, 0.08], [0.12, 0.95, 0.16], 0.025)),
]).rotateX(Math.PI / 2).scale(1.12, 1.12, 1.12);

export const sniperGear = {
  armR: {
    longRifle: (r: Rig, S: Shape) => {
      held(r, S, 'R', lance(), 0.24, 0.12, 4.3);
      r.hold.R = 'long';
    },
  },
  head: {
    // 頭の上に載せた長い照準器と、後ろへ流れる冠
    farSight: (r: Rig) => {
      r.add('head',
        move(join([
          loft('loot', [{ y: -0.42, w: 0.2, f: 0.1, e: 3 }, { y: -0.2, w: 0.32, f: 0.16, e: 3 }, { y: 0.24, w: 0.32, f: 0.16, e: 3 }, { y: 0.27, w: 0.26, f: 0.13, e: 2, c: 'dark' }, { y: 0.32, w: 0.38, f: 0.19, e: 2, c: 'lootMark' }, { y: 0.56, w: 0.36, f: 0.18, e: 2, c: 'metal' }, { y: 0.58, w: 0.28, f: 0.14, e: 2, c: 'dark' }, { y: 0.53, w: 0.24, f: 0.12, e: 2, c: 'dark' }], 16),
        ]).rotateX(Math.PI / 2), 0, 0.76, 0.12),
        rod('frame', [0, 0.45, 0.05], [0, 0.68, 0.05], 0.09), rod('frame', [0, 0.45, -0.2], [0, 0.66, -0.12], 0.07),
        ...pair(along(slab('lootMark', [[-0.07, -0.42], [0.07, -0.42], [0.09, 0], [0, 0.5], [-0.09, 0]], 0.04), [0.12, 0.72, -0.25], [0.3, 1.0, -1.05])),
        along(slab('loot', [[-0.08, -0.5], [0.08, -0.5], [0.1, 0], [0, 0.6], [-0.1, 0]], 0.045), [0, 0.85, -0.2], [0, 1.25, -1.2]),
      );
      r.glow('head', [0, 0.76, 0.66], [0.13, 0.13, 0.03]);
    },
  },
};

/** 銃芯。細長い棒を束ねて輪で留める */
export const sniperMat = ([a, b, c]: string[]) => [
  axle(a, 0.3, 2.3, 0, 0, 0), axle(b, 0.18, 2.6, 0.05, 0.36, 0.2), axle(b, 0.16, 1.9, -0.2, -0.32, 0.24), axle(c, 0.46, 0.26, -0.55, 0, 0.05), axle(c, 0.46, 0.2, 0.62, 0, 0.05), armor(a, 0.4, 0.5, 0.5, 1.2, 0, 0, 0.8), box(b, 0.1, 0.2, 0.2, -1.2, 0, 0),
];
