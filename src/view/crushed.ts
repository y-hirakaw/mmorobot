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
/** 残る厚み。上から潰したときと、前から潰したとき */
const FLAT = 0.17;
const DENT = 0.42;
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
  t: number;
  done: boolean;
  size: number;
  floor: number;
  /** 前から潰したときに、飛んで倒れる向き */
  push: THREE.Vector3 | null;
  axis: THREE.Vector3;
}

/** 槌や盾で潰れた機体。上から打つと地面に平たく、前から打つとひしゃげて後ろへ倒れる */
export class Crushed {
  private list: Wreck[] = [];
  constructor(private readonly scene: THREE.Scene, private readonly fx: Effects) {}

  /** flat は上から打ったとき。dir は打った向き */
  smash(root: THREE.Object3D, base: Vec3, dir: Vec3, flat: boolean, size: number) {
    // 切る面を下に外して、機体の形をまるごと1つにまとめる
    const at = new THREE.Vector3(base.x, base.y - 500, base.z);
    const [g, rest] = split(root, at, new THREE.Vector3(0, 1, 0));
    rest.dispose();
    g.translate(0, -500, 0);
    g.computeBoundingBox();
    const box = g.boundingBox!;
    const tall = Math.max(1, box.max.y);
    const from = (g.getAttribute('position').array as Float32Array).slice();
    const to = new Float32Array(from.length);
    const go = new THREE.Vector3(dir.x, 0, dir.z).normalize();
    for (let i = 0; i < from.length; i += 3) {
      const [x, y, z] = [from[i], from[i + 1], from[i + 2]];
      const [a, b, c] = [hash(x, y, z), hash(y, z, x), hash(z, x, y)];
      if (flat) {
        // 高い所にあった物ほど外へはみ出し、装甲が折れ重なる
        const out = 1 + 0.55 * Math.min(1, Math.max(0, y) / tall) + a * 0.3;
        to[i] = x * out + b * 0.7 * size;
        to[i + 1] = Math.max(0.02, y * FLAT + (0.35 + c) * 0.55 * size * Math.min(1, y));
        to[i + 2] = z * out + c * 0.7 * size;
      } else {
        // 打たれた面から奥へ押し込まれ、真ん中ほど深くへこむ
        const deep = x * go.x + z * go.z;
        const mid = Math.exp(-(((y / tall - 0.62) / 0.34) ** 2));
        const move = deep * (DENT - 1) + mid * 1.1 * size + a * 0.5 * size;
        to[i] = x + go.x * move + b * 0.35 * size;
        to[i + 1] = Math.max(0.02, y * 0.9 + c * 0.4 * size * Math.min(1, y));
        to[i + 2] = z + go.z * move + c * 0.35 * size;
      }
    }
    const mesh = new THREE.Mesh(g, toon({ side: THREE.DoubleSide, color: '#b9b0a6' }));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    const holder = asActor(new THREE.Group().add(mesh));
    holder.position.set(base.x, base.y, base.z);
    this.scene.add(holder);
    this.list.push({ root: holder, mesh, from, to, t: 0, done: false, size, floor: base.y, push: flat ? null : go.clone(), axis: new THREE.Vector3(go.z, 0, -go.x) });
    if (this.list.length > 8) this.drop(this.list.shift()!);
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
