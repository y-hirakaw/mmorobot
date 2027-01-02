import * as THREE from 'three';
import { skin } from './sculpt';

/** 布の材質。模様は絵で付け、色は配色に関わらず変わらない。穴は開けない（揺れる布の上では、穴の場所がずれていくため） */
export function clothSkin(map: THREE.Texture): THREE.MeshToonMaterial {
  const m = skin();
  m.map = map;
  delete m.userData.scars;
  return m;
}

/** 布の模様を1画素ずつ決めて絵にする。u は横、v は上から下（どちらも 0〜1） */
export function weave(w: number, h: number, dye: (u: number, v: number, x: number, y: number) => THREE.Color): THREE.DataTexture {
  const px = new Uint8Array(w * h * 4);
  const c = new THREE.Color();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    c.copy(dye((x + 0.5) / w, (y + 0.5) / h, x, y)).convertLinearToSRGB();
    px.set([c.r * 255, c.g * 255, c.b * 255, 255], (y * w + x) * 4);
  }
  const t = new THREE.DataTexture(px, w, h);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/**
 * 厚みのある1枚の布。格子の点を渡すと、表と裏と縁を作る。
 * 絵は、左半分が表、右半分が裏。格子は列（u）ごとに、上から下（v）へ並べる
 */
export class Sheet {
  readonly geo = new THREE.BufferGeometry();
  /** 格子の点。ここへ書いてから commit を呼ぶ */
  readonly at: Float32Array;
  /** 点ごとの明るさ。ひだの谷を沈める */
  readonly shade: Float32Array;
  readonly normal: Float32Array;
  private readonly pos: THREE.BufferAttribute;
  private readonly nor: THREE.BufferAttribute;
  private readonly col: THREE.BufferAttribute;

  /** out が 1 なら、列の進む向きと下の向きから見て右手の側が表 */
  constructor(readonly nu: number, readonly nv: number, public thick: number, private readonly out: 1 | -1) {
    const n = nu * nv;
    this.at = new Float32Array(n * 3);
    this.normal = new Float32Array(n * 3);
    this.shade = new Float32Array(n).fill(1);
    const attr = (size: number) => new THREE.BufferAttribute(new Float32Array(n * 2 * size), size).setUsage(THREE.DynamicDrawUsage);
    this.pos = attr(3);
    this.nor = attr(3);
    this.col = attr(3);
    const uv = new THREE.BufferAttribute(new Float32Array(n * 4), 2);
    const index: number[] = [];
    const quad = (a: number, b: number, c: number, d: number, flip: boolean) => index.push(...(flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const k = i * nv + j;
      const u = i / (nu - 1);
      const v = j / (nv - 1);
      uv.setXY(k, 0.008 + u * 0.484, v);
      uv.setXY(k + n, 0.508 + u * 0.484, v);
      if (i === nu - 1 || j === nv - 1) continue;
      quad(k, k + 1, k + nv, k + nv + 1, out < 0);
      quad(k + n, k + n + 1, k + n + nv, k + n + nv + 1, out > 0);
    }
    // 表と裏をつなぐ縁
    const rim = (a: number, b: number, flip: boolean) => quad(a, b, a + n, b + n, flip);
    for (let j = 0; j < nv - 1; j++) {
      rim(j, j + 1, out > 0);
      rim((nu - 1) * nv + j, (nu - 1) * nv + j + 1, out < 0);
    }
    for (let i = 0; i < nu - 1; i++) {
      rim(i * nv, (i + 1) * nv, out < 0);
      rim(i * nv + nv - 1, (i + 1) * nv + nv - 1, out > 0);
    }
    const flat = (v: number) => new THREE.BufferAttribute(new Float32Array(n * 2).fill(v), 1);
    this.geo.setAttribute('position', this.pos).setAttribute('normal', this.nor).setAttribute('color', this.col).setAttribute('uv', uv).setAttribute('gloss', flat(0.06)).setAttribute('plate', flat(0));
    this.geo.setIndex(index);
  }

  /** 面の向きを、となりの点から求める */
  measure() {
    const { at, normal, nu, nv, out } = this;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = (Math.min(nu - 1, i + 1) * nv + j) * 3;
      const b = (Math.max(0, i - 1) * nv + j) * 3;
      const c = (i * nv + Math.min(nv - 1, j + 1)) * 3;
      const d = (i * nv + Math.max(0, j - 1)) * 3;
      const ux = at[a] - at[b], uy = at[a + 1] - at[b + 1], uz = at[a + 2] - at[b + 2];
      const vx = at[c] - at[d], vy = at[c + 1] - at[d + 1], vz = at[c + 2] - at[d + 2];
      const x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux;
      const l = (Math.hypot(x, y, z) || 1) * out;
      const k = (i * nv + j) * 3;
      normal[k] = x / l;
      normal[k + 1] = y / l;
      normal[k + 2] = z / l;
    }
  }

