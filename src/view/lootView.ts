import * as THREE from 'three';
import type { Loot } from '../core/loot';
import { PORTAL_RADIUS, SITE_RADIUS, type World } from '../core/world';
import { dispose } from './debris';
import { ACTOR, GLOW } from './layers';
import { box, solid, toon } from './shapes';

/** 縁の色。光の柱と同じ系統で、素材だけは柱がないので淡い黄色 */
const RIM_COLOR = { mat: '#ffe08a', part: '#ff9ef0', chip: '#8ff0ff', supply: '#a6f59a' };
export const LOOT_COLOR = { mat: '#c9b88a', part: '#ff9ef0', chip: '#4fe3ff' };

export const PLACE_COLOR = { portal: '#ffd34d', site: '#5ff0c8', empty: '#c9c4b0' };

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
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'beam';
  mesh.layers.set(GLOW);
  return mesh;
}

/** 縁の太さ。画面の高さと幅に対する割合で、絵柄のドットの大きさに合わせる */
const rimSize = { value: new THREE.Vector2(0.01, 0.01) };
export function setRim(dot: number, aspect: number) {
  rimSize.value.set((dot * 2) / aspect, dot * 2);
}

/** 拾える物に付ける色の縁。少し膨らませた裏面を描く。残骸には付けない */
function rim(body: THREE.Mesh, color: string) {
  const g = body.geometry;
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  // 角で縁が割れないよう、同じ位置の法線を平均する
  const sum = new Map<string, THREE.Vector3>();
  const key = (i: number) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join();
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const k = key(i);
    if (!sum.has(k)) sum.set(k, new THREE.Vector3());
    sum.get(k)!.add(v.fromBufferAttribute(n, i));
  }
  const out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) v.copy(sum.get(key(i))!).normalize().toArray(out, i * 3);
  const shell = new THREE.BufferGeometry();
  shell.setAttribute('position', p);
  shell.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { color: { value: new THREE.Color(color) }, size: rimSize },
    vertexShader: `uniform vec2 size;
      void main(){
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec2 way = (projectionMatrix * vec4(normalMatrix * normal, 0.0)).xy;
        gl_Position.xy += way / max(length(way), 1e-4) * size * gl_Position.w;
      }`,
    fragmentShader: 'uniform vec3 color; void main(){ gl_FragColor = vec4(color, 1.0); }',
  });
  return new THREE.Mesh(shell, m);
}

/** 落ちている物と、移動ポイントなどの目印 */
export class LootView {
  private readonly live = new Map<number, { obj: THREE.Object3D; age: number }>();
  private readonly mat = new THREE.Group().add(solid([
    box('#6d6a60', 0.9, 0.5, 0.7, 0, 0.1, 0, 0.7),
    box('#8c5a38', 0.4, 0.4, 0.9, 0.35, 0.3, 0.2),
    box('#a9a188', 0.5, 0.25, 0.5, -0.3, 0.4, -0.15),
  ], toon({ emissive: '#ffcf7a', emissiveIntensity: 0.22 })));
  private marks: THREE.Group | null = null;
  private readonly part = new THREE.Group();
  private readonly chip = new THREE.Group();
  private readonly supply = new THREE.Group().add(solid([box('#d8d2bd', 1, 1, 0.8, 0, 0.3, 0), box('#5fbf62', 1.04, 0.3, 0.84, 0, 0.3, 0)], toon({ emissive: '#a6f59a', emissiveIntensity: 0.25 })));

  constructor(private readonly scene: THREE.Scene) {
    this.part.add(solid([box('#e6dfca', 1.5, 0.9, 1.1, 0, 0.4, 0, 0.8), box('#34393a', 0.6, 0.6, 2, 0, 0.4, 0.5)], toon({ emissive: LOOT_COLOR.part, emissiveIntensity: 0.35 })), beam(LOOT_COLOR.part, 0.7, 26, 0.75));
    this.chip.add(solid([box('#12343c', 1.1, 0.2, 1.1, 0, 0.9, 0), box('#4fe3ff', 0.6, 0.3, 0.6, 0, 0.95, 0)], toon({ emissive: LOOT_COLOR.chip, emissiveIntensity: 0.8 })), beam(LOOT_COLOR.chip, 1.1, 60, 1));
    for (const k of ['mat', 'part', 'chip', 'supply'] as const) this[k].add(rim(this[k].children[0] as THREE.Mesh, RIM_COLOR[k]));
  }

  /** 移動ポイントと帰還ポイントの目印を、いまの場所のものに置き換える */
  load(world: World, built: boolean) {
    if (this.marks) {
      this.scene.remove(this.marks);
      dispose(this.marks);
    }
    this.marks = new THREE.Group();
    for (const p of world.portals ?? []) this.pad(p.x, p.z, PORTAL_RADIUS, PLACE_COLOR.portal, true);
    if (world.site) this.pad(world.site.x, world.site.z, SITE_RADIUS, built ? PLACE_COLOR.site : PLACE_COLOR.empty, built);
    this.scene.add(this.marks);
  }

  private pad(x: number, z: number, r: number, color: string, tall: boolean) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.8, r, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 }));
    ring.position.set(x, 0.12, z);
    const posts = [0, 1, 2, 3].flatMap((i) => {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const px = x + Math.sin(a) * r;
      const pz = z + Math.cos(a) * r;
      return [box('#454b46', 1, tall ? 5 : 1.6, 1, px, tall ? 2.5 : 0.8, pz, 0.7), box(color, 0.8, 0.4, 0.8, px, tall ? 5.2 : 1.8, pz)];
    });
    const light = beam(color, tall ? 1.5 : 0.6, tall ? 110 : 40, tall ? 0.45 : 0.3);
    light.position.set(x, 0, z);
    this.marks!.add(ring, solid(posts, toon()), light);
  }

  update(list: Loot[], player: { x: number; z: number }, dt: number, time: number) {
    // 柱は遠くから探すための目印なので、近くでは消して視界をふさがない
    for (const m of this.marks?.children ?? []) {
      if (m.name === 'beam') m.visible = Math.hypot(m.position.x - player.x, m.position.z - player.z) > 16;
    }
    const seen = new Set<number>();
    for (const l of list) {
      seen.add(l.id);
      let v = this.live.get(l.id);
      if (!v) {
        v = { obj: this[l.kind].clone(), age: 0 };
        v.obj.traverse((c) => c.name !== 'beam' && c.layers.set(ACTOR));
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
