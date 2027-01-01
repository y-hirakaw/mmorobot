import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PART_IDS } from '../core/enemy';
import type { Mech } from './mechModel';
import { paint, toon } from './shapes';

const salt = toon();
const ray = new THREE.Raycaster();

/**
 * 長く居た機械に育った塩。上を向いた面を探し、同じ向きにそろった立方体の群れを半分埋めて付ける。
 * 部位の入れ物に付けるので、もげるときは一緒に落ちる
 */
export function encrust(mech: Mech, c: { size: number[]; tones: string[] }, count: number, rng: () => number) {
  const { root } = mech;
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const k = root.scale.x;
  const at = new THREE.Vector3();
  const back = new THREE.Quaternion();
  const meshes: THREE.Object3D[] = [];
  root.traverse((o) => { if (o instanceof THREE.Mesh && !o.userData.loose && o.visible) meshes.push(o); });
  let left = count;
  for (let i = 0; i < count * 5 && left > 0; i++) {
    // 真上か斜め上から当てて、見えやすい背や肩に集める
    at.set(box.min.x + rng() * size.x, box.max.y + 2, box.min.z + rng() * size.z);
    ray.set(at, new THREE.Vector3((rng() - 0.5) * 0.9, -1, (rng() - 0.5) * 0.9).normalize());
    const [hit] = ray.intersectObjects(meshes, false);
    if (!hit || hit.point.y < box.min.y + size.y * 0.25) continue;
    let home: THREE.Object3D | null = hit.object;
    while (home && !PART_IDS.some((id) => mech.parts[id] === home)) home = home.parent;
    if (!home) continue;
    const big = (c.size[0] + rng() ** 2 * (c.size[1] - c.size[0])) * Math.min(1.5, size.y / k / 5);
    const geos = Array.from({ length: 3 + Math.floor(rng() * 3) }, (_, n) => {
      const a = n ? big * (0.3 + rng() * 0.4) : big;
      const off = n ? big * 0.8 : 0;
      return paint(new THREE.BoxGeometry(a, a, a), c.tones[Math.floor(rng() * c.tones.length)], 0.3).translate((rng() - 0.5) * 2 * off, a * 0.2 - (n ? rng() * 0.2 : 0), (rng() - 0.5) * 2 * off);
    });
    const m = new THREE.Mesh(mergeGeometries(geos), salt);
    m.castShadow = true;
    home.worldToLocal(m.position.copy(hit.point));
    // 結晶の向きは、機体の傾きによらずそろえる
    m.quaternion.copy(home.getWorldQuaternion(back).invert());
    home.add(m);
    left--;
  }
}
