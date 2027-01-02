import * as THREE from 'three';
import type { Inventory } from '../../core/inventory';
import { enemyDef } from '../../core/enemy';
import { makeRng } from '../../core/math';
import type { CaptivePart } from '../../core/unpick';
import { Bound, buildPod } from '../captive';
import { dispose } from '../debris';
import { paverOf } from '../foes/layer';
import { asActor } from '../layers';
import { buildMech, type Mech } from '../mechModel';
import { armor, box, paint, solid, toon } from '../shapes';
import { ground } from '../yard';
import { Carry } from './carry';
import type { P3, Shot, StorySet } from './film';

export interface RimOpt {
  inv: Inventory;
  off: CaptivePart[];
  /** 操縦席しか残っていない */
  only: boolean;
  sound: (id: 'latch' | 'thud' | 'slam' | 'storyBuzz' | 'step' | 'servo' | 'smg', gain: number, rate: number) => void;
}
/** 床の板1枚の大きさと、置いた板の上の面 */
const TILE = 8;
const TOP = 0.42;
/** 並べていく列 [z]。機械が1体ずつ受け持つ */
const ROWS = [-TILE, 0, TILE];
/** 1枚を並べるのにかかる秒数 */
const BEAT = 3.6;
/** たたいたあと、継ぎ目がふるえて光る秒数 */
const LAST = 2.6;
/** 見ている間に進まないよう、列の先頭の所 */
const EDGE = 0;
/** ヒナノがたたく所。床の継ぎ目が十字に交わる所（5m ごと）へ、こぶしが着くように立つ */
const CROSS = { x: -5, z: 20 };
const WALL = ['#dcdcc6', '#cbd0b6', '#e6e3d0'];

/** 町の外れ。+X が外。後ろに棟が並び、手前の口から、出来た床がまっすぐ外へ伸びている */
function town(): THREE.Group {
  const g: THREE.BufferGeometry[] = [];
  const lit: THREE.BufferGeometry[] = [];
  const shed = (x: number, z: number, w: number, d: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1.6 : 0;
      g.push(armor(WALL[(i + Math.abs(Math.round(x))) % 3], w - s, 8.2, d - s, x, i * 9 + 4.4, z), box('#27332c', w - 3, 0.9, d - 3, x, i * 9 + 8.9, z));
      if (i % 2 === 0) lit.push(box('#d8f06a', w - 2.5, 0.26, d - 2.5, x, i * 9 + 8.9, z));
    }
    for (const q of [-0.5, 0, 0.5]) g.push(box('#66756a', w * 0.5, 2.6, 3.2, x, n * 9 + 1, z + q * d * 0.5));
  };
  shed(-64, -52, 36, 52, 4);
  shed(-64, 50, 36, 52, 3);
  shed(-108, 0, 40, 48, 4);
  // 町の左（-Z）は空けてある。床だけが、地平線まで続く（wide の絵）
  for (const [x, z, n] of [[-90, 116, 4], [-52, 128, 3], [-140, 74, 4]]) shed(x, z, 36, 50, n);
  // 機械の出てくる口
  g.push(box('#66756a', 4, 20, 3, -44, 10, -17), box('#66756a', 4, 20, 3, -44, 10, 17), box('#66756a', 4, 3, 37, -44, 20, 0));
  lit.push(box('#f2a63c', 0.6, 1.2, 30, -86, 2, 0), box('#8a4a1c', 0.5, 12, 30, -87, 8, 0));
  const root = new THREE.Group();
  const lamps = solid(lit, new THREE.MeshBasicMaterial({ vertexColors: true }));
  lamps.castShadow = false;
  root.add(solid(g, toon()), lamps);
  return root;
}

