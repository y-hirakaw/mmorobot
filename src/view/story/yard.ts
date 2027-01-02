import * as THREE from 'three';
import { kindOf } from '../../core/arts';
import type { Inventory } from '../../core/inventory';
import { damp, turnToward } from '../../core/math';
import { dispose } from '../debris';
import { asActor } from '../layers';
import { buildPlayer, outfitOf } from '../machine';
import { animateMech } from '../mechMotion';
import { armor, box, paint, solid, toon } from '../shapes';
import type { P3, StorySet } from './film';
import { KEEPER, TESTER } from './hall';
import { Person } from './people';

/** 歩く、走る速さ（m/秒）と、回る円の半径 */
const PACE = { stand: 0, walk: 9, run: 24 };
const TRACK = 15;
/** 見ている台の高さ */
const DECK = 6.2;

/** 塔の下の稽古場。白い線の引かれた床を、マガネが回る */
export function buildYard(inv: Inventory, onStep: () => void): StorySet {
  const scene = new THREE.Scene();
  const haze = new THREE.Color('#8fa8a2');
  scene.background = haze;
  scene.fog = new THREE.Fog(haze, 30, 130);
  const g: THREE.BufferGeometry[] = [];
  const lit: THREE.BufferGeometry[] = [];
  const W = 34;
  g.push(box('#8d978c', W * 2 + 8, 0.4, W * 2 + 8, 0, -0.2, 0));
  const ring = (r: number, c: string) => paint(new THREE.RingGeometry(r - 0.16, r + 0.16, 72).rotateX(-Math.PI / 2).translate(0, 0.03, 0), c, 0);
  g.push(ring(TRACK, '#e8e4d2'), ring(TRACK + 5, '#c7a45a'), ring(4, '#e8e4d2'));
  for (let i = 0; i < 24; i++) g.push(box('#e8e4d2', 0.25, 0.03, i % 6 ? 1.2 : 3, 0, 0.03, TRACK + 2.4).rotateY((i / 24) * Math.PI * 2));
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
    const x = -W + (i * W) / 4;
    g.push(armor(i % 2 ? '#d8d6c6' : '#b9bcae', 6.4, 17, 2, x, 8.5, s * (W + 2)), armor('#5d6d6b', 1.6, 19, 3, x + W / 8, 9.5, s * (W + 1.6), 0.8));
    g.push(armor(i % 2 ? '#d8d6c6' : '#b9bcae', 2, 17, 6.4, s * (W + 2), 8.5, x), armor('#5d6d6b', 3, 19, 1.6, s * (W + 1.6), 9.5, x + W / 8, 0.8));
    lit.push(box('#ffd58a', 2.2, 0.4, 0.2, x, 11, s * (W + 0.9)), box('#9ff3e2', 0.2, 0.25, 4, s * (W + 0.9), 13, x));
  }
  for (const s of [-1, 0, 1]) g.push(box('#5d6d6b', W * 2, 1, 1.4, 0, 18.6, s * 18));
  for (let i = 0; i < 5; i++) lit.push(box('#fff6dc', 1.2, 0.25, 26, -24 + i * 12, 18, 0));
  // 見ている台
  g.push(armor('#d8d6c6', 9, 0.5, 4.2, 0, DECK - 0.25, 23.6), box('#5d6d6b', 9, 0.07, 0.07, 0, DECK + 1.05, 21.7), box('#5d6d6b', 9, 0.05, 0.05, 0, DECK + 0.6, 21.7), ...[-4.4, -2.2, 0, 2.2, 4.4].map((x) => box('#5d6d6b', 0.07, 1.1, 0.07, x, DECK + 0.5, 21.7)), ...[-3.6, 3.6].map((x) => box('#5d6d6b', 0.6, DECK, 0.6, x, DECK / 2, 24)));

  const mech = buildPlayer(inv.body, outfitOf(inv), kindOf(inv));
  asActor(mech.root);
  const keeper = new Person(KEEPER, 'stand', 'front').at(0.78, 22.7, Math.PI, DECK);
  const tester = new Person(TESTER, 'stand', 'front').at(-0.38, 22.5, Math.PI - 0.1, DECK);
  const sun = new THREE.DirectionalLight('#fff4dc', 2.5);
  sun.position.set(14, 30, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 90 });
  sun.shadow.normalBias = 0.12;
  const fill = new THREE.HemisphereLight('#d6e6e0', '#7d8a80', 1.5);
  for (const l of [sun, fill]) l.layers.enableAll();
  const lamps = solid(lit, new THREE.MeshBasicMaterial({ vertexColors: true }));
  lamps.castShadow = false;
  scene.add(solid(g, toon()), lamps, mech.root, keeper.root, tester.root, sun, sun.target, fill);

  // 立っている間は台の正面、歩き始めたら円を回る
  let a = 0;
  let r = 6;
  let want = 0;
  let speed = 0;
  let yaw = 0;
  const near = (side: number, up: number, ahead: number): P3 => {
    const { x, z } = mech.root.position;
    return [x + Math.cos(yaw) * side + Math.sin(yaw) * ahead, up, z - Math.sin(yaw) * side + Math.cos(yaw) * ahead];
  };
  const chest = (up = 5): P3 => [mech.root.position.x, up, mech.root.position.z];
  return {
    scene,
    shots: {
      seat: () => ({ from: near(2.4, 7.2, 5.6), to: near(-0.2, 6.6, 0), drift: [-0.05, 0.02, -0.03], fov: 38 }),
      deck: () => ({ from: [0.95, DECK + 1.75, 25.9], to: [-0.75, DECK + 0.55, 18], drift: [-0.03, 0, 0], fov: 44 }),
      walk: () => ({ from: [0, 1.6, 0], to: chest(4.4), fov: 46 }),
      run: () => ({ from: [0, 3.4, 0], to: chest(4.2), fov: 50 }),
      face: () => ({ from: near(-4.6, 3.2, 9.5), to: chest(5), drift: [0.06, 0.03, 0], fov: 42 }),
    },
    cues: {
      stand: () => {
        want = PACE.stand;
      },
      walk: () => (want = PACE.walk),
      run: () => (want = PACE.run),
    },
    update(dt, time) {
      speed += (want - speed) * damp(want ? 1.6 : 5, dt);
      if (speed > 0.3) r += (TRACK - r) * damp(0.7, dt);
      a += (speed / r) * dt;
      const old = mech.root.position.clone();
      mech.root.position.set(Math.sin(a) * r, 0, Math.cos(a) * r);
      const vx = (mech.root.position.x - old.x) / dt;
      const vz = (mech.root.position.z - old.z) / dt;
      if (speed > 0.3) yaw = turnToward(yaw, Math.atan2(vx, vz), 4 * dt);
      mech.root.rotation.y = yaw;
      const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
      const go = speed > 0.3 ? 1 : 0;
      if (animateMech(mech, { forward: (vx * s + vz * c) * go, right: (-vx * c + vz * s) * go, walkSpeed: 16, grounded: true, boosting: speed > 18, pitch: 0, aiming: false }, dt)) onStep();
      keeper.update(dt, time);
      tester.update(dt, time);
    },
    dispose: () => dispose(scene),
  };
}
