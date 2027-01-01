import * as THREE from 'three';
import { makeRng } from '../core/math';
import { pools, wreckOf, type Pools } from '../core/lattice';
import type { Block, World } from '../core/world';
import { box, paint, solid, toon } from './shapes';
import type { Still } from './still';

/**
 * 海の水をどけて積み上げた土地。水は部品を傷めるので、陸から集め、四角く積んで放ってある。
 * 器は無い。中には、どかすときに一緒に持ち上がった船が沈んだまま見える。
 * 見慣れない物は3つだけ：立っている水、上へ流れる筋、同じ形に育った塩
 */
type Geo = THREE.BufferGeometry;
/** 水の揺れの時計。水の中の部屋（hollow.ts）も同じ物を進める */
export const time = { value: 0 };
/** 舳先が水から出ている所 */
const pierced = { value: new THREE.Vector3(0, -999, 0) };
const REACH = 640;

/** 水の塊。頂点の色の g に下からの高さの割合を入れる */
export function water(cutaway: <T extends THREE.Material>(m: T) => T): THREE.Material {
  const m = cutaway(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true }));
  const cut = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    cut.call(m, sh, r);
    Object.assign(sh.uniforms, { time, pierced });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFace;').replace('vAt = position;', 'vAt = position; vFace = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFace; uniform float time; uniform vec3 pierced;')
      .replace('#include <color_fragment>', `
        float t = vColor.g;
        vec3 eye = normalize(cameraPosition - vAt);
        vec3 face = normalize(vFace);
        float graze = 1.0 - abs(dot(eye, face));
        float flat_ = smoothstep(0.55, 0.95, face.y);
        // 上の面。細かい波が2方向から重なる
        vec2 q = vAt.xz;
        float swell = sin(q.x * 0.32 + time * 0.9 + sin(q.y * 0.21) * 1.6) + sin(q.y * 0.41 - time * 0.7 + sin(q.x * 0.17) * 1.9) + 0.6 * sin((q.x + q.y) * 0.9 + time * 1.7);
        vec3 sea = mix(vec3(0.03, 0.17, 0.19), vec3(0.09, 0.33, 0.33), smoothstep(-1.2, 1.4, swell));
        sea = mix(sea, vec3(0.62, 0.78, 0.76), step(1.75, swell) * 0.75);
        // 横の面。上ほど明るく、底は暗い。数段に分けて、ドットの絵にそろえる
        float side = abs(face.x) > abs(face.z) ? vAt.z : vAt.x;
        float deep = floor((t + 0.025 * sin(side * 0.13 + time * 0.3) + 0.012 * sin(side * 0.47 - time * 0.5)) * 10.0) / 10.0;
        vec3 wall = mix(vec3(0.006, 0.026, 0.04), vec3(0.03, 0.2, 0.2), deep * deep);
        // 上から差す光の筋
        float lean = side + vAt.y * 0.22;
        float ray = sin(lean * 0.19 + time * 0.16) * sin(lean * 0.071 - time * 0.11);
        wall += vec3(0.05, 0.17, 0.15) * smoothstep(0.25, 0.9, ray) * t * t;
        // 揺れが側面に映す、細い網目の光
        float net = abs(sin(side * 0.33 + sin(vAt.y * 0.3 + time * 0.6) * 1.3)) + abs(sin(vAt.y * 0.37 - time * 0.4 + sin(side * 0.25) * 1.4));
        wall += vec3(0.05, 0.14, 0.13) * (1.0 - smoothstep(0.1, 0.22, net)) * (0.25 + 0.75 * t);
        // 舳先が突き抜けた所から広がる輪
        vec2 cut_ = abs(vec2(vAt.z - pierced.z, vAt.y - pierced.y)) - vec2(5.0, 4.0);
        float gap = length(max(cut_, 0.0)) + min(max(cut_.x, cut_.y), 0.0);
        float near_ = step(abs(vAt.x - pierced.x), 3.0) * smoothstep(11.0, 2.0, gap);
        float torn = smoothstep(-0.3, 0.9, sin(atan(vAt.y - pierced.y, vAt.z - pierced.z) * 3.0 + gap * 0.25) + 0.5);
        wall += vec3(0.17, 0.3, 0.29) * near_ * torn * step(0.6, sin(gap * 1.5 - time * 2.0));
        // 丸く張った縁と角に、空が映る
        wall += vec3(0.16, 0.34, 0.33) * smoothstep(0.1, 0.5, face.y) * (1.0 - flat_);
        wall = mix(wall, vec3(0.3, 0.42, 0.42), pow(graze, 3.5) * 0.6);
        vec3 col = mix(wall, sea + graze * vec3(0.12, 0.16, 0.16), flat_);
        float solidness = mix(mix(0.985, 0.68, smoothstep(0.05, 0.6, t)) + graze * 0.2, 0.95, flat_);
        diffuseColor = vec4(col, min(solidness, 0.985));`);
  };
  return m;
}

