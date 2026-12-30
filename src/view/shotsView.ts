import * as THREE from 'three';
import type { ShotKind } from '../core/events';
import type { Shot } from '../core/shots';
import { ACTOR } from './layers';
import type { Effects } from './effects';

const LOOK: Record<ShotKind, { size: [number, number]; color: string }> = {
  rifle: { size: [0.16, 5.5], color: '#ffe7a8' },
  cannon: { size: [0.5, 5], color: '#8ff7df' },
  shell: { size: [0.95, 4.5], color: '#ff4a4a' },
  missile: { size: [0.45, 1.8], color: '#ff9a5a' },
  blade: { size: [0, 0], color: '#ffffff' }, shard: { size: [1.1, 1.3], color: '#7d6f5a' },
};

export class ShotsView {
  private readonly live = new Map<number, THREE.Mesh>();
  private readonly pool: Record<ShotKind, THREE.Mesh[]> = { rifle: [], cannon: [], shell: [], missile: [], shard: [], blade: [] };
  private readonly geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5);
  private readonly mats = Object.fromEntries(
    Object.entries(LOOK).map(([k, v]) => [k, new THREE.MeshBasicMaterial({ color: v.color, fog: false })]),
  ) as Record<ShotKind, THREE.MeshBasicMaterial>;

  constructor(private readonly scene: THREE.Scene, private readonly fx: Effects) {}

  update(shots: Shot[], muzzles: { armR: THREE.Vector3; armL: THREE.Vector3 }) {
    const seen = new Set<number>();
    for (const s of shots) {
      seen.add(s.id);
      let m = this.live.get(s.id);
      if (!m) {
        m = this.pool[s.kind].pop() ?? new THREE.Mesh(this.geo, this.mats[s.kind]);
        m.name = s.kind;
        m.layers.set(ACTOR);
        const [w, l] = LOOK[s.kind].size;
        m.scale.set(w * s.size, w * s.size, l * s.size);
        // 自機の弾は、画面に見えている銃口から実際の弾道へ寄せていく
        const from = s.arm === 'armR' || s.arm === 'armL' ? muzzles[s.arm] : null;
        m.userData.off = from ? from.clone().sub(s.pos as THREE.Vector3) : new THREE.Vector3();
        m.userData.born = s.life;
        this.scene.add(m);
        this.live.set(s.id, m);
      }
      const k = Math.max(0, 1 - (m.userData.born - s.life) / 0.14);
      m.position.set(s.pos.x, s.pos.y, s.pos.z).addScaledVector(m.userData.off, k);
      m.lookAt(m.position.x + s.vel.x, m.position.y + s.vel.y, m.position.z + s.vel.z);
      if (s.kind === 'shard') this.fx.sparks.emit({ ...s.pos, size: 0.9, grow: 0.3, life: 0.16, color: '#c78bff' });
      if (s.kind === 'missile') {
        this.fx.smoke.emit({ ...s.pos, size: 0.7, grow: 2.2, life: 0.7, color: '#cfc3a5', alpha: 0.6 });
        this.fx.sparks.emit({ ...s.pos, size: 1.2, grow: 0.3, life: 0.07, color: '#ffb060' });
      } else if (s.kind === 'shell') {
        this.fx.sparks.emit({ ...s.pos, size: 2.6 * s.size, grow: 0.3, life: 0.12, color: '#ff3b3b' });
      }
    }
    for (const [id, m] of this.live) {
      if (seen.has(id)) continue;
      this.scene.remove(m);
      this.pool[m.name as ShotKind].push(m);
      this.live.delete(id);
    }
  }
}
