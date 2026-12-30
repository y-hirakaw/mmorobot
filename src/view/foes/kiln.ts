import * as THREE from 'three';
import type { MechSpec } from '../../core/look';
import { clamp, damp } from '../../core/math';
import type { Rig, Shape } from '../frame';
import { held } from '../held';
import { ACTOR } from '../layers';
import type { Mech } from '../mechModel';
import type { Motion } from '../mechMotion';
import { cable, disc, join, loft, move, nozzle, pair, rod, shell, slab, type V } from '../sculpt';
import { armor, axle, box } from '../shapes';
import { bar, Loose, spring, Titan } from './titan';

/** 胴の中心の高さと、吊り索が切れて落ちる深さ、天井の軌道までの高さ（どれも倍率を掛ける前） */
const H = 4.9;
const DROP = 2.1;
const SKY = 17;
/** 槌の頭の高さと、落ちきるまでの秒数、床に止まる秒数、引き上げる秒数 */
const HEAD = 4.6;
const FALL = 0.3;
const REST = 0.45;
const LIFT = 1.1;
/** 一度に出る槌の数 */
const HAMMERS = 5;

interface Blow { x: number; z: number; t: number; time: number; loud?: () => void }
export interface Forge { drop(b: Blow): void; heat: number; glint: number; spout: THREE.Object3D; mouth: THREE.Object3D }
export const forgeOf = (m: Mech) => m.root.userData.forge as Forge;

/** 天井から落ちる槌。長い軸の先に、角を落とした鉄の塊 */
const hammer = () => join([
  loft('metal', [{ y: 0, w: 7.2, f: 3.6, e: 6, c: 'dark' }, { y: 0.5, w: 8.2, f: 4.1, e: 6 }, { y: 1.6, w: 8.2, f: 4.1, e: 6, c: 'sub' }, { y: 2, w: 7.4, f: 3.7, e: 6, c: 'frame' }, { y: 3.8, w: 6.4, f: 3.2, e: 6 }, { y: HEAD, w: 3, f: 1.5, e: 6 }], 20),
  loft('frame', [{ y: HEAD, w: 1.6, f: 0.8, e: 2 }, { y: 44, w: 1.6, f: 0.8, e: 2 }], 10),
  ...[6, 9, 12].map((y) => disc('metal', 1.2, 0.5, 'y').translate(0, y, 0)),
]);