/** 水の塊。器が無いので角は丸く張り、重みで裾がわずかにふくらむ */
export function slab(b: Block): Geo {
  const corner = 5;
  const per = 5;
  const ring = (inset: number, y: number) => {
    const out: number[][] = [];
    const r = corner + Math.max(0, inset) * 0.4;
    for (const [sx, sz, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= per; i++) {
      const a = (from + i / per) * (Math.PI / 2);
      out.push([b.x + sx * (b.hx - inset - r) + Math.cos(a) * r, y, b.z + sz * (b.hz - inset - r) + Math.sin(a) * r]);
    }
    return out;
  };
  const { h } = b;
  const rings = [ring(0.5, 0), ring(-0.7, 1.2), ring(-0.5, 4), ring(0, h * 0.25), ring(0.15, h - 4), ring(0.5, h - 1.8), ring(1.5, h - 0.6), ring(3.2, h)];
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const n = rings[0].length;
  const out = (k: number, i: number): number[] => {
    // 面の向きは、角では横へ、上の縁では上へなだらかに回す
    const at = Math.floor(i / (per + 1));
    const a = (at + (i % (per + 1)) / per) * (Math.PI / 2);
    const up = [0, 0, 0, 0, 0, 0.25, 0.7, 1][k];
    const m = Math.sqrt(1 - up * up);
    return [Math.cos(a) * m, up, Math.sin(a) * m];
  };
  const tri = (list: [number, number][]) => { for (const [k, i] of list) { pos.push(...rings[k][i % n]); nor.push(...out(k, i % n)); col.push(1, rings[k][0][1] / h, 1); } };
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) tri([[k, i], [k + 1, i], [k + 1, i + 1], [k, i], [k + 1, i + 1], [k, i + 1]]);
  const top = rings[rings.length - 1];
  for (let i = 0; i < n; i++) {
    for (const p of [[b.x, h, b.z], top[(i + 1) % n], top[i]]) { pos.push(...p); nor.push(0, 1, 0); col.push(1, 1, 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
/** 裾のまわりの濡れた床。外へ行くほど乾く。r が 0 で水際、1 で乾いた所 */
export function wet(blocks: Block[]): THREE.Mesh {
  const pos: number[] = [];
  const col: number[] = [];
  for (const b of blocks) {
    const ring = (o: number) => Array.from({ length: 32 }, (_, i) => {
      const at = Math.floor(i / 8);
      const a = (at + (i % 8) / 7) * (Math.PI / 2);
      const r = 5 + o;
      return [b.x + (at === 0 || at === 3 ? 1 : -1) * (b.hx - 5) + Math.cos(a) * r, 0.05, b.z + (at < 2 ? 1 : -1) * (b.hz - 5) + Math.sin(a) * r];
    });
    const [p, q] = [ring(-3), ring(9)];
    for (let i = 0; i < 32; i++) {
      const j = (i + 1) % 32;
      for (const [v, t] of [[p[i], 0], [p[j], 0], [q[j], 1], [p[i], 0], [q[j], 1], [q[i], 1]] as [number[], number][]) { pos.push(...v); col.push(t, 0, 0); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.time = time;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float time; varying vec2 vGround;').replace('#include <color_fragment>', `
      float ragged = (sin(vGround.x * 0.19) + sin(vGround.y * 0.17 + 1.0)) * 0.02 * smoothstep(0.25, 0.6, vColor.r);
      float r = vColor.r + ragged;
      float shore = 0.31 + 0.02 * sin(time * 0.8 + vGround.x * 0.2 + vGround.y * 0.17);
      float foam = smoothstep(0.035, 0.0, abs(r - shore));
      diffuseColor = vec4(mix(vec3(0.07, 0.075, 0.06), vec3(0.72, 0.85, 0.82), foam), max(foam * 0.75, 0.62 * (1.0 - smoothstep(0.5, 0.92, r))));`);
  };
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  return mesh;
}

/** 船の塗り。錆は細かい粒で、上から下へ垂れる */
export function hull(): THREE.Material {
  const m = toon({ side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vAt;
        float spot(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
        float blur(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(spot(i), spot(i + vec2(1, 0)), f.x), mix(spot(i + vec2(0, 1)), spot(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        // 30cmの粒にそろえる
        vec3 w = floor(vAt / 0.3) * 0.3;
        float along = w.x + w.z;
        float drip = blur(vec2(along * 0.9, w.y * 0.1)) * 0.6 + blur(vec2(along * 2.6, w.y * 0.22 + 9.0)) * 0.4;
        float patch_ = blur(vec2(along * 0.16, w.y * 0.3)) * 0.65 + blur(vec2(along * 0.7, w.y * 0.8)) * 0.35;
        float rust = drip * 0.55 + patch_ * 0.55;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.27, 0.085, 0.032), smoothstep(0.54, 0.6, rust) * 0.8);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.09, 0.035, 0.02), smoothstep(0.66, 0.7, rust) * 0.85);`);
  };
  return m;
}

/** 船。船首は +Z。len は全長、錆は hull の材質が描く */
export function ship(len: number): Geo[] {
  const W = len * 0.085;
  const H = len * 0.12;
  const n = 30;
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
  const out: Geo[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b] = [ring(i), ring(i + 1)];
    for (let k = 0; k < 5; k++) {
      out.push(quad(a[k], a[k + 1], b[k + 1], b[k], k === 0 || k === 4 ? '#5d6f74' : '#7a3a2c'));
    }
    out.push(quad(a[5], a[0], b[0], b[5], '#57534a'));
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
export const put = (list: Geo[], x: number, y: number, z: number, turn: number, tip = 0, roll = 0) => {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tip, turn, roll, 'YXZ')).setPosition(x, y, z);
  return list.map((g) => g.applyMatrix4(m));
};

/** 面を取った立方体。角のそろった結晶1つ */
function cube(a: number, tone: string, x: number, y: number, z: number): Geo {
  const g = new THREE.BoxGeometry(a * 2, a * 2, a * 2, 3, 3, 3);
  const p = g.getAttribute('position');
  const c = a * 0.86;
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)];
    // 格子の線を縁へ寄せ、縁と角だけを落とす
    const q = v.map((n) => (Math.abs(n) > a * 0.9 ? Math.sign(n) * a : Math.sign(n) * c));
    const out = q.filter((n) => Math.abs(n) === a).length;
    const k = out === 3 ? a * 0.9 : out === 2 ? a * 0.94 : a;
    p.setXYZ(i, ...(q.map((n) => (Math.abs(n) === a ? Math.sign(n) * k : n)) as [number, number, number]));
  }
  return paint(g.translate(x, y, z), tone, 0.34);
}
/** 塩の質感。半ば透けて、面に沿った割れ目の筋と、内側の濁りが見える */
export function salty(): THREE.Material {
  const m = toon({ color: '#cfc4bc' });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vFace = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vAt, vFace;
        float speck(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 n = abs(vFace);
        vec2 w = n.y > 0.7 ? vAt.xz : n.x > n.z ? vAt.zy : vAt.xy;
        float px = length(fwidth(w));
        float clear_ = 1.0 - smoothstep(0.05, 0.25, px);
        // 割れ目。面の向きにそろった、長さのまちまちな筋
        vec2 a = vec2(floor(w.x / 0.9), floor(w.y / 0.42));
        vec2 b = vec2(floor(w.x / 0.36), floor(w.y / 1.1));
        float line = step(0.66, speck(a)) * step(0.86, fract(w.y / 0.42)) + step(0.74, speck(b + 7.0)) * step(0.84, fract(w.x / 0.36));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.69, 0.7), min(line, 1.0) * clear_);
        // 中の濁り。板ごとに濃さが違う
        float haze = speck(floor(w / vec2(1.7, 1.3)) + 3.0);
        diffuseColor.rgb *= mix(vec3(0.8, 0.84, 0.86), vec3(1.05, 1.0, 0.97), haze);
        diffuseColor.rgb *= 0.72 + 0.28 * smoothstep(0.0, 5.0, vAt.y);`);
  };
  return m;
}
/** 塩の群れ。1つの大きな結晶から、向きのそろった小さな結晶が食い込み合って育つ */
export function crystal(b: Block, rng: () => number): Geo[] {
  const a = b.hx;
  const tones = ['#f3ece4', '#e9d8d0', '#dfe3e0', '#cfc6c0', '#f7f5ef'];
  const tone = () => tones[Math.floor(rng() * tones.length)];
  const out = [cube(a, tones[0], 0, 0, 0).rotateY((rng() - 0.5) * 0.5).rotateZ((rng() - 0.5) * 0.16).translate(b.x, a * 0.72, b.z)];
  const n = 16 + Math.floor(rng() * 9);
  for (let i = 0; i < n; i++) {
    const r = a * (0.12 + rng() ** 1.7 * 0.5);
    const turn = Math.floor(rng() * 4) * (Math.PI / 2);
    // 親の面に半分以上食い込ませるか、床に埋める。浮かせない
    const loose = rng() < 0.45;
    const side = loose ? a * (1.1 + rng() * 0.7) : a + r * (rng() * 0.5 - 0.15);
    const along = (rng() - 0.5) * a * 2;
    const top = !loose && rng() < 0.4;
    const y = loose ? r * (0.25 + rng() * 0.3) : top ? a * 1.8 + r * (rng() * 0.5 - 0.3) : rng() * a * 1.3;
    const [x, z] = top ? [(rng() - 0.5) * a * 1.6, (rng() - 0.5) * a * 1.6] : [Math.cos(turn) * side - Math.sin(turn) * along, Math.sin(turn) * side + Math.cos(turn) * along];
    const lean = loose ? 0.9 : 0.22;
    out.push(cube(r, tone(), 0, 0, 0).rotateX((rng() - 0.5) * lean).rotateY((rng() - 0.5) * lean * 2).rotateZ((rng() - 0.5) * lean).translate(b.x + x, y, b.z + z));
  }
  // 足元に吹いた塩。縁はちぎれ、外ほど薄く低い
  const skirt = new THREE.CircleGeometry(1, 40, 0, Math.PI * 2).rotateX(-Math.PI / 2);
  const p = skirt.getAttribute('position');
  for (let i = 1; i < p.count; i++) {
    const t = Math.atan2(p.getZ(i), p.getX(i));
    const q = a * (1.75 + 0.35 * Math.sin(t * 3 + b.z) + 0.25 * Math.sin(t * 7 + b.x) + 0.12 * Math.sin(t * 17));
    p.setXYZ(i, Math.cos(t) * q, 0.07, Math.sin(t) * q);
  }
  p.setXYZ(0, 0, 0.35, 0);
  out.push(paint(skirt.translate(b.x, 0, b.z), '#d8d2c4', 0));
  return out;
}

/** 床。干上がった海の底。割れた泥に、塩が白く残る */
export function seabed(): THREE.Mesh {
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
export function climbing(blocks: Block[]): THREE.Mesh {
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
    const face = b.x - s * (b.hx + 0.9);
    const z = b.z + ((n % 5) - 2) * b.hz * 0.3;
    strip([[face - s * (14 + (n % 4) * 5), 0.06, z], [face, 0.06, z], [face, b.h - 2, z]], [0, 0, 1], 1.5 + (n % 3) * 0.6);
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
      // 太さの違う流れが、別々の速さで昇る
      float a = sin(run * 0.5 - time * 4.2 + sin(vColor.g * 9.0) * 1.2);
      float b = sin(run * 0.23 - time * 2.6 + vColor.g * 5.0);
      float c = sin(vColor.g * 26.0 + sin(run * 0.3 - time * 2.0) * 1.5);
      float lit = smoothstep(0.5, 1.5, a * 0.6 + b * 0.5 + c * 0.55);
      float width = 0.78 + 0.18 * sin(run * 0.4 - time * 3.0);
      diffuseColor = vec4(mix(vec3(0.1, 0.33, 0.34), vec3(0.7, 0.9, 0.87), lit), (0.45 + 0.45 * lit) * (1.0 - smoothstep(width - 0.2, width, edge)) * smoothstep(0.0, 5.0, run));`);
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
  const ships: Geo[] = [];
  for (const b of world.blocks) if (b.kind === 'salt') hard.push(...crystal(b, rng));
  // 船。1隻は舳先が通りへ突き出し、そこだけ乾いて錆びている。ほかは水の中
  const hero = wreckOf(l, near);
  if (hero) {
    pierced.value.set(hero.x - hero.hx, hero.h * 0.42 + 8, hero.z);
    ships.push(...put(ship(92), hero.x - hero.hx + 18, hero.h * 0.42, hero.z, -Math.PI / 2 - 0.16, 0.1, 0.12));
  }
  [...near, ...far].forEach((b, n) => {
    if (b === hero || n % 4 !== 2 || b.hx < 24) return;
    const len = Math.min(b.hz, b.hx) * 1.75;
    // 沈む途中の姿で残る。水平だと、海に浮く船に見えてしまう
    const s = rng() < 0.5 ? -1 : 1;
    ships.push(...put(ship(len), b.x, b.h * (0.34 + rng() * 0.22), b.z, rng() * 6.3, s * (0.45 + rng() * 0.45), (rng() - 0.5) * 1.5));
  });
  const crust = solid(hard, salty());
  const wrecks = solid(ships, hull());
  for (const m of [crust, wrecks]) m.frustumCulled = false;
  // 薄い板が自分に落とす影は乱れるので、受けない
  crust.receiveShadow = wrecks.receiveShadow = false;
  group.add(seabed(), wet([...near, ...far]), crust, wrecks, walls, climbing([...near, ...far]));
  return { group, update: (t) => void (time.value = t) };
}
