import * as THREE from 'three';
import type { Vec3 } from '../core/math';
import { dispose } from './debris';
import type { Effects } from './effects';
import { asActor } from './layers';
import { toon } from './shapes';
import { split } from './split';

const LIFE = 14;
/** 潰れきるまでの秒数。打たれた瞬間に終わるくらい速くする */
const SMASH = 0.09;
/** 槌の頭の幅（m）と、上から潰したときに残る高さの割合。前から潰したときに残る厚み */
const HEAD = 3;
const DEEP = 0.5;
const DENT = 0.42;
/** 上から潰れた機体が、立ったままこらえる秒数。そのあと後ろへ崩れる */
const STAND = 0.8;
/** 焼けた面が冷めるまでの秒数と、焼けた色 */
const COOL = 1.3;
const HOT = [2.2, 0.75, 0.18];
/** 前から潰した機体が飛ぶ速さ（m/秒）と、倒れきるまでの秒数 */
const FLY = 20;
const TOPPLE = 0.55;

/** 同じ場所の頂点が、いつも同じだけずれるようにする */
const hash = (x: number, y: number, z: number) => {
  const v = Math.sin(Math.round(x * 5) * 12.98 + Math.round(y * 5) * 78.23 + Math.round(z * 5) * 37.72) * 43758.5;
  return v - Math.floor(v) - 0.5;
};

interface Wreck {
  root: THREE.Group;
  mesh: THREE.Mesh;
  from: Float32Array;
  to: Float32Array;
  /** 頂点ごとの焼け具合と、元の色 */
  heat: Float32Array;
  paint: Float32Array;
  /** 打たれた所と、槌の幅の半分 */
  spot: THREE.Vector3;
  half: number;
  t: number;
  done: boolean;
  size: number;
  floor: number;
  /** 前から潰したときに、飛んで倒れる向き */
  push: THREE.Vector3 | null;
  axis: THREE.Vector3;
}

/** 大きな面を細かく分ける。分けないと、槌の幅だけをへこませられない */
function finer(g: THREE.BufferGeometry, max: number): THREE.BufferGeometry {
  const names = ['position', 'normal', 'color'] as const;
  const src = names.map((n) => g.getAttribute(n).array);
  const out: number[][] = [[], [], []];
  type V = number[];
  const at = (i: number): V => src.flatMap((a) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]]);
  const mid = (a: V, b: V) => a.map((v, i) => (v + b[i]) / 2);
  const far = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const put = (a: V, b: V, c: V, depth: number) => {
    const [p, q, r] = [far(a, b), far(b, c), far(c, a)];
    const top = Math.max(p, q, r);
    if (top <= max || depth > 7) {
      for (const v of [a, b, c]) for (let k = 0; k < 3; k++) out[k].push(v[k * 3], v[k * 3 + 1], v[k * 3 + 2]);
    } else if (top === p) (put(a, mid(a, b), c, depth + 1), put(mid(a, b), b, c, depth + 1));
    else if (top === q) (put(a, b, mid(b, c), depth + 1), put(a, mid(b, c), c, depth + 1));
    else (put(a, b, mid(c, a), depth + 1), put(mid(c, a), b, c, depth + 1));
  };
  for (let i = 0; i < src[0].length / 3; i += 3) put(at(i), at(i + 1), at(i + 2), 0);
  g.dispose();
  const n = new THREE.BufferGeometry();
  names.forEach((name, k) => n.setAttribute(name, new THREE.BufferAttribute(new Float32Array(out[k]), 3)));
  return n;
}

/** 槌や盾で潰れた機体。上から打つと槌の幅だけ半ばまでめり込み、前から打つとひしゃげて後ろへ倒れる */
export class Crushed {
  private list: Wreck[] = [];
  private readonly at = new THREE.Vector3();
  constructor(private readonly scene: THREE.Scene, private readonly fx: Effects) {}

