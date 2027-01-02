import * as THREE from 'three';
import type { Inventory } from '../../core/inventory';
import type { CaptivePart } from '../../core/unpick';
import { Bound, buildPod, type Hatch } from '../captive';
import { dispose } from '../debris';
import { armor, box, solid, toon } from '../shapes';
import { ground } from '../yard';
import { Carry, Palm, schemeOf } from './carry';
import type { P3, Shot, StorySet } from './film';

export interface ShadeOpt {
  inv: Inventory;
  /** 外された部位 */
  off: CaptivePart[];
  /** 吐き出されて、操縦席しか残っていない */
  only: boolean;
  /** latch（留め金）、creak（きしみ）、thud、servo */
  sound: (id: 'latch' | 'thud' | 'servo' | 'breakOff', gain: number, rate: number) => void;
}

const WALL = ['#dcdcc6', '#cbd0b6', '#e6e3d0'];
const DARK = '#27332c';

/** 棟のかげ。機械の通らない、狭い奥。上のすきまから、細い光が落ちる */
function alley(): THREE.Group {
  const g: THREE.BufferGeometry[] = [];
  const lit: THREE.BufferGeometry[] = [];
  const wall = (x: number, z: number, w: number, d: number, turn = 0) => {
    for (let i = 0; i < 4; i++) {
      const s = i % 2 ? 0.5 : 0;
      g.push(armor(WALL[i % 3], w - s, 5.4, d - s, 0, i * 6 + 2.9, 0).rotateY(turn).translate(x, 0, z), box(DARK, w - 1.2, 0.8, d - 1.2, 0, i * 6 + 5.9, 0).rotateY(turn).translate(x, 0, z));
      if (i % 2 === 0) lit.push(box('#d8f06a', w - 0.9, 0.2, d - 0.9, 0, i * 6 + 5.9, 0).rotateY(turn).translate(x, 0, z));
    }
  };
  wall(-3, -9.5, 34, 14);
  wall(-22, 9, 14, 26);
  wall(25, -2, 16, 20, 0.02);
  // 壁ぎわの、使われていない部品の山と管
  g.push(armor('#46544c', 4.4, 2.2, 3, -7.4, 1.1, -0.6, 0.8), armor('#7f8f76', 1.2, 1, 5, -5.2, 0.5, 1.4), armor('#6f5a3c', 2.6, 1, 2, -8.6, 0.5, 3.6), box('#66756a', 0.9, 24, 0.9, 6.6, 12, -2.1), box('#66756a', 0.6, 24, 0.6, 7.9, 12, -2.2), box(DARK, 3.4, 1, 1.4, 7.2, 3.6, -2));
  const root = new THREE.Group();
  const lamps = solid(lit, new THREE.MeshBasicMaterial({ vertexColors: true }));
  lamps.castShadow = false;
  root.add(solid(g, toon()), lamps, ground());
  return root;
}

