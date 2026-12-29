import * as THREE from 'three';
import { makeRng } from '../core/math';
import type { World } from '../core/world';
import { MAIN_ONLY } from './particles';
import { box, solid, toon } from './shapes';

const HAZE = '#b7a878';

export interface Stage {
  scene: THREE.Scene;
  update(focus: THREE.Vector3, time: number): void;
}

export function createStage(world: World): Stage {
  const rng = makeRng(99);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(HAZE);
  scene.fog = new THREE.Fog(HAZE, 25, 230);

  const sun = new THREE.DirectionalLight('#ffe9bd', 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -48;
  sc.right = sc.top = 48;
  sc.far = 200;
  sun.shadow.bias = -0.0015;
  sun.shadow.normalBias = 0.4;
  scene.add(sun, sun.target, new THREE.HemisphereLight('#cfd3b0', '#6b5140', 1.5));

  // 空。地平線は霧と同じ色にして境目を消す
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(500, 24, 12),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        low: { value: new THREE.Color(HAZE) },
        high: { value: new THREE.Color('#5d7470') },
        glow: { value: new THREE.Color('#ffe2a6') },
        sunDir: { value: new THREE.Vector3(0.55, 0.5, 0.62).normalize() },
      },
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec3 d; uniform vec3 low, high, glow, sunDir;
        void main(){
          vec3 n = normalize(d);
          float h = floor(smoothstep(0.02, 0.75, n.y) * 9.0) / 9.0;
          float s = max(dot(n, sunDir), 0.0);
          vec3 c = mix(low, high, h);
          c = mix(c, glow, step(0.9965, s) * 0.85 + step(0.985, s) * 0.18 + step(0.955, s) * 0.12);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -10;
  scene.add(sky);

  // 地面。マスごとに色を変え、速さが目で分かるようにする
  const n = 90;
  const size = 1100;
  const ground = new THREE.PlaneGeometry(size, size, n, n).toNonIndexed();
  ground.rotateX(-Math.PI / 2);
  const gc = new Float32Array(ground.getAttribute('position').count * 3);
  const tones = ['#8d7a55', '#83714e', '#97835b', '#7a6b4d', '#8a7d5c'].map((c) => new THREE.Color(c));
  for (let i = 0; i < gc.length / 3; i += 3) {
    const t = tones[Math.floor(rng() * tones.length)];
    for (let k = 0; k < 3; k++) t.toArray(gc, (i + k) * 3);
  }
  ground.setAttribute('color', new THREE.BufferAttribute(gc, 3));
  const floor = new THREE.Mesh(ground, toon());
  floor.receiveShadow = true;
  scene.add(floor);

  // 廃墟
  const walls = ['#6f6a58', '#7d745c', '#5f6257', '#86795b'];
  const geos: THREE.BufferGeometry[] = [];
  for (const b of world.blocks) {
    const c = walls[Math.floor(rng() * walls.length)];
    geos.push(box(c, b.hx * 2, b.h, b.hz * 2, b.x, b.h / 2, b.z));
    // 階ごとの帯と、屋上の縁
    for (let y = 4; y < b.h - 1; y += 4) geos.push(box('#4a4c44', b.hx * 2 + 0.3, 0.7, b.hz * 2 + 0.3, b.x, y, b.z));
    if (b.h > 10) {
      geos.push(box('#b4552e', b.hx * 0.7, 0.6, 0.4, b.x, b.h - 1.6, b.z + b.hz + 0.1));
      geos.push(box('#55564c', 1.2, 3 + rng() * 4, 1.2, b.x + b.hx * 0.5, b.h + 1.5, b.z - b.hz * 0.4));
    }
  }
  // 外周の向こうに見える塔。届かない
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + rng() * 0.2;
    const r = world.radius + 50 + rng() * 60;
    const h = 50 + rng() * 90;
    geos.push(box('#6a6a58', 12 + rng() * 18, h, 12 + rng() * 18, Math.sin(a) * r, h / 2, Math.cos(a) * r, 0.6 + rng() * 0.3));
  }
  scene.add(solid(geos, toon()));

  // 小石と鉄くず
  const count = 900;
  const rocks = new THREE.InstancedMesh(box('#ffffff', 1, 0.6, 0.8, 0, 0.2, 0, 0.6), toon(), count);
  const mat = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const rockTones = ['#6b5b41', '#a08c62', '#55524a', '#8c5a38'].map((c) => new THREE.Color(c));
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * world.radius;
    const s = 0.3 + rng() ** 3 * 2.2;
    q.setFromAxisAngle(up, rng() * 6);
    mat.compose(new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r), q, new THREE.Vector3(s, s, s));
    rocks.setMatrixAt(i, mat);
    rocks.setColorAt(i, rockTones[Math.floor(rng() * rockTones.length)]);
  }
  rocks.frustumCulled = false;
  scene.add(rocks);

  // 漂う塵。カメラの周りの箱の中で繰り返す
  const dustCount = 420;
  const dust = new Float32Array(dustCount * 3);
  for (let i = 0; i < dust.length; i++) dust[i] = rng();
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const dustMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { eye: { value: new THREE.Vector3() }, time: { value: 0 }, scale: { value: 1 } },
    vertexShader: `
      uniform vec3 eye; uniform float time, scale; varying float fade;
      void main(){
        vec3 box = vec3(70.0, 30.0, 70.0);
        vec3 p = position * box + vec3(time * 3.0, sin(time * 0.4 + position.x * 9.0), time * 1.6);
        p = mod(p - eye, box) - box * 0.5 + eye;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        fade = smoothstep(2.0, 8.0, -mv.z) * smoothstep(36.0, 20.0, -mv.z) * step(0.0, p.y);
        gl_PointSize = scale * 0.1 / max(0.1, -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: 'varying float fade; void main(){ gl_FragColor = vec4(1.0, 0.95, 0.78, fade * 0.75); }',
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  dustPoints.layers.set(MAIN_ONLY);
  scene.add(dustPoints);

  const offset = new THREE.Vector3(0.55, 0.8, 0.62).normalize().multiplyScalar(90);
  return {
    scene,
    update(focus, time) {
      // 影の範囲を格子に合わせて動かし、縁のちらつきを抑える
      const g = 96 / 1024 * 8;
      sun.target.position.set(Math.round(focus.x / g) * g, 0, Math.round(focus.z / g) * g);
      sun.position.copy(sun.target.position).add(offset);
      sky.position.copy(focus);
      dustMat.uniforms.eye.value.copy(focus);
      dustMat.uniforms.time.value = time;
      dustMat.uniforms.scale.value = innerHeight * devicePixelRatio;
    },
  };
}
