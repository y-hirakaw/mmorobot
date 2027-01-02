import * as THREE from 'three';
import { isCrate } from '../core/crates';
import { CrateView } from './crateView';
import { makeRng } from '../core/math';
import { mapDef, type Block, type MapId, type World } from '../core/world';
import { buildColony, type Colony } from './colony';
import { dispose } from './debris';
import { buildBrine } from './brine';
import { buildYard } from './yard';
import { buildHollow } from './hollow';
import { buildPassage } from './passage';
import { Edge } from './edge';
import { buildStill, type Still } from './still';
import { buildFactory, hatch, type Factory } from './factory';
import { GLOW, MAIN_ONLY, PARTICLE_DEPTH_HEAD, PARTICLE_DEPTH_TEST, particleDepth } from './layers';
import { box, solid, toon } from './shapes';
import { wreck } from './wreck';

const HAZE = '#b7a878';
/** 場所ごとの光。幕を通った光は砂埃の色が抜けて白く、屋内は灯りだけなので少し暗い */
const LIGHT = {
  open: { sun: '#ffe9bd', power: 2.6, sky: '#cfd3b0', floor: '#6b5140', fill: 1.5 },
  veil: { sun: '#fff8ea', power: 2.6, sky: '#d6e6e0', floor: '#7d8a80', fill: 1.5 },
  thin: { sun: '#f4fbff', power: 2.9, sky: '#b4cccb', floor: '#8a8474', fill: 1.5 },
  void: { sun: '#ffffff', power: 3.4, sky: '#7f88b4', floor: '#d0603a', fill: 1.1 },
  kiln: { sun: '#fbffe0', power: 2.3, sky: '#b9c9a0', floor: '#4d5a3a', fill: 1.5 },
  deep: { sun: '#c8fff4', power: 2.1, sky: '#a9dcd6', floor: '#4d6a66', fill: 1.7 },
  nave: { sun: '#f6ffdc', power: 2, sky: '#b6c6a2', floor: '#4a5638', fill: 1.5 },
  lamp: { sun: '#ffeccb', power: 2, sky: '#c9ccc8', floor: '#8a5a38', fill: 1.5 },
};

/** 建物、遠くの塔、小石。場所を移るたびに作り直す */
function buildPlace(world: World, seed: number, ruins: Map<number, Range>): THREE.Group {
  const rng = makeRng(seed);
  const place = new THREE.Group();
  // 廃墟
  const walls = ['#6f6a58', '#7d745c', '#5f6257', '#86795b'];
  const geos: THREE.BufferGeometry[] = [];
  let count = 0;
  const lit: THREE.BufferGeometry[] = [];
  for (const b of world.blocks) {
    if (isCrate(b)) continue;
    if (b.kind) {
      const h = b.kind === 'wreck' ? { hard: wreck(b), lit: [] } : hatch(b);
      lit.push(...h.lit);
      geos.push(...h.hard);
      count += h.hard.reduce((v, g) => v + g.getAttribute('position').count, 0);
      continue;
    }
    const from = geos.length;
    const c = walls[Math.floor(rng() * walls.length)];
    geos.push(box(c, b.hx * 2, b.h, b.hz * 2, b.x, b.h / 2, b.z));
    geos.push(box('#4d4a40', b.hx * 2 + 0.7, 0.9, b.hz * 2 + 0.7, b.x, 0.45, b.z));
    geos.push(box('#575549', b.hx * 2 + 0.4, 0.5, b.hz * 2 + 0.4, b.x, b.h - 0.1, b.z));
    ruin(geos, b, c, rng);
    // 崩すときに動かせるよう、1つにまとめた形のどこがこの建物かを覚える
    const n = geos.slice(from).reduce((v, g) => v + g.getAttribute('position').count, 0);
    if (b.id !== undefined) ruins.set(b.id, { from: count, n });
    count += n;
  }
  // 外周の向こうに見える塔。届かない
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + rng() * 0.2;
    const r = world.radius + 50 + rng() * 60;
    const h = 50 + rng() * 90;
    geos.push(box('#6a6a58', 12 + rng() * 18, h, 12 + rng() * 18, Math.sin(a) * r, h / 2, Math.cos(a) * r, 0.6 + rng() * 0.3));
  }
  const walled = solid(geos, cutaway(toon()));
  walled.name = 'walls';
  place.add(walled);
  if (lit.length) place.add(solid(lit, new THREE.MeshBasicMaterial({ vertexColors: true })));

  // 小石と鉄くず
  const stones = 900;
  const rocks = new THREE.InstancedMesh(box('#ffffff', 1, 0.6, 0.8, 0, 0.2, 0, 0.6), toon(), stones);
  const mat = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const rockTones = ['#6b5b41', '#a08c62', '#55524a', '#8c5a38'].map((c) => new THREE.Color(c));
  for (let i = 0; i < stones; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * world.radius;
    const s = 0.3 + rng() ** 3 * 2.2;
    q.setFromAxisAngle(up, rng() * 6);
    mat.compose(new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r), q, new THREE.Vector3(s, s, s));
    rocks.setMatrixAt(i, mat);
    rocks.setColorAt(i, rockTones[Math.floor(rng() * rockTones.length)]);
  }
  rocks.frustumCulled = false;
  place.add(rocks);
  return place;
}

