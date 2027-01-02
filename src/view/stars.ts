import * as THREE from 'three';
import cfg from '../data/mikaboshi.json';
import type { Game } from '../core/game';
import { girth, perch, spot } from '../core/mikaboshi';
import { damp, makeRng, type Vec3 } from '../core/math';
import { PACK, type EnemyView } from './enemyView';
import type { Effects } from './effects';
import { ACTOR, MAIN_ONLY, overlay, PARTICLE_DEPTH_HEAD, PARTICLE_DEPTH_TEST, particleDepth } from './layers';
import { toon } from './shapes';

/** 割れ目から漏れる重力の色と、岩、鉄 */
export const GRAVITY = { core: '#c071ff', pale: '#dcb8ff', deep: '#6a2fc0' };
const ROCK = ['#4d4743', '#635b53', '#3b3735'];
const IRON = ['#2a2e34', '#6d767d', '#3f464d'];
/** 同時に描く星と破片の数の上限 */
const CAP = { lump: 20, chip: 84, trail: 14 };
/** 尾の節の数 */
const NODES = 12;
/** 浮いている星が、手元へ寄る速さと、投げた星が正しい場所へ寄る秒数 */
const SETTLE = { near: 7, blend: 0.1 };
/** 圧縮で内へ詰まる空気の筋。数、走る秒数、長さ、太さの半分（m） */
const PINS = { n: 26, time: 0.16, long: 6, wide: 0.1 };
/** できた星が、自分の横へ来るまでの秒数。浮いている間の大きさの倍率 */
const COME = 0.62;
/** 横長、縦長、低い画面。狭い画面では小さくして、間を空ける */
const SHOW = { wide: 0.94, tall: 0.82, low: 0.72 };
/** 飛んでくる星が通る所（自機から、m） */
const ROUTE = { ahead: 13, left: 3, high: 12 };
/** 浮いている星の、見た目の半径の上限（m）。重い星が隣に重なると数えられない */
const MOST = 0.98;
/** 落ちる星の、見た目の倍率。最後の1つは、画面でいちばん大きくする */
const FALL = { usual: 1.5, last: 3.1, apart: 7.5 };
/** 星の落ちた割れ目が残る秒数 */
const CRATER = 1.5;
const WAVE = 0.5;
const rnd = (a: number) => (Math.random() - 0.5) * 2 * a;
const tmp = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), v: new THREE.Vector3(), w: new THREE.Vector3(), c: new THREE.Color() };
const AXIS = [new THREE.Vector3(1, 0.3, 0.2).normalize(), new THREE.Vector3(-0.2, 1, 0.3).normalize(), new THREE.Vector3(0.4, 0.5, -1).normalize()];

/** 平面で囲まれた、でこぼこの多面体。面ごとの頂点を返す */
function hull(planes: { n: THREE.Vector3; d: number }[]): THREE.Vector3[][] {
  return planes.map(({ n, d }) => {
    const u = new THREE.Vector3(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0).cross(n).normalize();
    const v = n.clone().cross(u);
    let face = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([a, b]) => n.clone().multiplyScalar(d).addScaledVector(u, a).addScaledVector(v, b));
    for (const o of planes) {
      if (o.n === n) continue;
      const next: THREE.Vector3[] = [];
      face.forEach((a, i) => {
        const b = face[(i + 1) % face.length];
        const [x, y] = [a.dot(o.n) - o.d, b.dot(o.n) - o.d];
        if (x <= 0) next.push(a);
        if (x * y < 0) next.push(a.clone().lerp(b, x / (x - y)));
      });
      face = next;
      if (face.length < 3) break;
    }
    return face;
  }).filter((f) => f.length > 2);
}

/**
 * 星の形。岩と鉄の厚い板が、1つの芯へ押し付けられて固まった塊。板の間の割れ目から、芯の紫が見える。
 * 丸い卵に見えないよう、面の高さをそろえず、潰れた鉄骨と装甲の端を突き出させる
 */