  commit() {
    this.measure();
    const { at, normal, shade, thick } = this;
    const n = this.nu * this.nv;
    const pos = this.pos.array as Float32Array;
    const nor = this.nor.array as Float32Array;
    const col = this.col.array as Float32Array;
    pos.set(at);
    nor.set(normal);
    for (let k = 0; k < n * 3; k++) {
      pos[k + n * 3] = at[k] - normal[k] * thick;
      nor[k + n * 3] = -normal[k];
      const s = shade[(k / 3) | 0];
      col[k] = s;
      // 裏は、表で沈んだ谷が山になる
      col[k + n * 3] = 1.72 - s > 1 ? 0.92 : 1.72 - s;
    }
    this.pos.needsUpdate = this.nor.needsUpdate = this.col.needsUpdate = true;
  }
}

/** 何枚かの布を1つの形にまとめ、描く回数を増やさない。絵は上から順に、1枚ずつの段に分けて使う */
export class Stack {
  readonly geo = new THREE.BufferGeometry();
  private readonly names = ['position', 'normal', 'color'] as const;
  constructor(private readonly sheets: Sheet[], row: (i: number) => number, rows: number) {
    const all = (name: string) => sheets.flatMap((s) => [...(s.geo.getAttribute(name).array as Float32Array)]);
    for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['gloss', 1], ['plate', 1]] as const) this.geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(all(name)), size));
    this.geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(sheets.flatMap((s, i) => [...(s.geo.getAttribute('uv').array as Float32Array)].map((v, k) => (k % 2 ? (row(i) + 0.03 + v * 0.94) / rows : v)))), 2));
    let base = 0;
    this.geo.setIndex(sheets.flatMap((s) => {
      const from = base;
      base += s.geo.getAttribute('position').count;
      return [...s.geo.getIndex()!.array].map((k) => k + from);
    }));
    for (const n of this.names) (this.geo.getAttribute(n) as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
  }
  commit() {
    let at = 0;
    for (const s of this.sheets) {
      s.commit();
      for (const n of this.names) (this.geo.getAttribute(n).array as Float32Array).set(s.geo.getAttribute(n).array as Float32Array, at);
      at += s.geo.getAttribute('position').array.length;
    }
    for (const n of this.names) this.geo.getAttribute(n).needsUpdate = true;
  }
}
/** 布の面。形が毎コマ変わるので、初めの大きさでは隠れているかを決められない。表と裏が近く、自分の影が縞になるので、影は落とすだけにする */
export const clothMesh = (geo: THREE.BufferGeometry, material: THREE.Material) => Object.assign(new THREE.Mesh(geo, material), { castShadow: true, frustumCulled: false });

/** 布が当たる体の一部。関節から見た2点と太さ（関節の寸法）。over は腕のように布で覆う所で、布がいつもその側（留めた関節から見た向き）にあるようにする */
export interface Bone { joint: THREE.Object3D; a: THREE.Vector3; b: THREE.Vector3; r: number; over?: THREE.Vector3 }
interface End { ax: number; ay: number; az: number; bx: number; by: number; bz: number; r: number; /** 覆う側の向き。軸に直角 */ ox: number; oy: number; oz: number; over: boolean }

const NX = 7;
const NY = 10;
/** 体に留めておく段。えりから肩の丸みを越えるまで。ここを揺らすと、布が腕の後ろへ落ちて肩がむき出しになる */
const HELD = 3;
const GRAVITY = 25;
/** 布が空気を押して遅くなる強さ */
const DRAG = 2.6;
/** 体をひねったとき、一緒に回る割合 */
const TWIST = 0.7;
/** 布の点の、機体から見た速さの上限 */
const MOST = 26;
const v3 = new THREE.Vector3();
const inv = new THREE.Matrix4();
const spot = [0, 0, 0];
const mat = new THREE.Matrix4();

export interface Cut {
  /** 留める所。u は前（0）から後ろ（1）、k はえり（0）から肩の外（1）。hold の関節から見た位置 */
  pin: (u: number, k: number) => THREE.Vector3;
  /** 留めた所から下の、列ごとの長さと、段ごと（0〜1）の幅 */
  long: (u: number) => number;
  wide: (v: number) => number;
  /** 斜めのつながりの強さ。小さくすると、体の横に留めた布も、面のままずれて後ろへ流れる。省くと 1 */
  shear?: number;
  /** 布の重さ。大きいほど、細かくはためかず、ゆっくり波打つ。省くと 1 */
  heavy?: number;
}

/**
 * 機体に付いて動く布の、共通の部分。機体と一緒に動く枠の中で計算し、機体の速さは向かい風として当てる。
 * こうすると、速い踏み込みでも伸びたり裏返ったりしない
 */
