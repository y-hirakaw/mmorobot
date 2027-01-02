import * as THREE from 'three';
import type { PartId } from '../core/enemy';
import type { Vec3 } from '../core/math';

/**
 * 圧し縮められて、ひしゃげる敵（ミカボシの圧縮）。形を作り直さず、頂点を描く時にずらすので、CPUの仕事は増えない。
 * 四方から内へ折れ、面ごとに角が立ち、折り目から紫が漏れる。pack は、さらに1つの塊まで詰める
 */
interface Uni {
  /** 体の真ん中と、塊になる所 */
  mid: { value: THREE.Vector3 };
  hub: { value: THREE.Vector3 };
  /** 締まり、残ったへこみ、塊になった割合、模様の種 */
  amt: { value: THREE.Vector4 };
  /** 体の大きさ、足元の高さ、塊の半径 */
  dim: { value: THREE.Vector3 };
}
/** 一部だけが潰れる所。体のどの材質にも同じ物を使う。at の w は半径、k は潰れ具合 */
interface Bite { at: { value: THREE.Vector4 }; k: { value: number } }
const IDS: PartId[] = ['core', 'head', 'armR', 'armL', 'legs'];
type Sh = Parameters<THREE.Material['onBeforeCompile']>[0];

const VERTEX = `#include <common>
  uniform vec3 cMid, cHub, cDim; uniform vec4 cAmt, cBite; uniform float cBiteK; varying float vCrease, vBite;
  vec3 cHash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973) + cAmt.w); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  vec3 crumple(vec3 w, vec3 own) {
    vec3 h = cHash(floor(own * 0.8 + 0.37) + 13.0) - 0.5;
    vec3 g = cHash(floor(own * 2.1) + 57.0) - 0.5;
    vec3 q = w - cMid;
    float up = w.y - cDim.y;
    float s = cAmt.x;
    // 手足も得物も体の真ん中へ折り込む。遠い先ほど深く。最後は足も地面を離れ、輪郭が半分になる
    float last = smoothstep(0.62, 1.0, s);
    float far = smoothstep(0.0, cDim.x * 1.3, length(q.xz));
    q.xz *= 1.0 - far * (s * 0.3 + last * 0.34);
    q.y *= 1.0 - (q.y > 0.0 ? s * 0.28 + last * 0.34 : last * 0.52);
    // 膝と腰から、くの字に折れる
    float bow = sin(clamp(up / (cDim.x * 3.4), 0.0, 1.0) * 6.2832) * s * cDim.x * 0.34;
    q.xz += vec2(sin(cAmt.w * 40.0), cos(cAmt.w * 40.0)) * bow;
    q += (h + g * 0.35) * max(s * 1.15, cAmt.y * 0.8) * cDim.x * 0.5 * smoothstep(0.0, 1.5, up);
    w = cMid + q;
    // 狙われた所だけが、真ん中へ陥没して折れ曲がる
    vec3 b = w - cBite.xyz;
    vBite = cBiteK * (1.0 - smoothstep(0.35, 1.0, length(b) / cBite.w));
    w = cBite.xyz + b * (1.0 - 0.66 * vBite) + (h + g * 0.5) * vBite * cBite.w * 0.5;
    if (cAmt.z > 0.0) {
      vec3 r = w - cHub;
      vec3 d = normalize(r + 0.001);
      w = cHub + mix(r, d * cDim.z * (0.82 + 0.36 * cHash(floor(d * 2.3) + 3.0).x), cAmt.z);
    }
    return w;
  }`;
const PLACE = `vCrease = cHash(floor(position * 1.3) + 71.0).x;
  vec4 mvPosition = modelMatrix * vec4(transformed, 1.0);
  vBite = 0.0;
  if (cAmt.x + cAmt.y + cAmt.z + cBiteK > 0.002) mvPosition.xyz = crumple(mvPosition.xyz, position);
  mvPosition = viewMatrix * mvPosition;
  gl_Position = projectionMatrix * mvPosition;`;

