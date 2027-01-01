import * as THREE from 'three';
import { MAIN_ONLY, PARTICLE_DEPTH_HEAD, PARTICLE_DEPTH_TEST, particleDepth } from './layers';

/** 膜の高さと、見え始める距離、いちばん濃くなる距離（m） */
const TALL = 70;
const NEAR = [44, 8];

/**
 * 土地の端。これより先へは進めないことを、自機に近い所だけ薄い膜で見せる。
 * 世界にある壁ではなく、マガネが重ねて見せている印なので、影も当たりも持たない
 */
export class Edge {
  private readonly mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { sceneDepth: particleDepth.map, useDepth: particleDepth.on, time: { value: 0 }, me: { value: new THREE.Vector3() }, touch: { value: 0 } },
    vertexShader: 'varying vec3 at; void main(){ at = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0); }',
    fragmentShader: `${PARTICLE_DEPTH_HEAD}
      varying vec3 at; uniform vec3 me; uniform float time, touch;
      void main(){ ${PARTICLE_DEPTH_TEST}
        float d = distance(at, me + vec3(0.0, 4.0, 0.0));
        float near = smoothstep(${NEAR[0].toFixed(1)}, ${NEAR[1].toFixed(1)}, d);
        if (near <= 0.0) discard;
        // 膜に沿った横の長さと高さで、3mの升を引く
        float along = atan(at.x, at.z) * length(at.xz);
        vec2 p = vec2(along, at.y) / 3.0;
        vec2 w = fwidth(p);
        vec2 g = abs(fract(p) - 0.5);
        float line = max(smoothstep(0.5 - w.x * 1.4 - 0.015, 0.5 - w.x * 0.4, g.x), smoothstep(0.5 - w.y * 1.4 - 0.015, 0.5 - w.y * 0.4, g.y)) * (1.0 - smoothstep(0.15, 0.6, max(w.x, w.y)));
        // 斜めに流れる帯。止まれの印と読める
        float band = step(0.62, fract((along + at.y) / 9.0 - time * 0.16));
        // 触れた所から広がる輪
        float wave = touch * smoothstep(1.6, 0.0, abs(d - fract(time * 0.9) * 26.0));
        vec3 c = mix(vec3(0.56, 0.95, 0.87), vec3(1.0, 0.6, 0.3), touch);
        float foot = smoothstep(1.2, 0.0, at.y) * 0.5;
        // 遠いうちは足元の線だけ。近づくと膜が出る
        float a = near * foot * 1.3 + near * near * (0.02 + band * 0.035 + line * 0.13 + wave * 0.2) * (1.0 + touch * 0.35);
        gl_FragColor = vec4(c, min(0.75, a) * smoothstep(34.0, 8.0, at.y - max(0.0, me.y - 6.0)));
        #include <colorspace_fragment>
      }`,
  });
  readonly mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, TALL, 160, 1, true).translate(0, TALL / 2, 0), this.mat);
  private radius = 0;

  constructor() {
    this.mesh.layers.set(MAIN_ONLY);
    this.mesh.renderOrder = 3;
    this.mesh.frustumCulled = false;
  }

  /** 街と屋内には、目に見える壁があるので出さない。機体の体の分だけ外に立てる */
  load(radius: number, shown: boolean) {
    this.radius = shown ? radius : 0;
    this.mesh.scale.set(radius + 2.5, 1, radius + 2.5);
  }

  update(player: { x: number; y: number; z: number }, time: number) {
    const gap = this.radius - Math.hypot(player.x, player.z);
    this.mesh.visible = this.radius > 0 && gap < NEAR[0];
    if (!this.mesh.visible) return;
    const u = this.mat.uniforms;
    u.time.value = time;
    u.me.value.set(player.x, player.y, player.z);
    u.touch.value += ((gap < 1.5 ? 1 : 0) - u.touch.value) * 0.15;
  }
}