abstract class Moving {
  /** 布を動かす体の根元。ここの動きから風を決める */
  root!: THREE.Object3D;
  protected abstract readonly hold: THREE.Object3D;
  /** 向きを一緒に回す、点の位置と速さ */
  protected abstract readonly turns: Float32Array[];
  private readonly was = new THREE.Vector3(NaN);
  private yaw = 0;
  /** 組んだ直後の数コマ。姿勢が決まるまで、毎回垂らし直す */
  private fresh = 2;
  private last = 1 / 60;
  protected readonly speed = new THREE.Vector3();
  protected readonly pull = new THREE.Vector3();
  protected t = 0;
  protected scale = 1;
  protected ends: End[] = [];

  protected abstract hang(origin: THREE.Vector3): void;
  protected abstract solve(h: number, origin: THREE.Vector3): void;

  protected place() {
    const e = this.root.matrixWorld.elements;
    this.scale = Math.hypot(e[0], e[1], e[2]);
    return v3.set(e[12], e[13], e[14]).clone();
  }
  protected local(o: THREE.Object3D, origin: THREE.Vector3) {
    mat.copy(o.matrixWorld);
    mat.elements[12] -= origin.x;
    mat.elements[13] -= origin.y;
    mat.elements[14] -= origin.z;
    return mat;
  }
  /** 留めた関節の向き */
  private facing() {
    const e = this.hold.matrixWorld.elements;
    return Math.atan2(e[8], e[10]);
  }

  /** 立っているときの形へ垂らし直す */
  settle() {
    const origin = this.place();
    this.was.copy(origin);
    this.yaw = this.facing();
    this.speed.set(0, 0, 0);
    this.pull.set(0, 0, 0);
    this.hang(origin);
  }

  step(dt: number) {
    if (dt <= 0) return;
    if (this.fresh > 0 && this.fresh--) return this.settle();
    const origin = this.place();
    const yaw = this.facing();
    v3.copy(origin).sub(this.was).divideScalar(this.last);
    this.was.copy(origin);
    this.last = dt;
    // 飛ぶ場所で移ったときは、風にせず、着いた所で垂らし直す
    if (v3.length() > 140) return this.settle();
    const old = this.speed.clone();
    this.speed.lerp(v3, 1 - Math.exp(-dt * 22));
    this.pull.copy(old).sub(this.speed).divideScalar(dt).multiplyScalar(0.3).clampLength(0, 26);
    // 体をひねった分の多くは一緒に回す。残りは遅れて付いてくる
    let turn = yaw - this.yaw;
    turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
    this.yaw = yaw;
    const s = Math.sin(turn * TWIST);
    const c = Math.cos(turn * TWIST);
    for (const a of this.turns) for (let k = 0; k < a.length; k += 3) {
      const [x, z] = [a[k], a[k + 2]];
      a[k] = x * c + z * s;
      a[k + 2] = z * c - x * s;
    }
    const n = Math.min(4, Math.max(1, Math.ceil(dt * 60 - 0.2)));
    for (let k = 0; k < n; k++) this.solve(Math.min(dt / n, 1 / 50), origin);
  }

  /** 向かい風。速すぎる分は弱める */
  protected air() {
    const { speed } = this;
    const run = Math.hypot(speed.x, speed.z);
    const ease = run > 40 ? (40 + (run - 40) * 0.25) / run : 1;
    return { run, x: -speed.x * ease, y: Math.max(-16, Math.min(29, -speed.y)), z: -speed.z * ease };
  }

  /** 体の部分を、いまの姿勢の場所へ置く */
  protected pose(bones: Bone[], origin: THREE.Vector3) {
    const { scale } = this;
    this.ends = bones.map((b) => {
      const w = this.local(b.joint, origin);
      const a = b.a.clone().applyMatrix4(w);
      const e = b.b.clone().applyMatrix4(w);
      const o = new THREE.Vector3();
      let over = false;
      if (b.over) {
        const way = e.clone().sub(a).normalize();
        o.copy(b.over).transformDirection(this.hold.matrixWorld);
        o.addScaledVector(way, -o.dot(way));
        // 腕を布の側へまっすぐ突き出したときは、覆う側が決まらない
        over = o.length() > 0.2;
        o.normalize();
      }
      return { ax: a.x, ay: a.y, az: a.z, bx: e.x, by: e.y, bz: e.z, r: b.r * scale, ox: o.x, oy: o.y, oz: o.z, over };
    });
  }

