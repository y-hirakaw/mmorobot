import * as THREE from 'three';
import type { Loot } from '../core/loot';
import type { World } from '../core/world';
import { box, solid, toon } from './shapes';

export const LOOT_COLOR = { junk: '#c9b88a', part: '#ff9ef0', chip: '#4fe3ff' };

/** 光の柱。上にいくほど薄くなる */
function beam(color: string, radius: number, height: number, strength: number) {
  const g = new THREE.CylinderGeometry(radius, radius, height, 10, 1, true).translate(0, height / 2, 0);
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { color: { value: new THREE.Color(color) }, strength: { value: strength } },
    vertexShader: 'varying float h; void main(){ h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying float h; uniform vec3 color; uniform float strength; void main(){ gl_FragColor = vec4(color, (1.0 - h) * (1.0 - h) * strength); }',
  });
  return new THREE.Mesh(g, m);
}

/** 落ちている物と、拠点の目印 */
export class LootView {
  private readonly live = new Map<number, { obj: THREE.Object3D; age: number }>();
  private readonly junk = solid([
    box('#6d6a60', 0.9, 0.5, 0.7, 0, 0.1, 0, 0.7),
    box('#8c5a38', 0.4, 0.4, 0.9, 0.35, 0.3, 0.2),
    box('#a9a188', 0.5, 0.25, 0.5, -0.3, 0.4, -0.15),
  ], toon({ emissive: '#ffcf7a', emissiveIntensity: 0.22 }));
  private readonly baseLight?: THREE.Mesh;
  private readonly part = new THREE.Group();
  private readonly chip = new THREE.Group();

  constructor(private readonly scene: THREE.Scene, world: World) {
    this.part.add(solid([box('#e6dfca', 1.5, 0.9, 1.1, 0, 0.4, 0, 0.8), box('#34393a', 0.6, 0.6, 2, 0, 0.4, 0.5)], toon({ emissive: LOOT_COLOR.part, emissiveIntensity: 0.35 })), beam(LOOT_COLOR.part, 0.7, 26, 0.75));
    this.chip.add(solid([box('#12343c', 1.1, 0.2, 1.1, 0, 0.9, 0), box('#4fe3ff', 0.6, 0.3, 0.6, 0, 0.95, 0)], toon({ emissive: LOOT_COLOR.chip, emissiveIntensity: 0.8 })), beam(LOOT_COLOR.chip, 1.1, 60, 1));
    if (world.base) {
      const { x, z, r } = world.base;
      const pad = new THREE.Mesh(new THREE.RingGeometry(r - 0.9, r, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7ff2d8', transparent: true, opacity: 0.75 }));
      pad.position.set(x, 0.12, z);
      const posts = [0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const px = Math.sin(a) * r;
        const pz = Math.cos(a) * r;
        return [box('#454b46', 1.1, 5, 1.1, x + px, 2.5, z + pz, 0.7), box('#7ff2d8', 0.9, 0.5, 0.9, x + px, 5.2, z + pz)];
      });
      this.baseLight = beam('#7ff2d8', 1.6, 110, 0.4);
      this.baseLight.position.set(x, 0, z);
      scene.add(pad, solid(posts.flat(), toon()), this.baseLight);
    }
  }

  update(list: Loot[], inBase: boolean, dt: number, time: number) {
    // 柱は遠くから探すための目印なので、中にいる間は消す
    if (this.baseLight) this.baseLight.visible = !inBase;
    const seen = new Set<number>();
    for (const l of list) {
      seen.add(l.id);
      let v = this.live.get(l.id);
      if (!v) {
        v = { obj: this[l.kind].clone(), age: 0 };
        this.scene.add(v.obj);
        this.live.set(l.id, v);
      }
      v.age += dt;
      // 出た瞬間に跳ね上げ、あとは浮かせておく
      const hop = Math.max(0, Math.sin(Math.min(1, v.age / 0.55) * Math.PI)) * 4;
      v.obj.position.set(l.pos.x, l.pos.y + 0.5 + hop + Math.sin(time * 3 + l.id) * 0.2, l.pos.z);
      v.obj.rotation.y = time * 1.6 + l.id;
      v.obj.visible = l.life > 6 || Math.sin(l.life * 12) > 0;
    }
    for (const [id, v] of this.live) {
      if (seen.has(id)) continue;
      this.scene.remove(v.obj);
      this.live.delete(id);
    }
  }
}
