import * as THREE from 'three';

/**
 * 地形を区画に分け、画面にも影にも入らない所を描かない（memo/phone.md）。
 * 元の形は、建物を崩す計算（ruins.ts）や動く床の計算がそのまま使う。描くときだけこちらに代わる
 */
/** 1区画の面の目安。細かく分けるほど無駄な面は減るが、描く回数が増える */
const FACES = 4500;
/** これより小さい形は分けない */
const SMALL = 1800;
/** 崩れた建物の板が転がって届く距離（m） */
const ROLL = 45;
/** 頂点の計算で上下に動く板があるので（still.ts）、上下には余裕を持たせる（m） */
const RISE = 40;
/** 影とドローンの映像に入る範囲（m）。カメラの外でも、この中の物は残す */
const NEAR = 80;

const draw = (o: THREE.Mesh, on: boolean) => void ((o as { isMesh: boolean }).isMesh = on);

const EVEN = new THREE.Matrix4();
class Lot extends THREE.Mesh {
  readonly box = new THREE.Box3();
  override intersectsFrustum(f: THREE.Frustum) {
    // 元の形が動かされたら、囲みは当てにならない
    return !this.matrixWorld.equals(EVEN) || f.intersectsBox(this.box);
  }
}

/** 面の重心で、面の数が半分ずつになるよう長い方の辺を切っていく */
function cells(mid: Float32Array, list: Uint32Array, out: Uint32Array[]) {
  if (list.length <= FACES) return void out.push(list);
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (const f of list) for (let k = 0; k < 3; k++) {
    low[k] = Math.min(low[k], mid[f * 3 + k]);
    high[k] = Math.max(high[k], mid[f * 3 + k]);
  }
  const size = low.map((v, k) => high[k] - v);
  const axis = size.indexOf(Math.max(...size));
  list.sort((a, b) => mid[a * 3 + axis] - mid[b * 3 + axis]);
  const half = list.length >> 1;
  cells(mid, list.slice(0, half), out);
  cells(mid, list.slice(half), out);
}

/** 頂点はそのまま分け合い、区画ごとに面の並びだけを持つ。頂点を動かせば、どの区画にも効く */
function split(mesh: THREE.Mesh): Lot[] {
  const geo = mesh.geometry;
  const p = geo.getAttribute('position');
  const from = geo.index;
  const faces = (from?.count ?? p.count) / 3;
  const at = (i: number) => (from ? from.getX(i) : i);
  const mid = new Float32Array(faces * 3);
  for (let f = 0; f < faces; f++) for (let k = 0; k < 3; k++) {
    const i = at(f * 3 + k);
    mid[f * 3] += p.getX(i) / 3;
    mid[f * 3 + 1] += p.getY(i) / 3;
    mid[f * 3 + 2] += p.getZ(i) / 3;
  }
  const out: Uint32Array[] = [];
  cells(mid, Uint32Array.from({ length: faces }, (_, i) => i), out);
  const v = new THREE.Vector3();
  return out.map((list) => {
    // 元の並びに戻しておく。重なった面の前後が変わらない
    list.sort();
    const g = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(geo.attributes)) g.setAttribute(name, a);
    const index = new Uint32Array(list.length * 3);
    const lot = new Lot(g, mesh.material);
    list.forEach((f, i) => {
      for (let k = 0; k < 3; k++) lot.box.expandByPoint(v.fromBufferAttribute(p, (index[i * 3 + k] = at(f * 3 + k))));
    });
    lot.box.min.y -= RISE;
    lot.box.max.y += RISE;
    g.setIndex(new THREE.BufferAttribute(index, 1));
    lot.castShadow = mesh.castShadow;
    lot.receiveShadow = mesh.receiveShadow;
    lot.renderOrder = mesh.renderOrder;
    lot.layers.mask = mesh.layers.mask;
    lot.matrixAutoUpdate = false;
    return lot;
  });
}

