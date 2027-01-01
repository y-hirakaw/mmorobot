import * as THREE from 'three';
import { makeRng } from '../core/math';
import { pools, type Pools } from '../core/lattice';
import type { Block, World } from '../core/world';
import { box, paint, solid, toon } from './shapes';
import type { Still } from './still';

/**
 * 海の水をどけて積み上げた土地。水は部品を傷めるので、陸から集め、四角く積んで放ってある。
 * 器は無い。中には、どかすときに一緒に持ち上がった船が沈んだまま見える。
 * 見慣れない物は3つだけ：立っている水、上へ流れる筋、同じ形に育った塩
 */
type Geo = THREE.BufferGeometry;
const time = { value: 0 };
const REACH = 640;

/** 水の塊。頂点の色の g に下からの高さの割合を入れる */
function water(cutaway: <T extends THREE.Material>(m: T) => T): THREE.Material {
  const m = cutaway(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true }));
  const cut = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    cut.call(m, sh, r);
    sh.uniforms.time = time;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFace;').replace('vAt = position;', 'vAt = position; vFace = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFace; uniform float time;')
      .replace('#include <color_fragment>', `
        float t = vColor.g;
        vec3 eye = normalize(cameraPosition - vAt);
        float graze = 1.0 - abs(dot(eye, vFace));
        vec3 col;
        float solidness;
        if (vFace.y > 0.5) {
          // 上の面だけが、海だったころのように揺れる
          float w = sin(vAt.x * 0.21 + time * 0.7) + sin(vAt.z * 0.17 - time * 0.5 + vAt.x * 0.08);
          col = mix(vec3(0.05, 0.24, 0.25), vec3(0.42, 0.62, 0.6), smoothstep(0.2, 1.9, w) * 0.5 + graze * 0.45);
          solidness = 0.94;
        } else {
          float side = abs(vFace.x) > 0.5 ? vAt.z : vAt.x;
          // 上ほど明るく、底は暗い。数段に分けて、ドットの絵にそろえる
          float deep = floor((t + 0.02 * sin(side * 0.13 + time * 0.3)) * 9.0) / 9.0;
          col = mix(vec3(0.006, 0.03, 0.045), vec3(0.03, 0.2, 0.2), deep * deep);
          // 上から差す光の筋が、ゆっくり動く
          float lean = side + vAt.y * 0.22;
          float ray = sin(lean * 0.19 + time * 0.16) * sin(lean * 0.071 - time * 0.11);
          col += vec3(0.05, 0.17, 0.15) * smoothstep(0.25, 0.9, ray) * t * t;
          // 器が無いので、縁が張って光る
          col += vec3(0.16, 0.36, 0.35) * smoothstep(0.985, 1.0, t);
          col = mix(col, vec3(0.3, 0.42, 0.42), pow(graze, 4.0) * 0.55);
          solidness = mix(0.9, 0.66, t) + graze * 0.2;
        }
        diffuseColor = vec4(col, min(solidness, 0.97));`);
  };
  return m;
}