  /** 体の中に入った点を、表まで押し出す。more は余分に離す幅 */
  protected shove(q: Float32Array | number[], k: number, more = 0) {
    for (const o of this.ends) {
      const dx = o.bx - o.ax, dy = o.by - o.ay, dz = o.bz - o.az;
      const dd = dx * dx + dy * dy + dz * dz || 1e-6;
      const along = ((q[k] - o.ax) * dx + (q[k + 1] - o.ay) * dy + (q[k + 2] - o.az) * dz) / dd;
      const t = Math.max(0, Math.min(1, along));
      const x = q[k] - o.ax - dx * t, y = q[k + 1] - o.ay - dy * t, z = q[k + 2] - o.az - dz * t;
      const R = o.r + more;
      if (o.over) {
        // 腕の上に張った屋根。腕と体の間へ入った布も、外側へ戻す
        const up = x * o.ox + y * o.oy + z * o.oz;
        const side = Math.sqrt(Math.max(0, x * x + y * y + z * z - up * up));
        const need = side < R * 0.8 ? Math.sqrt(R * R - side * side) : R * 0.6 - (side - R * 0.8) * 1.5;
        if (up >= need || up < -1.5 * this.scale) continue;
        q[k] += o.ox * (need - up);
        q[k + 1] += o.oy * (need - up);
        q[k + 2] += o.oz * (need - up);
        continue;
      }
      const l = Math.hypot(x, y, z);
      if (l >= R || l < 1e-5) continue;
      const f = R / l - 1;
      q[k] += x * f;
      q[k + 1] += y * f;
      q[k + 2] += z * f;
    }
  }
}

/**
 * 肩に留めた布の揺れ。粗い格子（7×10）の点を動かし、つながりの長さを守らせ、体から押し出す
 */
export class Hang extends Moving {
  private readonly p = new Float32Array(NX * NY * 3);
  private readonly q = new Float32Array(NX * NY * 3);
  private readonly v = new Float32Array(NX * NY * 3);
  protected readonly turns = [this.p, this.v];
  private readonly pins: THREE.Vector3[];
  /** [点, 点, 長さ, 縮みへの強さ, 伸びへの強さ] */
  private readonly links: [number, number, number, number, number][] = [];
  private readonly reach = new Float32Array(NX * NY);
  /** 背に別の布があるとき、それより前に保つ。値は、下へ行くほど後ろへ許す傾き */
  wall: number | null = null;
  /** 裾を引く力。留めた関節から見た向き */
  readonly gust = new THREE.Vector3();
  /** 列ごとに変わる、裾を引く力。u が 1 の側ほど強く効き、布を面のまま開く */
  readonly fan = new THREE.Vector3();
  private readonly base = new THREE.Matrix4();

