import * as THREE from 'three';
import type { Zone } from '../core/game';
import { MAIN_ONLY } from './layers';

/** 着弾の予告。地面の輪が、内側から満ちていく */
export class ZoneView {
  private readonly live = new Map<number, THREE.Group>();
  private readonly edge = new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2);
  private readonly disc = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2);
  private readonly line = new THREE.MeshBasicMaterial({ color: '#ff5a3c', transparent: true, opacity: 0.95, depthWrite: false, fog: false });
  private readonly fill = new THREE.MeshBasicMaterial({ color: '#ff5a3c', transparent: true, opacity: 0.3, depthWrite: false, fog: false });
  constructor(private readonly scene: THREE.Scene) {}

  update(zones: Zone[], time: number) {
    const seen = new Set<number>();
    for (const z of zones) {
      seen.add(z.id);
      let g = this.live.get(z.id);
      if (!g) {
        g = new THREE.Group().add(new THREE.Mesh(this.edge, this.line), new THREE.Mesh(this.disc, this.fill));
        g.traverse((o) => o.layers.set(MAIN_ONLY));
        this.scene.add(g);
        this.live.set(z.id, g);
      }
      g.position.set(z.pos.x, z.pos.y + 0.12, z.pos.z);
      g.scale.setScalar(z.radius);
      const k = 1 - z.left / z.time;
      g.children[1].scale.setScalar(Math.max(0.01, k));
      g.children[0].visible = k < 0.6 || Math.sin(time * 40) > -0.2;
    }
    for (const [id, g] of this.live) if (!seen.has(id)) {
      this.scene.remove(g);
      this.live.delete(id);
    }
  }
}
