import * as THREE from 'three';
import type { Vec3 } from '../core/math';
import { ACTOR } from './layers';

/** 1つの部品に残せる傷の数。超えたら近い傷を広げる */
const MAX = 14;
interface Scars {
  wound: { value: THREE.Vector4[] };
  heat: { value: number[] };
  count: { value: number };
}
const blank = (): Scars => ({ wound: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, heat: { value: new Array(MAX).fill(0) }, count: { value: 0 } });

/**
 * 傷を受けられる材質にする。装甲（plate 属性が 1）は穴が開いて奥が見え、
 * 骨組みは焦げて削れる。kind は材質の種類ごとの名前で、シェーダーの使い回しに要る
 */
export function hurtable(m: THREE.MeshToonMaterial, kind: string, scars = blank()): THREE.MeshToonMaterial {
  const before = m.onBeforeCompile;
  m.side = THREE.DoubleSide;
  m.userData.kind = kind;
  m.userData.scars = scars;
  m.userData.before = before;
  m.customProgramCacheKey = () => `hurt-${kind}`;
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    Object.assign(sh.uniforms, { wound: scars.wound, woundHeat: scars.heat, wounds: scars.count });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float plate; varying float vPlate; varying vec3 vHurt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlate = plate; vHurt = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vPlate; varying vec3 vHurt;
        uniform vec4 wound[${MAX}]; uniform float woundHeat[${MAX}]; uniform int wounds;
        float chip(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 hurtGlow = vec3(0.0);
        if (wounds > 0) {
          // 大小の欠片の形を混ぜ、縁をぎざぎざにする
          float jag = chip(vHurt * 6.5 + 3.1) * 0.62 + chip(vHurt * 15.0) * 0.38 - 0.5;
          float near = 9.0;
          float hot = 0.0;
          for (int i = 0; i < ${MAX}; i++) {
            if (i >= wounds) break;
            float d = distance(vHurt, wound[i].xyz) / wound[i].w + jag * 0.75;
            if (d < near) { near = d; hot = woundHeat[i]; }
          }
          if (near < 1.0) {
            if (vPlate > 0.5) discard;
            // 骨組みは削れて、焼けた地金が出る
            diffuseColor.rgb *= near < 0.3 ? 0.3 : 0.62;
            float ember = step(0.93 - hot * 0.35, chip(vHurt * 15.0 + 7.0));
            hurtGlow = vec3(1.0, 0.36, 0.08) * hot * hot * (ember * 0.9 + 0.25 * step(near, 0.45));
          } else if (near < 1.13) {
            // 裂けた縁
            diffuseColor.rgb = mix(vec3(0.42, 0.41, 0.39), diffuseColor.rgb, 0.3);
            hurtGlow = vec3(1.0, 0.5, 0.14) * hot * hot;
          } else if (near < 2.0) {
            diffuseColor.rgb *= mix(0.5, 1.0, smoothstep(1.13, 2.0, near + jag * 0.4));
          }
        }
        if (!gl_FrontFacing) diffuseColor.rgb *= 0.3;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += hurtGlow;');
  };
  return m;
}

/** 威力から傷の大きさ（m）を決める */
export const woundSize = (damage: number) => Math.min(1.5, 0.25 * (damage / 12) ** 0.42);

/** 装甲として扱う部品に印を付ける */
export function markPlate(g: THREE.BufferGeometry) {
  g.setAttribute('plate', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(1), 1));
}

const ray = new THREE.Raycaster();
ray.layers.set(ACTOR);
const from = new THREE.Vector3();
const way = new THREE.Vector3();
const spot = new THREE.Vector3();
const size = new THREE.Vector3();

/** 1体ぶんの傷。傷ついた部品だけ専用の材質に分け、無傷の機体には負担をかけない */
export class Wounds {
  private readonly own = new Map<THREE.Mesh, { base: THREE.MeshToonMaterial; mat: THREE.MeshToonMaterial }>();
  /** 煙や火花を出す場所 */
  readonly vents: { mesh: THREE.Mesh; p: THREE.Vector3 }[] = [];

  constructor(private readonly root: THREE.Object3D) {}