  constructor(protected readonly hold: THREE.Object3D, private readonly cut: Cut, private readonly bones: Bone[]) {
    super();
    this.pins = Array.from({ length: NX * HELD }, (_, n) => cut.pin(Math.floor(n / HELD) / (NX - 1), (n % HELD) / (HELD - 1)));
    const { shear = 1 } = cut;
    const id = (i: number, j: number) => i * NY + j;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
      if (j < HELD) continue;
      const down = cut.long(i / (NX - 1)) / (NY - HELD);
      const side = (k: number) => cut.wide((k - HELD + 1) / (NY - HELD)) / (NX - 1);
      this.reach[id(i, j)] = down * (j - HELD + 1);
      const S = side(j);
      const X = Math.hypot(S, down);
      this.links.push([id(i, j - 1), id(i, j), down, 0.6, 1]);
      // 横は、寄せてひだになる分だけ縮みを許す
      if (i) this.links.push([id(i - 1, j), id(i, j), S, 0.4, 1], [id(i - 1, j - 1), id(i, j), X, 0.2 * shear, shear], [id(i, j - 1), id(i - 1, j), X, 0.2 * shear, shear]);
      // 1つ飛ばしのつながりで、くしゃくしゃに丸まらず、裾が広がったままになる
      if (i > 1) this.links.push([id(i - 2, j), id(i, j), S * 2 * 0.86, 0.5, 0]);
      if (j > HELD) this.links.push([id(i, j - 2), id(i, j), down * 2 * 0.95, 0.4, 0]);
    }
    for (let j = HELD; j < NY; j++) this.links.push([id(0, j), id(NX - 1, j), cut.wide((j - HELD + 1) / (NY - HELD)) * 0.5, 0.35, 0]);
  }

  /** 留めた所からまっすぐ垂らし、落ち着くまで進める */
  protected hang(origin: THREE.Vector3) {
    const m = this.local(this.hold, origin);
    this.v.fill(0);
    for (let i = 0; i < NX; i++) {
      const down = this.cut.long(i / (NX - 1)) / (NY - HELD);
      const edge = this.pins[i * HELD + HELD - 1];
      const out = edge.clone().sub(this.pins[i * HELD]).setY(0).normalize();
      for (let j = 0; j < NY; j++) {
        if (j < HELD) v3.copy(this.pins[i * HELD + j]);
        else v3.copy(edge).addScaledVector(out, (j - HELD + 1) * 0.06).setY(edge.y - (j - HELD + 1) * down);
        v3.applyMatrix4(m).toArray(this.p, (i * NY + j) * 3);
      }
    }
    for (let k = 0; k < 110; k++) this.solve(1 / 60, origin);
    this.v.fill(0);
  }

  protected solve(h: number, origin: THREE.Vector3) {
    const { p, q, v, scale, speed, pull } = this;
    this.t += h;
    const m = this.local(this.hold, origin);
    this.pins.forEach((pin, n) => v3.copy(pin).applyMatrix4(m).toArray(q, (Math.floor(n / HELD) * NY + (n % HELD)) * 3));
    const cx = m.elements[12];
    const cz = m.elements[14];
    this.base.copy(m);
    this.pose(this.bones, origin);
    const air = this.air();
    const { run } = air;
    const puff = Math.min(1, Math.abs(speed.y) / 16) * 30;
    const { heavy = 1 } = this.cut;
    const turned = mat.extractRotation(this.base);
    const even = v3.copy(this.gust).applyMatrix4(turned).clone();
    const fan = v3.copy(this.fan).applyMatrix4(turned).clone();
    const gust = new THREE.Vector3();
    for (let i = 0; i < NX; i++) for (let j = HELD; j < NY; j++) {
      if (j === HELD) gust.copy(even).addScaledVector(fan, i / (NX - 1));
      const k = (i * NY + j) * 3;
      const d = (j - HELD + 1) / (NY - HELD);
      const g = (0.45 + 0.5 * d) * 1.25;
      // 振り回されても頭の上まで跳ね上がらないよう、留めた所より上では強く落とす
      const high = p[k + 1] > q[(i * NY + HELD - 1) * 3 + 1] ? 34 : 0;
      const beat = (Math.sin((this.t * (5 + run * 0.13)) / heavy + i * 0.95 - j * 0.8) * (0.9 + run * 0.34) * d) / heavy;
      const ox = p[k] - cx;
      const oz = p[k + 2] - cz;
      const l = Math.hypot(ox, oz) || 1;
      const blow = (puff * d + beat) / l;
      v[k] = v[k] + (g * air.x - DRAG * v[k] + (pull.x + gust.x) * d + ox * blow) * h;
      v[k + 1] = v[k + 1] + (g * air.y - DRAG * v[k + 1] + (pull.y + gust.y) * d - GRAVITY - high) * h;
      v[k + 2] = v[k + 2] + (g * air.z - DRAG * v[k + 2] + (pull.z + gust.z) * d + oz * blow) * h;
      q[k] = p[k] + v[k] * h;
      q[k + 1] = p[k + 1] + v[k + 1] * h;
      q[k + 2] = p[k + 2] + v[k + 2] * h;
    }
    for (let n = 0; n < 6; n++) {
      for (const [a, b, rest, soft, hard] of this.links) {
        const i = a * 3;
        const j = b * 3;
        const x = q[j] - q[i], y = q[j + 1] - q[i + 1], z = q[j + 2] - q[i + 2];
        const l = Math.hypot(x, y, z) || 1e-4;
        const off = l - rest * scale;
        const f = (off > 0 ? hard : soft) * (off / l);
        const wa = a % NY < HELD ? 0 : 0.5;
        const wb = b % NY < HELD ? 0 : 1 - wa;
        q[i] += x * f * wa;
        q[i + 1] += y * f * wa;
        q[i + 2] += z * f * wa;
        q[j] -= x * f * wb;
        q[j + 1] -= y * f * wb;
        q[j + 2] -= z * f * wb;
      }
      this.push();
    }
    // 引き伸びた分は、留めた所からの長さで必ず止める
    for (let i = 0; i < NX; i++) for (let j = HELD; j < NY; j++) {
      const a = (i * NY + HELD - 1) * 3;
      const k = (i * NY + j) * 3;
      const x = q[k] - q[a], y = q[k + 1] - q[a + 1], z = q[k + 2] - q[a + 2];
      const l = Math.hypot(x, y, z);
      const most = this.reach[i * NY + j] * scale * 1.05;
      if (l > most) {
        q[k] = q[a] + (x * most) / l;
        q[k + 1] = q[a + 1] + (y * most) / l;
        q[k + 2] = q[a + 2] + (z * most) / l;
      }
    }
    // 腕に押し上げられた勢いで、頭の上まで跳ねないようにする。落ちて風を受けている間だけは、上へ速く動く
    const up = Math.max(3, air.y * 0.7);
    for (let k = 0; k < q.length; k++) {
      v[k] = Math.max(-MOST, Math.min(k % 3 === 1 ? up : MOST, (q[k] - p[k]) / h));
      p[k] = q[k];
    }
  }

  private push() {
    for (let i = 0; i < NX; i++) for (let j = HELD; j < NY; j++) {
      const k = (i * NY + j) * 3;
      this.press(this.q, k);
      this.shove(this.q, k);
    }
  }

  /** 背の布より前へ押さえる */
  private press(q: Float32Array | number[], k: number) {
    if (this.wall === null) return;
    const e = this.base.elements;
    const s2 = this.scale ** 2;
    const x = q[k] - e[12], y = q[k + 1] - e[13], z = q[k + 2] - e[14];
    const ly = (x * e[4] + y * e[5] + z * e[6]) / s2;
    const lz = (x * e[8] + y * e[9] + z * e[10]) / s2;
    const back = -1.02 - this.wall * Math.max(0, 0.6 - ly);
    if (lz >= back) return;
    for (let n = 0; n < 3; n++) q[k + n] += e[8 + n] * (back - lz);
  }

  /** 粗い格子をなめらかにつなぎ、留めた関節から見た位置で sheet へ書く */
  draw(sheet: Sheet, fine: Float32Array) {
    const { nu, nv, at } = sheet;
    const origin = this.place();
    inv.copy(this.local(this.hold, origin)).invert();
    let table = this.tables.get(fine);
    if (!table) this.tables.set(fine, (table = Hang.blend(fine)));
    const { from, weight } = table;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      let x = 0, y = 0, z = 0;
      for (let n = (i * nv + j) * 16, to = n + 16; n < to; n++) {
        const w = weight[n];
        const o = from[n];
        x += this.p[o] * w;
        y += this.p[o + 1] * w;
        z += this.p[o + 2] * w;
      }
      // 粗い点の間で腕や脚に食い込んだ所も、ひだの深さまで見込んで外へ出す
      if (j > 2) {
        spot[0] = x; spot[1] = y; spot[2] = z;
        this.press(spot, 0);
        // 脚から出した先が腕の中になることがあるので、2回
        for (let n = 0; n < 2; n++) this.shove(spot, 0, 0.1);
        [x, y, z] = spot;
      }
      v3.set(x, y, z).applyMatrix4(inv).toArray(at, (i * nv + j) * 3);
    }
  }

  /** 細かい点ごとに混ぜる、粗い点16個の場所と重み。場所は変わらないので、1回だけ作る */
  private readonly tables = new Map<Float32Array, { from: Uint16Array; weight: Float32Array }>();
  private static blend(fine: Float32Array) {
    const count = fine.length / 4;
    const from = new Uint16Array(count * 16);
    const weight = new Float32Array(count * 16);
    for (let k = 0; k < count; k++) for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) {
      const ii = Math.max(0, Math.min(NX - 1, fine[k * 4] + m - 1));
      const jj = Math.max(0, Math.min(NY - 1, fine[k * 4 + 1] + n - 1));
      from[k * 16 + m * 4 + n] = (ii * NY + jj) * 3;
      weight[k * 16 + m * 4 + n] = cubic(m, fine[k * 4 + 2]) * cubic(n, fine[k * 4 + 3]);
    }
    return { from, weight };
  }

  /** 細かい格子の点ごとの、粗い格子での場所 */
  static places(nu: number, nv: number): Float32Array {
    const out = new Float32Array(nu * nv * 4);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = (i / (nu - 1)) * (NX - 1);
      const b = (j / (nv - 1)) * (NY - 1);
      const [ia, ib] = [Math.min(NX - 2, Math.floor(a)), Math.min(NY - 2, Math.floor(b))];
      out.set([ia, ib, a - ia, b - ib], (i * nv + j) * 4);
    }
    return out;
  }
}