/** 第4話の終わり。仕上がった機械が、武器を持たずに、床を起こして並べていく */
export function buildRim({ inv, off, only, sound }: RimOpt): StorySet {
  const scene = new THREE.Scene();
  const haze = new THREE.Color('#a3a67c');
  scene.background = haze.clone();
  const fog = (scene.fog = new THREE.Fog(haze.clone(), 60, 420));
  const sun = new THREE.DirectionalLight('#fff0c0', 2.7);
  sun.position.set(-26, 40, 34);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 34, bottom: -34, far: 120 });
  sun.shadow.normalBias = 0.05;
  const fill = new THREE.HemisphereLight('#cfd3b0', '#5f5a48', 1.5);
  for (const l of [sun, fill]) l.layers.enableAll();
  scene.add(sun, sun.target, fill, town());

  // まだ手の付いていない、灰色の地面。石と、ひびだけがある
  const rng = makeRng(91);
  const dirt: THREE.BufferGeometry[] = [paint(new THREE.PlaneGeometry(1600, 1600, 1, 1).rotateX(-Math.PI / 2), '#77705f', 0)];
  for (let i = 0; i < 150; i++) {
    const [x, z, s] = [4 + rng() * 190, (rng() - 0.5) * 190, 0.5 + rng() ** 3 * 4];
    dirt.push(box(['#6a6252', '#8a8270', '#5d584c'][i % 3], s, s * 0.5, s * 0.8, 0, 0, 0, 0.6).rotateY(rng() * 6).translate(x, s * 0.16, z));
  }
  for (let i = 0; i < 40; i++) dirt.push(box('#5f5849', 9 + rng() * 22, 0.05, 0.3 + rng() * 0.5, 0, 0, 0).rotateY(rng() * 3).translate(4 + rng() * 150, 0.03, (rng() - 0.5) * 150));
  scene.add(solid(dirt, toon()));
  // 出来た床。口からここまで続き、町の両わきへも広がる
  const done = ground();
  done.geometry = new THREE.PlaneGeometry(1500, 1500).rotateX(-Math.PI / 2);
  done.position.set(EDGE - 750, TOP - 0.02, 0);
  // 留めた継ぎ目の光。遠くへ行くほど細くかすむ
  const seams = new THREE.Mesh(solid([
    ...Array.from({ length: 22 }, (_, i) => box('#c8de6e', 620, 0.03, 0.34, -330, TOP + 0.01, -62 - i * 24)),
    ...Array.from({ length: 24 }, (_, i) => box('#c8de6e', 0.34, 0.03, 520, -24 - i * 24, TOP + 0.01, -320)),
  ], toon()).geometry, new THREE.MeshBasicMaterial({ vertexColors: true }));
  scene.add(done, seams);
  const curb = solid([box('#3c463e', 0.4, TOP, 1500, EDGE - 0.1, TOP / 2, 0)], toon());
  scene.add(curb);

  /** 板。表は出来た床と同じ色で、びょうで留めると継ぎ目が光る */
  const slab = solid([armor('#5b6b5e', TILE - 0.16, TOP, TILE - 0.16, 0, 0, 0), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box('#8fa085', 0.5, 0.1, 0.5, x * 3.2, TOP / 2, z * 3.2))), box('#4c5a50', TILE - 2.4, 0.06, 0.24, 0, TOP / 2, 0)], toon());
  const rimGeo = solid([...[-1, 1].flatMap((s) => [box('#ffffff', TILE - 0.3, 0.1, 0.16, 0, 0, s * (TILE / 2 - 0.12)), box('#ffffff', 0.16, 0.1, TILE - 0.3, s * (TILE / 2 - 0.12), 0, 0)])], toon()).geometry;
  const plates = ROWS.map((z, r) => Array.from({ length: 7 }, (_, n) => {
    const o = new THREE.Group();
    const m = new THREE.Mesh(slab.geometry, slab.material);
    m.castShadow = m.receiveShadow = true;
    const glow = new THREE.Mesh(rimGeo, new THREE.MeshBasicMaterial({ color: '#d8f06a', transparent: true, opacity: 0 }));
    glow.position.y = TOP / 2 + 0.03;
    // 手前の縁を軸に起こす
    m.position.x = glow.position.x = TILE / 2;
    o.add(m, glow);
    o.position.set(EDGE + n * TILE, TOP / 2 + 0.01, z);
    scene.add(o);
    return { o, glow, n, r };
  }));
  // 伏せたまま、先に置いてある板
  const wait = new THREE.InstancedMesh(solid([armor('#6c6656', TILE - 1.1, 0.3, TILE - 1.1, 0, 0, 0)], toon()).geometry, toon(), 3 * 12);
  const m4 = new THREE.Matrix4();
  ROWS.forEach((z, r) => Array.from({ length: 12 }, (_, n) => wait.setMatrixAt(r * 12 + n, m4.makeRotationY((r * 7 + n * 3) % 5 * 0.03 - 0.06).setPosition(EDGE + n * TILE + TILE / 2, 0.16, z))));
  wait.receiveShadow = true;
  scene.add(wait);

  // 仕上がった機械。腕の桁で板を起こし、槌でたたき、びょうで留める
  const look = enemyDef({ type: 'layer' }).look;
  const scale = enemyDef({ type: 'layer' }).scale;
  interface Worker { m: Mech; z: number; off: number; told: number }
  const crew = ROWS.map((z, i): Worker => {
    const m = buildMech(look);
    m.root.scale.setScalar(scale);
    m.root.rotation.order = 'YXZ';
    scene.add(asActor(m.root));
    return { m, z, off: [0.35, 0, 0.6][i], told: -1 };
  });
  // 続いて口から出てくる列。遠くに居るので、歩くだけ
  const tail = [0, 1, 2].map((i) => {
    const m = buildMech(look);
    m.root.scale.setScalar(scale);
    scene.add(asActor(m.root));
    return { m, z: [-5, 4, -2][i], x: -32 - i * 15 };
  });

  const load = only ? buildPod() : new Bound();
  if (load instanceof Bound) for (const k of off) load.drop(k);
  const hero = new Carry(inv, load);
  const { girl } = hero;
  scene.add(hero.root);
  const HIDE = { x: -19, z: 25 };
  hero.root.position.set(HIDE.x, TOP, HIDE.z);
  // 列のほうを向いて、かげから見る
  hero.root.rotation.y = 2.5;
  hero.hip = 0.72;
  hero.face = 0.9;
  // 身を隠す、棟の張り出し
  scene.add(solid([armor('#cbd0b6', 9, 13, 5, -14.5, 6.6, 17.5), box('#27332c', 7.6, 0.8, 4, -14.5, 13.4, 17.5), armor('#66756a', 10.4, 1.4, 6.2, -14.5, 0.9, 17.5)], toon()));

  // たたいた所から、床の継ぎ目に沿って走る光。細かくふるえながら、遠くへ消える
  const TREMOR: [number, number, boolean][] = [];
  for (let i = -18; i <= 18; i++) for (const [x, z, along] of [[CROSS.x + i * 0.3, CROSS.z, true], [CROSS.x, CROSS.z + i * 0.3, false]] as const) TREMOR.push([x, z, along]);
  const tremor = new THREE.InstancedMesh(new THREE.BoxGeometry(0.31, 0.02, 0.05), new THREE.MeshBasicMaterial({ color: '#e2f58a' }), TREMOR.length);
  tremor.frustumCulled = false;
  scene.add(tremor);
  const turnY = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0);

  /** 立って床を見渡してから、こちらへ向き直るまでの秒数 */
  let turned = -1;
  let work = true;
  /** 並べ始めてからの秒数と、機械の進んだ先 */
  let run = 6.2;
  let wave = 9;
  let knocks: number[] = [];
  let walk = 0;
  let dusk = 0;
  let wantDusk = 0;
  const day = { bg: haze.clone(), sun: sun.color.clone(), sky: fill.color.clone() };
  const eve = { bg: new THREE.Color('#8a5f48'), sun: new THREE.Color('#ff9a50'), sky: new THREE.Color('#9a86a0') };
  const SPOT = { x: CROSS.x - 0.1, z: CROSS.z - 0.5 };
  const buzz = (gain: number) => {
    sound('thud', 0.5, 2.1);
    sound('storyBuzz', gain, 1);
    wave = 0;
  };
  const down = () => {
    hero.aboard = false;
    hero.hold.set(0.62, -1.9, 1.45);
    hero.hip = 0.6;
    hero.root.position.set(-10.6, TOP, 24);
    hero.root.rotation.y = 2.2;
    scene.add(girl.root);
    girl.root.position.set(SPOT.x, TOP, SPOT.z);
    girl.root.rotation.y = 0.35;
  };
  /** 床を見渡していたのを、こちらへ向き直る */
  const face = () => {
    turned = -1;
    if (!hero.aboard) girl.root.rotation.y = 0.35;
  };
  const board = () => {
    hero.aboard = true;
    hero.hold.set(0.62, -1.24, 1.5);
    hero.root.add(girl.root);
    girl.look.x = girl.look.y = 0;
  };
  const p = new THREE.Vector3();
  const size = new THREE.Vector3();
  /** 手のひらの上のヒナノの顔。機体の正面から見た横（+ が機体の左）、高さ、前 */
  const near = (side: number, up: number, front: number, to = 0.1): Shot => {
    hero.root.updateMatrixWorld(true);
    const s = hero.seat(p).clone();
    const yaw = hero.root.rotation.y;
    const f: P3 = [s.x + Math.sin(yaw) * front + Math.cos(yaw) * side, s.y + up, s.z + Math.cos(yaw) * front - Math.sin(yaw) * side];
    return { from: f, to: [s.x, s.y + 0.62 + to, s.z], fov: 34 };
  };
  const G = (x: number, y: number, z: number): P3 => [SPOT.x + x, TOP + y, SPOT.z + z];
  return {
    scene,
    shots: {
      line: () => ({ from: [-27, 5.8, 9.5], to: [4, 2.6, -2], drift: [0.25, 0.02, 0], fov: 46 }),
      peek: () => ({ ...near(1.0, 1.0, 2.5), drift: [0.01, 0, 0] }),
      // 起こしている途中の板を、横から
      pave: () => ({ from: [EDGE + 24, 5, 23], to: [EDGE + 11.5, 2.6, 2], drift: [0.5, 0.02, 0], fov: 46 }),
      listen: () => ({ ...near(0.75, 0.86, 1.95), drift: [0.005, 0, 0], fov: 32 }),
      turn: () => ({ ...near(0.2, 0.95, 1.9), drift: [0, 0, 0], fov: 32 }),
      // 上がっていくカメラ。床が、見えなくなる先まで続く
      wide: () => ({ from: [-52, 14, -108], to: [-196, -6, -184], drift: [0.4, 1.3, 0.3], fov: 54 }),
      girl: () => ({ ...near(0.3, 0.92, 1.8), drift: [0.005, 0, 0], fov: 32 }),
      tap: () => ({ from: G(3.4, 1.5, 2.7), to: G(-0.3, 0.72, 0.1), drift: [-0.03, 0, -0.01], fov: 42 }),
      near: () => ({ from: G(-1.15, 0.78, 1.75), to: G(0.04, 0.4, 0.22), drift: [0, 0.004, -0.01], fov: 42 }),
      stand: () => ({ from: G(4.4, 1.5, 5.4), to: G(-6, 2.2, -12), drift: [-0.05, 0.03, 0], fov: 50 }),
      girlStand: () => ({ from: G(0.95, 1.6, 1.95), to: G(0.02, 1.34, 0), drift: [0, 0, -0.008], fov: 32 }),
      home: () => ({ ...near(0.3, 0.9, 1.75), drift: [0.005, 0, 0], fov: 32 }),
      dusk: () => ({ from: [hero.root.position.x + 9.5, 3.4, hero.root.position.z - 9], to: [hero.root.position.x - 1, 5, hero.root.position.z + 2], fov: 48 }),
      you: () => {
        hero.root.updateMatrixWorld(true);
        const { x, z } = hero.root.position;
        const yaw = hero.root.rotation.y;
        return { from: [x + Math.sin(yaw) * 8 + Math.cos(yaw) * 4.2, 4.6, z + Math.cos(yaw) * 8 - Math.sin(yaw) * 4.2], to: [x, 5.6, z], drift: [0.01, 0, 0], fov: 42 };
      },
    },
    cues: {
      line: () => girl.feel('calm'),
      peek: () => {
        girl.feel('doubt');
        girl.act = 'lean';
      },
      pave: () => {
        girl.act = 'none';
        // 1枚めを起こしはじめる所から見せる
        run = BEAT + 0.15;
      },
      listen: () => {
        girl.feel('calm');
        girl.act = 'hark';
        girl.look.y = -0.3;
      },
      turn: () => {
        girl.feel('oh');
        girl.act = 'none';
        girl.look.y = 0.2;
      },
      wide: () => void (girl.look.y = 0),
      wonder: () => {
        face();
        girl.feel('doubt');
        girl.act = 'think';
      },
      calm: () => {
        face();
        girl.feel('calm');
        girl.act = 'easy';
      },
      tap: () => {
        // 機械は、もう先へ行ってしまった
        work = false;
        // 起こしかけの板が残らないよう、置き終えた所で止める
        run = Math.ceil(run / BEAT) * BEAT - 0.1;
        down();
        girl.pose = 'squat';
        girl.feel('calm');
        girl.act = 'knock';
        knocks = [0.9, 2.3];
      },
      again: () => {
        girl.pose = 'squat';
        girl.feel('oh');
        girl.act = 'knock';
        knocks = [0.5];
      },
      stand: () => {
        girl.pose = 'stand';
        girl.feel('calm');
        girl.act = 'easy';
        girl.root.rotation.y = 2.7;
        turned = 2.6;
      },
      home: () => {
        board();
        girl.feel('glad');
        girl.act = 'none';
      },
      dusk: () => {
        wantDusk = 1;
        board();
        girl.feel('calm');
        girl.act = 'hark';
        // 町を離れる。ヒナノは、後ろの床のほうを見ている
        hero.hip = 0.945;
        hero.root.position.set(36, 0, 46);
        hero.root.rotation.y = 0.5;
        hero.face = Math.PI * 0.72;
        work = false;
        walk = 5;
      },
    },
    update: (dt, t) => {
      if (work) run += dt;
      // 板を起こす、たたく、留める、次へ進む
      for (const w of crew) {
        const s = run - w.off;
        // 7枚目まで来たら、そこで続ける
        const n = Math.min(5, Math.max(0, Math.floor(s / BEAT)));
        const u = (s / BEAT) % 1;
        const x = EDGE + n * TILE - 3.6 + Math.min(1, Math.max(0, (u - 0.84) / 0.16)) * TILE;
        const { m } = w;
        m.root.visible = work;
        m.root.position.set(x, TOP, w.z);
        m.root.rotation.y = Math.PI / 2;
        const pace = u > 0.84 ? TILE / (BEAT * 0.16) : 0;
        if (work) m.walk!(m, { forward: pace, right: 0, walkSpeed: 16, grounded: true, boosting: false, pitch: 0, scale }, dt);
        const paver = paverOf(m);
        // すくい上げ、下ろし、2回たたく
        const [pose, left] = u < 0.36 ? [2, 0.3] : u < 0.4 ? [0, 0.2] : u < 0.5 ? [1, 0.2] : u < 0.56 ? [-1, 0.2] : u < 0.66 ? [1, 0.2] : u < 0.72 ? [-1, 0.2] : [0, 0];
        Object.assign(paver, { arm: pose, left });
        if (u > 0.73 && u < 0.83) paver.aim = 0.2;
        const beat = n * 10 + [0.4, 0.52, 0.68, 0.76, 0.8].filter((k) => u > k).length;
        if (work && beat !== w.told) {
          const k = beat % 10;
          if (w.told >= 0 && k) {
            if (k < 4) sound(k === 1 ? 'slam' : 'latch', k === 1 ? 0.4 : 0.8, k === 1 ? 1.1 : 0.5);
            else {
              sound('smg', 0.35, 0.72);
              paver.kick = 1;
            }
          }
          w.told = beat;
        }
        const list = plates[crew.indexOf(w)];
        for (const q of list) {
          const now = q.n === n ? u : q.n < n ? 1 : 0;
          q.o.visible = q.n <= n && now > 0;
          // 持ち上がって、向こうへ返り、ばたんと落ちる
          const lift = now < 0.16 ? Math.sin((now / 0.16) * (Math.PI / 2)) * 0.9 : now < 0.36 ? 0.9 : now < 0.4 ? 0.9 * (1 - ((now - 0.36) / 0.04) ** 2) : 0;
          q.o.rotation.z = lift;
          const lit = now > 0.76 ? Math.min(1, (now - 0.76) / 0.05) * (q.n < n ? 0.42 : 1) : 0;
          (q.glow.material as THREE.MeshBasicMaterial).opacity = lit;
        }
      }
      for (const w of tail) {
        w.m.root.visible = work;
        if (!work) continue;
        w.x = w.x > -12 ? -60 : w.x + 3.2 * dt;
        w.m.root.position.set(w.x, TOP, w.z);
        w.m.root.rotation.y = Math.PI / 2;
        w.m.walk!(w.m, { forward: 3.2, right: 0, walkSpeed: 16, grounded: true, boosting: false, pitch: 0, scale }, dt);
      }
      if (knocks.length) {
        knocks = knocks.map((k) => k - dt);
        if (knocks[0] <= 0) {
          knocks.shift();
          buzz(1);
        }
      }
      wave += dt;
      // こぶし。たたく前に上げ、あとは床に付けたまま
      const next = knocks[0] ?? 9;
      girl.fist = next < 0.5 ? Math.sin(Math.min(1, next / 0.16) * (Math.PI / 2)) * Math.min(1, (0.5 - next) / 0.2) * 0.2 : 0;
      tremor.visible = wave < LAST;
      if (tremor.visible) {
        TREMOR.forEach(([x, z, along], i) => {
          const far = Math.hypot(x - CROSS.x, z - CROSS.z);
          // 光は外へ走り、近い所ほど長く残る
          const on = wave > far / 9 ? Math.max(0, 1 - wave / LAST) * (1 - far / 6.4) : 0;
          const jump = Math.sin(t * 71 + i * 2.1) * 0.045 * on;
          p.set(x + (along ? 0 : jump), TOP + 0.03 + Math.abs(Math.sin(t * 53 + i)) * 0.05 * on, z + (along ? jump : 0));
          turnY.setFromAxisAngle(UP, along ? 0 : Math.PI / 2);
          tremor.setMatrixAt(i, m4.compose(p, turnY, size.set(on > 0.02 ? 1 : 0, 1, 0.4 + on * 1.5)));
        });
        tremor.instanceMatrix.needsUpdate = true;
      }
      if (walk) {
        hero.root.position.x += Math.sin(hero.root.rotation.y) * walk * dt;
        hero.root.position.z += Math.cos(hero.root.rotation.y) * walk * dt;
      }
      if (hero.update(dt, t, walk)) sound('step', 0.5, 0.8);
      dusk += (wantDusk - dusk) * Math.min(1, dt * 3);
      (scene.background as THREE.Color).copy(day.bg).lerp(eve.bg, dusk);
      fog.color.copy(scene.background as THREE.Color);
      sun.color.copy(day.sun).lerp(eve.sun, dusk);
      fill.color.copy(day.sky).lerp(eve.sky, dusk);
      if (wantDusk) sun.position.set(hero.root.position.x - 60, 16, hero.root.position.z - 20);
      sun.target.position.set(wantDusk ? hero.root.position.x : 0, 0, wantDusk ? hero.root.position.z : 8);
      if (turned > 0 && (turned -= dt) <= 0) girl.root.rotation.y = 0.35;
    },
    dispose: () => dispose(scene),
  };
}
