import * as THREE from 'three';
import type { Vec3 } from '../core/math';
import type { Block } from '../core/world';
import { box, paint, solid } from './shapes';

/** 体当たりで突き破った所と向き */
export type Blow = { at: Vec3; dir: Vec3 };
/** 窓。どの面（前後か左右か、どちら側か）の、何列めの何階か */
export interface Pane { front: boolean; side: number; col: number; row: number; tall: number; color: string }
/** core は、壁と帯と窓の頂点の数。残りは屋上や配管で、崩れるときも元の形のまま落とす */
export interface Range { from: number; n: number; core: number; wall: string; panes: Pane[] }

/** 窓の並び。1列めの真ん中、列の間隔、窓の大きさの半分、1階の窓の真ん中、階の高さ */
export const PANE = { first: 1.5, step: 2.7, margin: 0.9, low: 3.2, floor: 3.6 };
/** 壁と床の厚み（m）、床板1枚の大きさの目安 */
const THICK = { wall: 0.7, floor: 0.4, inner: 0.5 };
const TILE = 5;
const GRAVITY = 34;
/** 突き破った穴。自機の通る筋から横へこの幅、上へこの高さまでが先に開く。lead は、自機より先に開く距離（m） */
const HOLE = { wide: 5, high: 5.5, lead: 7, speed: 50 };
/** 崩れた欠片が、落ちきるまでに縮む割合。あとの瓦礫の山を低くする */
const SHRINK = 0.5;
const INNER = '#565043';
const FLOOR = '#4a4a42';
const BARE = '#c2b594';

interface Piece { p: THREE.Vector3; q: THREE.Quaternion; size: THREE.Vector3; color: string; v: THREE.Vector3; delay: number; time: number; end: THREE.Quaternion; rest: number; /** 付いている壁の番号と、そこから見た位置 */ on?: number; off?: THREE.Vector3 }
interface Fall { mesh: THREE.InstancedMesh; pieces: Piece[]; t: number; most: number; range: Range; was: Float32Array; to: Float32Array; delay: Float32Array }

const unit = () => box('#ffffff', 1, 1, 1);
const M = new THREE.Matrix4();
const S = new THREE.Matrix4();
const P = new THREE.Vector3();
const V = new THREE.Vector3();
const Q = new THREE.Quaternion();
const rnd = (a: number) => (Math.random() - 0.5) * 2 * a;

/** 端から端までを、窓の列に合わせて切る */
function cuts(half: number): number[] {
  const out = [-half];
  for (let x = -half + PANE.first + PANE.step / 2; x < half - 1; x += PANE.step) out.push(x);
  return [...out, half];
}
/** 床の高さ。1階の窓の下と、そこから階ごと */
function levels(h: number): number[] {
  const out = [0];
  for (let y = PANE.low - 1.5; y < h - 1.2; y += PANE.floor) out.push(y);
  return [...out, h];
}

/**
 * 廃墟。崩れるときは、1枚の箱だった壁を、厚みのある壁板、床板、中の仕切りに置き換えて、1つずつ落とす。窓は壁板に付いたまま飛ぶ。
 * 落ちきったら元の形の中へ書き戻すので、崩した数だけ描く物が増えていくことはない
 */
export class Ruins {
  readonly group = new THREE.Group();
  readonly ranges = new Map<number, Range>();
  private falls: Fall[] = [];
  private dents = new Map<number, THREE.Mesh[]>();
  walls: THREE.BufferGeometry | null = null;

  constructor(private readonly mat: THREE.Material) {}

  reset() {
    this.ranges.clear();
    for (const f of this.falls) this.drop(f.mesh);
    for (const list of this.dents.values()) list.forEach((m) => this.drop(m));
    this.falls = [];
    this.dents.clear();
  }
  private drop(m: THREE.Mesh) {
    this.group.remove(m);
    m.geometry.dispose();
    if (m instanceof THREE.InstancedMesh) m.dispose();
  }
  private attr(name: string) {
    return this.walls!.getAttribute(name) as THREE.BufferAttribute;
  }

