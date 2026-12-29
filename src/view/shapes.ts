import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** 3段の階調。箱だけの機体でも面の向きがはっきり出る */
const ramp = new THREE.DataTexture(new Uint8Array([105, 175, 255]), 3, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;

export const toon = (extra: THREE.MeshToonMaterialParameters = {}) =>
  new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, ...extra });

function paint(g: THREE.BufferGeometry, color: string): THREE.BufferGeometry {
  const flat = g.index ? g.toNonIndexed() : g;
  flat.deleteAttribute('uv');
  flat.computeVertexNormals();
  const c = new THREE.Color(color);
  const n = flat.getAttribute('position').count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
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