/** 材質に、ひしゃげる計算を足す。傷が付いて材質が替わっても残るよう、傷を足す前の手入れにも入れる（wounds.ts） */
function soften(m: THREE.Material, u: Uni, bite: Bite) {
  const change = (sh: Sh) => {
    Object.assign(sh.uniforms, { cMid: u.mid, cHub: u.hub, cAmt: u.amt, cDim: u.dim, cBite: bite.at, cBiteK: bite.k });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', VERTEX).replace('#include <project_vertex>', PLACE);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec4 cAmt; varying float vCrease, vBite;')
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        float crush = max(max(max(cAmt.x, cAmt.y), cAmt.z), vBite);
        // 折れた面に、上からの光で角を立てる
        if (crush > 0.02) normal = normalize(mix(normal, normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), min(1.0, crush * 2.5)));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // 折り目から漏れる紫。線の太さは、どの距離でも1ドットほど
        float seam = 1.0 - smoothstep(0.4, 1.0, abs(vCrease - 0.5) / max(0.0001, fwidth(vCrease)));
        totalEmissiveRadiance += vec3(0.5, 0.22, 0.9) * seam * clamp(max(max(cAmt.x * 0.75, vBite), cAmt.z) * 1.3 - 0.5, 0.0, 1.0);
        diffuseColor.rgb *= 1.0 - 0.45 * max(cAmt.z, vBite * 0.6);`);
  };
  const was = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => `${key}|crumple`;
  // くり抜きの計算（peephole.ts）が足された後に、形をずらす所だけを差し替える
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    change(sh);
  };
  const { before } = m.userData as { before?: THREE.Material['onBeforeCompile'] };
  if (before) m.userData.before = (sh: Sh, r: THREE.WebGLRenderer) => {
    before.call(m, sh, r);
    change(sh);
  };
  // 部品をまとめて描く仕組み（lump.ts）から外し、元の部品のまま描かせる
  m.userData.solo = true;
  m.needsUpdate = true;
}

/**
 * ひしゃげる計算を、先に組み立てておく。初めて圧縮した瞬間に引っかからせないため、見えない小さな三角を1つずつ置く。
 * list は、敵と同じ手入れをした材質
 */
export function warm(scene: THREE.Scene, list: THREE.Material[], layer: number) {
  const g = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['plate', 1], ['gloss', 1]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(new Array(size * 3).fill(0), size));
  for (const m of list) {
    const u: Uni = { mid: { value: new THREE.Vector3() }, hub: { value: new THREE.Vector3() }, amt: { value: new THREE.Vector4() }, dim: { value: new THREE.Vector3(1, 0, 1) } };
    soften(m, u, { at: { value: new THREE.Vector4(0, 0, 0, 1) }, k: { value: 0 } });
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    o.receiveShadow = true;
    o.layers.set(layer);
    scene.add(o);
  }
}

/** 敵1体の、ひしゃげ具合 */
export class Pressure {
  private readonly own: Record<PartId, Uni>;
  private goal = 0;
  private now = 0;
  private speed = 0;
  private dent = 0;
  private time = 0;
  private readonly bite: Bite = { at: { value: new THREE.Vector4(0, 0, 0, 1) }, k: { value: 0 } };
  private biting = 0;
  /** 塊へ詰まっていく途中の部位 */
  private readonly packs = new Map<PartId, { t: number; life: number; done: () => void }>();

  private awake = false;
  constructor(private readonly materials: Record<PartId, THREE.Material>, private readonly glow: THREE.Material | undefined, seed: number, private readonly root: THREE.Object3D) {
    this.own = Object.fromEntries(IDS.map((id, i) => [id, { mid: { value: new THREE.Vector3() }, hub: { value: new THREE.Vector3() }, amt: { value: new THREE.Vector4(0, 0, 0, (seed * 0.137 + i * 0.31) % 1) }, dim: { value: new THREE.Vector3(1, 0, 1) } }])) as unknown as Record<PartId, Uni>;
  }
  /** 初めて締められた時に、ひしゃげる計算を足す。それまでは、ほかの敵と同じく部品をまとめて軽く描く */
  private wake() {
    if (this.awake) return;
    this.awake = true;
    const part = new Map<THREE.Material, PartId>(IDS.map((id) => [this.materials[id], id]));
    for (const [m, id] of part) soften(m, this.own[id], this.bite);
    if (this.glow) soften(this.glow, this.own.core, this.bite);
    // もう傷の付いた装甲は、自分だけの材質に替わっている
    const done = new Set<THREE.Material>([...part.keys(), ...(this.glow ? [this.glow] : [])]);
    this.root.traverse((o) => {
      const m = o instanceof THREE.Mesh ? (o.material as THREE.Material) : null;
      if (!m?.userData.scars || done.has(m)) return;
      done.add(m);
      soften(m, this.own[part.get(m.userData.base as THREE.Material) ?? 'legs'], this.bite);
    });
  }

  /** 軋んで、ここ（0〜1）まで締まる。残るへこみも増える */
  press(to: number) {
    this.wake();
    this.goal = Math.max(this.goal, to);
    this.dent = Math.max(this.dent, to * 0.4);
    this.speed += 5;
    // 山場は、画面を止める前に潰れきった形にする
    if (to >= 1) this.now = 1.04;
  }
  /** 引き寄せられない敵。狙った部位だけが、その場で潰れる */
  grip(at: Vec3, radius: number, to: number) {
    this.wake();
    this.bite.at.value.set(at.x, at.y, at.z, radius);
    this.biting = to;
    if (to >= 1) this.bite.k.value = 1;
  }
  /** 力が抜ける。へこみは残る */
  free() {
    this.goal = 0;
    this.biting = 0;
  }
  /** 塊へ詰める。part が core なら体ごと。済んだら done を呼ぶ */
  pack(part: PartId, hub: Vec3, ball: number, life: number, done: () => void) {
    this.wake();
    for (const id of part === 'core' ? IDS : [part]) {
      if (part === 'core' && this.packs.has(id)) continue;
      const u = this.own[id];
      u.hub.value.set(hub.x, hub.y, hub.z);
      u.dim.value.z = ball;
      this.packs.set(id, { t: 0, life, done: id === part ? done : () => {} });
    }
  }
  /** 体ごと塊になる途中か */
  get folding() {
    return this.packs.has('core');
  }
  update(dt: number, base: Vec3, size: number, high: number) {
    this.time += dt;
    this.speed += ((this.goal - this.now) * 1100 - this.speed * 30) * dt;
    this.now = Math.max(0, this.now + this.speed * Math.min(dt, 1 / 30));
    this.bite.k.value += (this.biting - this.bite.k.value) * Math.min(1, dt * 24);
    for (const [id, k] of this.packs) {
      k.t += dt;
      const t = Math.min(1, k.t / k.life);
      // 3回に分けて、詰まっては止まる
      const step = Math.min(3, Math.floor(t * 3.001));
      const f = t * 3 - step;
      this.own[id].amt.value.z = t >= 1 ? 1 : ([0, 0.42, 0.75, 1][step] + ([0.42, 0.33, 0.25][step] ?? 0) * (1 - (1 - Math.min(1, f * 2.2)) ** 3));
      if (t >= 1) {
        this.packs.delete(id);
        k.done();
      }
    }
    const shake = this.goal > 0 ? Math.sin(this.time * 95) * 0.022 : 0;
    for (const id of IDS) {
      const u = this.own[id];
      u.mid.value.set(base.x, base.y + high, base.z);
      u.amt.value.x = Math.max(0, this.now + shake * this.goal);
      u.amt.value.y = this.dent;
      u.dim.value.x = size;
      u.dim.value.y = base.y;
    }
  }
}
