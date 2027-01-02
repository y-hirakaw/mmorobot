import * as THREE from 'three';
import { ACTOR, SHADE } from './layers';
import { thin } from './thin';

/**
 * 機体1体の部品（30個ほど）を、1回で描けるようにまとめる（memo/phone.md）。
 * 元の部品は動き、当たり、傷、破壊の計算にそのまま使い、描くときだけこちらに代わる。
 * 外れた部品、形や材質の変わった部品は、まとめから抜いて元のまま描く
 */
const SLOTS = 8;
/** 傷の表の横幅。傷1つに、位置と大きさ、熱さの2画素。最後が傷の数 */
const MAX = 14;
const WIDE = MAX * 2 + 1;
/** 影の形の粗さ（m）。影の絵は1画素が9cmなので、これで同じに見える */
const SHADOW_GRID = 0.26;

interface Scars { wound: { value: THREE.Vector4[] }; heat: { value: number[] }; count: { value: number } }
interface Part {
  o: THREE.Mesh;
  geo: THREE.BufferGeometry;
  base: THREE.MeshToonMaterial;
  slot: number;
  on: boolean;
  /** 前に表へ書いた傷の数と、まだ赤い傷があるか */
  scars: number;
  hot: boolean;
  ball: THREE.Sphere;
}

const BONE = [
  ['#include <skinbase_vertex>', 'mat4 bone = getBoneMatrix(part);'],
  ['#include <skinnormal_vertex>', 'objectNormal = mat3(bone) * objectNormal;'],
  ['#include <skinning_vertex>', 'transformed = (bone * vec4(transformed, 1.0)).xyz;'],
];
type Sh = Parameters<THREE.Material['onBeforeCompile']>[0];
function boned(sh: Sh) {
  for (const [a, b] of BONE) sh.vertexShader = sh.vertexShader.replace(a, b);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float part;');
}
/** 影を描くときの材質。どの機体でも同じ */
const dark = new THREE.MeshDepthMaterial();
dark.onBeforeCompile = boned;
dark.customProgramCacheKey = () => 'lump-dark';