export function body(spec: MechSpec): Mech {
  const t = new Titan(spec, '#d9a531', '#a09a8c');
  const { core, head, armR, armL, legs } = t.parts;
  core.add(head, armR, armL);
  const ember = new THREE.MeshBasicMaterial({ color: spec.colors.glow });
  const eye = new THREE.MeshBasicMaterial({ color: '#ffd23c' });
  const glow = (to: THREE.Object3D, g: THREE.BufferGeometry, mat: THREE.Material) => {
    for (const k of ['tone', 'shade']) g.deleteAttribute(k);
    const m = new THREE.Mesh(g, mat);
    to.add(m);
    return m;
  };

  // 炉。膨れた胴の内側が燃えていて、羽目板のすき間から光がもれる
  glow(core, loft('main', [{ y: -1.9, w: 3.2, f: 1.6, e: 2 }, { y: -0.6, w: 4.1, f: 2.05, e: 2 }, { y: 0.9, w: 3.9, f: 1.95, e: 2 }, { y: 1.9, w: 2.7, f: 1.35, e: 2 }], 20), ember);
  t.solid('core', core,
    // 胴を締める箍と、上の襟、下の口
    ...[-1.15, 0.12, 1.3].map((y, i) => disc('frame', [2.13, 2.24, 1.96][i], 0.24, 'y', 'metal').translate(0, y, 0)),
    loft('frame', [{ y: 1.75, w: 3.1, f: 1.55, e: 2 }, { y: 2.3, w: 2.5, f: 1.25, e: 2 }, { y: 2.9, w: 2.3, f: 1.15, e: 2, c: 'metal' }, { y: 3.05, w: 2.7, f: 1.35, e: 2 }, { y: 3.35, w: 2.5, f: 1.25, e: 2 }], 20),
    loft('dark', [{ y: -2.75, w: 2.0, f: 1.0, e: 2, c: 'metal' }, { y: -2.5, w: 2.4, f: 1.2, e: 2 }, { y: -1.9, w: 3.5, f: 1.75, e: 2, c: 'frame' }, { y: -1.7, w: 3.7, f: 1.85, e: 2 }], 20),
    // 背の送風管。左右で太さを変える
    ...[[-0.75, 0.42], [0.55, 0.3]].flatMap(([x, r]) => [cable('metal', [x, -1.2, -2.0], [x * 0.7, 2.7, -1.1], [x * 0.3, 0.2, -2.1], r), disc('accent', r * 1.35, 0.2, 'y').translate(x, -1.0, -2.15)]),
    ...pair(cable('dark', [1.1, 2.2, 0.7], [2.0, 0.5, 1.1], [0.6, 0.35, 0.5], 0.1)),
  );
  glow(core, disc('main', 0.95, 0.1, 'y').translate(0, -2.74, 0), ember);
  // 羽目板。上の段は大きく、下の段はずらして重ねる。1枚ずつ剥がれる
  const petal = (w: number, h: number) => slab('main', [[-w * 0.42, h * 0.5], [w * 0.42, h * 0.5], [w * 0.5, -h * 0.34], [w * 0.36, -h * 0.5], [-w * 0.36, -h * 0.5], [-w * 0.5, -h * 0.34]], 0.2, [0.16, 0.07], 0.05);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p: V = [Math.sin(a) * 2.02, 0.72, Math.cos(a) * 2.02];
    t.plate('core', core, p, move(petal(1.42, 1.5), 0, 0, 0, -0.1).rotateY(a).translate(...p), ...(i % 2 ? [move(slab('sub', [[-0.4, 0.3], [0.4, 0.3], [0.3, -0.4], [-0.3, -0.4]], 0.09), 0, 0.1, 0.2, -0.1).rotateY(a).translate(...p)] : []));
    const b = a + Math.PI / 8;
    const q: V = [Math.sin(b) * 1.98, -0.55, Math.cos(b) * 1.98];
    t.plate('core', core, q, move(petal(1.34, 1.25), 0, 0, 0, 0.2).rotateY(b).translate(...q));
  }
  // 上に載る、縁の張った笠
  t.plate('core', core, [0, 1.75, 0], shell('main', [{ y: 1.5, w: 3.9, f: 1.95, e: 2.2 }, { y: 1.72, w: 4.1, f: 2.05, e: 2.2 }, { y: 1.76, w: 3.9, f: 1.95, e: 2.2, c: 'dark' }, { y: 1.8, w: 4.0, f: 2.0, e: 2.2 }, { y: 2.35, w: 2.7, f: 1.35, e: 2 }], 24));
  t.solid('core', core, ...Array.from({ length: 10 }, (_, i) => bar(i % 2 ? 'accent' : 'dark', 0.62, 0.2, 0.12).translate(0, 1.62, 2.04).rotateY(((i - 4.5) / 10) * 2.2)));
  // 左右へ張り出した梁。片方は槌の巻き上げ機、片方は湯口を支える
  t.solid('core', core, loft('frame', [{ y: -3.2, w: 0.7, f: 0.45, e: 5 }, { y: 0, w: 1.0, f: 0.6, e: 5 }, { y: 3.1, w: 0.7, f: 0.45, e: 5 }], 14).rotateZ(-Math.PI / 2).translate(0, 0.9, -0.3), ...pair(rod('metal', [1.8, -0.6, -0.4], [2.9, 0.7, -0.3], 0.12, 0.1, 0.2)));

  // 巻き上げ機。大きな巻き胴に鋼の索が巻かれ、予備の槌を吊っている
  armR.position.set(-3.4, 0.3, 0.5);
  const drum = t.solid('armR', armR, disc('metal', 0.78, 1.5, 'x', 'frame'), ...[-0.72, 0.72].map((x) => disc('frame', 1.02, 0.14, 'x', 'accent').translate(x, 0, 0)), ...[-0.5, -0.25, 0, 0.25, 0.5].map((x) => disc('dark', 0.84, 0.12).translate(x, 0, 0)), ...Array.from({ length: 6 }, (_, i) => disc('dark', 0.16, 1.7).translate(0, 0.62, 0).rotateX((i / 6) * Math.PI * 2)));
  t.solid('armR', armR, bar('frame', 0.3, 1.7, 0.7).translate(0.98, 0.1, -0.2), bar('frame', 0.3, 1.7, 0.7).translate(-0.98, 0.1, -0.2), rod('dark', [0, 0.4, 0.8], [0, SKY - H - 0.4, 0.8], 0.07), rod('dark', [0, 0, 0.82], [0, -1.35, 0.82], 0.06));
  const spare = t.solid('armR', armR, loft('metal', [{ y: -2.6, w: 1.7, f: 0.85, e: 6, c: 'dark' }, { y: -2.45, w: 1.95, f: 0.97, e: 6 }, { y: -2.1, w: 1.95, f: 0.97, e: 6, c: 'sub' }, { y: -1.95, w: 1.7, f: 0.85, e: 6 }, { y: -1.4, w: 1.2, f: 0.6, e: 6 }, { y: -1.3, w: 0.5, f: 0.25, e: 2 }], 16).translate(0, 0, 0.82));
  t.plate('armR', armR, [0, 0.5, 0], move(shell('sub', [{ y: -0.95, w: 2.1, f: 1.1, b: 1.2, e: 4 }, { y: 0.95, w: 2.1, f: 1.1, b: 1.2, e: 4 }], 20), 0, 0, 0, 0, 0, Math.PI / 2).scale(1, 0.55, 1).translate(0, 0.72, -0.1));
  t.plate('armR', armR, [-1.15, 0, 0], move(slab('main', [[-0.8, 0.7], [0.5, 0.9], [0.85, 0.1], [0.4, -0.8], [-0.6, -0.7]], 0.16), -1.12, 0.05, -0.1, 0, -Math.PI / 2));

  // 湯口。傾く柄杓から、溶けた鉄がこぼれる
  armL.position.set(3.3, -0.4, 0.9);
  t.solid('armL', armL, bar('frame', 0.32, 1.9, 0.5).translate(-0.95, 0.35, -0.3), bar('frame', 0.32, 1.9, 0.5).translate(0.95, 0.35, -0.3), bar('frame', 2.2, 0.4, 0.5).translate(0, 1.3, -0.3), move(disc('metal', 0.26, 2.3), 0, 0, -0.1));
  const pot = new THREE.Group();
  armL.add(pot);
  t.solid('armL', pot, loft('frame', [{ y: -1.1, w: 0.9, f: 0.45, e: 2 }, { y: -0.7, w: 1.5, f: 0.75, e: 2 }, { y: 0.55, w: 1.74, f: 0.87, e: 2, c: 'metal' }, { y: 0.72, w: 1.8, f: 0.9, e: 2, c: 'dark' }, { y: 0.7, w: 1.4, f: 0.7, e: 2, c: 'dark' }], 18), move(slab('metal', [[-0.34, 0.1], [0.34, 0.1], [0.22, -0.4], [-0.22, -0.4]], 0.5), 0, 0.62, 0.72, 0.2));
  t.plate('armL', pot, [0, -0.1, 0.7], shell('sub', [{ y: -0.75, w: 1.7, f: 0.85, b: 0.2, e: 2.4 }, { y: 0.3, w: 1.95, f: 0.98, b: 0.2, e: 2.4 }], 16));
  glow(pot, disc('main', 0.74, 0.06, 'y').translate(0, 0.66, 0), ember);
  const spout = new THREE.Object3D();
  spout.position.set(0, 0.7, 1.1);
  pot.add(spout);

  // 見張りの目。胸の下に吊られ、首を振る
  head.position.set(0, -1.8, 2.55);
  t.solid('head', head, rod('metal', [0, 0.9, -1.0], [0, 0.1, -0.3], 0.16, 0.13, 0.24), disc('frame', 0.44, 1.2), loft('dark', [{ y: -0.5, w: 0.8, f: 0.4, e: 2 }, { y: 0.35, w: 1.1, f: 0.55, e: 2 }, { y: 0.44, w: 1.24, f: 0.62, e: 2, c: 'metal' }, { y: 0.56, w: 1.1, f: 0.55, e: 2 }], 18).rotateX(Math.PI / 2));
  glow(head, disc('main', 0.4, 0.1, 'z').translate(0, 0, 0.58), eye);
  t.plate('head', head, [0, 0.4, 0.1], move(shell('main', [{ y: -0.7, w: 1.5, f: 0.5, b: 0.12, e: 3 }, { y: 0.55, w: 1.7, f: 0.6, b: 0.12, e: 3 }], 16).rotateX(Math.PI / 2), 0, 0.3, 0.1, 0.12));
  t.plate('head', head, [0, -0.4, 0.1], move(slab('sub', [[-0.55, 0.3], [0.55, 0.3], [0.36, -0.34], [-0.36, -0.34]], 0.12), 0, -0.52, 0.3, 1.3));

  // 吊り索。天井の台車から滑車まで、4本の鎖
  const hoist = new THREE.Group();
  legs.add(hoist);
  const link = (x: number, z: number, from: number, to: number) => Array.from({ length: Math.ceil((to - from) / 0.62) }, (_, i) => move(loft('metal', [{ y: -0.4, w: 0.14, f: 0.07, e: 2 }, { y: -0.3, w: i % 2 ? 0.4 : 0.14, f: i % 2 ? 0.07 : 0.2, e: 3 }, { y: 0.3, w: i % 2 ? 0.4 : 0.14, f: i % 2 ? 0.07 : 0.2, e: 3 }, { y: 0.4, w: 0.14, f: 0.07, e: 2 }], 8), x, from + i * 0.62, z));
  t.solid('legs', hoist, disc('frame', 0.95, 0.9), disc('metal', 0.55, 1.1, 'x', 'accent'), ...[-1, 1].flatMap((s) => [...link(s * 0.62, 0, -1.3, 0), ...link(s * 0.5, 0.75, 0.5, 6), ...link(s * 0.5, -0.75, 0.5, 6)]));
  hoist.position.y = 9;
  t.plate('legs', hoist, [0.7, 0, 0], ...pair(move(slab('main', [[-0.7, 0.95], [0.7, 0.95], [0.95, 0], [0.4, -1.0], [-0.4, -1.0], [-0.95, 0]], 0.16), 0.52, 0, 0, 0, Math.PI / 2)));
  t.upper.position.y = H;
  // 天井に残る台車と、途中で切れた鎖
  t.solid('core', t.lower, bar('frame', 3.2, 0.9, 2.2).translate(0, SKY + 0.4, 0), ...pair(disc('metal', 0.5, 0.4).translate(1.8, SKY + 0.7, 0)), ...[-1, 1].flatMap((s) => [...link(s * 0.5, 0.75, 15.4, SKY), ...link(s * 0.5, -0.75, 15.4, SKY)]));

  // 天井から落ちる槌。機体の向きとは関わりなく、世界の座標に置く
  const shape = t.solid('core', core, hammer());
  shape.removeFromParent();
  const blows = Array.from({ length: HAMMERS }, () => {
    const m = new Loose(shape.geometry.clone(), t.materials.core, ACTOR);
    t.root.add(m);
    return { m, at: null as Blow | null };
  });

  const none = () => ({ shin: new THREE.Group(), foot: new THREE.Group() });
  let low = 0;
  let speed = 0;
  let wound = 0;
  const forge: Forge = {
    heat: 0, glint: 0, spout, mouth: armR,
    drop: (at) => {
      const free = blows.find((b) => !b.at) ?? blows[0];
      free.at = at;
    },
  };
  const m = t.mech({
    legL: { thigh: hoist, ...none() }, legR: { thigh: new THREE.Group(), ...none() }, muzzleR: head, muzzleL: spout, foot: new THREE.Vector3(),
    stumps: { armR: [-2.9, 1.0, 0], armL: [2.9, 0.8, 0], head: [0, -1.3, 1.6], legs: [0, 7.8, 0] },
    walk: (_: Mech, s: Motion, dt: number) => {
      m.breath += dt;
      m.root.rotation.x = m.root.rotation.z = 0;
      const cut = hoist.parent !== legs;
      if (cut && low < DROP) {
        speed += 16 * dt;
        low = Math.min(DROP, low + speed * dt);
      }
      // 吊られている間は、ゆっくり揺れる
      const sway = cut ? 0 : 1;
      m.upper.position.y = H - low - spring(m, dt) * 0.3;
      core.rotation.set(Math.sin(m.breath * 0.9) * 0.025 * sway + (cut ? 0.07 : 0), 0, Math.cos(m.breath * 0.7) * 0.03 * sway - (cut ? 0.1 : 0));
      forge.heat = Math.max(0, forge.heat - dt * 0.7);
      forge.glint = Math.max(0, forge.glint - dt);
      ember.color.set(m.spec.colors.glow).lerp(new THREE.Color('#fff0c0'), clamp(forge.heat, 0, 1) * 0.8).multiplyScalar(0.85 + 0.15 * Math.sin(m.breath * 4));
      eye.color.set(forge.glint > 0 ? (Math.sin(m.breath * 50) > 0 ? '#ffffff' : '#ff3c1e') : '#ffd23c');
      m.recoilL *= 1 - damp(3, dt);
      pot.rotation.x = m.recoilL * 1.2;
      head.rotation.set(-clamp(s.pitch, -0.4, 0.9), clamp(s.bearing ?? 0, -0.9, 0.9), 0);
      armR.rotation.set(0, 0, 0);
      armL.rotation.set(0, 0, 0);

      let pull = 0;
      for (const b of blows) {
        const { at } = b;
        b.m.show(!!at);
        if (!at) continue;
        at.t += dt;
        const down = at.t - (at.time - FALL);
        const up = at.t - at.time - REST;
        if (at.t >= at.time && at.loud) {
          at.loud();
          at.loud = undefined;
        }
        if (up > 0) pull = 1;
        const y = down < 0 ? 33 : down < FALL ? 33 * (1 - (down / FALL) ** 2) : up < 0 ? 0 : 38 * (up / LIFT) ** 1.5;
        b.m.matrix.makeTranslation(at.x, y, at.z);
        if (up > LIFT) b.at = null;
      }
      wound += (pull * 9 - wound) * damp(8, dt);
      drum.rotation.x -= wound * dt;
      spare.position.y = Math.sin(m.breath * 1.4) * 0.05;
      return false;
    },
  });
  m.root.userData.forge = forge;
  return m;
}

