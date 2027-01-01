import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ENEMIES, rankOf, type EnemyType, type Power } from '../core/enemy';
import kins from '../data/kin.json';
import type { Mech } from './mechModel';
import { paint, toon } from './shapes';

const salt = toon();
const ray = new THREE.Raycaster();

interface Lump { count: number; size: number[]; tones: string[] }
/** 塩。同じ向きにそろった立方体の群れ */
function salts(c: Lump, big: number, rng: () => number) {
  return Array.from({ length: 3 + Math.floor(rng() * 3) }, (_, n) => {
    const a = n ? big * (0.3 + rng() * 0.4) : big;
    const off = n ? big * 0.8 : 0;
    return paint(new THREE.BoxGeometry(a, a, a), c.tones[Math.floor(rng() * c.tones.length)], 0.3).translate((rng() - 0.5) * 2 * off, a * 0.2 - (n ? rng() * 0.2 : 0), (rng() - 0.5) * 2 * off);
  });
}
/** 残骸。途中で折れた梁と、めくれた板を、向きをそろえずに積む */
function scraps(c: Lump, big: number, rng: () => number) {
  const tone = () => c.tones[Math.floor(rng() * c.tones.length)];
  const plate = new THREE.PlaneGeometry(big * 1.6, big * 1.1, 4, 1).rotateX(-Math.PI / 2);
  const p = plate.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0, p.getX(i)) ** 2 / big * 0.9);
  const under = plate.clone().translate(0, -0.05, 0);
  under.setIndex([...under.getIndex()!.array].reverse());
  const [l, w, t, c1, c2] = [big * (1.9 + rng()), big * 0.42, big * 0.1, tone(), tone()];
  // 断面がHの梁
  const beam = [new THREE.BoxGeometry(l, t, w).translate(0, w / 2, 0), new THREE.BoxGeometry(l * 0.86, t, w).translate(l * 0.07, -w / 2, 0), new THREE.BoxGeometry(l * 0.93, w, t)];
  const [a, b] = [rng, rng].map((r) => new THREE.Euler((r() - 0.5) * 0.6, r() * 6.3, (r() - 0.5) * 0.6));
  const lay = (g: THREE.BufferGeometry, e: THREE.Euler, y: number) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(e)).translate(0, y, 0);
  return [...beam.map((g) => paint(lay(g, a, big * 0.35), c1, 0.3)), ...[plate, under].map((g) => paint(lay(g, b, big * 0.15), c2, 0.3))];
}

/**
 * 土地で体に付いた物。上を向いた面を探し、半分埋めて付ける。
 */
function encrust(mech: Mech, c: Lump, lump: typeof salts, rng: () => number) {
  const { count } = c;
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
    // 当たった板や関節そのものに付ける。歩くときも、剥がれたりもげたりするときも、一緒に動く
    const home = hit.object;
    const big = (c.size[0] + rng() ** 2 * (c.size[1] - c.size[0])) * Math.min(1.5, size.y / k / 5);
    const geos = lump(c, big, rng);
    const m = new THREE.Mesh(mergeGeometries(geos), salt);
    m.castShadow = true;
    home.worldToLocal(m.position.copy(hit.point));
    // 付いた物の向きは、機体の傾きによらずそろえる
    m.quaternion.copy(home.getWorldQuaternion(back).invert());
    home.add(m);
    left--;
  }
}