function slab(b: Block): Geo {
  const g = new THREE.BoxGeometry(b.hx * 2, b.h, b.hz * 2).toNonIndexed();
  g.deleteAttribute('uv');
  g.translate(b.x, b.h / 2, b.z);
  const p = g.getAttribute('position');
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.set([1, p.getY(i) / b.h, 1], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** 船。船首は +Z。len は全長、rust で塗りの傷みを変える */
function ship(len: number, rng: () => number): Geo[] {
  const W = len * 0.085;
  const H = len * 0.12;
  const n = 22;
  const ring = (i: number) => {
    const t = i / n;
    // 船尾は太く、船首は細く反り上がる
    const w = W * Math.min(1, 0.72 + t * 1.2) * Math.sqrt(Math.max(0.0004, 1 - Math.max(0, (t - 0.62) / 0.38) ** 2.2));
    const lift = Math.max(0, t - 0.7) * H * 1.3;
    const z = (t - 0.5) * len;
    return [[-w, H + lift], [-w * 0.96, H * 0.42 + lift * 0.6], [-w * 0.6, lift * 0.5], [w * 0.6, lift * 0.5], [w * 0.96, H * 0.42 + lift * 0.6], [w, H + lift]].map(([x, y]) => [x, y, z + Math.max(0, t - 0.8) * y * 0.5]);
  };
  const quad = (a: number[], b: number[], c: number[], d: number[], tone: string) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    return paint(g, tone, 0);
  };
  const upper = ['#5d6f74', '#6f6a5f', '#8a5235'];
  const lower = ['#7a3a2c', '#5e2f27', '#9a5636'];
  const out: Geo[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b] = [ring(i), ring(i + 1)];
    for (let k = 0; k < 5; k++) {
      const set = k === 0 || k === 4 ? upper : lower;
      out.push(quad(a[k], a[k + 1], b[k + 1], b[k], set[rng() < 0.45 ? 0 : 1 + Math.floor(rng() * 2)]));
    }
    out.push(quad(a[5], a[0], b[0], b[5], rng() < 0.3 ? '#6a4a38' : '#57534a'));
  }
  const back = ring(0);
  for (let k = 1; k < 5; k++) out.push(quad(back[0], back[k + 1], back[k], back[k], '#4f5b5e'));
  // 後ろ寄りの船橋、煙突、折れた柱、積み荷の枠
  const z = -len * 0.3;
  out.push(box('#a9a794', W * 1.7, H * 0.9, len * 0.1, 0, H * 1.45, z), box('#8f8e7e', W * 1.9, H * 0.45, len * 0.07, 0, H * 2.1, z), box('#2b3538', W * 1.75, H * 0.16, len * 0.072, 0, H * 2.15, z), box('#7a4a33', W * 0.5, H * 0.8, len * 0.035, 0, H * 2.2, z - len * 0.07),
    box('#6f6a5c', W * 0.1, H * 1.9, W * 0.1, 0, H * 1.9, len * 0.12), box('#6f6a5c', W * 1.3, W * 0.09, W * 0.09, 0, H * 2.5, len * 0.12),
    ...[-0.14, -0.02, 0.1].map((k) => box('#4b4a42', W * 1.2, H * 0.14, len * 0.08, 0, H * 1.06, len * (k + 0.06))));
  return out;
}
const put = (list: Geo[], x: number, y: number, z: number, turn: number, tip = 0, roll = 0) => {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tip, turn, roll, 'YXZ')).setPosition(x, y, z);
  return list.map((g) => g.applyMatrix4(m));
};

/** 塩の結晶。縁から先に育つので、どの面も中ほどが段々にくぼむ */
function crystal(b: Block): Geo[] {
  const a = b.hx;
  const tones = ['#f6f3ea', '#dcdad0', '#bdbfba', '#9aa19f'];
  const out: Geo[] = [box(tones[3], a * 1.28, a * 1.28, a * 1.28)];
  const w = a * 0.2;
  // 面ごとに、外から内へ3段の枠。1段ごとに奥へ下がる
  const turns: [number, number][] = [[0, 0], [Math.PI / 2, 0], [Math.PI, 0], [-Math.PI / 2, 0], [0, -Math.PI / 2]];
  for (const [yaw, tip] of turns) for (let k = 0; k < 3; k++) {
    const r = a - k * w;
    const d = a * (1 - k * 0.13);
    const t = a * 0.24;
    for (const [lw, lh, x, y] of [[r * 2, w, 0, r - w / 2], [r * 2, w, 0, -r + w / 2], [w, r * 2 - w * 2, r - w / 2, 0], [w, r * 2 - w * 2, -r + w / 2, 0]]) {
      out.push(paint(new THREE.BoxGeometry(lw, lh, t).translate(x, y, d - t / 2).rotateX(tip).rotateY(yaw), tones[k], 0.12));
    }
  }
  return out.map((g) => g.translate(b.x, b.h / 2, b.z));
}