interface Range { from: number; n: number }
interface Fall { range: Range; block: Block; t: number; was: Float32Array; to: Float32Array; delay: Float32Array }
/** 崩れきるまでの秒数 */
const FALL = 1.7;

/** 建物を、面の一枚ずつがばらけて落ちるように崩す。あとには低い瓦礫の山が残る */
class Ruins {
  readonly ranges = new Map<number, Range>();
  private falls: Fall[] = [];
  pos: THREE.BufferAttribute | null = null;
  color: THREE.BufferAttribute | null = null;

  reset() {
    this.ranges.clear();
    this.falls = [];
  }
  /** 半分まで削れた。壁が煤けてひび割れたように暗くなる */
  scar(b: Block) {
    const r = this.ranges.get(b.id ?? -1);
    if (!r || !this.color) return;
    for (let i = r.from; i < r.from + r.n; i++) {
      const k = Math.floor(i / 3) % 4 === 0 ? 0.5 : 0.78;
      this.color.setXYZ(i, this.color.getX(i) * k, this.color.getY(i) * k, this.color.getZ(i) * k);
    }
    this.color.needsUpdate = true;
  }
  fall(b: Block) {
    const range = this.ranges.get(b.id ?? -1);
    if (!range || !this.pos) return;
    this.ranges.delete(b.id!);
    const was = (this.pos.array as Float32Array).slice(range.from * 3, (range.from + range.n) * 3);
    const to = was.slice();
    const delay = new Float32Array(range.n);
    const pile = Math.min(3.2, 0.8 + b.h * 0.1);
    for (let i = 0; i < range.n; i += 3) {
      const [cx, cy, cz] = [0, 1, 2].map((k) => (was[i * 3 + k] + was[i * 3 + 3 + k] + was[i * 3 + 6 + k]) / 3);
      const out = 0.75 + Math.random() * 0.55;
      const [tx, tz] = [b.x + (cx - b.x) * out + (Math.random() - 0.5) * 4, b.z + (cz - b.z) * out + (Math.random() - 0.5) * 4];
      const edge = Math.max(Math.abs(tx - b.x) / b.hx, Math.abs(tz - b.z) / b.hz);
      const ty = Math.max(0.1, pile * (1 - edge * 0.8)) * Math.random();
      const wait = 0.35 * (1 - cy / b.h) + Math.random() * 0.2;
      for (let k = 0; k < 3; k++) {
        const j = (i + k) * 3;
        // 大きな面は、折れて小さくなりながら寝る
        to[j] = tx + (was[j] - cx) * 0.5;
        to[j + 1] = Math.max(0.05, ty + (was[j + 1] - cy) * 0.07);
        to[j + 2] = tz + (was[j + 2] - cz) * 0.5;
        delay[i + k] = Math.max(0, wait);
      }
    }
    this.falls.push({ range, block: b, t: 0, was, to, delay });
  }
  update(dt: number) {
    if (!this.falls.length || !this.pos) return;
    const a = this.pos.array as Float32Array;
    this.falls = this.falls.filter((f) => {
      f.t += dt;
      for (let i = 0; i < f.range.n; i++) {
        const k = Math.max(0, Math.min(1, (f.t - f.delay[i]) / (FALL - 0.6)));
        const o = (f.range.from + i) * 3;
        const j = i * 3;
        a[o] = f.was[j] + (f.to[j] - f.was[j]) * k;
        a[o + 1] = f.was[j + 1] + (f.to[j + 1] - f.was[j + 1]) * k * k;
        a[o + 2] = f.was[j + 2] + (f.to[j + 2] - f.was[j + 2]) * k;
      }
      return f.t < FALL;
    });
    this.pos.needsUpdate = true;
  }
}

