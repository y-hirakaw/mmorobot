import * as THREE from 'three';

/** 傷の穴に入る装甲は、割った後の形からも抜いておく */
interface Scars { wound: { value: THREE.Vector4[] }; count: { value: number } }

const STRIDE = 9; // 位置、法線、色
type Vert = number[];

/** 三角形を平面で切り、表側と裏側へ分けて足す */
function cutTriangle(t: Vert[], d: number[], up: number[], low: number[]) {
  const put = (list: number[], poly: Vert[]) => {
    for (let i = 1; i < poly.length - 1; i++) for (const v of [poly[0], poly[i], poly[i + 1]]) for (let k = 0; k < STRIDE; k++) list.push(v[k]);
  };
  if (d.every((k) => k >= 0)) return put(up, t);
  if (d.every((k) => k <= 0)) return put(low, t);
  const a: Vert[] = [];
  const b: Vert[] = [];
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    if (d[i] >= 0) a.push(t[i]);
    if (d[i] <= 0) b.push(t[i]);
    if (d[i] * d[j] < 0) {
      const k = d[i] / (d[i] - d[j]);
      const v = t[i].map((x, n) => x + (t[j][n] - x) * k);
      a.push(v);
      b.push(v);
    }
  }
  put(up, a);
  put(low, b);
}

/**
 * 組み上がった機体を、at を通り normal を向く面で2つに切る。
 * 返す形は at を原点にした世界の向きのまま。先が normal の側
 */
export function split(root: THREE.Object3D, at: THREE.Vector3, normal: THREE.Vector3): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const up: number[] = [];
  const low: number[] = [];
  const p = new THREE.Vector3();
  const local = new THREE.Vector3();
  const n = new THREE.Vector3();
  const nm = new THREE.Matrix3();
  root.updateWorldMatrix(true, true);
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.loose) return;
    const g = o.geometry as THREE.BufferGeometry;
    const mat = o.material as THREE.MeshToonMaterial;
    const pos = g.getAttribute('position');
    const nor = g.getAttribute('normal');
    const col = mat.vertexColors ? g.getAttribute('color') : null;
    const plate = g.getAttribute('plate');
    const scars = mat.userData.scars as Scars | undefined;
    nm.getNormalMatrix(o.matrixWorld);
    const count = g.index ? g.index.count : pos.count;
    for (let i = 0; i < count; i += 3) {
      const tri: Vert[] = [];
      const side: number[] = [];
      local.set(0, 0, 0);
      let armored = false;
      for (let k = 0; k < 3; k++) {
        const v = g.index ? g.index.getX(i + k) : i + k;
        p.fromBufferAttribute(pos, v);
        local.addScaledVector(p, 1 / 3);
        armored ||= !!plate && plate.getX(v) > 0.5;
        p.applyMatrix4(o.matrixWorld).sub(at);
        n.fromBufferAttribute(nor, v).applyMatrix3(nm).normalize();
        const { r, g: gr, b } = mat.color;
        tri.push([p.x, p.y, p.z, n.x, n.y, n.z, r * (col ? col.getX(v) : 1), gr * (col ? col.getY(v) : 1), b * (col ? col.getZ(v) : 1)]);
        side.push(p.dot(normal));
      }
      let hurt = false;
      for (let k = 0; scars && k < scars.count.value; k++) {
        const w = scars.wound.value[k];
        hurt ||= Math.hypot(w.x - local.x, w.y - local.y, w.z - local.z) < w.w;
      }
      if (hurt && armored) continue;
      if (hurt) for (const v of tri) for (let k = 6; k < 9; k++) v[k] *= 0.5;
      cutTriangle(tri, side, up, low);
    }
  });
  return [toGeometry(up), toGeometry(low)];
}

function toGeometry(list: number[]) {
  const n = list.length / STRIDE;
  const g = new THREE.BufferGeometry();
  (['position', 'normal', 'color'] as const).forEach((name, at) => {
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) a[i * 3 + k] = list[i * STRIDE + at * 3 + k];
    g.setAttribute(name, new THREE.BufferAttribute(a, 3));
  });
  return g;
}