function lumpGeometry(): { shell: THREE.BufferGeometry; core: THREE.BufferGeometry } {
  const rng = makeRng(77);
  const planes: { n: THREE.Vector3; d: number }[] = [];
  // 四角い機械を潰した名残で、箱に近い形から、角を斜めに落とす
  const add = (x: number, y: number, z: number, d: number, k: number) => planes.push({ n: new THREE.Vector3(x + (rng() - 0.5) * k, y + (rng() - 0.5) * k, z + (rng() - 0.5) * k).normalize(), d });
  for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) add(x, y, z, 0.66 + rng() * 0.16, 0.5);
  for (const [x, y, z] of [[1, 1, 1], [-1, 1, -1], [1, -1, -1], [-1, -1, 1], [1, 1, -1]]) add(x, y, z, 0.84 + rng() * 0.16, 0.7);
  // 広い面は2枚か3枚の板に割る。割れ目が増え、1枚岩や殻に見えない
  const cut = (f: THREE.Vector3[], deep: number): THREE.Vector3[][] => {
    const size = f.reduce((a, p, i) => a + p.distanceTo(f[(i + 1) % f.length]), 0);
    if (size < 2.1 || deep > 2) return [f];
    const i = Math.floor(rng() * f.length);
    const j = (i + Math.floor(f.length / 2)) % f.length;
    const [p, q] = [f[i].clone().lerp(f[(i + 1) % f.length], 0.3 + rng() * 0.4), f[j].clone().lerp(f[(j + 1) % f.length], 0.3 + rng() * 0.4)];
    const [a, b]: THREE.Vector3[][] = [[p], [q]];
    for (let k = (i + 1) % f.length; ; k = (k + 1) % f.length) { a.push(f[k]); if (k === j) break; }
    for (let k = (j + 1) % f.length; ; k = (k + 1) % f.length) { b.push(f[k]); if (k === i) break; }
    a.push(q);
    b.push(p);
    return [...cut(a, deep + 1), ...cut(b, deep + 1)];
  };
  const faces = hull(planes).flatMap((f) => cut(f, 0));
  const pos: number[] = [];
  const col: number[] = [];
  const paint: number[] = [];
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, color: THREE.Color, dim: number, p: number) => {
    for (const v of [a, b, c]) {
      pos.push(v.x, v.y, v.z);
      col.push(color.r * dim, color.g * dim, color.b * dim);
      paint.push(p);
    }
  };
  /** 上の面と、下へ絞った側面を持つ板 */
  const slab = (top: THREE.Vector3[], low: THREE.Vector3[], color: string, p: number, lit = false) => {
    const c = new THREE.Color(color);
    const wall = lit ? new THREE.Color('#7a35d6') : c;
    for (let i = 1; i < top.length - 1; i++) tri(top[0], top[i], top[i + 1], c, 1, p);
    top.forEach((a, i) => {
      const j = (i + 1) % top.length;
      tri(low[i], low[j], top[j], wall, lit ? 1 : 0.55, lit ? 0 : p * 0.6);
      tri(low[i], top[j], a, lit ? c : wall, 0.5, p * 0.6);
    });
  };
  // 元の敵の色は、広い面から順に残す。どの向きからも1面は見える
  const wide = (f: THREE.Vector3[]) => f.reduce((a, p, i) => a + p.distanceTo(f[(i + 1) % f.length]), 0);
  const order = faces.map((_, i) => i).sort((a, b) => wide(faces[b]) - wide(faces[a]));
  faces.forEach((f, i) => {
    const mid = f.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(f.length);
    const n = mid.clone().normalize();
    const iron = i % 5 < 3;
    // 面ごとに、浮き沈みと傾きを変える。割れ目の幅もそろわない
    const lift = (rng() - 0.4) * 0.3;
    const tilt = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(0.34);
    const shrink = 0.72 + rng() * 0.1;
    const top = f.map((v) => {
      const q = mid.clone().lerp(v, shrink);
      return q.addScaledVector(n, lift + q.clone().sub(mid).dot(tilt));
    });
    slab(top, top.map((v) => v.clone().multiplyScalar(0.66)), (iron ? IRON : ROCK)[Math.floor(rng() * 3)], faces.length * 0.28 > order.indexOf(i) ? 1 : 0.06, true);
  });
  // 潰れて食い込んだ装甲の端と、折れた鉄骨
  const beam = (way: THREE.Vector3, side: THREE.Vector3, w: number, t: number, from: number, to: number, color: string, p: number) => {
    const a = way.clone().normalize();
    const u = side.clone().addScaledVector(a, -side.dot(a)).normalize();
    const v = a.clone().cross(u);
    const ring = (at: number, k: number, slip: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => a.clone().multiplyScalar(at).addScaledVector(u, x * w * k + slip).addScaledVector(v, y * t * k));
    slab(ring(to, 0.72, w * 0.5), ring(from, 1, 0), color, p);
  };
  beam(new THREE.Vector3(0.9, 0.5, 0.3), new THREE.Vector3(0, 1, 0.2), 0.34, 0.08, 0.5, 1.3, IRON[1], 1);
  beam(new THREE.Vector3(-0.7, 0.2, 0.75), new THREE.Vector3(0.3, 1, 0), 0.3, 0.09, 0.5, 1.22, IRON[0], 0.9);
  beam(new THREE.Vector3(-0.3, -0.9, -0.3), new THREE.Vector3(1, 0, 0.4), 0.26, 0.1, 0.5, 1.2, IRON[2], 0.3);
  beam(new THREE.Vector3(0.1, 0.8, -0.8), new THREE.Vector3(1, 0.2, 0), 0.11, 0.11, 0.5, 1.42, IRON[1], 0);
  const shell = new THREE.BufferGeometry();
  shell.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  shell.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  shell.setAttribute('paint', new THREE.Float32BufferAttribute(paint, 1));
  shell.computeVertexNormals();
  const core = new THREE.DodecahedronGeometry(0.72, 0);
  return { shell, core };
}