/** なめらかに通る曲線（Catmull-Rom）の、4点のうち m 番目の重み */
function cubic(m: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return m === 0 ? (-t3 + 2 * t2 - t) / 2 : m === 1 ? (3 * t3 - 5 * t2 + 2) / 2 : m === 2 ? (-3 * t3 + 4 * t2 + t) / 2 : (t3 - t2) / 2;
}

/** 帯の点の数 */
const KNOTS = 9;
/** 細長い布1枚。値は留めた関節の寸法 */
export interface Strip {
  long: number;
  wide: number;
  /** 付け根。布を留めた骨の先の、いまの場所 */
  tip: THREE.Vector3;
  /** 開いたときに布の通る線と、布の幅の向き。付け根から見た、KNOTS 個の点 */
  line: THREE.Vector3[];
  across: THREE.Vector3;
  /** たたんだときの幅の向き */
  flat: THREE.Vector3;
  /** 開いている度合い（0〜1） */
  open: number;
  /** 背からいちばん近づける所。枚ごとに変えて重ねる */
  back: number;
  /** 付け根から出る向き。書くと、根元の2節だけがその向きへ張り、弧を描いてから垂れる */
  exit?: THREE.Vector3;
}

/**
 * 開いた布の通る線。side は 1 が左、out は真後ろから外への向き、up は出だしの上向き、fall は先までに垂れる角度。
 * 後ろへ行くほど真後ろへ寄り、先は下へ垂れる。正面と狙う先を隠さないため
 */