/** 元の材質と同じ見た目で、部品ごとの色、光、傷を表から読む材質 */
function lumped(base: THREE.MeshToonMaterial, hue: THREE.Vector3[], lit: THREE.Vector3[], scars: THREE.DataTexture) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: base.gradientMap, side: base.side });
  const key = base.customProgramCacheKey();
  m.customProgramCacheKey = () => `${key}|lump`;
  m.onBeforeCompile = (sh, r) => {
    base.onBeforeCompile.call(base, sh, r);
    boned(sh);
    Object.assign(sh.uniforms, { hue: { value: hue }, lit: { value: lit }, scars: { value: scars } });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float slot; uniform vec3 hue[${SLOTS}], lit[${SLOTS}]; uniform highp sampler2D scars; flat varying vec3 vLit; flat varying int vPart; flat varying int wounds;`)
      .replace('#include <color_vertex>', `#include <color_vertex>
        vColor.rgb *= hue[int(slot)]; vLit = lit[int(slot)]; vPart = int(part);
        wounds = int(texelFetch(scars, ivec2(${WIDE - 1}, vPart), 0).x);`);
    sh.fragmentShader = sh.fragmentShader
      .replace(/uniform vec4 wound\[\d+\]; uniform float woundHeat\[\d+\]; uniform int wounds;/, 'uniform highp sampler2D scars; flat varying vec3 vLit; flat varying int vPart; flat varying int wounds;')
      .replace('float d = distance(vHurt, wound[i].xyz) / wound[i].w', 'vec4 w = texelFetch(scars, ivec2(i * 2, vPart), 0);\n float d = distance(vHurt, w.xyz) / w.w')
      .replace('hot = woundHeat[i];', 'hot = texelFetch(scars, ivec2(i * 2 + 1, vPart), 0).x;')
      .replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = vLit;');
  };
  return m;
}

/** 関節の表を、ほかの所で作り直させない */
class Bones extends THREE.Skeleton {
  override update() {}
}
class LumpMesh extends THREE.Mesh {
  readonly isSkinnedMesh = true;
  readonly bindMode = THREE.DetachedBindMode;
  readonly bindMatrix = new THREE.Matrix4();
  readonly bindMatrixInverse = new THREE.Matrix4();
  readonly ball = new THREE.Sphere();
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, readonly skeleton: THREE.Skeleton) {
    super(geo, mat);
    this.matrixAutoUpdate = this.matrixWorldAutoUpdate = false;
    this.customDepthMaterial = dark;
    this.receiveShadow = true;
  }
  override raycast() {}
  override intersectsFrustum(f: THREE.Frustum) {
    return f.intersectsSphere(this.ball);
  }
}

/** 元の部品を描くかどうか。当たりの計算（レイ）と見える、見えないの印には触らない */
const draw = (o: THREE.Mesh, on: boolean) => void ((o as { isMesh: boolean }).isMesh = on);
const fits = (o: THREE.Object3D): o is THREE.Mesh<THREE.BufferGeometry, THREE.MeshToonMaterial> => {
  if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || o.userData.loose || o.layers.mask !== 1 << ACTOR || !o.castShadow || !o.receiveShadow) return false;
  const m = o.material as THREE.MeshToonMaterial;
  if (!(m instanceof THREE.MeshToonMaterial) || !m.userData.scars || !['toon', 'skin'].includes(m.userData.kind) || m.map || m.transparent || m.userData.solo) return false;
  const p = (o.geometry as THREE.BufferGeometry).getAttribute('position');
  return p instanceof THREE.BufferAttribute && p.usage !== THREE.DynamicDrawUsage && p.count > 0;
};

export class Lump {
  private readonly parts: Part[] = [];
  private readonly bases: THREE.MeshToonMaterial[] = [];
  private readonly hue = Array.from({ length: SLOTS }, () => new THREE.Vector3());
  private readonly lit = Array.from({ length: SLOTS }, () => new THREE.Vector3());
  private bones!: Bones;
  private scars!: THREE.DataTexture;
  private body!: LumpMesh;
  private shade: LumpMesh | null = null;

  constructor(private readonly scene: THREE.Scene, readonly root: THREE.Object3D) {
    const all: THREE.Mesh<THREE.BufferGeometry, THREE.MeshToonMaterial>[] = [];
    root.traverse((o) => void (fits(o) && all.push(o)));
    const [first] = all;
    for (const o of all) {
      const base = o.material;
      if (base.userData.kind !== first.material.userData.kind || base.gradientMap !== first.material.gradientMap) continue;
      if (!this.bases.includes(base)) {
        if (this.bases.length === SLOTS) continue;
        this.bases.push(base);
      }
      o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere();
      this.parts.push({ o, geo: o.geometry, base, slot: this.bases.indexOf(base), on: true, scars: 0, hot: false, ball: o.geometry.boundingSphere! });
    }
    const n = this.parts.length;
    if (!n) return;
    this.bones = new Bones(this.parts.map(() => new THREE.Bone()));
    this.bones.computeBoneTexture();
    this.scars = new THREE.DataTexture(new Float32Array(n * WIDE * 4), WIDE, n, THREE.RGBAFormat, THREE.FloatType);
    this.scars.needsUpdate = true;
    this.body = new LumpMesh(this.merge(), lumped(first.material, this.hue, this.lit, this.scars), this.bones);
    this.body.layers.set(ACTOR);
    this.body.castShadow = true;
    scene.add(this.body);
    for (const p of this.parts) draw(p.o, false);
  }

  /** 部品の形を、そのままつなぐ。裏返した部品は、面の向きも返す */
  private merge() {
    const g = new THREE.BufferGeometry();
    const count = this.parts.reduce((v, p) => v + p.geo.getAttribute('position').count, 0);
    const from: number[] = [];
    let at = 0;
    for (const p of this.parts) from.push((at += p.geo.getAttribute('position').count) - p.geo.getAttribute('position').count);
    for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['plate', 1], ['gloss', 1]] as const) {
      if (!this.parts.some((p) => p.geo.hasAttribute(name))) continue;
      const a = new Float32Array(count * size);
      this.parts.forEach((p, i) => p.geo.hasAttribute(name) && a.set(p.geo.getAttribute(name).array as Float32Array, from[i] * size));
      g.setAttribute(name, new THREE.BufferAttribute(a, size));
    }
    const part = new Uint8Array(count);
    const slot = new Uint8Array(count);
    const index = new Uint32Array(this.parts.reduce((v, p) => v + (p.geo.index?.count ?? p.geo.getAttribute('position').count), 0));
    let end = 0;
    this.root.updateMatrixWorld(true);
    this.parts.forEach((p, i) => {
      const n = p.geo.getAttribute('position').count;
      part.fill(i, from[i], from[i] + n);
      slot.fill(p.slot, from[i], from[i] + n);
      const flip = p.o.matrixWorld.determinant() < 0;
      const k = p.geo.index;
      const m = k?.count ?? n;
      const order = flip ? [0, 2, 1] : [0, 1, 2];
      for (let j = 0; j < m; j += 3) for (const q of order) index[end++] = from[i] + (k ? k.getX(j + q) : j + q);
    });
    g.setAttribute('part', new THREE.BufferAttribute(part, 1));
    g.setAttribute('slot', new THREE.BufferAttribute(slot, 1));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    return g;
  }

  /** 影だけに使う、粗い形を作る。作るまでは、影も細かい形で落とす */
  coarsen() {
    if (this.shade || !this.parts.length) return false;
    const pos: number[] = [];
    const part: number[] = [];
    const index: number[] = [];
    const scale = this.root.getWorldScale(new THREE.Vector3()).x;
    this.parts.forEach((p, i) => {
      const t = thin(p.geo, SHADOW_GRID / scale);
      const from = part.length;
      for (const v of t.at) pos.push(v);
      for (let j = 0; j < t.at.length; j += 3) part.push(i);
      for (const k of t.index) index.push(from + k);
    });
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('part', new THREE.BufferAttribute(new Uint8Array(part), 1));
    g.setIndex(index);
    this.shade = new LumpMesh(g, this.body.material as THREE.Material, this.bones);
    this.shade.layers.set(SHADE);
    this.shade.castShadow = true;
    this.body.castShadow = false;
    this.scene.add(this.shade);
    return true;
  }

  /** 描く直前に、関節の位置、色、傷を写す */
  sync() {
    if (!this.parts.length) return;
    const { bones, body, root } = this;
    let shown = false;
    const box = body.ball.makeEmpty();
    const { data } = this.scars.image as unknown as { data: Float32Array };
    let scarred = false;
    this.parts.forEach((p, i) => {
      if (!p.on) return;
      const mat = p.o.material as THREE.MeshToonMaterial;
      let o: THREE.Object3D | null = p.o;
      let see = true;
      while (o && o !== root) {
        see &&= o.visible;
        o = o.parent;
      }
      const worn = mat !== p.base;
      if (!o || p.o.geometry !== p.geo || p.base.transparent || p.base.userData.solo || (worn && mat.userData.kind !== p.base.userData.kind)) {
        // 外れた、形が変わった。元の部品に任せる
        p.on = false;
        draw(p.o, true);
        bones.boneMatrices!.fill(0, i * 16, i * 16 + 16);
        return;
      }
      if (!see) return void bones.boneMatrices!.fill(0, i * 16, i * 16 + 16);
      shown = true;
      p.o.matrixWorld.toArray(bones.boneMatrices!, i * 16);
      box.union(ball.copy(p.ball).applyMatrix4(p.o.matrixWorld));
      if (!worn) return;
      const s = mat.userData.scars as Scars;
      const n = s.count.value;
      if (!p.hot && p.scars === n && !s.heat.value.some((h) => h > 0.9)) return;
      const row = i * WIDE * 4;
      for (let j = 0; j < n; j++) {
        s.wound.value[j].toArray(data, row + j * 8);
        data[row + j * 8 + 4] = s.heat.value[j];
      }
      data[row + (WIDE - 1) * 4] = p.scars = n;
      p.hot = s.heat.value.some((h) => h > 0.02);
      scarred = true;
    });
    body.visible = shown && root.visible;
    body.layers.mask = this.parts.find((p) => p.on)?.o.layers.mask ?? 0;
    if (this.shade) {
      this.shade.visible = body.visible;
      this.shade.ball.copy(body.ball);
    }
    if (!body.visible) return;
    bones.boneTexture!.needsUpdate = true;
    if (scarred) this.scars.needsUpdate = true;
    this.bases.forEach((m, i) => {
      this.hue[i].set(m.color.r, m.color.g, m.color.b);
      this.lit[i].set(m.emissive.r, m.emissive.g, m.emissive.b).multiplyScalar(m.emissiveIntensity);
    });
  }

  dispose() {
    if (!this.parts.length) return;
    for (const p of this.parts) if (p.on) draw(p.o, true);
    for (const m of [this.body, this.shade]) {
      if (!m) continue;
      this.scene.remove(m);
      m.geometry.dispose();
    }
    (this.body.material as THREE.Material).dispose();
    this.bones.dispose();
    this.scars.dispose();
  }
}
const ball = new THREE.Sphere();

/** いま見えている機体を、順にまとめていく。1コマに作るのは1つだけにして、引っかからせない */
export class Lumps {
  private readonly all = new Map<THREE.Object3D, Lump>();
  constructor(private readonly scene: THREE.Scene) {}

  /** roots は、先に作ってほしい順。機体の姿勢と世界の位置が決まったあと、描く直前に呼ぶ */
  sync(roots: THREE.Object3D[]) {
    const now = new Set(roots);
    for (const [root, l] of this.all) if (!now.has(root) || !root.parent) {
      l.dispose();
      this.all.delete(root);
    }
    let busy = false;
    for (const root of roots) {
      if (!root.parent || !root.visible) continue;
      const had = this.all.get(root);
      if (busy) continue;
      if (!had) this.all.set(root, new Lump(this.scene, root));
      busy = !had || had.coarsen();
    }
    for (const l of this.all.values()) l.sync();
  }
}