/** 頭の上では隠れるか、大きすぎる型の、印を付ける所。part の、前後の at（-1 が後ろの端）に、大きさ size、後ろへの倒れ back で立てる */
const MOUNT: Partial<Record<EnemyType, { part?: 'core'; at?: number; size?: number; back?: number }>> = {
  // 砲身の陰に隠れるので、印の代わりに車体の色だけで見せる
  mortar: { size: 0 },
  sniper: { size: 0.8, back: 0.5 },
  graft: { size: 0.62, back: 0.35 },
  warden: { size: 0.85, back: 0.3 },
  crawler: { size: 1.5 },
};
/** 階級の印。いちばん高い所に、後ろへ流れる板を立てる。精鋭は1枚、リーダーは3枚 */
function crest(mech: Mech, count: number, mark: string, dark: string, { part = undefined, at, size: grow = 1, back = 0 }: NonNullable<(typeof MOUNT)[EnemyType]> = {}) {
  if (!grow) return;
  const { root } = mech;
  root.updateMatrixWorld(true);
  const k = root.scale.x;
  const all = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()).divideScalar(k);
  // 担いだ武器の先に付かないよう、頭があれば頭の上を探す
  const find = (from: THREE.Object3D) => {
    const list: THREE.Object3D[] = [];
    from.traverse((o) => { if (o instanceof THREE.Mesh && !o.userData.loose && o.visible) list.push(o); });
    return list;
  };
  const skull = find(mech.parts[part ?? 'head']);
  const meshes = skull.length ? skull : find(root);
  const box = new THREE.Box3();
  for (const o of meshes) box.expandByObject(o);
  const size = box.getSize(new THREE.Vector3()).divideScalar(k);
  // 真ん中の前から後ろまでで、いちばん高い面を探す
  let top: THREE.Intersection | null = null;
  const z0 = (box.min.z + box.max.z) / 2;
  const spots = at === undefined ? [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => i / 9) : [at / 2, at / 2 + 0.05];
  for (const i of spots) for (const x of [0, 0.25, -0.25]) {
    ray.set(new THREE.Vector3((box.min.x + box.max.x) / 2 + x * k, box.max.y + 2, z0 + i * size.z * k), new THREE.Vector3(0, -1, 0));
    const [hit] = ray.intersectObjects(meshes, false);
    if (hit && (!top || hit.point.y > top.point.y + 0.05)) top = hit;
  }
  if (!top) return;
  const h = Math.min(2.6, Math.max(0.9, all.y * 0.3)) * (count > 1 ? 1.15 : 0.8) * grow;
  const blade = (x: number, s: number, lean: number) => {
    const shape = (w: number, c: string, t: number) => {
      const g = new THREE.ExtrudeGeometry(new THREE.Shape([[0.18, -0.2], [-0.22, -0.2], [-0.62, 0.55], [-0.98, 1.12], [-0.3, 0.72], [0.06, 0.25]].map(([a, b]) => new THREE.Vector2(a * h * s * w, b * h * s * w))), { depth: t, bevelEnabled: false });
      // 輪郭は横から見た形。X を前後に直す
      return paint(g.toNonIndexed().translate(0, 0, -t / 2).rotateY(-Math.PI / 2), c, 0.3);
    };
    return [shape(1, mark, 0.1 * h), shape(0.66, dark, 0.15 * h)].map((g) => g.rotateX(-back).rotateZ(lean).translate(x * h, 0, 0));
  };
  const geos = count > 1 ? [...blade(0, 1, 0), ...blade(0.3, 0.74, -0.34), ...blade(-0.3, 0.74, 0.34)] : blade(0, 1, 0);
  const m = new THREE.Mesh(mergeGeometries(geos.map((g) => { const c = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(c.attributes)) if (!['position', 'normal', 'color'].includes(n)) c.deleteAttribute(n); return c; })), salt);
  m.castShadow = true;
  const home = top.object;
  home.worldToLocal(m.position.copy(top.point));
  m.quaternion.copy(home.getWorldQuaternion(new THREE.Quaternion()).invert());
  home.add(m);
}

/** 土地の姿と階級に合わせて、体に足す */
export function dress(mech: Mech, e: { type: EnemyType; power?: Power }, rng: () => number) {
  const { kin } = e.power ?? {};
  const r = rankOf(e);
  if (kin && !ENEMIES[e.type].look.same) {
    const look = kins[kin];
    if ('scrap' in look) encrust(mech, look.scrap, scraps, rng);
    else encrust(mech, look.crystal, salts, rng);
  }
  if (r) crest(mech, r.crest, r.colors.sub, '#1d1a20', MOUNT[e.type]);
}
