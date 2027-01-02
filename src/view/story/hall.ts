import * as THREE from 'three';
import { kindOf, pilotType } from '../../core/arts';
import type { Inventory } from '../../core/inventory';
import { damp, makeRng } from '../../core/math';
import { dispose } from '../debris';
import { asActor, GLOW } from '../layers';
import { buildStatue, outfitOf } from '../machine';
import { armor, axle, box, paint, solid, toon } from '../shapes';
import type { Shot, StorySet } from './film';
import { CAST, humanOf } from '../../core/human';
import { HumanView, type Gesture } from '../human';
import { Bound } from '../captive';
import type { Mood } from '../humanFace';
import { Person, type Look } from './people';

const WHITE = '#d8d6c6';
const PALE = '#b9bcae';
const DEEP = '#2b3d3f';
const NIGHT = '#1d2b2e';
const MINT = '#9ff3e2';
const WARM = '#ffd58a';

export const KEEPER: Look = { robe: '#e4dfcd', trim: '#3f6f6c', skin: '#d9a985', hair: '#b9b4a8', head: 'bun', wear: 'robe', tall: 0.97, face: { shape: 'woman', tall: 'mid', front: 'mid', back: 'bob', eyes: 'calm', iris: 'gray', tint: 'silver', skin: 's3', wear: 'coat', cloth: 'cream', accent: 'mint', extra: 'none' } };
export const TESTER: Look = { robe: '#4f6a72', trim: '#d09a48', skin: '#c98f68', hair: '#3a2c26', head: 'short', wear: 'coat', tall: 1.02, face: { shape: 'man', tall: 'mid', front: 'messy', back: 'short', eyes: 'round', iris: 'green', tint: 'cocoa', skin: 's4', wear: 'coat', cloth: 'slate', accent: 'yellow', extra: 'none' } };
const CROWD = ['#8c8a72', '#6f7f78', '#a08a68', '#7a6f66', '#93a08e', '#b0a68c'];

const ringOf = (c: string, r: number, t: number, y: number, n = 40) => paint(new THREE.TorusGeometry(r, t, 5, n).rotateX(Math.PI / 2).translate(0, y, 0), c);
const disc = (c: string, r: number, h: number, y: number, r2 = r, n = 40) => paint(new THREE.CylinderGeometry(r2, r, h, n).translate(0, y + h / 2, 0), c, 0.12);

