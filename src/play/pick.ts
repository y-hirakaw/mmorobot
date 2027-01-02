import * as THREE from 'three';
import playerCfg from '../data/player.json';
import { alive, enemyDef, PART_IDS, partPos, partRadius, type PartId } from '../core/enemy';
import type { Game } from '../core/game';
import { distXZ } from '../core/math';
import { blocked } from '../core/world';

const v = new THREE.Vector3();
/** 遠くの小さな敵は、部位まで選び分けない。映っている半径（px） */
const FINE = 9;

/**
 * 画面の (x, y) にいる敵と部位。指は太いので、slack（px）だけ外れていても拾う。
 * 遠すぎる敵と、壁に隠れた敵は選ばない
 */
export function pickAt(g: Game, cam: THREE.Camera, x: number, y: number, slack: number): { enemy: number; part: PartId | null } | null {
  const p = g.player;
  const eye = { x: p.pos.x, y: p.pos.y + playerCfg.eyeHeight, z: p.pos.z };
  let best: { enemy: number; part: PartId | null } | null = null;
  let score = Infinity;
  for (const e of g.enemies) {
    if (e.mode === 'dead' || e.arrive > 0 || e.mem.gone || distXZ(p.pos, e.pos) > g.lock.range) continue;
    const own = e.id === g.lock.enemy;
    let seen: boolean | null = own || null;
    for (const id of PART_IDS) {
      if (!enemyDef(e).parts[id] || !alive(e, id)) continue;
      const at = partPos(e, id);
      const d = cam.position.distanceTo(v.set(at.x, at.y, at.z));
      v.project(cam);
      if (v.z >= 1) continue;
      const r = (partRadius(e, id) / d) * innerHeight * cam.projectionMatrix.elements[5] * 0.5;
      const off = Math.hypot(((v.x + 1) / 2) * innerWidth - x, ((1 - v.y) / 2) * innerHeight - y);
      if (off - r > slack) continue;
      // 重なっていれば手前の敵。部位どうしは、中心に近いほう
      const s = Math.max(0, off - r) + off * 0.3 + d * 0.25;
      if (s >= score || !(seen ??= !blocked(g.world, eye, partPos(e, 'core')))) continue;
      score = s;
      best = { enemy: e.id, part: own || r >= FINE ? id : null };
    }
  }
  return best;
}
