import * as THREE from 'three';
import { MAIN_ONLY, PARTICLE_DEPTH_HEAD, PARTICLE_DEPTH_TEST, particleDepth } from './layers';

export interface Puff {
  x: number; y: number; z: number;
  vx?: number; vy?: number; vz?: number;
  size: number;
  /** 寿命の終わりでの大きさ（倍率） */
  grow?: number;
  life: number;
  color: THREE.ColorRepresentation;
  alpha?: number;
  gravity?: number;
  drag?: number;
}

const tmp = new THREE.Color();

/** 使い回す粒。火花（加算）と煙（通常合成）でプールを分けて使う */
export class Particles {
  readonly points: THREE.Points;
  private readonly pos: Float32Array;
  private readonly col: Float32Array;
  private readonly size: Float32Array;
  private readonly data: { vx: number; vy: number; vz: number; age: number; life: number; s: number; grow: number; a: number; g: number; drag: number }[];
  private readonly mat: THREE.ShaderMaterial;
  private next = 0;

  /** 別の画面に描いて後から重ねるときは、アルファに「どれだけ覆ったか」を残す */
  set layered(on: boolean) {
    this.mat.blendSrcAlpha = on && !this.additive ? THREE.OneFactor : THREE.ZeroFactor;
    this.mat.blendDstAlpha = on && this.additive ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor;
  }

  constructor(private readonly max: number, private readonly additive: boolean) {
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 4);
    this.size = new Float32Array(max);
    this.data = Array.from({ length: max }, () => ({ vx: 0, vy: 0, vz: 0, age: 1, life: 0, s: 0, grow: 1, a: 1, g: 0, drag: 0 }));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('tint', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: additive ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
      // 描き先のアルファには、後ろの物が隠れずに見えている割合を残す。輪郭線を煙の上に出さないため
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      uniforms: { scale: { value: 1 }, sceneDepth: particleDepth.map, useDepth: particleDepth.on },
      vertexShader: `
        attribute vec4 tint; attribute float size; uniform float scale; varying vec4 c;
        void main(){
          c = tint;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * scale * projectionMatrix[1][1] * 0.5 / max(0.1, -mv.z);
          // 目の前を横切る粒は薄くして、画面をふさがないようにする
          c.a *= smoothstep(0.5, 7.0, -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      // 8x8 のマスに割った粗い円。煙は縁を欠けさせる
      fragmentShader: `
        ${PARTICLE_DEPTH_HEAD}
        varying vec4 c;
        void main(){
          ${PARTICLE_DEPTH_TEST}
          vec2 p = (floor(gl_PointCoord * 8.0) + 0.5) / 8.0 - 0.5;
          float d = length(p);
          ${additive ? 'float a = d < 0.24 ? 1.0 : d < 0.5 ? 0.45 : 0.0;' : 'float a = d < 0.36 ? 1.0 : d < 0.5 ? 0.6 : 0.0;'}
          if (a * c.a < 0.01) discard;
          gl_FragColor = vec4(c.rgb * ${additive ? '1.0' : '(1.0 - p.y * -0.5 - 0.1)'}, a * c.a);
          #include <colorspace_fragment>
        }`,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    this.points.layers.set(MAIN_ONLY);
    this.points.renderOrder = additive ? 3 : 2;
  }

  clear() {
    for (const d of this.data) d.age = d.life;
  }

  emit(p: Puff): void {
    const i = this.next;
    this.next = (i + 1) % this.max;
    this.pos.set([p.x, p.y, p.z], i * 3);
    tmp.set(p.color).toArray(this.col, i * 4);
    Object.assign(this.data[i], {
      vx: p.vx ?? 0, vy: p.vy ?? 0, vz: p.vz ?? 0,
      age: 0, life: p.life, s: p.size, grow: p.grow ?? 1, a: p.alpha ?? 1, g: p.gravity ?? 0, drag: p.drag ?? 0,
    });
  }

  update(dt: number, viewportHeight: number): void {
    this.mat.uniforms.scale.value = viewportHeight;
    for (let i = 0; i < this.max; i++) {
      const d = this.data[i];
      if (d.age >= d.life) {
        this.size[i] = 0;
        this.col[i * 4 + 3] = 0;
        continue;
      }
      d.age += dt;
      const t = Math.min(1, d.age / d.life);
      const f = Math.exp(-d.drag * dt);
      d.vx *= f;
      d.vz *= f;
      d.vy = d.vy * f - d.g * dt;
      this.pos[i * 3] += d.vx * dt;
      this.pos[i * 3 + 1] += d.vy * dt;
      this.pos[i * 3 + 2] += d.vz * dt;
      if (this.pos[i * 3 + 1] < 0.05 && d.g > 0) {
        this.pos[i * 3 + 1] = 0.05;
        d.vy *= -0.35;
      }
      this.size[i] = d.s * (1 + (d.grow - 1) * t);
      this.col[i * 4 + 3] = d.a * (1 - t) ** 0.8;
    }
    for (const k of ['position', 'tint', 'size']) this.points.geometry.getAttribute(k).needsUpdate = true;
  }
}
