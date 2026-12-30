import * as THREE from 'three';
import type { Vec3 } from '../core/math';
import { MAIN_ONLY, PARTICLE_DEPTH_HEAD, PARTICLE_DEPTH_TEST, particleDepth } from './layers';

/** 展開してから消えるまでの秒数 */
const LIFE = 0.75;
const R = 6.6;
const CHEST = 5;

/** 魔導シールドの光の壁。普段は見えず、受けた瞬間だけ、六角の升目が当たった所から広がって消える */
export class ShieldView {
  /** 結界。同じ升目を、張りっぱなしの天蓋に使う */
  private readonly dome: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private t = LIFE;

  constructor(scene: THREE.Scene) {
    // 正面を包む、球の一部
    const g = new THREE.SphereGeometry(R, 40, 28, Math.PI / 2 - 0.82, 1.64, Math.PI / 2 - 0.86, 1.6);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { sceneDepth: particleDepth.map, useDepth: particleDepth.on, color: { value: new THREE.Color('#c78bff') }, t: { value: 1 }, power: { value: 1 }, hit: { value: new THREE.Vector2() } },
      vertexShader: 'varying vec2 at; void main(){ at = vec2(atan(position.x, position.z) * 6.6, position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        ${PARTICLE_DEPTH_HEAD}
        varying vec2 at; uniform vec3 color; uniform float t, power; uniform vec2 hit;
        // 六角の升目。x に縁からの近さ、yz に升の中心
        vec3 hex(vec2 p){
          vec2 s = vec2(1.0, 1.7320508);
          vec4 c = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
          vec4 h = vec4(p - c.xy * s, p - (c.zw + 0.5) * s);
          vec4 k = dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, c.xy) : vec4(h.zw, c.zw + 0.5);
          vec2 q = abs(k.xy);
          return vec3(0.5 - max(dot(q, s * 0.5), q.x), k.zw * s);
        }
        float rand(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
        void main(){
          ${PARTICLE_DEPTH_TEST}
          vec3 h = hex(at / 1.5);
          vec2 cell = h.yz * 1.5;
          float d = length(cell - hit);
          // 升ごとに、当たった所から順に開いて、遠い所から順に閉じる
          float open = smoothstep(0.0, 0.05, t * 0.9 - d * 0.013) * (1.0 - smoothstep(0.25, 0.95, t + d * 0.055 + rand(cell) * 0.14));
          float reach = 1.0 - smoothstep(3.2 + 2.6 * power, 4.6 + 3.0 * power, d);
          float line = 1.0 - smoothstep(0.03, 0.075, h.x);
          float wave = exp(-pow((length(at - hit) - t * 13.0) / 0.7, 2.0)) * (1.0 - t);
          float core = exp(-d * d * 0.55) * (1.0 - t);
          float a = min(0.96, open * reach * (0.3 + line * 0.75 + wave * 0.6 + core * 0.7));
          gl_FragColor = vec4(mix(color * 1.15, vec3(1.0), clamp(line * 0.45 + core * 0.8 + wave * 0.4, 0.0, 0.92)), a);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.layers.set(MAIN_ONLY);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 5;
    const d = m.clone();
    d.uniforms = { ...THREE.UniformsUtils.clone({ color: { value: new THREE.Color('#7fd0ff') }, t: { value: 0.3 }, power: { value: 1 }, hit: { value: new THREE.Vector2(99, 99) } }), sceneDepth: particleDepth.map, useDepth: particleDepth.on };
    d.fragmentShader = m.fragmentShader.replace('float a = min', 'float glow = 0.5 + 0.5 * sin(t * 6.0 - at.y * 0.9 + rand(cell) * 4.0);\n          a0 = 0.0; float a = (0.07 + glow * 0.06 + line * 0.55) * smoothstep(0.0, 0.25, t); //').replace('void main(){', 'float a0; void main(){');
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), d);
    d.vertexShader = 'varying vec2 at; void main(){ at = vec2(atan(position.x, position.z) * 11.0 * max(0.35, length(position.xz)), position.y * 13.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
    this.dome.layers.set(MAIN_ONLY);
    this.dome.visible = false;
    scene.add(this.dome);
    scene.add(this.mesh);
  }

  /** dir は攻撃の進む向き */
  strike(dir: Vec3, color: string, damage: number) {
    const { uniforms: u } = this.mesh.material;
    // 続けて受けている間は、開いたまま当たる所だけを変える
    this.t = this.t < LIFE * 0.5 ? 0.03 : 0;
    this.mesh.rotation.y = Math.atan2(-dir.x, -dir.z);
    u.color.value.set(color);
    u.power.value = Math.min(1, 0.35 + damage / 260);
    u.hit.value.set((Math.random() - 0.5) * 2.4, (Math.random() - 0.4) * 2.6);
  }
  /** 結界の位置と残り時間。無ければ消す */
  cover(d: { pos: Vec3; left: number; radius: number } | null, time: number) {
    this.dome.visible = !!d;
    if (!d) return;
    this.dome.position.set(d.pos.x, d.pos.y, d.pos.z);
    this.dome.scale.setScalar(d.radius * Math.min(1, 0.6 + d.left * 2));
    this.dome.material.uniforms.t.value = 1 + time;
  }
  update(p: Vec3, dt: number) {
    this.t = Math.min(LIFE, this.t + dt);
    this.mesh.visible = this.t < LIFE;
    this.mesh.position.set(p.x, p.y + CHEST, p.z);
    this.mesh.material.uniforms.t.value = this.t / LIFE;
  }
}
