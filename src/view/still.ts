import * as THREE from 'three';
import { makeRng } from '../core/math';
import { plates, type Lattice } from '../core/lattice';
import type { World } from '../core/world';
import { paint, solid, toon } from './shapes';

/**
 * 作り替えの終わった土地。工場が自分のために整えた景色で、人のための物は何も無い。
 * 本当は真っ暗で、見えている色は、マガネが温度を色に置き換えた物。熱は板を昇って空へ捨てられる。
 * 頂点の色は、色ではなく次の3つを入れて使う。r は動く組（0 は動かない）、g は下からの高さの割合、b は下から熱を受ける割合
 */
type Geo = THREE.BufferGeometry;
export interface Still { group: THREE.Group; update(time: number, player?: { x: number; y: number; z: number }): void }

const time = { value: 0 };
/** 自機の熱（0〜1）と、床に機械が集まっている所（x、z、進み具合。0 なら無し） */
const heat = { value: 0 };
const gather = { value: new THREE.Vector3() };
export function feelHeat(level: number, at: { x: number; z: number } | null, k: number, dt: number) {
  heat.value = level;
  // 床へ戻る所にも、しばらく光を残す
  if (!at && ebb.left > 0) { at = ebb; k = ebb.left / ebb.time; }
  ebb.left -= dt;
  gather.value.set(at?.x ?? 0, at?.z ?? 0, at ? Math.max(0.01, k) : 0);
}
const ebb = { x: 0, z: 0, left: 0, time: 1 };
/** 機械が床へ戻り始めた */
export function sinkInto(pos: { x: number; z: number }, time: number) {
  Object.assign(ebb, { x: pos.x, z: pos.z, left: time, time });
}
/** 板の並びを続ける先と、宙の塊の置き方 */
const REACH = 760;
const MASS = { x: 190, z: 170, from: 250, step: 85, size: [64, 9, 46] };
/** 動く組の数と、動く高さ、ひと回りの秒数 */
const TEAMS = 5;

const HEAT = `
  uniform float time;
  vec3 heatOf(float t){
    vec3 c = mix(vec3(0.9, 0.36, 0.1), vec3(0.34, 0.05, 0.1), smoothstep(0.0, 0.025, t));
    c = mix(c, vec3(0.06, 0.022, 0.085), smoothstep(0.015, 0.09, t));
    c = mix(c, vec3(0.018, 0.024, 0.06), smoothstep(0.07, 0.3, t));
    return mix(c, vec3(0.008, 0.012, 0.03), smoothstep(0.4, 1.0, t));
  }`;

/** 板と塊。光は太陽と熱だけで、空気が無いので影の側はまわり込まない */
function skin(cutaway: <T extends THREE.Material>(m: T) => T): THREE.Material {
  const m = cutaway(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const cut = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    cut.call(m, sh, r);
    sh.uniforms.time = time;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float time; varying vec3 vFace;')
      .replace('vAt = position;', `
        // 組ごとに、長く止まってから、いっせいに位置を変える
        float turn = time / 26.0 + color.r * 7.0;
        float goal = mix(sin(floor(turn) * 2.4 + color.r * 40.0), sin(floor(turn + 1.0) * 2.4 + color.r * 40.0), smoothstep(0.78, 1.0, fract(turn)));
        transformed.y += step(0.01, color.r) * goal * 34.0;
        vAt = transformed; vFace = normal;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vFace;${HEAT}`)
      .replace('#include <color_fragment>', `
        float t = vColor.g;
        float side = abs(vFace.x) > 0.5 ? vAt.z : vAt.x;
        vec3 col = mix(vec3(0.012, 0.015, 0.035), heatOf(t), vColor.b);
        // 限られた細い筋だけを、熱がゆっくり昇っていく
        float lane = floor(side / 4.25);
        float pick = fract(sin(lane * 12.9898 + floor(vAt.x) * 4.1) * 43758.5);
        float climb = fract(vAt.y / 150.0 - time * 0.04 + pick * 17.0);
        float band = smoothstep(0.0, 0.015, climb) * smoothstep(0.3, 0.015, climb) * step(0.86, pick);
        float thin = step(abs(fract(side / 4.25) - 0.5), 0.09);
        col += vec3(0.75, 0.2, 0.1) * band * thin * (1.0 - t * 0.8) * vColor.b;
        // 太陽。白くて硬い
        col += vec3(0.17, 0.2, 0.25) * max(dot(vFace, vec3(0.48, 0.7, 0.54)), 0.0);
        // 同じ区画の継ぎ目。遠くでは消してちらつきを防ぐ
        vec2 g = vec2(side / 8.5, vAt.y / 5.5);
        vec2 px = fwidth(g);
        vec2 seam = step(vec2(0.975, 0.96), fract(g)) * (1.0 - smoothstep(0.04, 0.16, px));
        col *= 1.0 - 0.5 * max(seam.x, seam.y) * step(abs(vFace.y), 0.5);
        // いちばん上の縁は冷えきっている
        col += vec3(0.16, 0.27, 0.42) * smoothstep(0.988, 0.995, t) * vColor.b;
        diffuseColor.rgb = col;`);
  };
  return m;
}

