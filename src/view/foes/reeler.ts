import * as THREE from 'three';
import reeler from '../../data/enemies/reeler.json';
import { damp } from '../../core/math';
import type { MechSpec } from '../../core/look';
import type { Rig, Shape } from '../frame';
import { held } from '../held';
import type { Mech } from '../mechModel';
import { along, disc, join, loft, move, pair, rod, shell, slab, type Tone, type V } from '../sculpt';
import { armor, box, solid, toon } from '../shapes';
import { skeleton } from './skeleton';
import { Loose } from './titan';

const { special: P } = reeler;
/** 巻き胴の軸と太さ、幅の半分 */
const DRUM: V = [0, 2.1, 2.7];
const R = 1.75;
const WIDE = 2.2;
/** 送り足が1歩で動く前後の幅と、上げる高さ */
const STRIDE = 1.5;
const LIFT = 0.7;
/** 帯に載せて見せる部品の数 */
const LOADS = 6;
const PART = '#e08a34';

/** 街の帯を流れるのと同じ部品。床、放った弾で使い回す */
let lump: THREE.Mesh | null = null;
export const lumpMesh = () => {
  lump ??= solid([armor(PART, 2.5, 0.8, 1.7, 0, 0, 0), box('#27332c', 0.6, 0.6, 2.5, 0.5, -0.1, 0)], toon());
  return new THREE.Mesh(lump.geometry, lump.material);
};
/** 機体に積む分。形は同じで、色を役割で持つ */
const lumpOf = (tone: Tone, k = 1) => join([
  loft(tone, [{ y: -0.4, w: 2.3, f: 0.76, e: 7 }, { y: -0.3, w: 2.5, f: 0.85, e: 7 }, { y: 0.3, w: 2.5, f: 0.85, e: 7 }, { y: 0.4, w: 2.3, f: 0.76, e: 7 }], 14),
  loft('dark', [{ y: -0.4, w: 0.6, f: 1.25, x: 0.5, e: 7 }, { y: 0.2, w: 0.6, f: 1.25, x: 0.5, e: 7 }], 8),
]).scale(k, k, k);

export interface Reel {
  /** 帯を床へ伸ばす。way は流れの向き、time は流れ始めるまで */
  lay(at: { x: number; y: number; z: number }, yaw: number, len: number, way: number, time: number): void;
  /** 流れている。来なくなったら、少しして消える */
  flow(way: number, feed: boolean): void;
  /** 第4話の戦い。at を根元に、床の帯をゆっくり巻き続ける */
  haul(at: { x: number; y: number; z: number }, yaw: number, len: number, pace: number): void;
  /** 帯を出したまま、流れだけを止める */
  freeze(): void;
  stop(): void;
  /** 口を閉じる（閉じている残り秒数）、部品を放る */
  bite: number;
  toss: number;
}
export const reelOf = (m: Mech) => m.root.userData.reel as Reel;