/** 床。干上がった海の底。割れた泥に、塩が白く残る */
function seabed(): THREE.Mesh {
  const m = toon({ vertexColors: false, color: '#b6b09c' });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vGround;
        vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
        float soft(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i).x, h2(i + vec2(1, 0)).x, f.x), mix(h2(i + vec2(0, 1)).x, h2(i + vec2(1, 1)).x, f.x), f.y); }
        /** 割れ目までの近さ */
        float crackAt(vec2 p){
          vec2 i = floor(p), f = fract(p);
          float a = 9.0, b = 9.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(x, y);
            float d = length(g + h2(i + g) - f);
            if (d < a) { b = a; a = d; } else if (d < b) b = d;
          }
          return b - a;
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 g = vGround;
        float px = length(fwidth(g));
        float broad = soft(g * 0.018) * 0.65 + soft(g * 0.07 + 5.0) * 0.35;
        vec3 mud = mix(vec3(0.34, 0.31, 0.26), vec3(0.56, 0.52, 0.44), floor(broad * 6.0) / 6.0);
        // 塩の白。低い所に溜まる
        mud = mix(mud, vec3(0.9, 0.9, 0.86), smoothstep(0.58, 0.66, broad));
        float split = 1.0 - smoothstep(0.03, 0.08, crackAt(g / 5.5));
        mud *= 1.0 - 0.45 * split * (1.0 - smoothstep(0.12, 0.6, px));
        // 引いていった波の跡
        float ripple = sin(g.y * 0.9 + soft(g * 0.06) * 9.0);
        mud *= 1.0 - 0.1 * step(0.4, ripple) * (1.0 - smoothstep(0.2, 0.8, px));
        diffuseColor.rgb *= mud;`);
  };
  const f = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500).rotateX(-Math.PI / 2), m);
  f.receiveShadow = true;
  return f;
}

/** 床を這い、そのまま水の壁を上へ昇る筋。r に流れた長さ、g に縁からの位置を入れる */
function climbing(blocks: Block[]): THREE.Mesh {
  const pos: number[] = [];
  const col: number[] = [];
  const strip = (pts: number[][], across: number[], w: number) => {
    let run = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const v = (p: number[], s: number) => p.map((q, k) => q + across[k] * w * s);
      for (const [p, s, r] of [[a, -1, run], [a, 1, run], [b, 1, run + len], [a, -1, run], [b, 1, run + len], [b, -1, run + len]] as [number[], number, number][]) {
        pos.push(...v(p, s));
        col.push(r / 100, s * 0.5 + 0.5, 1);
      }
      run += len;
    }
  };
  blocks.forEach((b, n) => {
    if (n % 3 === 1) return;
    const s = Math.sign(b.x);
    const face = b.x - s * (b.hx + 0.12);
    const z = b.z + ((n % 5) - 2) * b.hz * 0.3;
    strip([[face - s * (14 + (n % 4) * 5), 0.06, z], [face, 0.06, z], [face, b.h, z]], [0, 0, 1], 0.9 + (n % 3) * 0.5);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.time = time;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float time;').replace('#include <color_fragment>', `
      float run = vColor.r * 100.0;
      float edge = abs(vColor.g - 0.5) * 2.0;
      float beat = fract(run / 9.0 - time * 0.9 + edge * 0.12);
      vec3 flow = mix(vec3(0.16, 0.42, 0.42), vec3(0.75, 0.93, 0.9), smoothstep(0.72, 0.98, beat));
      diffuseColor = vec4(flow, (0.5 + 0.45 * smoothstep(0.6, 1.0, beat)) * (1.0 - smoothstep(0.75, 1.0, edge)) * smoothstep(0.0, 4.0, run));`);
  };
  const mesh = new THREE.Mesh(g, m);
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;
  return mesh;
}

export function buildBrine(world: World, l: Pools, cutaway: <T extends THREE.Material>(m: T) => T): Still {
  const rng = makeRng(23);
  const group = new THREE.Group();
  const near = world.blocks.filter((b) => b.kind === 'water');
  const far = pools(l, world.radius, REACH);
  const walls = solid([...near, ...far].map(slab), water(cutaway));
  walls.name = 'walls';
  walls.castShadow = walls.receiveShadow = false;
  walls.frustumCulled = false;
  walls.renderOrder = 1;

  const hard: Geo[] = [];
  for (const b of world.blocks) if (b.kind === 'salt') hard.push(...crystal(b));
  // 船。1隻は舳先が通りへ突き出し、そこだけ乾いて錆びている。ほかは水の中
  const hero = near.find((b) => b.x > 0 && b.x < l.lane + l.half[0] + l.half[1] + 1 && Math.abs(b.z - (l.wreck + 0.5) * l.pitch[1]) < 1);
  if (hero) hard.push(...put(ship(92, rng), hero.x - hero.hx + 18, hero.h * 0.42, hero.z, -Math.PI / 2 - 0.16, 0.1, 0.12));
  [...near, ...far].forEach((b, n) => {
    if (b === hero || n % 4 !== 2 || b.hx < 24) return;
    const len = Math.min(b.hz, b.hx) * 1.5;
    hard.push(...put(ship(len, rng), b.x, b.h * (0.3 + rng() * 0.4), b.z, rng() * 6.3, (rng() - 0.5) * 0.5, (rng() - 0.5) * 0.7));
  });
  const wrecks = solid(hard, toon({ side: THREE.DoubleSide }));
  wrecks.frustumCulled = false;
  group.add(seabed(), wrecks, walls, climbing([...near, ...far]));
  return { group, update: (t) => void (time.value = t) };
}