/** 破片。折れた装甲の板。真ん中で曲がっている */
function chipGeometry(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const p = [[-0.6, 0, -0.3], [-0.45, 0.02, 0.4], [0.05, 0.22, -0.42], [0.1, 0.2, 0.3], [0.65, -0.05, -0.15], [0.5, 0, 0.24]];
  const q = p.map(([x, y, z]) => [x, y - 0.12, z]);
  const all = [...p, ...q];
  const idx = [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 6, 8, 7, 7, 8, 9, 8, 10, 9, 9, 10, 11, 0, 2, 8, 0, 8, 6, 2, 4, 10, 2, 10, 8, 1, 7, 3, 3, 7, 9, 3, 9, 5, 5, 9, 11];
  g.setAttribute('position', new THREE.Float32BufferAttribute(idx.flatMap((i) => all[i]), 3));
  g.computeVertexNormals();
  return g;
}

interface Body {
  id: number; weight: number; tone: string; pos: THREE.Vector3; was: THREE.Vector3; spin: number; turn: number; size: number; pop: number;
  /** 姿を出すまでの秒数。敵が塊へ詰まりきってから出す */
  late: number;
  state: 'float' | 'fly' | 'rise' | 'fall' | 'gone';
  /** 合わさりに行く相手 */
  into: number | null;
  t: number;
  seen: boolean;
  trail: THREE.Vector3[];
  /** 投げた瞬間の、見えていた場所とのずれ */
  off: THREE.Vector3;
  /** できた所から、自分の横へ飛んでくる途中の割合（0〜1）と、元の場所 */
  come: number;
  /** 飛び出す前に、その場で見せる秒数 */
  hold: number;
  from: THREE.Vector3;
  /** 見た目の大きさの倍率 */
  grow: number;
  /** 星天降しで落ちる順番 */
  place: number;
}
interface Chip { pos: THREE.Vector3; vel: THREE.Vector3; hub: THREE.Vector3 | null; size: number; left: number; life: number; turn: number; spin: number; axis: number; floor: number; /** 遠い所へ集まる時の、着くまでの秒数 */ time?: number; color: THREE.Color }

/** ミカボシの星と、圧縮の破片。星、芯、破片、尾を、それぞれ1回の描画にまとめる */
export class StarView {
  private readonly bodies = new Map<number, Body>();
  private chips: Chip[] = [];
  private readonly shell: THREE.InstancedMesh;
  private readonly core: THREE.InstancedMesh;
  /** 塊の後ろから漏れる光。裏の面だけを描くので、輪郭の外に細く残る */
  private readonly halo: THREE.InstancedMesh;
  private readonly chip: THREE.InstancedMesh;
  private readonly tail: THREE.Mesh;
  private readonly tailPos = new Float32Array(CAP.trail * NODES * 2 * 3);
  private readonly tailCol = new Float32Array(CAP.trail * NODES * 2 * 4);
  private readonly rift: THREE.Mesh;
  /** 星が落ちた所の割れ目 */
  private readonly craters: { mesh: THREE.Mesh; left: number }[];
  private readonly pins: THREE.Mesh;
  /** 最後の星が落ちた時に、地面を広がる衝撃 */
  private readonly wave: THREE.Mesh;
  private waveAt = { left: 0, size: 1 };
  private readonly pinPos = new Float32Array(PINS.n * 9);
  private grip: { pos: THREE.Vector3; radius: number; k: number; goal: number; turn: number; left: number; t: number } | null = null;
  private readonly me = new THREE.Vector3();
  private step = 0;

