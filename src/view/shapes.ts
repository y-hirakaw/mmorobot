import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** 3段の階調。箱だけの機体でも面の向きがはっきり出る */
const ramp = new THREE.DataTexture(new Uint8Array([105, 175, 255]), 3, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;

export const toon = (extra: THREE.MeshToonMaterialParameters = {}) =>
  new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, ...extra });

export function paint(g: THREE.BufferGeometry, color: string, shade = 0.28): THREE.BufferGeometry {
  const flat = g.index ? g.toNonIndexed() : g;
  flat.deleteAttribute('uv');
  flat.computeVertexNormals();
  const c = new THREE.Color(color);
  const p = flat.getAttribute('position');
  flat.computeBoundingBox();
  const { min, max } = flat.boundingBox!;
  const a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    // 下にいくほど暗くして、部品どうしの重なりを見せる
    const k = 1 - shade * (1 - (p.getY(i) - min.y) / Math.max(1e-6, max.y - min.y));
    a.set([c.r * k, c.g * k, c.b * k], i * 3);
  }
  flat.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return flat;
}

/** 上面を絞れる箱。shear は上面を前後へずらす量 */
export function box(
  color: string, w: number, h: number, d: number,
  x = 0, y = 0, z = 0,
  taperX = 1, taperZ = taperX, shear = 0,
): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * taperX, p.getY(i), p.getZ(i) * taperZ + shear);
  }
  g.translate(x, y, z);
  return paint(g, color);
}

/** 面取りした装甲板。縁は塗装が擦れたように明るくする。引数は box と同じ */
export function armor(
  color: string, w: number, h: number, d: number,
  x = 0, y = 0, z = 0,
  taperX = 1, taperZ = taperX, shear = 0,
): THREE.BufferGeometry {
  const c = Math.min(w, h, d) * 0.2;
  // t は高さの割合、i は内側へ絞る量
  const ring = (t: number, i: number) => {
    const X = (w / 2) * (1 + (taperX - 1) * t) - i;
    const Z = (d / 2) * (1 + (taperZ - 1) * t) - i;
    const Y = (t - 0.5) * h;
    const s = shear * t;
    return [[-X + c, Z], [X - c, Z], [X, Z - c], [X, -Z + c], [X - c, -Z], [-X + c, -Z], [-X, -Z + c], [-X, Z - c]].map(([a, b]) => [a, Y, b + s]);
  };
  const rings = [ring(0, c * 0.5), ring(Math.min(0.3, c / h), 0), ring(1 - Math.min(0.4, c / h), 0), ring(1, c * 0.8)];
  const face = new THREE.Color(color);
  const worn = face.clone().lerp(new THREE.Color('#fff6df'), 0.4);
  const pos: number[] = [];
  const col: number[] = [];
  const tri = (a: number[], b: number[], e: number[], k: THREE.Color, dim: number) => {
    pos.push(...a, ...b, ...e);
    for (let i = 0; i < 3; i++) col.push(k.r * dim, k.g * dim, k.b * dim);
  };
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const corner = i % 2 === 1;
      const k = r === 2 || (r === 1 && corner) ? worn : face;
      const dim = r === 0 ? 0.62 : r === 1 ? 0.94 : 1;
      tri(rings[r][i], rings[r][j], rings[r + 1][j], k, dim);
      tri(rings[r][i], rings[r + 1][j], rings[r + 1][i], k, dim);
    }
  }
  for (let i = 1; i < 7; i++) {
    tri(rings[3][0], rings[3][i], rings[3][i + 1], face, 1);
    tri(rings[0][0], rings[0][i + 1], rings[0][i], face, 0.55);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.translate(x, y, z);
  return g;
}

/** 前後（Z）に伸びる筒 */
export function tube(color: string, r: number, len: number, x = 0, y = 0, z = 0, r2 = r, sides = 8) {
  const g = new THREE.CylinderGeometry(r2, r, len, sides);
  g.rotateX(Math.PI / 2);
  g.translate(x, y, z);
  return paint(g, color);
}

/** 左右（X）に伸びる軸 */
export function axle(color: string, r: number, len: number, x = 0, y = 0, z = 0) {
  const g = new THREE.CylinderGeometry(r, r, len, 8);
  g.rotateZ(Math.PI / 2);
  g.translate(x, y, z);
  return paint(g, color);
}

export function solid(geos: THREE.BufferGeometry[], material: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(mergeGeometries(geos), material);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