/** 同じ形をたくさん並べた物。見える分だけを詰め直して描く */
class Sift {
  private readonly twin: THREE.InstancedMesh;
  private readonly ball: THREE.Sphere;
  constructor(private readonly of: THREE.InstancedMesh) {
    this.twin = new THREE.InstancedMesh(of.geometry, of.material, of.instanceMatrix.count);
    this.twin.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (of.instanceColor) this.twin.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(of.instanceColor.array.length), 3).setUsage(THREE.DynamicDrawUsage);
    for (const k of ['castShadow', 'receiveShadow', 'renderOrder'] as const) Object.assign(this.twin, { [k]: of[k] });
    this.twin.layers.mask = of.layers.mask;
    this.twin.frustumCulled = false;
    of.geometry.boundingSphere ?? of.geometry.computeBoundingSphere();
    this.ball = of.geometry.boundingSphere!;
    of.add(this.twin);
    draw(of, false);
  }
  update(f: THREE.Frustum, eye: THREE.Vector3) {
    const { of, twin, ball } = this;
    const a = of.instanceMatrix.array;
    const b = twin.instanceMatrix.array as Float32Array;
    const [c, d] = [of.instanceColor?.array, twin.instanceColor?.array as Float32Array | undefined];
    let n = 0;
    for (let i = 0; i < of.count; i++) {
      const o = i * 16;
      const size = Math.max(Math.hypot(a[o], a[o + 1], a[o + 2]), Math.hypot(a[o + 4], a[o + 5], a[o + 6]), Math.hypot(a[o + 8], a[o + 9], a[o + 10]));
      if (!size) continue;
      const { x, y, z } = ball.center;
      B.center.set(a[o] * x + a[o + 4] * y + a[o + 8] * z + a[o + 12], a[o + 1] * x + a[o + 5] * y + a[o + 9] * z + a[o + 13], a[o + 2] * x + a[o + 6] * y + a[o + 10] * z + a[o + 14]);
      B.radius = ball.radius * size;
      if (B.center.distanceToSquared(eye) > (NEAR + B.radius) ** 2 && !f.intersectsSphere(B)) continue;
      for (let k = 0; k < 16; k++) b[n * 16 + k] = a[o + k];
      if (c && d) for (let k = 0; k < 3; k++) d[n * 3 + k] = c[i * 3 + k];
      n++;
    }
    twin.count = n;
    twin.visible = n > 0;
    for (const [attr, size] of [[twin.instanceMatrix, 16], [twin.instanceColor, 3]] as const) {
      if (!attr) continue;
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, n * size);
      attr.needsUpdate = true;
    }
  }
}
const B = new THREE.Sphere();
const M = new THREE.Matrix4();
const F = new THREE.Frustum();

/** 1つの土地の地形。土地を移るたびに作り直す */
export class Lots {
  private readonly lots: Lot[] = [];
  private readonly sifts: Sift[] = [];

  constructor(place: THREE.Object3D) {
    place.updateMatrixWorld(true);
    const all: THREE.Mesh[] = [];
    place.traverse((o) => void (o instanceof THREE.Mesh && !Array.isArray(o.material) && all.push(o)));
    for (const o of all) {
      const g: THREE.BufferGeometry = o.geometry;
      const faces = (g.index?.count ?? g.getAttribute('position').count) / 3;
      if (!o.matrixWorld.equals(EVEN)) continue;
      if (o instanceof THREE.InstancedMesh) {
        if (faces * o.instanceMatrix.count > SMALL) this.sifts.push(new Sift(o));
        continue;
      }
      // 透ける物は、描く順で重なりの色が変わるので、そのまま
      if (faces < SMALL || (o.material as THREE.Material).transparent) continue;
      const list = split(o);
      draw(o, false);
      // 元の形の子にして、隠す、動かすが効くようにする
      o.add(...list);
      this.lots.push(...list);
    }
  }

  /** 建物が崩れる。板が転がって届く所まで、描く範囲を広げる */
  spread(b: { x: number; z: number; hx: number; hz: number }) {
    for (const l of this.lots) if (l.box.min.x <= b.x + b.hx && l.box.max.x >= b.x - b.hx && l.box.min.z <= b.z + b.hz && l.box.max.z >= b.z - b.hz) l.box.expandByVector(new THREE.Vector3(ROLL, 0, ROLL));
  }

  /** 描く直前に呼ぶ */
  update(camera: THREE.PerspectiveCamera) {
    if (!this.sifts.length) return;
    F.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const s of this.sifts) s.update(F, camera.position);
  }
}