  constructor(scene: THREE.Scene, private readonly fx: Effects) {
    const { shell, core } = lumpGeometry();
    const mat = toon();
    mat.onBeforeCompile = (sh) => {
      // 元の敵の色は、食い込んだ装甲の面にだけ残す
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float paint;').replace('#include <color_vertex>', 'vColor = vec4(mix(color, instanceColor.rgb, paint * 0.94), 1.0);');
    };
    this.shell = new THREE.InstancedMesh(shell, mat, CAP.lump);
    this.shell.setColorAt(0, new THREE.Color());
    this.core = new THREE.InstancedMesh(core, new THREE.MeshBasicMaterial({ color: GRAVITY.core, fog: false }), CAP.lump);
    this.core.instanceMatrix = this.shell.instanceMatrix;
    this.halo = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.13, 1), overlay(new THREE.MeshBasicMaterial({ color: '#9a4dff', side: THREE.BackSide, transparent: true, opacity: 0.34, depthWrite: false, fog: false })), CAP.lump);
    this.halo.instanceMatrix = this.shell.instanceMatrix;
    this.chip = new THREE.InstancedMesh(chipGeometry(), toon({ vertexColors: false, side: THREE.DoubleSide }), CAP.chip);
    this.chip.setColorAt(0, new THREE.Color());
    for (const m of [this.shell, this.core, this.halo, this.chip]) {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      m.count = 0;
      m.layers.set(m === this.halo ? MAIN_ONLY : ACTOR);
      scene.add(m);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.tailPos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.tailCol, 4).setUsage(THREE.DynamicDrawUsage));
    const index: number[] = [];
    for (let k = 0; k < CAP.trail; k++) for (let i = 0; i < NODES - 1; i++) {
      const o = (k * NODES + i) * 2;
      index.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
    g.setIndex(index);
    this.tail = new THREE.Mesh(g, overlay(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })));
    const cracks = riftGeometry();
    const ground = () => new THREE.Mesh(cracks, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { k: { value: 0 }, alpha: { value: 1 }, dark: { value: new THREE.Color('#1c1420') }, hot: { value: new THREE.Color(GRAVITY.core) }, sceneDepth: particleDepth.map, useDepth: particleDepth.on },
      vertexShader: 'attribute float at; varying float v; void main(){ v = at; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `${PARTICLE_DEPTH_HEAD} uniform float k, alpha; uniform vec3 dark, hot; varying float v;
        void main(){
          ${PARTICLE_DEPTH_TEST}
          // 走っている先だけが紫に光り、通ったあとは暗い溝が残る
          float gone = k * 1.05 - v;
          if (gone < 0.0) discard;
          float lit = smoothstep(0.16, 0.0, gone);
          gl_FragColor = vec4(mix(dark, hot, lit), alpha * mix(0.4, 0.62, lit));
          #include <colorspace_fragment>
        }`,
    }));
    this.rift = ground();
    this.craters = Array.from({ length: cfg.stars }, () => ({ mesh: ground(), left: 0 }));
    this.pins = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(this.pinPos, 3).setUsage(THREE.DynamicDrawUsage)), overlay(new THREE.MeshBasicMaterial({ color: '#e9dcff', transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })));
    // 地面の輪と、そこから立つ低い壁。上へ行くほど薄い
    const hoop = new THREE.BufferGeometry();
    const wall: number[] = [];
    const veil: number[] = [];
    for (let i = 0; i < 48; i++) {
      const [a, b] = [(i / 48) * Math.PI * 2, ((i + 1) / 48) * Math.PI * 2];
      const at = (q: number, r: number, y: number) => [Math.sin(q) * r, y, Math.cos(q) * r];
      for (const [r0, y0, a0, r1, y1, a1] of [[0.8, 0, 0, 1, 0, 0.9], [1, 0, 0.5, 1.03, 0.42, 0]]) for (const [q, r, y, k] of [[a, r0, y0, a0], [b, r0, y0, a0], [b, r1, y1, a1], [a, r0, y0, a0], [b, r1, y1, a1], [a, r1, y1, a1]]) {
        wall.push(...at(q, r, y));
        veil.push(1, 1, 1, k);
      }
    }
    hoop.setAttribute('position', new THREE.Float32BufferAttribute(wall, 3)).setAttribute('color', new THREE.Float32BufferAttribute(veil, 4));
    this.wave = new THREE.Mesh(hoop, overlay(new THREE.MeshBasicMaterial({ color: '#efe2ff', vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })));
    for (const m of [this.wave, this.tail, this.rift, this.pins, ...this.craters.map((k) => k.mesh)]) {
      m.frustumCulled = m.visible = false;
      m.layers.set(MAIN_ONLY);
      scene.add(m);
    }
  }

  /** 決まった並びで光の玉として見せる。上位タイプになった瞬間だけ使う。null で戻す */
  present(slots: number[][] | null) {
    this.show = slots;
    this.shell.visible = !slots;
  }
  private show: number[][] | null = null;
  clear() {
    this.bodies.clear();
    this.chips = [];
    this.grip = null;
  }

  /** いま見えている場所。まだ無ければ null */
  at(id: number): THREE.Vector3 | null {
    return this.bodies.get(id)?.pos ?? null;
  }

  /** 星ができた。敵が塊へ詰まりきるまで、少し待ってから出す */
  born(id: number, weight: number, tone: string, at: Vec3, late = PACK, show = 0.18) {
    const pos = new THREE.Vector3(at.x, at.y, at.z);
    this.bodies.set(id, { id, weight, tone, pos, was: pos.clone(), spin: 0.5 + Math.random() * 0.5, turn: Math.random() * 6, size: girth(weight), pop: 1, late, hold: show, state: 'float', into: null, t: 0, seen: true, trail: [], off: new THREE.Vector3(), come: late > 0 ? 0 : 1, from: pos.clone(), grow: 1, place: 0 });
  }
  /** from が into へぶつかって、1つになる */
  merge(from: number, into: number) {
    const b = this.bodies.get(from);
    if (b) Object.assign(b, { into, t: 0, state: 'gone', late: Math.max(b.late, 0.001) });
  }
  /** 手を離れた */
  leave(id: number, state: 'fly' | 'rise', at?: Vec3, place = 0) {
    const b = this.bodies.get(id);
    if (!b) return;
    b.off.copy(b.pos).sub(at ? tmp.v.set(at.x, at.y, at.z) : b.pos);
    Object.assign(b, { state, t: 0, late: 0, trail: [], come: 1, grow: 1, place });
  }
  /** 砕けた */
  smash(id: number, at: Vec3, dir: Vec3 | null, n: number) {
    const b = this.bodies.get(id);
    this.bodies.delete(id);
    const size = b?.size ?? 1;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 9 + Math.random() * 20;
      this.toss(at, { x: Math.sin(a) * v + (dir?.x ?? 0) * 12, y: dir ? 3 + Math.random() * 16 : 9 + Math.random() * 20, z: Math.cos(a) * v + (dir?.z ?? 0) * 12 }, size * (i < 6 ? 1 + Math.random() * 0.7 : 0.35 + Math.random() * 0.5), i % 4 ? ROCK[i % 3] : b?.tone ?? IRON[1]);
    }
  }
  /** 衝撃の輪を、size（m）まで広げる */
  shock(at: Vec3, size: number) {
    this.wave.position.set(at.x, at.y + 0.6, at.z);
    this.waveAt = { left: WAVE, size };
  }
  /** 星の落ちた地面が割れる */
  crater(at: Vec3, radius: number) {
    const c = this.craters.reduce((a, b) => (b.left < a.left ? b : a));
    c.left = CRATER;
    c.mesh.position.set(at.x, at.y + 0.1, at.z);
    c.mesh.rotation.y = Math.random() * 6;
    c.mesh.scale.setScalar(radius);
  }
  /** 欠片を1つ飛ばす。落ちて、少し残って消える */
  private toss(at: Vec3, v: Vec3, size: number, color: string) {
    this.add({ pos: new THREE.Vector3(at.x, at.y, at.z), vel: new THREE.Vector3(v.x, v.y, v.z), hub: null, size, left: 1.1 + Math.random() * 0.5, floor: 0.15 }, color);
  }
  /** 装甲の欠片が、hub へ吸い込まれる */
  suck(from: Vec3, hub: Vec3, size: number, color: string, time = 0) {
    const pos = new THREE.Vector3(from.x, from.y, from.z);
    const out = pos.clone().sub(tmp.v.set(hub.x, hub.y, hub.z)).normalize();
    this.add({ pos, vel: out.multiplyScalar(7).add(tmp.w.set(rnd(9), 4 + Math.random() * 8, rnd(9))), hub: new THREE.Vector3(hub.x, hub.y, hub.z), size, left: (time || 0.55) + Math.random() * 0.25, time, floor: 0.1 }, color);
  }
  private add(c: Pick<Chip, 'pos' | 'vel' | 'hub' | 'size' | 'left' | 'floor'> & { time?: number }, color: string) {
    this.chips.push({ ...c, life: c.left, turn: Math.random() * 6, spin: 6 + Math.random() * 14, axis: Math.floor(Math.random() * 3), color: new THREE.Color(color) });
    if (this.chips.length > CAP.chip) this.chips.shift();
  }

  /** 圧縮が始まった */
  press(at: Vec3, radius: number) {
    this.grip = { pos: new THREE.Vector3(at.x, at.y, at.z), radius, k: 0, goal: 0.12, turn: Math.random() * 6, left: 9, t: 9 };
    this.rift.rotation.y = Math.random() * 6;
  }
  /** 軋んだ。k は締まり具合 */
  squeeze(at: Vec3, k: number, last: boolean) {
    const c = this.grip;
    if (!c) return;
    c.pos.set(at.x, at.y, at.z);
    Object.assign(c, { goal: k, turn: c.turn + 1.3, t: 0 });
    if (last) c.left = 1.1;
  }

  update(dt: number, time: number, game: Game, camera: THREE.Camera, enemies: EnemyView[]) {
    const m = game.mikaboshi;
    if (!m) return;
    const p = game.player.pos;
    const move = tmp.v.set(p.x, p.y, p.z).sub(this.me).clone();
    // 場所を移った時は、ついていかせない
    if (move.length() > 20) move.set(0, 0, 0);
    this.me.set(p.x, p.y, p.z);
    for (const b of this.bodies.values()) b.seen = false;
    const look = innerWidth < innerHeight ? 'tall' : innerHeight < 480 ? 'low' : 'wide';
    const slots = this.show ?? { wide: cfg.slots, tall: cfg.slotsTall, low: cfg.slotsLow }[look];
    const show = SHOW[look];
    m.stars.forEach((s, i) => {
      let b = this.bodies.get(s.id);
      if (!b) {
        this.born(s.id, s.weight, s.tone, perch(game, i, slots), 0);
        b = this.bodies.get(s.id)!;
      }
      b.seen = true;
      b.weight = s.weight;
      if (b.late > 0) return;
      const to = m.ring ? spot(game, i) : perch(game, i, slots);
      if (!m.ring) to.y += Math.sin(time * 1.3 + i * 1.7) * 0.28;
      b.grow = m.ring ? 1 : show;
      if (b.come < 1) {
        // できた所で一度見せてから、弧を描いて自分の横へ飛んでくる
        if (b.t < b.hold) {
          b.grow = 1.5;
          b.spin = 7;
          return;
        }
        b.come = Math.min(1, b.come + dt / COME);
        const k = b.come;
        const f = k * k * (3 - 2 * k);
        const mid = this.route(p, game.player.yaw);
        /** 敵の所から、札の上と文字の下の間を通って、左の列へ回り込む */
        const at = (q: number, out: THREE.Vector3) => out.copy(b.from).multiplyScalar((1 - q) ** 2).addScaledVector(mid, 2 * q * (1 - q)).addScaledVector(tmp.v.set(to.x, to.y, to.z), q * q);
        at(f, b.pos);
        // 尾は、できた所から途切れさせない
        b.trail = Array.from({ length: NODES }, (_, i) => at(f * (1 - i / (NODES - 1)), new THREE.Vector3()));
        b.spin = 9;
        b.grow = 1.5 + (show - 1.5) * f;
        return;
      }
      b.pos.add(move);
      b.pos.lerp(tmp.w.set(to.x, to.y, to.z), damp(m.ring ? 16 : SETTLE.near * Math.min(1, 0.25 + b.t * 1.4), dt));
      b.spin += ((m.ring ? 9 : 0.55) - b.spin) * damp(5, dt);
    });
    for (const f of m.flying) {
      const b = this.bodies.get(f.star.id);
      if (!b) continue;
      b.seen = true;
      b.pos.set(f.pos.x, f.pos.y, f.pos.z).addScaledVector(b.off, Math.max(0, 1 - (f.age + cfg.shot.wind) / (cfg.shot.wind + SETTLE.blend)));
      b.spin = f.age < 0 ? 3 : 13;
    }
    const { rise, height, speed } = cfg.fall;
    const drop = height / speed;
    const n = m.falling.length ? Math.max(...m.falling.map((f) => this.bodies.get(f.star.id)?.place ?? 0)) + 1 : 0;
    for (const f of m.falling) {
      const b = this.bodies.get(f.star.id);
      if (!b) continue;
      b.seen = true;
      const e = enemies.find((k) => k.enemy.id === f.enemy)?.enemy;
      const ground = tmp.v.set(e?.pos.x ?? f.at.x, 0, e?.pos.z ?? f.at.z);
      const last = b.place === n - 1;
      // 空の、敵の真上に横へ並ぶ。近い敵では、画面に入るように低く並べる
      const d = Math.hypot(ground.x - p.x, ground.z - p.z) || 1;
      const high = Math.min(height, 8 + (d + 15) * 0.24);
      const side = last ? 0 : ((b.place >> 1) + 1) * (b.place % 2 ? 1 : -1) * FALL.apart;
      const hang = tmp.w.set(ground.x - ((ground.z - p.z) / d) * side, high + (last ? 0.5 : -Math.abs(side) * 0.22), ground.z + ((ground.x - p.x) / d) * side);
      const big = last ? FALL.last : FALL.usual;
      if (f.left > drop) {
        if (b.t < dt * 1.5) b.from.copy(b.pos);
        const k = Math.min(1, b.t / (rise * 0.72));
        const q = 1 - (1 - k) ** 3;
        b.pos.copy(b.from).lerp(hang, q);
        b.pos.y += Math.sin(Math.PI * q) * 7;
        b.spin = 9 - 7 * k;
        b.grow = 1 + (big - 1) * q;
      } else {
        if (b.state !== 'fall') {
          b.state = 'fall';
          b.trail = [];
        }
        const k = (1 - f.left / drop) ** 1.7;
        b.pos.copy(hang).lerp(ground.setY(1), k);
        b.spin = 6;
        b.grow = big;
      }
    }
    this.move(dt);
    this.draw(camera, time);
    this.shards(dt);
    this.around(dt, camera.position);
  }

  private move(dt: number) {
    this.step += dt;
    const mark = this.step > 1 / 60;
    if (mark) this.step %= 1 / 60;
    for (const b of this.bodies.values()) {
      if (b.late > 0) {
        b.late -= dt;
        if (b.late > 0) continue;
        b.t = 0;
      }
      b.t += dt;
      b.turn += b.spin * dt;
      b.size += (girth(b.weight) - b.size) * damp(12, dt);
      b.pop *= 1 - damp(9, dt);
      if (b.into !== null) {
        const to = this.bodies.get(b.into);
        if (!to || b.t > 0.34) {
          this.bodies.delete(b.id);
          if (to) this.clack(to);
          continue;
        }
        b.pos.lerp(to.pos, damp(4 + b.t * 50, dt));
      } else if (!b.seen) {
        this.bodies.delete(b.id);
        continue;
      }
      const fast = b.pos.distanceTo(b.was) / Math.max(dt, 1e-4);
      b.was.copy(b.pos);
      if (b.state === 'float' && b.come < 1) continue;
      if (mark && dt > 0.001) {
        b.trail.unshift(b.pos.clone());
        if (b.trail.length > NODES) b.trail.pop();
        // 着いた星の尾は、後ろから縮めて消す
        if (fast < 16 && b.state === 'float') b.trail.length = Math.max(1, b.trail.length - 2);
      }
      // 速く動く時だけ尾を引く
      // 割れ目から、重い粒がゆっくり落ちる
      if (Math.random() < dt * 1.5) this.fx.sparks.emit({ x: b.pos.x + rnd(b.size * 0.6), y: b.pos.y - b.size * 0.5, z: b.pos.z + rnd(b.size * 0.6), vy: -2.5, size: 0.26, grow: 0.2, life: 0.5, color: GRAVITY.core });
    }
  }
  /** 2つの星がぶつかって固まった */
  private clack(b: Body) {
    b.pop = 1;
    for (let i = 0; i < 7; i++) this.toss(b.pos, { x: rnd(9), y: 2 + Math.random() * 8, z: rnd(9) }, 0.24 + Math.random() * 0.2, ROCK[i % 3]);
    for (let i = 0; i < 12; i++) this.fx.sparks.emit({ x: b.pos.x, y: b.pos.y, z: b.pos.z, vx: rnd(12), vy: rnd(12), vz: rnd(12), size: 0.3, grow: 0.2, life: 0.25, color: i % 3 ? '#ffb45a' : GRAVITY.pale, gravity: 26 });
  }

  private draw(camera: THREE.Camera, time: number) {
    let n = 0;
    let t = 0;
    const eye = camera.position;
    for (const b of this.bodies.values()) {
      if (b.late > 0 || n >= CAP.lump) continue;
      const i = b.id % 3;
      tmp.q.setFromAxisAngle(AXIS[i], b.turn + b.id * 1.9).multiply(new THREE.Quaternion().setFromAxisAngle(AXIS[(i + 1) % 3], b.id * 2.3));
      // 1つずつ、潰れた向きを変える
      const s = (b.state === 'float' && b.come >= 1 ? Math.min(MOST, b.size) : b.size) * b.grow * (1 + b.pop * 0.35);
      tmp.s.set(s * (1.12 - 0.1 * (b.id % 2)), s * (0.84 + 0.08 * (b.id % 3)), s * (0.98 + 0.08 * ((b.id >> 1) % 2)));
      this.shell.setMatrixAt(n, tmp.m.compose(b.pos, tmp.q, tmp.s));
      this.shell.setColorAt(n, tmp.c.set(b.tone));
      n++;
      if (b.trail.length > 2 && t < CAP.trail) this.ribbon(t++, b, eye);
    }
    for (const k of [this.shell, this.core, this.halo]) k.count = n;
    this.shell.instanceMatrix.needsUpdate = this.shell.instanceColor!.needsUpdate = n > 0;
    (this.core.material as THREE.MeshBasicMaterial).color.set(this.show ? '#f6eeff' : GRAVITY.core).multiplyScalar(0.92 + 0.14 * Math.sin(time * 2.2));
    this.tail.visible = t > 0;
    this.tail.geometry.setDrawRange(0, t * (NODES - 1) * 6);
    if (t) for (const k of ['position', 'color']) this.tail.geometry.getAttribute(k).needsUpdate = true;
  }
  /** 星の後ろに引く帯。片側の縁だけを濃くし、ほかは透かす */
  private ribbon(row: number, b: Body, eye: THREE.Vector3) {
    const list = b.trail;
    const side = tmp.v;
    for (let i = 0; i < NODES; i++) {
      const k = Math.min(i, list.length - 1);
      const a = list[k];
      const c = list[Math.min(k + 1, list.length - 1)];
      const d = k + 1 < list.length ? tmp.w.copy(a).sub(c) : tmp.w.copy(list[k - 1]).sub(a);
      side.copy(eye).sub(a).cross(d).normalize();
      const f = i / (NODES - 1);
      const w = b.size * b.grow * (b.come < 1 ? 1.1 : 0.85) * (1 - f * (b.come < 1 ? 0.55 : 0.8));
      const o = (row * NODES + i) * 2;
      this.tailPos.set([a.x + side.x * w, a.y + side.y * w, a.z + side.z * w, a.x - side.x * w, a.y - side.y * w, a.z - side.z * w], o * 3);
      const alpha = b.come < 1 ? 1 - f * 0.6 : (1 - f) ** 1.2;
      this.tailCol.set([0.5, 0.2, 0.95, 0.8 * alpha, 0.2, 0.08, 0.4, 0.42 * alpha], o * 4);
    }
  }

  /** 星が通る所。自機の左前の、目の高さより少し上 */
  private route(p: Vec3, yaw: number) {
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    return new THREE.Vector3(p.x + s * ROUTE.ahead + c * ROUTE.left, p.y + ROUTE.high, p.z + c * ROUTE.ahead - s * ROUTE.left);
  }

  private shards(dt: number) {
    this.chips = this.chips.filter((c) => {
      c.left -= dt;
      if (c.left <= 0) return false;
      if (c.hub) {
        const d = tmp.v.copy(c.hub).sub(c.pos);
        const l = d.length();
        if (l < 0.8) return false;
        if (c.time) {
          // 決まった秒数で着くように寄せる
          const rest = Math.max(dt, c.time - (c.life - c.left));
          c.pos.addScaledVector(d, Math.min(1, (dt / rest) * 1.6));
          c.turn += c.spin * dt;
          return true;
        }
        const k = 1 - c.left / c.life;
        c.vel.multiplyScalar(1 - damp(5, dt)).addScaledVector(d, ((60 + 420 * k) * dt) / l);
      } else {
        c.vel.y -= 42 * dt;
        if (c.pos.y < c.floor && c.vel.y < 0) {
          c.pos.y = c.floor;
          c.vel.set(c.vel.x * 0.4, -c.vel.y * 0.25, c.vel.z * 0.4);
          c.spin *= 0.4;
        }
      }
      c.pos.addScaledVector(c.vel, dt);
      c.turn += c.spin * dt;
      return true;
    });
    this.chips.forEach((c, i) => {
      const s = c.size * Math.min(1, c.left * 5);
      this.chip.setMatrixAt(i, tmp.m.compose(c.pos, tmp.q.setFromAxisAngle(AXIS[c.axis], c.turn), tmp.s.setScalar(s)));
      this.chip.setColorAt(i, c.color);
    });
    this.chip.count = this.chips.length;
    if (this.chips.length) this.chip.instanceMatrix.needsUpdate = this.chip.instanceColor!.needsUpdate = true;
  }

  /** 圧縮の範囲。地面の割れ目が外から中心へ走り、軋むたびに、空気の筋が一斉に内へ詰まる */
  private around(dt: number, eye: THREE.Vector3) {
    for (const k of this.craters) {
      k.left = Math.max(0, k.left - dt);
      k.mesh.visible = k.left > 0;
      const u = (k.mesh.material as THREE.ShaderMaterial).uniforms;
      // 割れた瞬間だけ全体が光り、すぐ暗い溝になる
      u.k.value = 1 + (CRATER - k.left) * 2.2;
      u.alpha.value = 1.7 * Math.min(1, k.left * 1.6);
    }
    const w = this.waveAt;
    w.left = Math.max(0, w.left - dt);
    this.wave.visible = w.left > 0;
    const go = 1 - w.left / WAVE;
    this.wave.scale.setScalar(Math.max(0.1, w.size * (1 - (1 - go) ** 2)));
    (this.wave.material as THREE.MeshBasicMaterial).opacity = 0.75 * (1 - go);
    const c = this.grip;
    this.rift.visible = this.pins.visible = !!c;
    if (!c) return;
    c.k += (c.goal - c.k) * damp(22, dt);
    c.t += dt;
    if ((c.left -= dt) <= 0) this.grip = null;
    const u = (this.rift.material as THREE.ShaderMaterial).uniforms;
    this.rift.position.set(c.pos.x, c.pos.y + 0.12, c.pos.z);
    this.rift.scale.setScalar(c.radius);
    u.k.value = c.k;
    u.alpha.value = Math.min(1, c.left * 2.5);
    const side = tmp.v;
    for (let i = 0; i < PINS.n; i++) {
      const a = i * 2.39996 + c.turn;
      const up = ((i * 0.618) % 1) * 0.6;
      // 筋ごとに少しずつ遅れて走る
      const k = Math.min(1, Math.max(0, (c.t - (i % 5) * 0.012) / PINS.time));
      const r = c.radius * (1 - 0.62 * c.k) * (1 - 0.6 * k) + 1.5;
      const d = tmp.w.set(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up));
      const [p, q] = [d.clone().multiplyScalar(r).add(c.pos), d.clone().multiplyScalar(r + PINS.long * (1 - k * 0.5)).add(c.pos)];
      side.copy(eye).sub(p).cross(d).normalize().multiplyScalar(PINS.wide);
      this.pinPos.set([p.x, p.y + 1, p.z, q.x + side.x, q.y + 1 + side.y, q.z + side.z, q.x - side.x, q.y + 1 - side.y, q.z - side.z], i * 9);
    }
    this.pins.geometry.getAttribute('position').needsUpdate = true;
    (this.pins.material as THREE.MeshBasicMaterial).opacity = 0.5 * Math.max(0, 1 - c.t / (PINS.time * 1.4));
  }
}

/** 地割れ。外の縁から中心へ、折れ曲がりながら細くなる。x は、外から何割の所か */
function riftGeometry(): THREE.BufferGeometry {
  const rng = makeRng(31);
  const pos: number[] = [];
  const at: number[] = [];
  const crackTo = (a: number, from: number, to: number, w: number) => {
    const n = 7;
    let was: THREE.Vector3[] | null = null;
    let way = a;
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      const r = from + (to - from) * f;
      way += i ? (rng() - 0.5) * 0.17 : 0;
      const wide = w * Math.sin(Math.PI * Math.min(0.97, f * 0.85 + 0.08)) * (0.6 + rng() * 0.7);
      const mid = new THREE.Vector3(Math.sin(way) * r, 0, Math.cos(way) * r);
      const s = new THREE.Vector3(Math.cos(way), 0, -Math.sin(way)).multiplyScalar(wide);
      const now = [mid.clone().sub(s), mid.clone().add(s)];
      if (was) for (const [p, k] of [[was[0], 1], [was[1], 1], [now[1], 0], [was[0], 1], [now[1], 0], [now[0], 0]] as [THREE.Vector3, number][]) {
        pos.push(p.x, 0, p.z);
        at.push(1 - (k ? from + (to - from) * ((i - 1) / n) : r));
      }
      was = now;
      if (w > 0.008 && i === 3) crackTo(way + (rng() < 0.5 ? 0.2 : -0.2), r, r - 0.22, w * 0.5);
    }
  };
  for (let i = 0; i < 15; i++) crackTo((i / 15) * Math.PI * 2 + rng() * 0.25, 0.88 + rng() * 0.12, 0.1 + rng() * 0.18, 0.011 + rng() * 0.009);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('at', new THREE.Float32BufferAttribute(at, 1));
  return g;
}