export function flow(k: { side: number; out: number; up: number; fall: number; long: number }): THREE.Vector3[] {
  const line = [new THREE.Vector3()];
  for (let j = 1; j < KNOTS; j++) {
    const d = (j - 0.5) / (KNOTS - 1);
    const out = k.out * (1 - 0.45 * d);
    const up = k.up - k.fall * d ** 1.3;
    line.push(line[j - 1].clone().add(new THREE.Vector3(k.side * Math.cos(up) * Math.sin(out), Math.sin(up), -Math.cos(up) * Math.cos(out)).multiplyScalar(k.long / (KNOTS - 1))));
  }
  return line;
}

/** 付け根だけを留めた細長い布の揺れ。1枚につき1列の点だけを動かし、幅は向きから決める */
export class Streams extends Moving {
  private readonly p: Float32Array;
  private readonly v: Float32Array;
  protected readonly turns: Float32Array[];

  constructor(protected readonly hold: THREE.Object3D, readonly strips: Strip[], private readonly legs: THREE.Object3D[]) {
    super();
    this.p = new Float32Array(strips.length * KNOTS * 3);
    this.v = new Float32Array(strips.length * KNOTS * 3);
    this.turns = [this.p, this.v];
  }

  protected hang(origin: THREE.Vector3) {
    const m = this.local(this.hold, origin);
    this.strips.forEach((s, i) => {
      const step = s.long / (KNOTS - 1);
      for (let j = 0; j < KNOTS; j++) {
        // 上へ出る帯は、初めから弧を描いて垂れた形に置く。まっすぐ垂らすと、根元に引き上げられた勢いで先が跳ね、折り返したまま残る
        if (s.exit) v3.copy(s.tip).addScaledVector(s.exit, Math.min(j, 2) * step).setY(s.tip.y + s.exit.y * Math.min(j, 2) * step - Math.max(0, j - 2) * step);
        else v3.copy(s.tip).setY(s.tip.y - j * step);
        v3.applyMatrix4(m).toArray(this.p, (i * KNOTS + j) * 3);
      }
    });
    this.v.fill(0);
    for (let k = 0; k < 50; k++) this.solve(1 / 60, origin);
    this.v.fill(0);
  }

  protected solve(h: number, origin: THREE.Vector3) {
    const { p, v, scale, pull } = this;
    this.t += h;
    const m = this.local(this.hold, origin).clone();
    const e = m.elements;
    // 脚がいちばん後ろへ出ている分の傾き
    const from0 = m.clone().invert();
    const kick = this.legs.reduce((v, joint) => {
      v3.setFromMatrixPosition(this.local(joint, origin)).applyMatrix4(from0);
      return Math.max(v, (-v3.z - 0.55) / Math.max(1, -v3.y));
    }, 0);
    const air = this.air();
    const way = new THREE.Vector3();
    this.strips.forEach((s, i) => {
      const o = i * KNOTS * 3;
      const from = [...p.subarray(o, o + KNOTS * 3)];
      v3.copy(s.tip).applyMatrix4(m).toArray(p, o);
      way.crossVectors(s.across, s.line[1]).transformDirection(this.hold.matrixWorld);
      const rest = (s.long / (KNOTS - 1)) * scale;
      for (let j = 1; j < KNOTS; j++) {
        const k = o + j * 3;
        const d = j / (KNOTS - 1);
        // 開いている間は、決めた線へ寄せる。先ほど弱くして、はためきを残す
        v3.copy(s.tip).add(s.line[j]).applyMatrix4(m);
        const hold = s.open ** 2 * (230 - 165 * d);
        const wave = (Math.sin(this.t * (9 + air.run * 0.1) - j * 0.95 + i * 1.9) * 46 + Math.sin(this.t * 5.3 - j * 0.5 + i) * 18) * d * (0.07 + 0.93 * s.open);
        const g = (0.45 + 0.5 * d) * (1 - 0.45 * s.open);
        const drag = DRAG + 7 * s.open * (1 - 0.6 * d);
        v[k] += (g * air.x - drag * v[k] + pull.x * d + (v3.x - p[k]) * hold + way.x * wave) * h;
        v[k + 1] += (g * air.y - drag * v[k + 1] + pull.y * d - GRAVITY + (v3.y - p[k + 1]) * hold + way.y * wave) * h;
        v[k + 2] += (g * air.z - drag * v[k + 2] + pull.z * d + (v3.z - p[k + 2]) * hold + way.z * wave) * h;
        if (s.exit && j < 3) {
          v3.copy(s.exit).multiplyScalar((j * s.long) / (KNOTS - 1)).add(s.tip).applyMatrix4(m);
          const pull = (j === 1 ? 900 : 260) * h;
          v[k] += (v3.x - p[k]) * pull;
          v[k + 1] += (v3.y - p[k + 1]) * pull;
          v[k + 2] += (v3.z - p[k + 2]) * pull;
        }
        for (let n = 0; n < 3; n++) p[k + n] += v[k + n] * h;
      }
      for (let n = 0; n < 8; n++) {
        for (let j = 1; j < KNOTS; j++) {
          const k = o + j * 3;
          // 背と、後ろへ蹴った脚より後ろに保つ。急に押し出すと暴れるので、なめらかに傾く1枚の壁にする
          const x0 = p[k] - e[12], y0 = p[k + 1] - e[13], z0 = p[k + 2] - e[14];
          const ly = (x0 * e[4] + y0 * e[5] + z0 * e[6]) / scale ** 2;
          const lz = (x0 * e[8] + y0 * e[9] + z0 * e[10]) / scale ** 2;
          const off = Math.min(0, s.back - kick * Math.max(0, -0.5 - ly) - lz);
          for (let c = 0; c < 3; c++) p[k + c] += e[8 + c] * off;
          // となりとの長さを、両方で分けて合わせる。付け根から順に合わせるだけだと、鞭のように暴れる
          const x = p[k] - p[k - 3], y = p[k + 1] - p[k - 2], z = p[k + 2] - p[k - 1];
          const l = Math.hypot(x, y, z) || 1e-4;
          const f = (l - rest) / l;
          const w = j === 1 ? 1 : 0.5;
          p[k] -= x * f * w; p[k + 1] -= y * f * w; p[k + 2] -= z * f * w;
          if (j > 1) { p[k - 3] += x * f * 0.5; p[k - 2] += y * f * 0.5; p[k - 1] += z * f * 0.5; }
        }
      }
      for (let k = 3; k < KNOTS * 3; k++) v[o + k] = Math.max(-40, Math.min(40, (p[o + k] - from[k]) / h));
    });
  }