/** 塔の広間。高い筒の底に光が落ち、奥にマガネが立つ */
export function buildHall(inv: Inventory): StorySet {
  const rng = makeRng(77);
  const scene = new THREE.Scene();
  const haze = new THREE.Color('#31484a');
  scene.background = haze;
  scene.fog = new THREE.Fog(haze, 14, 70);
  const g: THREE.BufferGeometry[] = [];
  const lit: THREE.BufferGeometry[] = [];
  const R = 13;
  const TOP = 30;
  g.push(disc('#8f9a90', R + 2, 0.2, -0.2, R + 2, 48));
  for (const [r, c] of [[11.5, DEEP], [8.2, PALE], [8, '#7f8b83'], [3.4, WHITE], [3.1, '#96a198']] as const) g.push(disc(c, r, 0.012 + (12 - r) * 0.002, 0, r, 48));
  // 目覚めた台
  g.push(disc(WHITE, 1.75, 0.18, 0.02, 1.65), disc(PALE, 1.4, 0.16, 0.2, 1.3));
  lit.push(ringOf(MINT, 1.66, 0.02, 0.2), ringOf(MINT, 3.25, 0.025, 0.04), ringOf(MINT, 8.1, 0.03, 0.03, 60));
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    const turn = (q: THREE.BufferGeometry) => q.rotateY(a);
    g.push(turn(armor(i % 2 ? WHITE : PALE, 1.5, TOP, 1.2, 0, TOP / 2, R - 0.5, 0.86)), turn(box(DEEP, 1.9, 1.1, 1.6, 0, 0.55, R - 0.6)), turn(box(NIGHT, 6, TOP, 0.4, 0, TOP / 2, R + 1.1).rotateY(Math.PI / 12)));
    lit.push(turn(box(i % 3 ? MINT : WARM, 0.1, TOP - 5, 0.06, 0, TOP / 2, R - 1.14)));
    // 回廊
    if (i !== 5 && i !== 6) for (const y of [7.5, 15, 22.5]) g.push(turn(box(PALE, 7, 0.35, 2, 0, y, R - 0.2).rotateY(Math.PI / 12)), turn(box(DEEP, 6.8, 0.08, 0.08, 0, y + 1.1, R - 1.15).rotateY(Math.PI / 12)));
  }
  for (const y of [0.4, 7.2, 14.7, 22.2]) lit.push(ringOf(WARM, R - 0.1, 0.03, y, 48));
  // マガネを支える枠
  for (const s of [-1, 1]) g.push(box(DEEP, 0.5, 10.5, 0.6, s * 3.4, 5.2, -9.6), box(PALE, 1.7, 0.2, 1.8, s * 3.6, 4.4, -9), box(DEEP, 1.3, 0.35, 0.4, s * 2.6, 7.2, -9.4));
  g.push(box(DEEP, 7.4, 0.6, 0.7, 0, 10.6, -9.6), disc(DEEP, 3, 0.25, 0, 2.8).translate(0, 0, -9));
  lit.push(box(WARM, 5.6, 0.12, 0.1, 0, 10.35, -9.2));

  // 適性を測る輪。台の上に浮き、手を入れると光る
  const stand = new THREE.Group();
  stand.position.set(-1.35, 0, -0.75);
  stand.add(asActor(solid([disc(DEEP, 0.3, 0.1, 0, 0.26, 12), disc(PALE, 0.12, 0.74, 0.1, 0.08, 10), armor(WHITE, 0.5, 0.12, 0.34, 0, 0.88, 0, 0.9), armor(DEEP, 0.3, 0.2, 0.05, 0.42, 0.98, 0), axle('#d09a48', 0.02, 0.16, 0.3, 0.9, 0)], toon())));
  const hue = pilotType(inv.type).glow;
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 8, 28), new THREE.MeshBasicMaterial({ color: '#4d6a68' }));
  loop.position.set(0, 1.24, 0);
  const aura = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 6, 30), new THREE.MeshBasicMaterial({ color: hue }));
  aura.position.copy(loop.position);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.13, 0.01).translate(0, 0.06, 0), new THREE.MeshBasicMaterial({ color: '#ff5a3a' }));
  needle.position.set(0.42, 0.93, 0.032);
  needle.rotation.z = 1;
  stand.add(asActor(loop), asActor(aura), asActor(needle));

  // 外の世界の模型
  const world = new THREE.Group();
  const land: THREE.BufferGeometry[] = [disc('#6d6248', 1.75, 0.05, 0, 1.75, 40)];
  const red: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 90; i++) {
    const a = rng() * 6.28;
    const r = 0.35 + Math.sqrt(rng()) * 1.3;
    const h = 0.03 + rng() ** 3 * 0.22;
    land.push(box(i % 3 ? '#7d745c' : '#5f6257', 0.05 + rng() * 0.07, h, 0.05 + rng() * 0.07, Math.sin(a) * r, 0.05 + h / 2, Math.cos(a) * r));
  }
  for (const [x, z] of [[-1.1, -0.7], [1.2, -0.3], [0.35, 1.25], [-0.75, 1.05]]) {
    land.push(armor('#3a3534', 0.34, 0.22, 0.26, x, 0.15, z), ...[0, 1, 2].map((k) => axle('#3a3534', 0.025, 0.05, x - 0.1 + k * 0.1, 0.34, z)), ...[0, 1, 2].map((k) => box('#4a4340', 0.04, 0.24, 0.04, x - 0.1 + k * 0.1, 0.34, z)));
    red.push(box('#ff5a34', 0.24, 0.04, 0.27, x, 0.14, z), ...[0, 1, 2].map((k) => box('#ff5a34', 0.042, 0.02, 0.042, x - 0.1 + k * 0.1, 0.46, z)));
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 6, 0, 6.29, 0, 1.57), new THREE.MeshBasicMaterial({ color: MINT, transparent: true, opacity: 0.55 }));
  dome.position.y = 0.05;
  const ants = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.04, 0.035), new THREE.MeshBasicMaterial({ color: '#ff5a34' }), 60);
  const paths = Array.from({ length: 60 }, () => ({ a: rng() * 6.28, r: 0.45 + rng() * 1.15, v: (rng() - 0.5) * 0.24, w: rng() * 6 }));
  world.add(solid(land, toon()), solid(red, new THREE.MeshBasicMaterial({ vertexColors: true })), dome, ants, rimOf(MINT));
  world.position.y = 0.72;
  world.scale.setScalar(0.001);
  asActor(world);

  const mech = asActor(buildStatue(inv.body, outfitOf(inv), false, kindOf(inv)));
  mech.position.set(0, 0.25, -9);

  const hero = new HumanView(humanOf(inv, inv.slot), true).at(0, 0.45, Math.PI, -0.14);
  hero.pose = 'sit';
  const keeper = new Person(KEEPER, 'stand', 'front').at(0.15, -2.7, 0);
  const tester = new Person(TESTER, 'stand', 'front').at(-1.95, -1.75, 0.05);
  /** 話を聞きに来たときだけ居る、ヒナノ */
  const guest = new HumanView(CAST.hinano, true).at(1.75, -1.9, -0.55);
  guest.root.visible = false;
  const crowd: Person[] = [];
  for (const [r, n, off] of [[5.2, 11, 0], [6.7, 14, 0.12], [8.8, 17, 0.05]] as const) for (let i = 0; i < n; i++) {
    const a = off + (i / n) * Math.PI * 2 + (rng() - 0.5) * 0.1;
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
    // 正面の通り道と、カメラの立つ後ろは空ける
    if (Math.abs(x) < 1.5 && (z < 0 || r < 6)) continue;
    const c = CROWD[Math.floor(rng() * CROWD.length)];
    crowd.push(new Person({ robe: c, trim: rng() < 0.5 ? DEEP : '#6a5a44', skin: ['#d9a985', '#c98f68', '#a8734e', '#e2b48e'][Math.floor(rng() * 4)], hair: ['#2b2422', '#5a4232', '#b9b4a8'][Math.floor(rng() * 3)], head: (['hood', 'bun', 'short'] as const)[Math.floor(rng() * 3)], wear: 'robe', tall: 0.9 + rng() * 0.16 }, 'kneel', 'front').at(x, z, Math.atan2(-x, -z)));
  }

  // 天井から落ちる光。中の埃がゆっくり降りる
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.6, TOP, 28, 1, true).translate(0, TOP / 2, 0), new THREE.MeshBasicMaterial({ color: '#dffaf0', transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  beam.layers.set(GLOW);
  const eye = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32).rotateX(Math.PI / 2).translate(0, TOP - 0.2, 0), new THREE.MeshBasicMaterial({ color: '#f2fff8', fog: false }));
  const lid = solid([ringOf(DEEP, 4.6, 1.5, TOP, 32), ringOf(PALE, 3.4, 0.25, TOP - 0.6, 32), disc(NIGHT, R + 2, 0.4, TOP + 0.4)], toon());

  const sun = new THREE.DirectionalLight('#eafff6', 2.3);
  sun.position.set(1.6, 24, 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, far: 40 });
  sun.shadow.normalBias = 0.03;
  const fill = new THREE.HemisphereLight('#a9cfc8', '#5a4a38', 1.5);
  const side = new THREE.DirectionalLight('#ffd9a0', 0.7);
  side.position.set(-6, 4, 8);
  for (const l of [sun, fill, side]) l.layers.enableAll();
  const lamps = solid(lit, new THREE.MeshBasicMaterial({ vertexColors: true }));
  lamps.castShadow = false;
  const shell = solid(g, toon());
  scene.add(shell, lid, lamps, beam, eye, stand, world, mech, hero.root, guest.root, keeper.root, tester.root, ...crowd.map((p) => p.root), sun, sun.target, fill, side);

  let power = 0;
  let want = 0;
  let map = 0;
  let talk = false;
  const m4 = new THREE.Matrix4();
  const dim = new THREE.Color('#4d6a68');
  const bright = new THREE.Color(hue);
  // 寝たまま見上げる場面では、自分の体を写さない
  const chat = () => {
    talk = true;
    crowd.forEach((p) => (p.root.visible = false));
    hero.pose = 'stand';
    hero.at(-0.2, 0, Math.PI, 0);
    hero.root.visible = false;
  };
  /** 南のほうを向いて、遠くの音を聴いている */
  let far = 0;
  /** 第4話のあとに置いてある、組み直しの途中の黄色い機体。耳は片方だけで、脚はまだ無い */
  let patient: Bound | null = null;
  const near = (mood: Mood, act: Gesture = 'easy') => {
    far = act === 'hark' ? 1 : 0;
    keeper.root.visible = false;
    guest.feel(mood);
    guest.act = act;
    hero.root.visible = false;
    return { from: [0.62, 1.5, 0.05], to: [1.66, 1.36, -1.8], drift: [0.01, 0, -0.008], fov: 33 } as Shot;
  };
  const see = (on: boolean) => (hero.root.visible = on && !talk && !map);
  return {
    scene,
    shots: {
      up: () => (see(false), { from: [0, 0.75, 0.6], to: [0.4, 12, -1.2], drift: [0, 0.02, 0], fov: 62 }),
      crowd: () => (see(true), { from: [4.6, 3.1, 6.6], to: [-0.4, 0.9, -1.6], drift: [-0.08, 0.02, -0.04], fov: 42 }),
      keeper: () => ((keeper.root.visible = true), talk && (hero.root.visible = false), { from: [0.95, 1.5, -0.55], to: [0.12, 1.32, -2.75], drift: [-0.012, 0, -0.01], fov: 32 }),
      // 返事を選ぶ間の、主人公の顔
      you: () => ((hero.root.visible = true), talk ? { from: [0.55, 1.5, -2.1], to: [-0.22, 1.36, 0], drift: [-0.012, 0, 0], fov: 30 } : { from: [0.62, 1.2, -1.15], to: [-0.02, 0.98, 0.45], drift: [-0.012, 0, 0], fov: 34 }),
      tester: () => ((keeper.root.visible = true), { from: [-2.75, 1.58, 0.05], to: [-1.97, 1.42, -1.78], drift: [0.01, 0, 0.008], fov: 32 }),
      guest: () => near('smile'),
      guestHi: () => near('glad', 'wave'),
      guestSorry: () => near('sorry', 'sorry'),
      guestGlad: () => near('glad', 'fists'),
      // 奥の黄色い機体の、残った片耳まで入れる
      guestEar: () => ({ ...near('glad', 'wave'), from: [-0.5, 1.5, 1.7], to: [2.6, 2.35, -4.2], fov: 44 }),
      // 笑うのをやめて、南のほうへ耳をすます
      guestFar: () => near('calm', 'hark'),
      guestLean: () => near('oh', 'lean'),
      back: () => ({ from: [1.25, 1.35, 3.1], to: [-0.25, 1.25, -2.6], drift: [-0.02, 0.01, -0.02], fov: 40 }),
      mech: () => ({ from: [2.1, 1.25, -0.9], to: [-0.1, 4.7, -9], drift: [-0.05, 0.03, 0], fov: 52 }),
      ring: () => ({ from: [-0.35, 1.62, 0.5], to: [-1.42, 1.24, -0.78], drift: [-0.012, -0.004, -0.012], fov: 42 }),
      map: () => ({ from: [2.5, 2.7, 2.9], to: [0, 0.78, 0], drift: [-0.07, -0.02, 0.03], fov: 40 }),
    },
    cues: {
      wake: () => {
        crowd.forEach((p) => p.bow(0.5));
      },
      gauge: () => (want = 0.35),
      gaugeMore: () => (want = 0.65),
      gaugeMax: () => (want = 1),
      map: () => {
        map = 1;
        want = 0.15;
        hero.at(1.5, 1.7, Math.PI + 0.7, 0);
        hero.root.visible = false;
        crowd.forEach((p) => p.rise());
      },
      bow: () => {
        map = 0;
        hero.at(0, 0.45, Math.PI, -0.14);
        hero.root.visible = true;
        [keeper, tester, ...crowd].forEach((p) => p.bow(1));
      },
      // 話を聞きに来ただけのとき。ひざまずく人はいない
      talk: chat,
      guest: () => {
        chat();
        guest.root.visible = true;
      },
      guest4: () => {
        chat();
        guest.root.visible = true;
        patient = new Bound();
        for (const k of ['earL', 'legL', 'legR', 'armR'] as const) patient.drop(k);
        patient.mech.root.scale.setScalar(0.92);
        patient.sit({ x: 4.3, y: 0.5, z: -6.9 }, -0.5, 0, 0.16);
        patient.hatch.door.visible = false;
        // 受け台と、つり下げる枠、まだ付いていない部品
        scene.add(patient.mech.root, asActor(solid([armor(DEEP, 3.4, 0.5, 2.6, 4.3, 0.25, -7), box(DEEP, 0.3, 6.6, 0.3, 2.5, 3.3, -8), box(DEEP, 0.3, 6.6, 0.3, 6.1, 3.3, -8), box(PALE, 4.1, 0.34, 0.4, 4.3, 6.5, -8), armor('#39405a', 0.9, 0.8, 2.4, 2.4, 0.4, -5.2), armor('#edb431', 0.7, 0.3, 1.6, 2.6, 0.95, -5.1), armor('#39405a', 1.2, 0.7, 0.8, 5.9, 0.36, -5)], toon())));
      },
      listen: () => void (far = 1),
    },
    update(dt, time) {
      hero.update(dt, time);
      if (guest.root.visible) {
        guest.look.y += (far * 0.75 - guest.look.y) * damp(3, dt);
        guest.update(dt, time);
      }
      for (const p of [keeper, tester]) p.update(dt, time);
      if (!talk) for (const p of crowd) p.update(dt, time);
      power += (want - power) * damp(2.4, dt);
      const beat = 0.5 + 0.5 * Math.sin(time * (5 + power * 8));
      (loop.material as THREE.MeshBasicMaterial).color.copy(dim).lerp(bright, power);
      loop.rotation.set(0.35, time * (0.5 + power * 7), 0);
      aura.visible = power > 0.12;
      aura.scale.setScalar(0.85 + power * 0.7 + beat * 0.12 * power);
      aura.rotation.set(1.1, -time * 3 * power, 0.4);
      needle.rotation.z = 1 - Math.min(2, power * 3.2) + (power > 0.6 ? Math.sin(time * 40) * 0.05 : 0);
      // 測る台ごと浮き上がる
      stand.position.y = Math.max(0, power - 0.75) * 0.9 + (power > 0.8 ? Math.sin(time * 2.2) * 0.02 : 0);
      fill.intensity = 1.5 + Math.max(0, power - 0.7) * beat * 1.6;
      const k = world.scale.x + (Math.max(0.001, map) - world.scale.x) * damp(4, dt);
      world.scale.setScalar(k);
      world.visible = k > 0.01;
      if (!world.visible) return;
      world.rotation.y = time * 0.05;
      paths.forEach((p, i) => {
        p.a += p.v * dt;
        const r = p.r + Math.sin(time * 0.3 + p.w) * 0.12;
        ants.setMatrixAt(i, m4.makeTranslation(Math.sin(p.a) * r, 0.08, Math.cos(p.a) * r));
      });
      ants.instanceMatrix.needsUpdate = true;
    },
    dispose: () => dispose(scene),
  };
}
/** 模型の下から照らす台の縁 */
function rimOf(c: string) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.02, 5, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: c }));
  m.position.y = 0.04;
  return m;
}
