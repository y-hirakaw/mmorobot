import * as THREE from 'three';
import drops from '../data/drops.json';
import { enemyDef, type EnemyType, type PartId } from '../core/enemy';
import type { ItemId } from '../core/inventory';
import mechs from '../data/mechs.json';
import { buildMech, type MechSpec } from './mechModel';
import { armor, solid, toon } from './shapes';

const specs: Record<string, MechSpec> = mechs;
/** 担いでも自機が隠れきらない大きさ */
const MOST = 1.05;

/** 敵のどの部位だった部品か。体に付いていなかった物は null */
function sourceOf(item: ItemId): { type: EnemyType; part: PartId } | null {
  for (const [type, d] of Object.entries(drops.enemies)) for (const [part, i] of Object.entries(d.parts)) if (i === item) return { type: type as EnemyType, part: part as PartId };
  return null;
}

/** 左肩に担ぐ荷。もいだ部位なら、敵に付いていた形のまま使う */
export function buildCarried(item: ItemId): THREE.Group {
  const out = new THREE.Group();
  const from = sourceOf(item);
  let load: THREE.Object3D;
  if (from && from.part !== 'head') {
    const m = buildMech(specs[from.type]);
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
  const c = new THREE.Box3().setFromObject(load).getCenter(new THREE.Vector3());
  load.position.sub(c);
  out.add(load);
  // 砲身を立てて、左の背に負う。寝かせると後ろからの視界をふさぐ
  out.rotation.set(-1.22, 0, -0.3);
  out.position.set(1.9, 2.3, -0.5);
  return out;
}