  private list(o: THREE.Object3D): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    o.traverse((c) => {
      if (c instanceof THREE.Mesh && (c.material as THREE.Material).userData.scars) out.push(c);
    });
    return out;
  }

  /** pos を通って dir へ進む線が当たった表面に傷を付ける。付いた場所を返す */
  strike(pos: Vec3, dir: Vec3, radius: number, inside: THREE.Object3D = this.root): THREE.Vector3 | null {
    way.set(dir.x, dir.y, dir.z).normalize();
    from.set(pos.x, pos.y, pos.z).addScaledVector(way, -7);
    ray.set(from, way);
    ray.far = 20;
    const meshes = this.list(inside);
    const [hit] = ray.intersectObjects(meshes, false);
    if (!hit) return null;
    const at = hit.point.clone();
    // 奥の骨組みにも同じ傷を通し、穴の中が焦げて見えるようにする
    for (const m of meshes) {
      if (m !== hit.object) {
        m.geometry.boundingSphere ?? m.geometry.computeBoundingSphere();
        const s = m.geometry.boundingSphere!;
        m.worldToLocal(spot.copy(at));
        if (spot.distanceTo(s.center) > s.radius) continue;
      }
      this.scar(m, at, radius);
    }
    if (radius > 0.25) {
      const m = hit.object as THREE.Mesh;
      this.vents.push({ mesh: m, p: m.worldToLocal(at.clone()) });
      if (this.vents.length > 8) this.vents.shift();
    }
    return at;
  }

  /** 向きを決めない傷。爆発や落下で体のあちこちが傷む */
  batter(n: number, radius: number, inside: THREE.Object3D = this.root): THREE.Vector3[] {
    const out: THREE.Vector3[] = [];
    const meshes = this.list(inside);
    if (!meshes.length) return out;
    for (let i = 0; i < n; i++) {
      const m = meshes[Math.floor(Math.random() * meshes.length)];
      const p = m.geometry.getAttribute('position');
      spot.fromBufferAttribute(p, Math.floor(Math.random() * p.count));
      const w = m.localToWorld(spot.clone());
      const a = Math.random() * Math.PI * 2;
      const at = this.strike(w, { x: Math.sin(a), y: -0.4, z: Math.cos(a) }, radius * (0.7 + Math.random() * 0.7), inside);
      if (at) out.push(at);
    }
    return out;
  }

  private scar(m: THREE.Mesh, world: THREE.Vector3, radius: number) {
    let e = this.own.get(m);
    if (!e) {
      const base = m.material as THREE.MeshToonMaterial;
      const mat = base.clone();
      mat.onBeforeCompile = base.userData.before;
      hurtable(mat, base.userData.kind);
      // 手入れを足した材質（くり抜き、ひしゃげ）は、傷が付いても同じ計算を使う。名前をそろえないと、自機の材質の計算が使い回される
      const key = base.customProgramCacheKey();
      mat.customProgramCacheKey = () => key;
      mat.userData.base = base;
      m.material = mat;
      e = { base, mat };
      this.own.set(m, e);
    }
    const s = e.mat.userData.scars as Scars;
    const p = m.worldToLocal(world.clone());
    const r = radius / m.getWorldScale(size).x;
    const n = s.count.value;
    let best = -1;
    let gap = Infinity;
    for (let i = 0; i < n; i++) {
      const w = s.wound.value[i];
      const d = Math.hypot(w.x - p.x, w.y - p.y, w.z - p.z);
      if (d < gap) [gap, best] = [d, i];
    }
    // 近い傷は重ねずに広げる。同じ所を撃ち続けると大穴になる
    if (best >= 0 && (gap < s.wound.value[best].w * 0.8 || n >= MAX)) {
      const w = s.wound.value[best];
      w.w = Math.min(1.4, Math.cbrt(w.w ** 3 + r ** 3));
      s.heat.value[best] = 1;
      return;
    }
    s.wound.value[n].set(p.x, p.y, p.z, r);
    s.heat.value[n] = 1;
    s.count.value = n + 1;
  }

  /** 元の材質の色や光を写し、赤熱を冷ます */
  update(dt: number) {
    for (const { base, mat } of this.own.values()) {
      mat.color.copy(base.color);
      mat.emissive.copy(base.emissive);
      mat.emissiveIntensity = base.emissiveIntensity;
      const h = (mat.userData.scars as Scars).heat.value;
      for (let i = 0; i < h.length; i++) h[i] *= Math.exp(-dt * 1.5);
    }
  }

  /** 煙を出す場所を1つ選び、いまの位置を返す */
  vent(): THREE.Vector3 | null {
    const v = this.vents[Math.floor(Math.random() * this.vents.length)];
    if (!v) return null;
    let o: THREE.Object3D | null = v.mesh;
    while (o && o !== this.root) o = o.parent;
    return o ? v.mesh.localToWorld(v.p.clone()) : null;
  }
}
