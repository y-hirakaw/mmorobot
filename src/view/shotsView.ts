import * as THREE from 'three';
import type { Attr } from '../core/damage';
import type { ShotKind } from '../core/events';
import type { Shot } from '../core/shots';
import { ACTOR } from './layers';
import type { Effects } from './effects';

const LOOK: Record<ShotKind, { size: [number, number]; color: string }> = {
  rifle: { size: [0.16, 5.5], color: '#ffe7a8' },
  cannon: { size: [0.5, 5], color: '#8ff7df' },
  shell: { size: [0.95, 4.5], color: '#ff4a4a' },
  missile: { size: [0.45, 1.8], color: '#ff9a5a' },
  orb: { size: [0.62, 1.5], color: '#ffffff' },
  blade: { size: [0, 0], color: '#ffffff' }, shard: { size: [1.1, 1.3], color: '#7d6f5a' },
};

/** 杖の弾の色。乗り手のタイプの属性で変わる */
const ORB: Partial<Record<Attr, string>> = { gravity: '#c78bff', thunder: '#ffe14d', fire: '#ff7a3c', ice: '#8fe4ff', bullet: '#8ff08a' };

export class ShotsView {
  private readonly live = new Map<number, THREE.Mesh>();
  private readonly pool: Record<ShotKind, THREE.Mesh[]> = { rifle: [], cannon: [], shell: [], missile: [], shard: [], blade: [], orb: [] };
  private readonly geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5);
  private readonly mats = Object.fromEntries(
    Object.entries(LOOK).map(([k, v]) => [k, new THREE.MeshBasicMaterial({ color: v.color, fog: false })]),
  ) as Record<ShotKind, THREE.MeshBasicMaterial>;

  constructor(private readonly scene: THREE.Scene, private readonly fx: Effects) {}

  update(shots: Shot[], muzzles: { armR: THREE.Vector3; armL: THREE.Vector3 }, enchant: 'fire' | 'ice' | null = null) {
    const seen = new Set<number>();
    for (const s of shots) {
      seen.add(s.id);
      let m = this.live.get(s.id);
      if (!m) {
        m = this.pool[s.kind].pop() ?? new THREE.Mesh(this.geo, this.mats[s.kind]);
        m.name = s.kind;
        // 敵の散弾は、自分の弾と見分けられるよう赤くする
        if (s.kind === 'rifle') m.material = s.arm ? this.mats.rifle : this.mats.shell;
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
      if (enchant && (s.arm === 'armR' || s.arm === 'armL') && s.kind !== 'orb') this.fx.sparks.emit({ ...s.pos, size: 1.1 * s.size, grow: 0.2, life: 0.12, color: ORB[enchant]! });
      if (s.kind === 'orb') {
        const c = ORB[s.attr ?? 'gravity'] ?? '#ffffff';
        for (let i = 0; i < 2; i++) this.fx.sparks.emit({ x: s.pos.x + (Math.random() - 0.5) * 0.5, y: s.pos.y + (Math.random() - 0.5) * 0.5, z: s.pos.z + (Math.random() - 0.5) * 0.5, size: 1.5 * s.size, grow: 0.2, life: 0.16, color: c });
      }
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