/** 第4話の、扉を開ける所。曲がった扉を機体の指で引きはがし、ヒナノが出てくる */
export function buildShade({ inv, off, only, sound }: ShadeOpt): StorySet {
  const scene = new THREE.Scene();
  const haze = new THREE.Color('#5d6a57');
  scene.background = haze;
  scene.fog = new THREE.Fog(haze, 24, 95);
  scene.add(alley());
  const sun = new THREE.DirectionalLight('#fff1c8', 2.9);
  sun.position.set(13, 20, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 12, bottom: -8, far: 60 });
  sun.shadow.normalBias = 0.03;
  const fill = new THREE.HemisphereLight('#b6c6a8', '#4d5a44', 1.5);
  for (const l of [sun, fill]) l.layers.enableAll();
  scene.add(sun, sun.target, fill);

  const bound = only ? null : new Bound();
  const pod = only ? buildPod() : null;
  for (const k of off) bound?.drop(k);
  const SCALE = 1.232;
  const wreck = new THREE.Group();
  /** 扉の真ん中に置いた、傾いた目盛り。1目盛りが1m */
  const at = new THREE.Group();
  let hatch: Hatch;
  const settle = (dt: number) => {
    if (bound) bound.sit({ x: 0, y: 0, z: 0 }, 0, dt);
    else pod!.root.rotation.z = 0.1 + Math.sin(now * 33) * bump * 0.01;
  };
  let now = 0;
  let bump = 0;
  if (bound) {
    bound.mech.root.scale.setScalar(SCALE);
    wreck.add(bound.mech.root);
    hatch = bound.hatch;
  } else {
    pod!.root.scale.setScalar(SCALE);
    // 床に転がったまま。後ろへ傾いて、角で着いている
    pod!.root.rotation.x = -0.56;
    pod!.root.position.set(0, 0.76, -0.2);
    wreck.add(pod!.root);
    hatch = pod!.hatch;
  }
  scene.add(wreck, at);
  settle(0);
  wreck.updateMatrixWorld(true);
  hatch.root.getWorldPosition(at.position);
  at.rotation.x = bound ? -0.4 : -0.56;
  at.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  const A = (x: number, y: number, z: number): P3 => at.localToWorld(v.set(x, y, z)).toArray() as P3;
  const C = at.position;
  /** 扉の真ん中から、土地の向きのまま測った所 */
  const W = (x: number, y: number, z: number): P3 => [C.x + x, C.y + y, C.z + z];

  // 寄りで見せる手。腕から先だけを、好きな所へ置く
  const hand = new Palm(schemeOf(inv));
  hand.root.scale.setScalar(0.86);
  scene.add(hand.root);
  // ひざをついた機体の全身。引いた絵にだけ写す
  const carry = new Carry(inv, null, true);
  carry.aboard = false;
  carry.hip = 0.62;
  carry.root.position.set(4.9, 0, 5.4);
  carry.root.rotation.y = Math.PI + 0.72;
  const { girl } = carry;
  scene.add(carry.root, girl.root);
  girl.root.visible = false;
  // 最後に背負って立つところ。初めて使うときに組む
  let bearer: Carry | null = null;

  let stage: 'shut' | 'pry' | 'hand' | 'out' | 'look' | 'rise' = 'shut';
  let age = 0;
  let fell = 0;
  let steps = 0;
  const go = (k: typeof stage) => {
    stage = k;
    age = steps = 0;
  };
  /** 手を、扉のそばの決まった所へ。p は手首、to は指の向く先 */
  const aim = new THREE.Vector3();
  const grab = (p: P3, to: P3, up: P3, dt: number, pace = 5) => {
    const k = dt ? Math.min(1, dt * pace) : 1;
    hand.root.position.lerp(aim.set(...p), k);
    const m = new THREE.Matrix4();
    const z = new THREE.Vector3(...to).sub(new THREE.Vector3(...p)).normalize();
    const y = new THREE.Vector3(...up).addScaledVector(z, -new THREE.Vector3(...up).dot(z)).normalize();
    m.makeBasis(new THREE.Vector3().crossVectors(y, z), y, z);
    hand.root.quaternion.slerp(new THREE.Quaternion().setFromRotationMatrix(m), k);
  };
  /** 差し出した指。ヒナノがつかむ */
  const rest = (dt: number, pace = 4) => {
    // 人差し指だけを伸ばし、手の甲を上にして差し出す
    hand.curl = 0.3;
    hand.bend = [0, 0.72, 0.78, 0.82];
    const p = W(1.57 - tight * 0.05, -0.04 + tight * 0.03, 0.42 - tight * 0.06);
    grab(p, [p[0] - 1, p[1] + 0.04, p[2] + 0.08], [0, -1, 0.16], dt, pace);
  };
  /**
   * ヒナノの両手を、差し出した人差し指の上へ。人の手で機体の指は握れないので、手のひらを乗せて、指先を縁にかける（本人、2027-01-02）。
   * 力が入っているので、細かく震える
   */
  let tight = 0;
  let want = 0;
  const held: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(), new THREE.Vector3()];
  const cling = (time: number) => {
    hand.root.updateMatrixWorld(true);
    held.forEach((p, i) => {
      hand.root.localToWorld(p.set(-0.37, 0, i ? 1.42 + tight * 0.03 : 1.6 - tight * 0.03));
      p.y += 0.088 + Math.sin(time * (47 + i * 6)) * (0.0022 + tight * 0.0026);
      p.z -= 0.05 + Math.sin(time * 39 + i) * 0.0016;
    });
    girl.grip = held;
  };
  const warm = new THREE.PointLight('#ffe2a8', 0, 6);
  warm.layers.enableAll();
  at.add(warm);
  warm.position.set(-0.7, 0.9, 1.1);
  grab(A(2.9, 1.5, 1.6), A(0.6, 0.5, 0.3), [0, 0.3, 1], 0);
  /** 上半身を出したヒナノ。腰から下は、機体の中に隠れる */
  const lean = (rise: number) => {
    girl.pose = 'stand';
    girl.root.position.set(C.x + 0.2, C.y - 1.02 - (1 - rise) * 0.34, C.z + 0.34 - (1 - rise) * 0.2);
    girl.root.rotation.y = 0.06;
  };
  /** 暗がりから出てくる間の、ヒナノの明るさ。0 で奥の暗さに溶ける */
  const tints = new Map<THREE.MeshToonMaterial, THREE.Color>();
  girl.root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    for (const m of [o.material].flat() as THREE.MeshToonMaterial[]) if (m.color && !tints.has(m)) tints.set(m, m.color.clone());
  });
  const dim = (k: number) => tints.forEach((c, m) => void m.color.copy(c).multiplyScalar(k));
  const face = (k: number): Shot => ({ from: [C.x + 0.75, C.y + 0.62, C.z + 2.1 - k], to: [C.x + 0.06, C.y + 0.28 + k * 0.24, C.z + 0.1], drift: [-0.01, 0, -0.01], fov: 39 - k * 3 });
  const wide = (on: boolean) => {
    carry.mech.root.visible = carry.palm.root.visible = on;
    hand.root.visible = !on;
  };
  return {
    scene,
    shots: {
      // 棟のかげに置いた機体と、その前にひざをつく主人公の機体
      carry: () => (wide(true), { from: [-9.4, 4.6, 12.6], to: [1.6, 3.2, 1.2], drift: [0.08, 0, -0.06], fov: 46 }),
      door: () => (wide(false), { from: A(0.5, -0.1, 3.3), to: A(0, 0.02, 0), drift: [0, 0, -0.03], fov: 34 }),
      pry: () => (wide(false), { from: A(-1.15, 0.75, 2.9), to: A(0.34, 0.16, 0.2), drift: [0.01, 0, -0.02], fov: 42 }),
      // 扉のすきまと、機体の指と、そこにつかまって出てくるヒナノを、1枚に入れる
hand: () => (wide(false), { from: W(-0.3, 0.6, 2.2), to: W(0.2, 0.17, 0.45), drift: [0.01, 0, -0.02], fov: 35 }),
      out: () => (wide(false), face(0)),
      // つかんだままの手と、その向こうの顔
grip: () => (wide(false), { from: W(0.85, 0.55, 2.25), to: W(0.24, 0.2, 0.5), drift: [-0.006, 0, -0.01], fov: 36 }),
      tear: () => (wide(false), face(0.95)),
      rest: () => (age < 2.4 ? (wide(true), (girl.root.visible = true), { from: [-4.4, 3.1, 9.6], to: [0.9, 2, 0.6], fov: 44 }) : (wide(true), { from: [0.9, 1.9, 1.2], to: [2.35, 1.42, 3.5], drift: [0.006, 0, 0.008], fov: 36 })),
      // 手のひらと、その上のヒナノへ、斜め横から寄る。立ち上がるのに付いて上がる
      rise: () => {
        if (!bearer) return { from: [-2.4, 1.9, 14.2], to: [2.1, 5.2, 4.2], fov: 50 };
        bearer.root.updateMatrixWorld(true);
        const s = bearer.seat();
        const yaw = bearer.root.rotation.y;
        const on = (side: number, up: number, front: number): P3 => [s.x + Math.cos(yaw) * side + Math.sin(yaw) * front, s.y + up, s.z - Math.sin(yaw) * side + Math.cos(yaw) * front];
        return { from: on(1.7, 0.95, 2.5), to: on(-0.22, 0.5, -0.1), fov: 44 };
      },
      you: () => (wide(true), { from: [1.9, 3.4, 0.2], to: [4.7, 5.1, 5.4], drift: [0.01, 0, 0], fov: 44 }),
    },
    cues: {
      carry: () => sound('servo', 0.7, 0.85),
      still: () => go('shut'),
      pry: () => {
        go('pry');
        sound('servo', 0.5, 1.2);
      },
      hand: () => {
        go('hand');
        // 扉が外れて落ちる
        hatch.door.rotation.y = -1.5;
        scene.attach(hatch.door);
        girl.show('bust');
        girl.act = 'lean';
        girl.feel('doubt');
        girl.dazzled = true;
        sound('breakOff', 0.55, 1.5);
      },
      out: () => {
        go('out');
        girl.show('bust');
        girl.dazzled = false;
        dim(1);
        hatch.door.visible = false;
        girl.root.visible = true;
        girl.feel('doubt');
        girl.act = 'hold';
        sound('latch', 0.3, 1.8);
      },
      // 指を自分のほうへ引き寄せ、身をすぼめて、うつむく
      grip: () => {
        want = 1;
        girl.act = 'lean';
      },
      // 言い返してから、本音が出るまで。まだ、すぐ横を見ている
      told: () => {
        want = 0.5;
        girl.feel('doubt');
        girl.act = 'hold';
      },
      // 来てくれて、ありがと。目を細めて笑い、たまった涙が1粒ずつこぼれる
      weep: () => {
        girl.feel('weep');
        girl.tears = -0.25;
      },
      tear: () => {
        want = 0.5;
        girl.feel('teary');
        girl.act = 'hold';
        warm.intensity = 1.3;
      },
      // 別案（docs/story/4-lines.md）の3つ。飛び出して抱きつく、ひざが抜けて座る、指に寄りかかる
      hug: () => {
        go('out');
        girl.show('bust');
        hatch.door.visible = false;
        girl.root.visible = true;
        girl.feel('glad');
        girl.act = 'hold';
      },
      flop: () => {
        girl.feel('oh');
        girl.act = 'none';
      },
      lean: () => {
        girl.feel('teary');
        girl.act = 'hold';
      },
      look: () => {
        go('look');
        girl.show('all');
        // 出たあとの操縦席は、背中を下にして転がっている
        if (pod) {
          pod.root.rotation.x = -1.22;
          pod.root.position.y = 0.96;
        }
        girl.grip = null;
        hand.bend = null;
        girl.look.x = girl.look.y = 0;
        girl.pose = 'stand';
        girl.feel('oh');
        girl.act = 'gasp';
        girl.root.visible = true;
        girl.root.position.set(2.35, 0, 3.5);
        girl.root.rotation.y = Math.PI + 0.72;
      },
      rise: () => {
        go('rise');
        girl.feel('calm');
        wreck.visible = at.visible = carry.root.visible = girl.root.visible = false;
        hand.root.visible = false;
        const load = only ? buildPod() : new Bound();
        if (load instanceof Bound) for (const k of off) load.drop(k);
        bearer = new Carry(inv, load);
        bearer.root.position.set(2.2, 0, 4);
        bearer.root.rotation.y = -0.35;
        bearer.girl.feel('calm');
        scene.add(bearer.root);
        // 手のひらの上だけ、少し明るく
        const lamp = new THREE.PointLight('#fff0cc', 5, 7);
        lamp.layers.enableAll();
        lamp.position.set(1.6, 0, 3.4).add(bearer.hold);
        lamp.position.y = 5.2;
        bearer.root.add(lamp);
        bearer.hip = 0.66;
        for (let i = 0; i < 40; i++) bearer.update(0.05, 0);
        bearer.hip = 0.945;
        sound('servo', 0.9, 0.8);
      },
    },
    update: (dt, time) => {
      now = time;
      age += dt;
      bump *= 1 - Math.min(1, dt * 7);
      settle(dt);
      if (bearer) return void bearer.update(dt, time);
      const { door } = hatch;
      if (stage === 'shut') {
        // 中で身じろぎする音
        hand.curl = 0.22;
        grab(A(2.9, 1.5, 1.6), A(0.6, 0.5, 0.3), [0, 0.3, 1], dt);
      } else if (stage === 'pry') {
        // 指先を折れた角へ差し入れ、3回に分けて引く
        hand.curl = age < 0.7 ? 0.3 : 0.52;
        const k = [0.8, 1.7, 2.6].filter((t) => age > t).length;
        if (k > steps) {
          steps = k;
          bump = 1;
          if (bound) bound.jolt = 1;
          sound('latch', 1, 0.42 + k * 0.05);
          sound('breakOff', 0.28, 1.7);
        }
        const open = [0, 0.16, 0.44, 0.86][k];
        door.rotation.y += (-open - door.rotation.y) * Math.min(1, dt * 7);
        const e = -door.rotation.y;
        grab(A(1.5 - e * 0.4, 0.62, 0.95 + e * 0.95), A(0.42 - e * 0.28, 0.42, 0.1 + e * 0.75), [0.2, 0.4, -1], dt);
      } else if (stage === 'hand') {
        fell += dt;
        door.position.y = Math.max(0.12, door.position.y - fell * 9 * dt * 2);
        door.position.z += dt * (door.position.y > 0.2 ? 1.6 : 0);
        door.rotation.x = Math.max(-1.5, door.rotation.x - dt * 2.6);
        if (door.position.y <= 0.13 && steps === 0) {
          steps = 1;
          sound('thud', 0.9, 1.2);
        }
        // 機体の指が先に着く。暗がりから、その指につかまって、顔と肩を引き上げるように出てくる
        rest(dt, 9);
        const k = Math.min(1, Math.max(0, (age - 0.35) / 1.5));
        girl.root.visible = true;
        lean(k * k * (3 - 2 * k));
        dim(0.02 + 0.98 * Math.min(1, k * 1.15) ** 2);
        cling(time);
        // まぶしくて目をつぶり、それからこちらを見る
        girl.dazzled = age < 1.95;
        girl.look.x += ((age < 1.95 ? 0.3 : -0.05) - girl.look.x) * Math.min(1, dt * 5);
      } else if (stage === 'out') {
        rest(dt);
        lean(1);
        cling(time);
        // すぐ横を向き、次の言葉でこちらへ戻る
        tight += (want - tight) * Math.min(1, dt * 4);
        girl.root.position.y -= tight * 0.05;
        const away = warm.intensity === 0 ? 1 : 0;
        girl.look.y += ((away ? 0.72 : 0.3) - girl.look.y) * Math.min(1, dt * 4);
        girl.look.x += ((away ? 0.06 + tight * 0.16 : -0.16) - girl.look.x) * Math.min(1, dt * 4);
      } else if (stage === 'look' && age > 2.4 && age - dt <= 2.4) {
        girl.root.rotation.y = Math.PI + 0.5;
        girl.act = 'easy';
        girl.feel(only ? 'glad' : 'smile');
      }
      hand.update(dt);
      carry.update(dt, time);
      // 向かいの壁から返る、やわらかい光
      fill.intensity = 1.5 + (stage === 'out' ? 0.25 : 0);
    },
    dispose: () => dispose(scene),
  };
}