/** 頂点の色に、動く組と高さと熱を書き込む */
function slab(w: number, h: number, d: number, x: number, y: number, z: number, team = 0, heat = 1): Geo {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  g.deleteAttribute('uv');
  g.translate(x, y + h / 2, z);
  const p = g.getAttribute('position');
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.set([team / 10, (p.getY(i) - y) / h, heat], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** 床。整った升目で、熱い物が乗るとその升だけが反応する */
function floorOf(cutTo: { value: THREE.Vector3 }): THREE.Mesh {
  const m = toon({ vertexColors: false, color: '#23263a' });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { time, cutTo, heat, gather });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vGround; uniform vec3 cutTo, gather; uniform float heat;${HEAT}
        float odd(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec2 g = vGround / 4.0;
        vec2 id = floor(g);
        float px = length(fwidth(g));
        vec2 e = abs(fract(g) - 0.5);
        float seam = step(0.475, max(e.x, e.y)) * (1.0 - smoothstep(0.05, 0.3, px));
        // 8升ごとの太い筋。こちらには熱が流れている
        vec2 big = abs(fract(g / 8.0) - 0.5);
        float vein = step(0.49, max(big.x, big.y)) * (1.0 - smoothstep(0.3, 1.6, px));
        float flow = 0.45 + 0.55 * smoothstep(0.5, 1.0, sin((vGround.x + vGround.y) * 0.05 - time * 0.9));
        diffuseColor.rgb *= (0.82 + 0.18 * odd(id) * (1.0 - smoothstep(0.1, 0.5, px))) * (1.0 - seam * 0.55);
        totalEmissiveRadiance += vec3(0.42, 0.09, 0.06) * vein * flow;
        // 自機の熱に気づいた升。冷えていれば、高く飛ぶと届かない
        float gap = length((id + 0.5) * 4.0 - cutTo.xz);
        // 熱いほど広く、明るく、速く波打つ。冷えていれば足元の数升だけ
        float reach = 10.0 + 62.0 * pow(heat, 1.5);
        float warm = smoothstep(reach, reach * 0.25, gap + odd(id + 3.0) * 9.0) * mix(smoothstep(26.0, 6.0, cutTo.y), 1.0, heat);
        float wave = sin(gap * 0.32 - time * (1.2 + heat * 7.0) + odd(id) * 2.2);
        totalEmissiveRadiance += mix(vec3(0.34, 0.08, 0.04), vec3(1.0, 0.36, 0.1), heat * heat) * warm * (0.62 + 0.38 * wave) * (1.0 - seam);
        // 機械が組み上がる所へ、升の光が集まっていく
        vec2 to = abs((id + 0.5) * 4.0 - gather.xy);
        float ring = max(to.x * 0.62, to.y);
        float pull = (1.0 - gather.z) * 30.0;
        float lit = step(0.001, gather.z) * max(step(ring, 7.0) * gather.z, smoothstep(5.0, 0.0, abs(ring - pull)) * step(ring, 32.0));
        totalEmissiveRadiance += vec3(1.3, 0.62, 0.22) * lit * (1.0 - seam * 0.7);`);
  };
  const f = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800).rotateX(-Math.PI / 2), m);
  f.receiveShadow = true;
  return f;
}

/** 使い終わって放置された古い炉。この土地で1つだけ、錆びて欠けた物 */
function relic({ z, r, h }: Lattice['relic']): THREE.Mesh {
  const rng = makeRng(7);
  const sides = 40;
  const rows = 12;
  const tones = ['#857a6e', '#7c573f', '#6c6259', '#8f5a38'];
  const at = (i: number, k: number) => {
    const t = k / rows;
    const w = r * (0.62 + 0.38 * ((t - 0.7) / 0.7) ** 2);
    const a = (i / sides) * Math.PI * 2;
    return [Math.sin(a) * w, t * h, z + Math.cos(a) * w];
  };
  // 縁は欠け落ち、ところどころに穴が開いている
  const broken = Array.from({ length: sides }, (_, i) => rows - Math.round(1.4 + 1.5 * Math.sin(i * 0.5 + 2) + rng() * 1.6));
  const geos: Geo[] = [];
  for (let i = 0; i < sides; i++) for (let k = 0; k < broken[i]; k++) {
    if (k > 1 && rng() < 0.05) continue;
    const [a, b, c, d] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    geos.push(paint(g, tones[Math.floor(rng() * tones.length)], 0.15));
  }
  // 崩れて積もった分
  for (let i = 0; i < 60; i++) {
    const a = rng() * 6.3;
    const s = 3 + rng() * 9;
    const q = r * (0.95 + rng() * 0.35);
    geos.push(paint(new THREE.BoxGeometry(s, s * 0.6, s * 0.8).rotateY(rng() * 3).translate(Math.sin(a) * q, s * 0.2, z + Math.cos(a) * q), tones[i % 4]));
  }
  const m = solid(geos, toon({ side: THREE.DoubleSide }));
  m.castShadow = false;
  return m;
}

export function buildStill(world: World, l: Lattice, cutaway: <T extends THREE.Material>(m: T) => T, cutTo: { value: THREE.Vector3 }): Still {
  const group = new THREE.Group();
  const geos = world.blocks.map((b) => slab(b.hx * 2, b.h, b.hz * 2, b.x, 0, b.z));
  // 届かない先の板は、ときどき列ごと高さを変える。根元が見えないよう、下へ長く埋めておく
  for (const b of plates(l, world.radius, REACH)) {
    const team = 1 + (Math.abs(Math.round(b.x / l.pitch[0])) % TEAMS);
    geos.push(slab(b.hx * 2, b.h, b.hz * 2, b.x, 0, b.z, Math.abs(b.x) < 90 ? 0 : team));
  }
  // 支えも無く宙に並ぶ塊
  for (let i = -4; i <= 4; i++) for (let k = -3; k <= 4; k++) {
    const y = MASS.from + ((Math.abs(i) + Math.abs(k) * 2) % 3) * MASS.step;
    const [w, h, d] = MASS.size;
    for (let n = 0; n < 3; n++) geos.push(slab(w, h, d, i * MASS.x, y + n * h * 1.5, k * MASS.z, 0, 0.02));
  }
  const walls = solid(geos, skin(cutaway));
  walls.name = 'walls';
  walls.castShadow = walls.receiveShadow = false;
  walls.frustumCulled = false;
  group.add(walls, floorOf(cutTo), relic(l.relic));
  return { group, update: (t) => void (time.value = t) };
}