/** 自機の位置。建物をくり抜く先 */
const cutTo = { value: new THREE.Vector3() };

/** カメラと自機の間に入った部分だけを消す材質 */
export function cutaway<T extends THREE.Material>(m: T): T {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.cutTo = cutTo;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vAt = position;
        #ifdef USE_INSTANCING
          vAt = (instanceMatrix * vec4(position, 1.0)).xyz;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform vec3 cutTo;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 way = cutTo - cameraPosition;
        float along = dot(vAt - cameraPosition, way) / dot(way, way);
        if (along < 0.86 && length(vAt - cameraPosition - way * along) < 7.5) discard;`);
  };
  return m;
}

/** 廃墟の細部。割れた窓、崩れた屋上、錆びた配管、傾いた看板 */
function ruin(geos: THREE.BufferGeometry[], b: Block, wall: string, rng: () => number) {
  for (let y = 3.2; y < b.h - 1.6; y += 3.6) {
    geos.push(box('#4a4a42', b.hx * 2 + 0.24, 0.28, b.hz * 2 + 0.24, b.x, y - 1.5, b.z));
    for (const [n, front] of [[b.hx, true], [b.hz, false]] as const) {
      for (const side of [-1, 1]) {
        for (let k = -n + 1.5; k < n - 0.9; k += 2.7) {
          if (rng() < 0.22) continue;
          const tall = rng() < 0.2 ? 2.4 : 1.7;
          const dark = rng() < 0.12 ? '#8a6a3c' : '#2a2c2a';
          geos.push(front
            ? box(dark, 1.5, tall, 0.14, b.x + k, y, b.z + side * (b.hz + 0.02))
            : box(dark, 0.14, tall, 1.5, b.x + side * (b.hx + 0.02), y, b.z + k));
        }
      }
    }
  }
  // 屋上に残った壁
  const n = 2 + Math.floor(rng() * 4);
  for (let i = 0; i < n; i++) {
    const w = 1 + rng() * b.hx * 0.7;
    const h = 0.6 + rng() * 2.6;
    const x = b.x + (rng() - 0.5) * (b.hx * 2 - w);
    geos.push(box(wall, w, h, 0.8, x, b.h + h / 2, b.z + (rng() < 0.5 ? -1 : 1) * (b.hz - 0.4), 0.5 + rng() * 0.5, 1));
  }
  if (b.h > 9) {
    const px = b.x + b.hx * (rng() - 0.5);
    geos.push(box('#7d4528', 0.45, b.h * 0.8, 0.45, px, b.h * 0.42, b.z + b.hz + 0.3));
    geos.push(box('#55564c', 0.25, 6, 0.25, b.x + b.hx * 0.5, b.h + 3, b.z - b.hz * 0.4));
    if (rng() < 0.6) {
      const sign = box('#b4552e', b.hx * 0.9, 1.8, 0.3);
      sign.rotateZ((rng() - 0.5) * 0.5);
      sign.translate(b.x, b.h * 0.62, b.z - b.hz - 0.4);
      geos.push(sign);
    }
  }
}

export interface Stage {
  scene: THREE.Scene;
  /** 場所ごとの建物と色に入れ替える */
  load(id: MapId, world: World): void;
  /** 建物が半分まで削れた、崩れた */
  scar(b: Block): void;
  fall(b: Block): void;
  /** 壊れる箱に当たった */
  knock(b: Block): void;
  /** height は3Dを描く縦の画素数 */
  update(focus: THREE.Vector3, time: number, height: number, player: { x: number; y: number; z: number }): void;
}

export function createStage(): Stage {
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
  const ambient = new THREE.HemisphereLight('#cfd3b0', '#6b5140', 1.5);
  // 層ごとに分けて描いても、同じ光が当たるようにする
  sun.layers.enableAll();
  ambient.layers.enableAll();
  scene.add(sun, sun.target, ambient);

  // 空。地平線は霧と同じ色にして境目を消す
  const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        low: { value: new THREE.Color(HAZE) },
        high: { value: new THREE.Color('#5d7470') },
        glow: { value: new THREE.Color('#ffe2a6') },
        stars: { value: 0 },
        soft: { value: 0 },
        sunDir: { value: new THREE.Vector3(0.55, 0.5, 0.62).normalize() },
      },
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec3 d; uniform vec3 low, high, glow, sunDir; uniform float stars, soft;
        float hash(vec3 p){ p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        void main(){
          vec3 n = normalize(d);
          float h = floor(smoothstep(0.02, 0.75, n.y) * 9.0) / 9.0;
          float s = max(dot(n, sunDir), 0.0);
          vec3 c = mix(low, high, h);
          c = mix(c, glow, step(0.9965, s) * 0.85 + (step(0.985, s) * 0.18 + step(0.955, s) * 0.12) * (1.0 - stars));
          // 湿った空気の向こうの太陽。縁をぼかす
          c = mix(c, mix(mix(low, high, h), glow, pow(s, 40.0) * 0.35 + pow(s, 420.0) * 0.5), soft);
          // 空気が無いと、昼でも星が見える。またたかない
          vec3 cell = floor(n * 130.0);
          float star = step(0.9965, hash(cell)) * step(length(fract(n * 130.0) - 0.5), 0.3);
          c += stars * star * (0.25 + 0.75 * hash(cell + 9.0)) * smoothstep(0.0, 0.25, n.y);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 12), skyMat);
  sky.renderOrder = -10;
  sky.layers.set(GLOW);
  scene.add(sky);

  // 地面。土のむら、砂利、舗装の跡を位置から計算して塗る。遠くでは細かい模様を消してちらつきを防ぐ
  const ground = new THREE.PlaneGeometry(1100, 1100).rotateX(-Math.PI / 2);
  const floorMat = toon({ vertexColors: false });
  floorMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vGround;
        float gHash(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
        float gNoise(vec2 p){
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(gHash(i), gHash(i + vec2(1, 0)), f.x), mix(gHash(i + vec2(0, 1)), gHash(i + vec2(1, 1)), f.x), f.y);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 g = vGround;
        float px = length(fwidth(g));
        float broad = gNoise(g * 0.045) * 0.6 + gNoise(g * 0.13 + 7.0) * 0.4;
        vec3 soil = mix(vec3(0.196, 0.137, 0.076), vec3(0.36, 0.27, 0.148), smoothstep(0.2, 0.8, floor(broad * 7.0) / 7.0));
        // 風が砂を寄せた筋
        float dune = gNoise(vec2(g.x * 0.05 + g.y * 0.02, g.y * 0.42 - g.x * 0.12));
        soil *= mix(1.0, 0.8, step(0.62, dune) * (1.0 - smoothstep(0.35, 1.2, px)));
        // 舗装の跡
        float slab = step(0.6, gNoise(g * 0.03 + 31.0));
        vec2 tile = abs(fract(g / 9.0) - 0.5);
        float seam = step(0.485, max(tile.x, tile.y));
        soil = mix(soil, vec3(0.21, 0.195, 0.16) * (0.85 + 0.3 * gHash(floor(g / 9.0))), slab * 0.8);
        soil *= 1.0 - seam * slab * 0.45 * (1.0 - smoothstep(0.15, 0.6, px));
        // 砂利
        float grit = gHash(floor(g * 1.6));
        soil *= 1.0 + (step(0.93, grit) * 0.35 - step(grit, 0.06) * 0.3) * (1.0 - smoothstep(0.12, 0.4, px));
        diffuseColor.rgb *= soil;`);
  };
  const floor = new THREE.Mesh(ground, floorMat);
  floor.receiveShadow = true;
  scene.add(floor);

  // 漂う塵。カメラの周りの箱の中で繰り返す
  const dustCount = 420;
  const dust = new Float32Array(dustCount * 3);
  for (let i = 0; i < dust.length; i++) dust[i] = rng();
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const dustMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { sceneDepth: particleDepth.map, useDepth: particleDepth.on, eye: { value: new THREE.Vector3() }, time: { value: 0 }, scale: { value: 1 } },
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
    fragmentShader: `${PARTICLE_DEPTH_HEAD} varying float fade; void main(){ ${PARTICLE_DEPTH_TEST} gl_FragColor = vec4(1.0, 0.95, 0.78, fade * 0.75); }`,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  dustPoints.layers.set(MAIN_ONLY);
  scene.add(dustPoints);

  const offset = new THREE.Vector3(0.55, 0.8, 0.62).normalize().multiplyScalar(90);
  let place: THREE.Group | null = null;
  let colony: Colony | Factory | Still | null = null;
  const ruins = new Ruins();
  const crates = new CrateView();
  scene.add(crates.group);
  const edge = new Edge();
  scene.add(edge.mesh);
  let last = 0;
  return {
    scene,
    load(id, world) {
      if (place) {
        scene.remove(place);
        dispose(place);
      }
      const { look, seed, lattice, pools, yard } = mapDef(id);
      ruins.reset();
      colony = world.safe ? buildColony(world, seed + 1, cutaway) : mapDef(id).hollow ? buildHollow(world, seed + 1, cutaway) : mapDef(id).dungeon === 'lane' ? buildPassage(world, seed + 1, cutaway) : world.ceiling ? buildFactory(world, seed + 1, cutaway) : lattice ? buildStill(world, lattice, cutaway, cutTo) : pools ? buildBrine(world, pools, cutaway) : yard ? buildYard(world, yard, cutaway) : null;
      floor.visible = !world.ceiling && !lattice && !pools && !yard;
      place = colony?.group ?? buildPlace(world, seed + 1, ruins.ranges);
      dustPoints.visible = !colony;
      const { geometry } = place.getObjectByName('walls') as THREE.Mesh;
      ruins.pos = geometry.getAttribute('position') as THREE.BufferAttribute;
      ruins.color = geometry.getAttribute('color') as THREE.BufferAttribute;
      scene.add(place);
      crates.load(world);
      edge.load(world.radius, !world.safe && !world.ceiling);
      (scene.background as THREE.Color).set(look.haze);
      const fog = scene.fog as THREE.Fog;
      fog.color.set(look.haze);
      [fog.near, fog.far] = look.reach ?? [25, 230];
      skyMat.uniforms.stars.value = look.stars ? 1 : 0;
      skyMat.uniforms.soft.value = look.glow ? 1 : 0;
      skyMat.uniforms.glow.value.set(look.glow ?? (look.stars ? '#ffffff' : '#ffe2a6'));
      skyMat.uniforms.low.value.set(look.haze);
      skyMat.uniforms.high.value.set(look.sky);
      floorMat.color.set(look.ground);
      const l = LIGHT[world.safe ? 'veil' : mapDef(id).hollow ? 'deep' : mapDef(id).dungeon === 'lane' ? 'nave' : world.ceiling ? 'lamp' : lattice ? 'void' : pools ? 'thin' : yard ? 'kiln' : 'open'];
      sun.color.set(l.sun);
      sun.intensity = l.power;
      ambient.color.set(l.sky);
      ambient.groundColor.set(l.floor);
      ambient.intensity = l.fill;
    },
    scar: (b) => ruins.scar(b),
    fall: (b) => (isCrate(b) ? crates.fall(b) : ruins.fall(b)),
    knock: (b) => crates.hit(b),
    update(focus, time, height, player) {
      const dt = Math.max(0, Math.min(0.05, time - last));
      ruins.update(dt);
      crates.update(dt);
      last = time;
      colony?.update(time, player);
      edge.update(player, time);
      cutTo.value.set(player.x, player.y + 4.5, player.z);
      // 影の範囲を格子に合わせて動かし、縁のちらつきを抑える
      const g = 96 / 1024 * 8;
      sun.target.position.set(Math.round(focus.x / g) * g, 0, Math.round(focus.z / g) * g);
      sun.position.copy(sun.target.position).add(offset);
      sky.position.copy(focus);
      dustMat.uniforms.eye.value.copy(focus);
      dustMat.uniforms.time.value = time;
      dustMat.uniforms.scale.value = height;
    },
  };
}