export const gear = {
  armL: {
    // 天井の槌を、短い柄に付けた。頭は柄より太く、両面で色が違う
    maul: (r: Rig, S: Shape) => {
      held(r, S, 'L', join([
        loft('frame', [{ y: -1.6, w: 0.19, f: 0.095, e: 2 }, { y: 3.4, w: 0.23, f: 0.115, e: 2 }], 10), ...[-1.0, 0.6, 1.8].map((y) => disc('dark', 0.15, 0.3, 'y').translate(0, y, 0)), disc('metal', 0.2, 0.18, 'y').translate(0, -1.62, 0),
        loft('metal', [
          { y: -1.3, w: 1.2, f: 0.6, e: 6, c: 'dark' }, { y: -1.2, w: 1.4, f: 0.7, e: 6 }, { y: -0.82, w: 1.4, f: 0.7, e: 6, c: 'lootMark' }, { y: -0.68, w: 1.16, f: 0.58, e: 6, c: 'loot' },
          { y: 0.55, w: 1.02, f: 0.51, e: 6, c: 'lootMark' }, { y: 0.68, w: 1.2, f: 0.6, e: 6, c: 'metal' }, { y: 0.95, w: 1.2, f: 0.6, e: 6, c: 'dark' }, { y: 1.02, w: 1.0, f: 0.5, e: 6 },
        ], 20).rotateZ(Math.PI / 2).translate(0, 3.2, 0),
        // 頭を柄に縛る索
        ...[-0.2, 0, 0.2].map((x) => disc('dark', 0.63, 0.08).translate(x, 3.2, 0)), disc('metal', 0.24, 0.36, 'y').translate(0, 3.9, 0),
      ]).rotateY(-Math.PI / 2).rotateX(Math.PI / 2), 0, 0.1, 3.6);
      r.hold.L = 'axe';
    },
    // 溶けた鉄を入れた壺を先に付けた筒
    ladle: (r: Rig, S: Shape) => held(r, S, 'L', join([
      loft('loot', [{ y: -0.9, w: 0.4, f: 0.2, e: 2, c: 'frame' }, { y: -0.6, w: 0.66, f: 0.33, e: 2 }, { y: 0.1, w: 0.94, f: 0.47, e: 2 }, { y: 0.4, w: 0.8, f: 0.4, e: 2, c: 'metal' }, { y: 0.5, w: 0.52, f: 0.26, e: 2, c: 'frame' }, { y: 1.05, w: 0.56, f: 0.28, e: 2, c: 'lootMark' }, { y: 1.3, w: 0.8, f: 0.4, e: 2, c: 'dark' }, { y: 1.28, w: 0.6, f: 0.3, e: 2, c: 'accent' }, { y: 1.0, w: 0.4, f: 0.2, e: 2, c: 'accent' }], 18).rotateX(Math.PI / 2),
      ...[-0.35, 0.12].map((z) => disc('lootMark', z < 0 ? 0.44 : 0.5, 0.1, 'z', 'metal').translate(0, 0, z)),
      ...pair(cable('metal', [0.3, 0.2, -0.7], [0.24, 0.16, 0.8], [0.4, 0.3, 0], 0.05)), move(slab('loot', [[-0.3, 0.12], [0.3, 0.12], [0.2, -0.1], [-0.2, -0.1]], 0.5), 0, 0.42, -0.35),
    ]), 0.42, 0.25, 1.3),
  },
  shoulder: {
    // 太い索を巻いた胴を、肩に横たえる
    chain: (r: Rig) => r.both('shoulder',
      disc('frame', 0.26, 0.86).translate(0.42, 0.26, 0), ...[0.1, 0.24, 0.38, 0.52, 0.66].map((x) => disc('metal', 0.35, 0.115, 'x', 'dark').translate(x, 0.26, 0)), ...[0, 0.8].map((x) => disc('loot', 0.45, 0.1, 'x', 'lootMark').translate(x, 0.26, 0)),
      move(slab('loot', [[-0.4, 0.2], [0.4, 0.2], [0.3, -0.42], [-0.3, -0.42]], 0.1, [0.3, 0]), 0.9, 0.1, 0, 0, Math.PI / 2),
      ...[0, 1, 2].map((i) => move(loft(i % 2 ? 'metal' : 'lootMark', [{ y: -0.13, w: 0.06, f: 0.03, e: 3 }, { y: -0.08, w: i % 2 ? 0.05 : 0.15, f: i % 2 ? 0.08 : 0.03, e: 3 }, { y: 0.08, w: i % 2 ? 0.05 : 0.15, f: i % 2 ? 0.08 : 0.03, e: 3 }, { y: 0.13, w: 0.06, f: 0.03, e: 3 }], 8), 0.5, -0.12 - i * 0.2, -0.34))),
  },
  chest: {
    // 胸に抱いた小さな炉。格子の奥が赤い
    crucible: (r: Rig, S: Shape) => {
      const W = S.W;
      r.add('chest',
        shell('loot', [{ y: 0.0, w: 0.9 * W, f: 0.56, b: 0.3, e: 3 }, { y: 0.4, w: 1.4 * W, f: 0.92, b: 0.34, e: 2.6 }, { y: 0.78, w: 1.5 * W, f: 0.94, b: 0.34, e: 2.6 }, { y: 1.14, w: 1.2 * W, f: 0.6, b: 0.32, e: 3 }], 22),
        move(disc('frame', 0.42, 0.16, 'z', 'dark'), 0, 0.58, 0.92), move(disc('accent', 0.3, 0.2, 'z', 'accent'), 0, 0.58, 0.92), ...[-0.16, 0, 0.16].map((x) => bar('dark', 0.06, 0.62, 0.07).translate(x, 0.58, 1.03)),
        ...pair(join([move(slab('lootMark', [[-0.16, 0.36], [0.2, 0.42], [0.24, -0.2], [-0.12, -0.34]], 0.09), 0.52 * W, 0.66, 0.68, 0, 0.5), nozzle([0.42 * W, 1.05, -0.2], [0.12, 0.42, -0.12], 0.12)])));
      r.streak('chest', [-0.26, 0.24, 0.92], [0.26, 0.24, 0.92], 0.05, '#ff8a2c');
    },
  },
};

/** 割れた鋳型。中に固まった鉄が残る */
export const mat = ([a, b, c]: string[]) => [
  armor(a, 1.9, 0.9, 1.4, 0, -0.35, 0, 0.92), box(b, 1.4, 0.3, 0.95, 0, 0.12, 0, 0.9), axle(c, 0.34, 1.2, 0, 0.26, 0), axle(c, 0.5, 0.26, 0.3, 0.26, 0),
  armor(a, 1.0, 0.62, 1.3, -0.35, 0.86, -0.15, 0.8).rotateZ(0.12), box(b, 0.22, 0.5, 1.2, 0.8, 0.2, 0, 0.7),
];