/** 床の帯。板の継ぎ目と矢の形が、運ぶ速さのまま流れる（view/yard.ts の帯と同じ見た目で、縁だけ太く点滅する） */
function beltSkin(run: { value: number }, far: { value: number }, lit: { value: number }, beat: { value: number }) {
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { run, far, lit, beat });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = vec2(position.x, position.z);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float run, far, lit, beat; varying vec2 vAt;').replace('#include <color_fragment>', `
      float side = abs(vAt.x);
      float z = vAt.y * far;
      float fold = z - run + sign(lit) * side * ${(4.5 / P.half).toFixed(2)};
      float px = fwidth(z);
      float near_ = 1.0 - smoothstep(0.5, 2.6, px);
      float plate = step(0.88, fract(fold / 2.0));
      float mark = step(0.7, fract(fold / 8.0)) * step(side, ${(P.half * 0.74).toFixed(2)});
      vec3 c = mix(vec3(0.1, 0.13, 0.11), vec3(0.03, 0.045, 0.04), plate * near_);
      c = mix(c, vec3(0.72, 0.86, 0.3), mark * abs(lit));
      float rim = max(step(${(P.half * 0.84).toFixed(2)}, side), step(far - 0.6, z));
      // 街の帯は縁が光り続ける。こちらは太く、途切れた光が点滅する
      float dash = step(0.35, fract(z / 2.4)) * (0.35 + 0.65 * step(0.5, fract(beat * 3.0)));
      c = mix(c, mix(vec3(0.05, 0.07, 0.06), vec3(1.0, 1.0, 0.72), dash), rim);
      diffuseColor = vec4(c, 1.0);`);
  };
  return m;
}

/** 曲がった胴。断面を変えながら、点をつないでいく */
const spine = (tone: Tone, pts: V[], w: number[], f: number[], e = 6) => pts.slice(1).map((b, i) => {
  const a = pts[i];
  const l = Math.hypot(a[1] - b[1], a[2] - b[2]);
  return along(loft(tone, [{ y: -l / 2 - 0.12, w: w[i], f: f[i], e }, { y: l / 2 + 0.12, w: w[i + 1], f: f[i + 1], e }], 14), a, b);
});

/** 帯繰り。大きな巻き胴を前に抱え、胴がその上へ弓なりに覆いかぶさる。板のような2枚の足を、交互に送って歩く */
export function body(spec: MechSpec): Mech {
  const k = skeleton(spec, { accent: PART, metal: '#dfe6cf' });
  const { parts } = k;
  const ARC: V[] = [[0, 1.5, -1.7], [0, 3.3, -2.5], [0, 5.1, -2.0], [0, 6.0, -0.5], [0, 5.75, 1.2]];
  k.put('core', parts.core,
    ...spine('main', ARC, [3.1, 2.7, 2.5, 2.7, 3.3], [0.95, 0.85, 0.8, 0.72, 0.6]),
    // 継ぎ目ごとの暗い節
    ...ARC.slice(1, 4).map((p) => disc('dark', 0.82, 2.9, 'x', 'frame').translate(...p)),
    // 巻き胴を両脇から抱える腕
    ...pair(join([rod('frame', [1.45, 2.6, -2.2], [2.75, 2.3, 0.4], 0.34), rod('frame', [2.75, 2.3, 0.4], [2.75, 2.1, 2.7], 0.3), rod('sub', [1.3, 5.2, -0.4], [2.75, 2.3, 0.6], 0.2)])));
  for (const [i, tone] of [[1, 'sub'], [2, 'main'], [3, 'sub']] as [number, Tone][]) {
    const [a, b] = [ARC[i], ARC[i + 1]];
    // 背の外側に重なる板
    k.plate('core', parts.core, along(slab(tone, [[-1.15, -0.95], [1.15, -0.95], [1.3, 0.55], [0.6, 1.05], [-0.6, 1.05], [-1.3, 0.55]], 0.16).rotateY(Math.PI).translate(0, 0, i === 3 ? 0 : -0.8), a, b));
  }
  // 口。弓の先から前へ伸びる顎で、巻き胴の前まで届く。下の歯の代わりが巻き胴になる
  const jaw = new THREE.Group();
  jaw.position.set(0, 5.75, 1.2);
  parts.core.add(jaw);
  const REACH = 5.1;
  k.put('core', jaw,
    ...pair(rod('frame', [1.1, 0, -0.2], [1.55, 0.05, REACH - 0.6], 0.34, 0.26)),
    disc('dark', 0.6, 3.5, 'x', 'frame'),
    shell('main', [{ y: -0.75, w: 3.9, f: 0.5, b: 0.5, e: 6 }, { y: 0, w: 4.3, f: 0.55, b: 0.55, e: 6 }, { y: 0.55, w: 3.7, f: 0.4, b: 0.45, e: 6 }], 16).translate(0, 0.1, REACH - 0.4),
    // 歯。先の細い、明るい金属
    ...[-1.68, -0.84, 0, 0.84, 1.68].map((x) => loft('metal', [{ y: -2.1, w: 0.16, f: 0.08, e: 4 }, { y: -1.2, w: 0.6, f: 0.28, e: 4 }, { y: -0.5, w: 0.74, f: 0.36, e: 4 }], 8).translate(x, 0, REACH - 0.3)));
  k.lamp(jaw, new THREE.BoxGeometry(3, 0.18, 0.1), 0, 0.14, REACH + 0.18);

  // 巻き胴。巻いた帯の板が1枚ずつ見える
  const drum = parts.armR;
  drum.position.set(...DRUM);
  const slats = 14;
  k.put('armR', drum,
    disc('dark', R - 0.14, WIDE * 2 - 0.3, 'x', 'dark'),
    ...Array.from({ length: slats }, (_, i) => move(slab('accent', [[-WIDE + 0.25, 0.28], [WIDE - 0.25, 0.28], [WIDE - 0.25, -0.28], [-WIDE + 0.25, -0.28]], 0.2), 0, 0, R - 0.18).rotateX((i / slats) * Math.PI * 2)),
    ...pair(disc('accent', R + 0.14, 0.22, 'x', 'dark').translate(WIDE, 0, 0)), disc('metal', 0.5, WIDE * 2 + 0.7, 'x', 'dark'),
    // 回っているのが分かるよう、側板に切り欠きを付ける
    ...pair(join([0, 1, 2].map((i) => move(slab('dark', [[-0.24, 1.35], [0.24, 1.35], [0.34, 0.75], [-0.34, 0.75]], 0.06), WIDE + 0.1, 0, 0, 0, Math.PI / 2).rotateX((i / 3) * Math.PI * 2)))));

  // 部品の箱。枠だけの棚に、付ける前の部品が積んである
  const crate = parts.armL;
  const CRATE: V = [0, 7.9, -1.9];
  crate.position.set(...CRATE);
  k.put('armL', crate,
    // 明るく太い枠と、向きのそろわない部品。後ろの窓の橙に溶けないよう、輪郭で荷台と分かるようにする
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => rod('metal', [x * 2.35, -1.2, z * 1.0], [x * 2.55, 0.75, z * 1.1], 0.22))),
    ...[-1, 1].map((z) => rod('metal', [-2.45, -0.35, z * 1.1], [2.45, -0.35, z * 1.1], 0.16)),
    loft('metal', [{ y: -1.42, w: 5.2, f: 1.2, e: 7 }, { y: -1.1, w: 5.2, f: 1.2, e: 7 }], 14),
    move(lumpOf('accent'), -1.05, -0.65, 0, 0, 0.12), move(lumpOf('accent'), 1.25, -0.6, 0.1, 0, -0.2, 0.06),
    move(lumpOf('accent'), -0.7, 0.45, 0.1, 0.1, 0.5, 0.24), move(lumpOf('accent'), 1.1, 0.95, -0.1, 0.2, -0.3, -0.95),
    loft('frame', [{ y: -2.0, w: 1.1, f: 0.5, e: 5 }, { y: -1.3, w: 1.5, f: 0.7, e: 5 }], 12));

  // 送り足。長い板を、軸のずれた円盤で持ち上げて前へ送る
  const shoes = [1, -1].map((x) => {
    const thigh = new THREE.Group();
    const shoe = new THREE.Group();
    const cam = new THREE.Group();
    cam.position.set(x * 1.85, 1.7, -1.2);
    thigh.add(shoe, cam);
    parts.legs.add(thigh);
    k.put('legs', cam, disc('frame', 0.85, 0.5, 'x', 'dark'), disc('metal', 0.26, 0.8, 'x', 'dark').translate(0, 0.45, 0));
    k.put('legs', shoe,
      loft('dark', [{ y: -2.9, w: 1.3, f: 0.18, e: 6 }, { y: 2.3, w: 1.3, f: 0.18, e: 6 }], 12).rotateX(Math.PI / 2).translate(x * 2.15, 0.2, -1.1),
      loft('main', [{ y: -2.7, w: 0.9, f: 0.2, e: 6 }, { y: -1.6, w: 1.2, f: 0.34, e: 6 }, { y: 1.2, w: 1.2, f: 0.34, e: 6 }, { y: 2.1, w: 0.9, f: 0.18, e: 6 }], 12).rotateX(Math.PI / 2).translate(x * 2.15, 0.62, -1.1),
      rod('frame', [x * 2.15, 0.7, -1.2], [x * 2.05, 1.9, -1.2], 0.24));
    return { thigh, shoe, cam, x };
  });

  // 床の帯と、その上を流れる部品。世界の座標のまま置く
  const run = { value: 0 };
  const far = { value: 1 };
  const lit = { value: 0 };
  const beat = { value: 0 };
  const strip = new Loose(new THREE.PlaneGeometry(P.half * 2, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), beltSkin(run, far, lit, beat), 0);
  const load = lumpMesh();
  const loads = Array.from({ length: LOADS }, () => new Loose(load.geometry, load.material as THREE.Material, 0));
  // 巻き胴の前から床へ垂れる板。敷いている間だけ出て、帯が胴から続いて見える
  const apron = new THREE.Group();
  parts.core.add(apron);
  k.put('core', apron, move(slab('dark', [[-2, 1.2], [2, 1.2], [3.6, -1.1], [-3.6, -1.1]], 0.14), 0, 1.15, 4.9, -0.5),
    ...[-0.6, 0.1, 0.8].map((y) => move(slab('accent', [[-2.1 + y * 0.5, 0.09], [2.1 - y * 0.5, 0.09], [2.2 - y * 0.5, -0.09], [-2.2 + y * 0.5, -0.09]], 0.05), 0, 1.15 + y * 0.88, 5.03 - y * 0.48, -0.5)));
  const at = { x: 0, y: 0, z: 0, yaw: 0 };
  let len = 0;
  let out = 0;
  let speed = 0;
  let feed = false;
  let left = 0;
  let way = 1;
  const reel: Reel = {
    bite: 0, toss: 0,
    lay(p, yaw, to, w, time) {
      Object.assign(at, p, { yaw });
      len = to;
      way = w;
      out = speed = 0;
      feed = false;
      left = time + 0.3;
      lit.value = w * 0.5;
      far.value = 0.01;
      laying = time;
    },
    flow(w, on) {
      way = w;
      speed = P.flow * w;
      feed = on;
      out = 1;
      left = 0.6;
      lit.value = w;
    },
    haul(p, yaw, to, pace) {
      Object.assign(at, p, { yaw });
      len = to;
      way = -1;
      out = 1;
      speed = -pace;
      feed = false;
      left = 0.6;
      lit.value = -1;
    },
    freeze() {
      speed = 0;
      left = Infinity;
      lit.value = -0.25;
    },
    stop() { left = 0; },
  };
  let laying = 1;
  let turn = 0;
  let spin = 0;
  const ground = new THREE.Matrix4();
  const shift = new THREE.Matrix4();
  const grow = new THREE.Matrix4();

  const m = k.done({ thigh: shoes[0].thigh, shin: new THREE.Group(), foot: new THREE.Group() }, { thigh: shoes[1].thigh, shin: new THREE.Group(), foot: new THREE.Group() }, (mech, s, dt) => {
    mech.breath += dt;
    const pace = Math.hypot(s.right, s.forward);
    const go = Math.min(1, pace / 3);
    const before = Math.floor(turn * 2);
    // 足が床に着いている半周で、歩幅の分だけ体が進む
    turn += (s.forward < 0 ? -1 : 1) * pace * dt / (STRIDE * 4);
    for (const q of shoes) {
      const u = (((turn + (q.x > 0 ? 0 : 0.5)) % 1) + 1) % 1;
      const back = u < 0.5;
      q.shoe.position.z = (back ? 1 - u * 4 : (u - 0.5) * 4 - 1) * STRIDE * go;
      q.shoe.position.y = back ? 0 : Math.sin((u - 0.5) * Math.PI * 2) * LIFT * go;
      q.cam.rotation.x = u * Math.PI * 2;
    }
    left -= dt;
    beat.value += dt;
    const on = left > 0;
    apron.visible = on && attached(drum, mech.root);
    // 帯を出している間は、腰を落として床をつかむ
    mech.crouch += ((on ? 0.45 : 0) - mech.crouch) * damp(8, dt);
    k.body.position.y = -mech.crouch * 0.35 + Math.abs(Math.sin(turn * Math.PI * 2)) * 0.18 * go;
    parts.legs.position.y = -k.body.position.y;
    k.body.rotation.x = mech.crouch * 0.07;
    if (on && out < 1) out = Math.min(1, out + dt / (laying * 0.75));
    if (!on) speed = 0;
    spin += (on ? (speed || (out < 1 ? len / laying : 0)) : s.forward * 0.4) * dt / R;
    drum.rotation.x = spin;
    run.value += speed * dt;
    reel.bite = Math.max(0, reel.bite - dt);
    // 巻いている間は、巻き胴の前まで口を大きく開けて待つ
    const open = on && way < 0 && out >= 1 && attached(drum, mech.root) ? -0.68 : 0.22;
    jaw.rotation.x += ((reel.bite > 0 ? 0.5 : open) - jaw.rotation.x) * damp(reel.bite > 0 ? 32 : 6, dt);
    reel.toss = Math.max(0, reel.toss - dt * 3.4);
    crate.rotation.x = Math.sin(reel.toss * Math.PI) * 0.45;
    crate.position.y = CRATE[1] + Math.sin(reel.toss * Math.PI) * 0.5;

    const shown = on && mech.root.visible;
    far.value = Math.max(0.01, (len - P.front) * out);
    ground.makeRotationY(at.yaw).setPosition(at.x, at.y + 0.13, at.z);
    strip.show(shown);
    strip.matrix.copy(ground).multiply(grow.makeScale(1, 1, far.value));
    loads.forEach((l, i) => {
      const gap = P.flow * 0.62;
      const z = (((run.value + i * gap) % (LOADS * gap)) + LOADS * gap) % (LOADS * gap);
      l.show(shown && feed && z > 1.2 && z < far.value - 2);
      l.matrix.copy(ground).multiply(shift.makeTranslation(((i * 2) % 3 - 1) * 1.3, 0.5, z)).multiply(grow.makeRotationY(i * 1.57));
    });
    return go > 0.3 && Math.floor(turn * 2) !== before;
  });
  m.root.add(strip, ...loads);
  m.root.userData.reel = reel;
  return Object.assign(m, { kneels: true, stumps: { armR: [0, 2.1, 1.0] as V, armL: [0, 6.5, -1.6] as V, legs: [1.85, 1.7, -1.2] as V }, stumpSize: { armR: 1, armL: 0.8 } });
}

function attached(o: THREE.Object3D, root: THREE.Object3D): boolean {
  let p: THREE.Object3D | null = o;
  while (p && p !== root) p = p.parent;
  return p === root;
}

export const gear = {
  legs: {
    /** 巻き胴をふくらはぎの外へ付けた脚。板を巻いた輪が、足の横で回る */
    beltBoots: (r: Rig, S: Shape) => {
      const [L, K] = [S.limb, S.shin];
      const wheel = (y: number, q: number, w: number) => join([
        disc('dark', q - 0.05, w, 'x', 'dark'),
        ...Array.from({ length: 10 }, (_, i) => move(slab('loot', [[-w / 2, q * 0.25], [w / 2, q * 0.25], [w / 2, -q * 0.25], [-w / 2, -q * 0.25]], 0.07), 0, 0, q - 0.06).rotateX((i / 10) * Math.PI * 2)),
        disc('metal', q * 0.34, w + 0.1, 'x', 'dark'),
      ]).translate(0.5 * L, y, 0);
      r.both('shin',
        shell('frame', [{ y: -K * 0.96, w: 0.8 * L, f: 0.46 * L, b: 0.46 * L, e: 4 }, { y: -K * 0.5, w: 0.74 * L, f: 0.4 * L, b: 0.44 * L, e: 4 }, { y: -K * 0.06, w: 0.56 * L, f: 0.34 * L, b: 0.3 * L, e: 4 }], 18),
        move(slab('sub', [[-0.24, K * 0.44], [0.2, K * 0.5], [0.3, 0], [0.2, -K * 0.42], [-0.24, -K * 0.38], [-0.3, 0]], 0.11, [0.35, 0.05]), 0, -K * 0.46, 0.45 * L),
        wheel(-K * 0.72, 0.46 * L, 0.3 * L), wheel(-K * 0.2, 0.28 * L, 0.24 * L),
        rod('lootMark', [0.66 * L, -K * 0.72, 0], [0.64 * L, -K * 0.2, 0], 0.06));
    },
  },
  armL: {
    /** 前の開いた枠に部品を並べ、後ろのばねの板で押し出す */
    partSling: (r: Rig, S: Shape) => {
      held(r, S, 'L', join([
        ...[-1, 1].flatMap((x) => [-1, 1].map((z) => rod('metal', [x * 0.44, -1.0, z * 0.3], [x * 0.44, 0.62, z * 0.3], 0.07))),
        loft('sub', [{ y: -1.25, w: 1.0, f: 0.4, e: 6 }, { y: -1.0, w: 1.0, f: 0.4, e: 6 }], 14),
        // ばねと、部品を押す板
        ...[-0.88, -0.72, -0.56, -0.4].map((y, i) => disc('metal', i % 2 ? 0.2 : 0.27, 0.07, 'y', 'dark').translate(0, y, 0)),
        loft('dark', [{ y: -0.32, w: 1.1, f: 0.42, e: 6 }, { y: -0.2, w: 1.1, f: 0.42, e: 6 }], 12),
        ...[0.02, 0.5].map((y) => lumpOf('loot', 0.5).translate(0, y, 0)),
        // 先頭の1つは、半分はみ出している
        move(lumpOf('loot', 0.5), 0.05, 1.08, 0, 0.2, 0.12, 0.16),
        // 放る腕。片側の軸から、先頭の部品の裏へ回り込む
        disc('lootMark', 0.24, 0.2, 'x', 'dark').translate(0.72, -0.85, 0), rod('lootMark', [0.74, -0.85, 0], [0.74, 0.7, -0.42], 0.09), rod('lootMark', [0.74, 0.7, -0.42], [-0.3, 0.78, -0.42], 0.08),
      ]).rotateX(Math.PI / 2), 0.4, 0.3, 1.5);
    },
  },
};

/** 切れた帯。継ぎ目で曲がった板が、端からめくれている */
export const mat = ([a, b, c]: string[]) => [
  ...[-0.9, -0.3, 0.3].map((x, i) => armor(i % 2 ? b : a, 0.52, 0.2, 1.5, x, 0, 0, 0.96)),
  armor(a, 0.52, 0.2, 1.5, 0, 0, 0, 0.96).rotateZ(0.7).translate(0.84, 0.18, 0),
  ...[-0.6, 0, 0.56].map((x) => box(c, 0.1, 0.16, 1.3, x, 0, 0)),
];