  /** 半分まで削れた。壁が煤けてひび割れたように暗くなる */
  scar(b: Block) {
    const r = this.ranges.get(b.id ?? -1);
    if (!r || !this.walls) return;
    const color = this.attr('color');
    for (let i = r.from; i < r.from + r.n; i++) {
      const k = Math.floor(i / 3) % 4 === 0 ? 0.5 : 0.78;
      color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k);
    }
    color.needsUpdate = true;
  }

  /** 体当たりで崩せなかった跡。壁がへこんで中の色が出る。weak なら、もう1回で崩れる印に、ひびが壁いっぱいへ走る */
  dent(b: Block, at: Vec3, weak: boolean) {
    const r = this.ranges.get(b.id ?? -1);
    if (!r) return;
    const sideways = Math.abs(Math.abs(at.x - b.x) - b.hx) < Math.abs(Math.abs(at.z - b.z) - b.hz);
    const half = sideways ? b.hz : b.hx;
    const turn = sideways ? (at.x > b.x ? Math.PI / 2 : -Math.PI / 2) : at.z > b.z ? 0 : Math.PI;
    const high = b.h - 0.6;
    const c = new THREE.Vector2(sideways ? at.z - b.z : at.x - b.x, Math.min(at.y, high - 1.5));
    // 面の正面から見た横の向きへ直す
    c.x *= sideways ? (at.x > b.x ? -1 : 1) : at.z > b.z ? 1 : -1;
    const keep = (x: number, y: number): [number, number] => [Math.max(-half + 0.1, Math.min(half - 0.1, x)), Math.max(0.1, Math.min(high, y))];
    const geos: THREE.BufferGeometry[] = [];
    const flat = (pts: [number, number][], z: number, color: string) => {
      const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(...keep(x, y)))));
      geos.push(paint(g.translate(0, 0, z), color, 0));
    };
    const ring = (size: number): [number, number][] => Array.from({ length: 13 }, (_, i) => {
      const a = (i / 13) * Math.PI * 2;
      const k = size * (0.78 + Math.random() * 0.44);
      return [c.x + Math.cos(a) * k, c.y + Math.sin(a) * k];
    });
    // 窓の板より手前に置く。外は割れて出た地の色、中は奥の暗がり
    flat(ring(4.9), 0.2, BARE);
    flat(ring(3.5), 0.26, '#25231f');
    const n = weak ? 11 : 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd(0.2);
      const long = weak ? 6 + Math.random() * Math.max(half * 1.4, high * 0.8) : 2 + Math.random() * 2;
      let [x, y] = [c.x + Math.cos(a) * 3.6, c.y + Math.sin(a) * 3.6];
      const k = Math.ceil(long / 2.2);
      for (let j = 0; j < k; j++) {
        const turned = a + rnd(0.6);
        const [nx, ny] = [x + (Math.cos(turned) * long) / k, y + (Math.sin(turned) * long) / k];
        const w = 0.3 * (1 - j / k) + 0.07;
        const [ox, oy] = [-Math.sin(turned) * w, Math.cos(turned) * w];
        flat([[x - ox, y - oy], [nx - ox * 0.7, ny - oy * 0.7], [nx + ox * 0.7, ny + oy * 0.7], [x + ox, y + oy]], 0.22, '#25231f');
        [x, y] = [nx, ny];
      }
    }
    // 浮いて傾いた壁の欠片
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rnd(0.2);
      const [x, y] = keep(c.x + Math.cos(a) * 4.2, c.y + Math.sin(a) * 4.2);
      const g = new THREE.BoxGeometry(0.9 + Math.random(), 0.8 + Math.random() * 0.8, 0.4);
      geos.push(paint(g.rotateX(-Math.sin(a) * 0.6).rotateY(Math.cos(a) * 0.6).rotateZ(rnd(1)).translate(x, y, 0.35), r.wall));
    }
    const m = solid(geos, this.mat);
    m.castShadow = false;
    m.rotation.y = turn;
    m.position.set(sideways ? b.x + Math.sign(at.x - b.x) * b.hx : b.x, 0, sideways ? b.z : b.z + Math.sign(at.z - b.z) * b.hz);
    this.group.add(m);
    this.dents.set(b.id!, [...(this.dents.get(b.id!) ?? []), m]);
  }

  /** 壁、床、仕切りの板を並べる */
  private split(b: Block, r: Range): Piece[] {
    const out: Piece[] = [];
    const add = (x: number, y: number, z: number, w: number, h: number, d: number, color: string, yaw = 0) => {
      const c = new THREE.Color(color).multiplyScalar((0.86 + Math.random() * 0.2) * (b.scarred ? 0.75 : 1));
      out.push({ p: new THREE.Vector3(b.x + x, y, b.z + z), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), size: new THREE.Vector3(w, h, d), color: `#${c.getHexString()}`, v: new THREE.Vector3(), delay: 0, time: 1, end: new THREE.Quaternion(), rest: 0 });
      return out.length - 1;
    };
    const ys = levels(b.h);
    for (const front of [true, false]) {
      const [half, deep] = front ? [b.hx, b.hz] : [b.hz, b.hx];
      const xs = cuts(half);
      for (const side of [-1, 1]) for (let row = 0; row + 1 < ys.length; row++) for (let col = 0; col + 1 < xs.length; col++) {
        const [x0, x1, y0, y1] = [xs[col], xs[col + 1], ys[row], ys[row + 1]];
        const [u, v] = [(x0 + x1) / 2, (y0 + y1) / 2];
        const w = side * (deep - THICK.wall / 2);
        const on = add(front ? u : w, v, front ? w : u, x1 - x0, y1 - y0, THICK.wall, r.wall, front ? 0 : Math.PI / 2);
        const pane = r.panes.find((k) => k.front === front && k.side === side && k.row === row - 1 && k.col === col);
        if (!pane) continue;
        const px = -half + PANE.first + col * PANE.step;
        const i = add(0, 0, 0, 1.5, pane.tall, THICK.wall + 0.3, pane.color);
        // 左右の壁は回してあるので、横へのずれも回した向きで持つ
        Object.assign(out[i], { on, off: new THREE.Vector3((px - u) * (front ? 1 : -1), PANE.low + (row - 1) * PANE.floor - v, 0) });
      }
    }
    const [nx, nz] = [b.hx, b.hz].map((k) => Math.max(1, Math.round((k * 2) / TILE)));
    for (const y of ys.slice(1)) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const [w, d] = [(b.hx * 2 + 0.24) / nx, (b.hz * 2 + 0.24) / nz];
      add((i + 0.5 - nx / 2) * w, y, (k + 0.5 - nz / 2) * d, w, THICK.floor, d, FLOOR);
    }
    // 中の仕切り。十字に立てる
    for (let row = 0; row + 1 < ys.length; row++) {
      const [y, h] = [(ys[row] + ys[row + 1]) / 2, ys[row + 1] - ys[row]];
      for (let i = 0; i < nx; i++) add((i + 0.5 - nx / 2) * ((b.hx * 2 - 1) / nx), y, b.hz * 0.2, (b.hx * 2 - 1) / nx, h, THICK.inner, INNER);
      for (let k = 0; k < nz; k++) add(-b.hx * 0.25, y, (k + 0.5 - nz / 2) * ((b.hz * 2 - 1) / nz), (b.hz * 2 - 1) / nz, h, THICK.inner, INNER, Math.PI / 2);
    }
    return out;
  }

  /** blow は、体当たりで突き破った所と向き。自機の通る筋が足元まで先に開き、板は左右と上へよける */
  fall(b: Block, blow?: Blow) {
    const range = this.ranges.get(b.id ?? -1);
    if (!range || !this.walls) return;
    this.ranges.delete(b.id!);
    this.dents.get(b.id!)?.forEach((m) => this.drop(m));
    this.dents.delete(b.id!);
    const pieces = this.split(b, range);
    const pile = Math.min(3.2, 0.8 + b.h * 0.1);
    const up = new THREE.Vector3(0, 1, 0);
    for (const k of pieces) {
      if (k.on !== undefined) continue;
      const away = P.set(k.p.x - b.x, 0, k.p.z - b.z).multiplyScalar(0.12 * Math.random());
      k.v.set(away.x + rnd(1.5), rnd(1), away.z + rnd(1.5));
      k.delay = 0.3 * (k.p.y / b.h) + Math.random() * 0.15;
      if (blow) {
        const [dx, dz] = [k.p.x - blow.at.x, k.p.z - blow.at.z];
        const along = dx * blow.dir.x + dz * blow.dir.z;
        const across = dx * blow.dir.z - dz * blow.dir.x;
        const reach = HOLE.wide + Math.max(k.size.x, k.size.z) * 0.3;
        if (Math.abs(across) < reach && k.p.y - k.size.y / 2 < blow.at.y + HOLE.high) {
          k.delay = Math.max(0, (along - HOLE.lead) / HOLE.speed);
          const out = (across < 0 ? -1 : 1) * (13 + Math.random() * 12);
          const on = 4 + Math.random() * 14;
          k.v.set(blow.dir.z * out + blow.dir.x * on, 3 + Math.random() * 9 + (k.p.y > blow.at.y ? 6 : 0), -blow.dir.x * out + blow.dir.z * on);
        } else {
          k.delay = 0.12 + 0.02 * Math.max(0, k.p.y - blow.at.y - HOLE.high) + 0.012 * Math.abs(across) + Math.random() * 0.1;
          k.v.x += blow.dir.x * 3;
          k.v.z += blow.dir.z * 3;
        }
      }
      // いちばん薄い向きを上にして寝る
      const thin = k.size.y <= k.size.z ? up : P.set(0, 0, 1);
      k.end.setFromUnitVectors(thin, V.set(rnd(0.3), 1, rnd(0.3)).normalize()).premultiply(Q.setFromAxisAngle(up, rnd(Math.PI)));
      const edge = Math.max(Math.abs(k.p.x - b.x) / b.hx, Math.abs(k.p.z - b.z) / b.hz);
      k.rest = Math.min(k.p.y, 0.15 + pile * (1 - Math.min(1, edge) * 0.8) * Math.random());
      k.time = Math.max(0.15, (k.v.y + Math.sqrt(k.v.y ** 2 + 2 * GRAVITY * (k.p.y - k.rest))) / GRAVITY);
    }
    const mesh = new THREE.InstancedMesh(unit(), this.mat, pieces.length);
    const c = new THREE.Color();
    pieces.forEach((k, i) => mesh.setColorAt(i, c.set(k.color)));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.group.add(mesh);

    // 元の壁と窓は消し、屋上や配管だけを面ごとに落とす
    const pos = this.attr('position');
    const a = pos.array as Float32Array;
    a.fill(0, range.from * 3, (range.from + range.core) * 3);
    const from = range.from + range.core;
    const n = range.n - range.core;
    const was = a.slice(from * 3, (from + n) * 3);
    const to = was.slice();
    const delay = new Float32Array(n);
    for (let i = 0; i < n; i += 3) {
      const [cx, cy, cz] = [0, 1, 2].map((k) => (was[i * 3 + k] + was[i * 3 + 3 + k] + was[i * 3 + 6 + k]) / 3);
      const [tx, tz] = [cx + rnd(2), cz + rnd(2)];
      const wait = Math.random() * 0.2;
      for (let k = 0; k < 3; k++) {
        const j = (i + k) * 3;
        // 大きな面は、折れて小さくなりながら寝る
        to[j] = tx + (was[j] - cx) * 0.5;
        to[j + 1] = Math.max(0.05, pile * 0.5 * Math.random() + (was[j + 1] - cy) * 0.07);
        to[j + 2] = tz + (was[j + 2] - cz) * 0.5;
        delay[i + k] = wait;
      }
    }
    pos.needsUpdate = true;
    const f: Fall = { mesh, pieces, t: 0, most: Math.max(1.3, ...pieces.map((k) => k.delay + k.time)), range, was, to, delay };
    this.falls.push(f);
    this.place(f);
  }

  /** 板のいまの位置と向き */
  private at(f: Fall, k: Piece) {
    const host = k.on === undefined ? k : f.pieces[k.on];
    const t = Math.max(0, Math.min(host.time, f.t - host.delay));
    const s = t / host.time;
    P.copy(host.p).addScaledVector(host.v, t);
    P.y -= (GRAVITY * t * t) / 2;
    const size = 1 - (1 - SHRINK) * s;
    M.compose(P, Q.copy(host.q).slerp(host.end, s), V.setScalar(size));
    if (k.off) M.multiply(S.makeTranslation(k.off));
    return M.multiply(S.makeScale(k.size.x, k.size.y, k.size.z));
  }
  private place(f: Fall) {
    f.pieces.forEach((k, i) => f.mesh.setMatrixAt(i, this.at(f, k)));
    f.mesh.instanceMatrix.needsUpdate = true;
  }

  update(dt: number) {
    if (!this.falls.length || !this.walls) return;
    const pos = this.attr('position');
    const a = pos.array as Float32Array;
    this.falls = this.falls.filter((f) => {
      f.t += dt;
      this.place(f);
      const from = f.range.from + f.range.core;
      for (let i = 0; i < f.delay.length; i++) {
        const k = Math.max(0, Math.min(1, (f.t - f.delay[i]) / 1.1));
        for (const [c, e] of [[0, k], [1, k * k], [2, k]] as const) a[(from + i) * 3 + c] = f.was[i * 3 + c] + (f.to[i * 3 + c] - f.was[i * 3 + c]) * e;
      }
      if (f.t < f.most) return true;
      this.settle(f);
      return false;
    });
    pos.needsUpdate = true;
  }

  /** 落ちきった板を、消した壁と窓の頂点へ書き戻す。入りきらない分は、細かい物から捨てる */
  private settle(f: Fall) {
    const [pos, nor, color] = ['position', 'normal', 'color'].map((k) => this.attr(k));
    const g = f.mesh.geometry;
    const [gp, gn] = [g.getAttribute('position'), g.getAttribute('normal')];
    const list = f.pieces.filter((k) => k.on === undefined).sort((x, y) => y.size.x * y.size.y * y.size.z - x.size.x * x.size.y * x.size.z).slice(0, Math.floor(f.range.core / gp.count));
    const c = new THREE.Color();
    const nm = new THREE.Matrix3();
    let o = f.range.from;
    for (const k of list) {
      const m = this.at(f, k);
      nm.getNormalMatrix(m);
      c.set(k.color);
      for (let i = 0; i < gp.count; i++, o++) {
        P.fromBufferAttribute(gp, i).applyMatrix4(m);
        pos.setXYZ(o, P.x, P.y, P.z);
        P.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize();
        nor.setXYZ(o, P.x, P.y, P.z);
        color.setXYZ(o, c.r, c.g, c.b);
      }
    }
    pos.needsUpdate = nor.needsUpdate = color.needsUpdate = true;
    this.drop(f.mesh);
  }
}
