import * as THREE from 'three';
import { ENEMIES, enemyDef, type EnemyType, type PartId } from '../core/enemy';
import type { ItemId } from '../core/inventory';
import { buildMech } from './mechModel';
import { armor, solid, toon } from './shapes';

/** 担いでも自機が隠れきらない大きさ */
const MOST = 1.05;
/** 担げる長さ（m）。これより長い脚は縮めて見せる */
const LONG = 8;

/** 敵のどの部位だった部品か。体に付いていなかった物は null */
function sourceOf(item: ItemId): { type: EnemyType; part: PartId } | null {
  for (const [type, d] of Object.entries(ENEMIES)) for (const [part, i] of Object.entries(d.drops.parts)) if (i === item) return { type: type as EnemyType, part: part as PartId };
  return null;
}

/** 左肩に担ぐ荷。もいだ部位なら、敵に付いていた形のまま使う */
export function buildCarried(item: ItemId): THREE.Group {
  const out = new THREE.Group();
  const from = sourceOf(item);
  let load: THREE.Object3D;
  if (from && from.part !== 'head') {
    const m = buildMech(enemyDef(from).look);
    load = from.part === 'legs' ? m.legL.thigh : m.parts[from.part];
    load.removeFromParent();
    load.scale.setScalar(Math.min(MOST, enemyDef(from).scale));
  } else {
    load = solid([armor('#6f6a5c', 2.2, 1.5, 1.7, 0, 0, 0, 0.8), armor('#c9a23a', 2.3, 0.25, 0.4, 0, 0, 0, 0.8)], toon());
  }
  // 重心を肩に載せる
  load.position.set(0, 0, 0);
  load.rotation.set(0, 0, 0);
  load.updateMatrixWorld(true);
  const long = Math.max(...new THREE.Box3().setFromObject(load).getSize(new THREE.Vector3()).toArray());
  if (long > LONG) load.scale.multiplyScalar(LONG / long);
  load.updateMatrixWorld(true);
  const c = new THREE.Box3().setFromObject(load).getCenter(new THREE.Vector3());
  load.position.sub(c);
  out.add(load);
  // 砲身を立てて、左の背に負う。寝かせると後ろからの視界をふさぐ
  out.rotation.set(-1.22, 0, -0.3);
  out.position.set(1.9, 2.3, -0.5);
  return out;
}