  /** 1枚を sheet へ書く。pleat はひだの深さ、slant は端を斜めに断つ長さ。shape は根元からの割合ごとの幅で、省くと付け根だけを寄せる */
  draw(i: number, sheet: Sheet, pleat: number, slant: number, shape = (d: number) => 0.34 + 0.66 * Math.min(1, d * 3.2) ** 0.7) {
    const s = this.strips[i];
    const { nu, nv, at, shade } = sheet;
    const origin = this.place();
    inv.copy(this.local(this.hold, origin)).invert();
    const knots = Array.from({ length: KNOTS }, (_, j) => new THREE.Vector3().fromArray(this.p, (i * KNOTS + j) * 3).applyMatrix4(inv));
    const aim = s.flat.clone().lerp(s.across, s.open).normalize();
    for (let j = 0; j < nv; j++) {
      const d = j / (nv - 1);
      const f = d * (KNOTS - 1);
      const a = Math.min(KNOTS - 2, Math.floor(f));
      const pick = (n: number) => knots[Math.max(0, Math.min(KNOTS - 1, n))];
      mid.set(0, 0, 0);
      for (let n = 0; n < 4; n++) mid.addScaledVector(pick(a + n - 1), cubic(n, f - a));
      tan.copy(pick(a + 2)).sub(pick(a)).multiplyScalar(f - a).addScaledVector(v3.copy(pick(a + 1)).sub(pick(a - 1)), 1 - f + a).normalize();
      wid.copy(aim).addScaledVector(tan, -aim.dot(tan)).normalize();
      nrm.crossVectors(wid, tan);
      const w = s.wide * shape(d);
      for (let u = 0; u < nu; u++) {
        const x = u / (nu - 1) - 0.5;
        const wave = Math.cos(x * Math.PI * 4 + i);
        const k = u * nv + j;
        v3.copy(mid).addScaledVector(wid, x * w).addScaledVector(nrm, pleat * wave * (1 - 0.45 * d) + (x * x * 4 - 0.4) * 0.07 * s.wide).addScaledVector(tan, x * slant * d ** 3);
        v3.toArray(at, k * 3);
        shade[k] = 0.87 + 0.14 * wave;
      }
    }
  }
}
const mid = new THREE.Vector3();
const tan = new THREE.Vector3();
const wid = new THREE.Vector3();
const nrm = new THREE.Vector3();

/** 腕や脚に付いている物の太さ。軸からいちばん遠い点を、関節のすぐ下の形から測る */
export function girth(joint: THREE.Object3D, from: number, to: number): number {
  let r = 0;
  for (const o of joint.children) if (o instanceof THREE.Mesh) {
    const p = o.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const y = o.position.y + p.getY(i);
      if (y < from && y > to) r = Math.max(r, Math.hypot(o.position.x + p.getX(i), o.position.z + p.getZ(i)));
    }
  }
  return Math.min(1.1, r);
}