  /** flat は上から打ったとき。dir は打った向き */
  smash(root: THREE.Object3D, base: Vec3, dir: Vec3, flat: boolean, size: number) {
    // 切る面を下に外して、機体の形をまるごと1つにまとめる
    const at = new THREE.Vector3(base.x, base.y - 500, base.z);
    const [whole, rest] = split(root, at, new THREE.Vector3(0, 1, 0));
    rest.dispose();
    whole.translate(0, -500, 0);
    whole.computeBoundingBox();
    const box = whole.boundingBox!;
    const tall = Math.max(1, box.max.y);
    const go = new THREE.Vector3(dir.x, 0, dir.z).normalize();
    // 槌の頭の幅。大きな敵では、体の半分ほどまで広げる
    const half = Math.max(HEAD, (box.max.x - box.min.x) * 0.22, (box.max.z - box.min.z) * 0.22) / 2;
    const g = flat ? finer(whole, half * 0.55) : whole;
    const from = (g.getAttribute('position').array as Float32Array).slice();
    const to = new Float32Array(from.length);
    const heat = new Float32Array(from.length / 3);
    // 打った所は、中心から少しだけ左右にずらす。両肩のどちらかが高く残る
    const off = (Math.random() < 0.5 ? -1 : 1) * half * 0.35;
    const low = tall * DEEP;
    for (let i = 0; i < from.length; i += 3) {
      const [x, y, z] = [from[i], from[i + 1], from[i + 2]];
      const [a, b, c] = [hash(x, y, z), hash(y, z, x), hash(z, x, y)];
      if (flat) {
        // 横（槌の幅の向き）と、奥行き（振り下ろした向き）
        const side = x * go.z - z * go.x - off;
        const deep = x * go.x + z * go.z;
        const edge = (v: number, w: number) => 1 - THREE.MathUtils.smoothstep(Math.abs(v), w * 0.92, w * 1.18);
        const under = edge(side, half) * edge(deep + half * 0.4, half * 2.1);
        // 槌の下は、機体の半ばまで押し込まれて詰まる
        const floor = low + (y - low) * 0.1 + c * 0.35 * size;
        const sunk = y > low ? (y - floor) * under : 0;
        // 槌の脇は、引きずられて内へ傾く。腰から下は、重みで沈んで開く
        const near = Math.max(0, 1 - Math.abs(side) / (half * 3.2)) * (1 - under) * Math.max(0, (y - low) / tall);
        const squat = y < low ? 0.86 : 1;
        const spread = 1 + 0.2 * Math.max(0, 1 - Math.abs(y - low) / (tall * 0.3)) * (0.4 + under);
        const lean = -Math.sign(side) * near * 1.1 * size;
        const move = side * (spread - 1) + lean + a * 0.3 * under * size;
        to[i] = x + go.z * move + b * 0.12 * size * under;
        to[i + 1] = Math.max(0.02, (y - sunk) * squat - (y >= low ? low * 0.14 : 0) - near * 1.5 * size);
        to[i + 2] = z - go.x * move + b * 0.12 * size * under;
        // 潰れた面と、ちぎれた縁が焼ける
        if (y > low * 0.9) heat[i / 3] = Math.max(under > 0.1 && under < 0.9 ? 0.8 : 0, under * 0.22);
      } else {
        // 打たれた面から奥へ押し込まれ、真ん中ほど深くへこむ
        const deep = x * go.x + z * go.z;
        const mid = Math.exp(-(((y / tall - 0.62) / 0.34) ** 2));
        const move = deep * (DENT - 1) + mid * 1.1 * size + a * 0.5 * size;
        to[i] = x + go.x * move + b * 0.35 * size;
        to[i + 1] = Math.max(0.02, y * 0.9 + c * 0.4 * size * Math.min(1, y));
        to[i + 2] = z + go.z * move + c * 0.35 * size;
        heat[i / 3] = mid * 0.16 * (0.5 + a);
      }
    }
    const mesh = new THREE.Mesh(g, toon({ side: THREE.DoubleSide }));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    const holder = asActor(new THREE.Group().add(mesh));
    holder.position.set(base.x, base.y, base.z);
    this.scene.add(holder);
    const push = flat ? null : go.clone();
    const spot = flat ? new THREE.Vector3(go.z * off, low * 0.9, -go.x * off) : new THREE.Vector3(-go.x * size, tall * 0.6, -go.z * size);
    this.list.push({ root: holder, mesh, from, to, heat, paint: (g.getAttribute('color').array as Float32Array).slice(), spot, half, t: 0, done: false, size, floor: base.y, push, axis: new THREE.Vector3(go.z, 0, -go.x) });
    if (this.list.length > 8) this.drop(this.list.shift()!);
    const w = this.list[this.list.length - 1];
    this.shower(w.root.position.clone().add(w.spot), half, 110, 1);
  }

  /** 潰れた所から噴き出す火花。横へ低く、扇のように広がる */
  shower(at: Vec3, half: number, n: number, k: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (9 + Math.random() * 30) * k;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      this.fx.sparks.emit({
        x: at.x + s * half, y: at.y + Math.random() * 0.8, z: at.z + c * half,
        vx: s * v, vy: (2 + Math.random() * 17) * k, vz: c * v, size: 0.26 + Math.random() * 0.34, grow: 0.15, life: 0.3 + Math.random() * 0.65, color: i % 4 === 0 ? '#ffffff' : i % 4 === 1 ? '#ff8a2c' : '#ffd070', gravity: 38, drag: 0.8,
      });
    }
  }

  clear() {
    this.list.forEach((w) => this.drop(w));
    this.list = [];
  }

  private drop(w: Wreck) {
    this.scene.remove(w.root);
    dispose(w.root);
    (w.mesh.material as THREE.Material).dispose();
  }

  update(dt: number) {
    this.list = this.list.filter((w) => {
      w.t += dt;
      if (!w.done) {
        const k = 1 - (1 - Math.min(1, w.t / SMASH)) ** 3;
        const pos = w.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
        const p = pos.array as Float32Array;
        for (let i = 0; i < p.length; i++) p[i] = w.from[i] + (w.to[i] - w.from[i]) * k;
        pos.needsUpdate = true;
        if (k >= 1) {
          w.done = true;
          w.mesh.geometry.computeVertexNormals();
        }
      }
      if (w.t < COOL + dt) {
        // 焼けた面が、明るい橙から黒ずんだ色へ冷めていく
        const k = Math.max(0, 1 - w.t / COOL) ** 1.6;
        const col = w.mesh.geometry.getAttribute('color') as THREE.BufferAttribute;
        const c = col.array as Float32Array;
        for (let i = 0; i < w.heat.length; i++) {
          const h = w.heat[i];
          if (h > 0) for (let j = 0; j < 3; j++) c[i * 3 + j] = w.paint[i * 3 + j] * (1 - Math.min(0.6, h * 0.9 + (h > 0.1 ? 0.25 : 0))) + HOT[j] * h * k;
        }
        col.needsUpdate = true;
      }
      // しばらくは、ちぎれた配線から火花が出続ける
      if (w.t < 1.5 && Math.random() < dt * 22 * (1.5 - w.t)) this.shower(w.mesh.localToWorld(this.at.copy(w.spot)), w.half, 7, 0.55);
      if (!w.push && w.t > STAND) {
        // こらえきれず、膝から後ろへ崩れる
        const f = Math.min(1, (w.t - STAND) / 0.75);
        w.root.setRotationFromAxisAngle(w.axis, (Math.PI / 2) * 0.92 * f * f);
        w.root.position.y = w.floor + 0.5 * w.size * f * f;
      }
      if (w.push && w.t < 2) {
        const f = Math.min(1, w.t / TOPPLE);
        w.root.position.addScaledVector(w.push, FLY * (1 - f) ** 1.5 * dt);
        w.root.setRotationFromAxisAngle(w.axis, (Math.PI / 2) * 0.94 * f * f);
        w.root.position.y = w.floor + Math.sin(f * Math.PI) * 1.4 * w.size;
        if (f < 1 && Math.random() < dt * 40) this.fx.puffs({ ...w.root.position }, 1, 2, 1.2, '#a59c87', 0.8);
      }
      if (w.t > 0.4 && w.t < 7 && Math.random() < dt * 9) this.fx.puffs({ x: w.root.position.x, y: w.root.position.y + 0.8 * w.size, z: w.root.position.z }, 1, 1, 0.9, '#2e2b29', 1.3);
      if (w.t > LIFE - 2) w.root.position.y -= dt * 0.8;
      if (w.t < LIFE) return true;
      this.drop(w);
      return false;
    });
  }
}
