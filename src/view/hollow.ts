import * as THREE from 'three';
import { makeRng } from '../core/math';
import type { World } from '../core/world';
import { climbing, crystal, hull, put, salty, seabed, ship, slab, time, water, wet } from './brine';
import type { Factory } from './factory';
import { solid } from './shapes';

type Geo = THREE.BufferGeometry;

/** 天井。上に積まれた水の底。揺れる網目の光が差し、奥ほど暗い */
function above(y: number, r: number): THREE.Mesh {
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.time = time;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRoof;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoof = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float time; varying vec2 vRoof;').replace('#include <color_fragment>', `
      vec2 q = vRoof;
      // 積んだ1区画ごとの継ぎ目
      vec2 cell = abs(fract(q / 32.0) - 0.5);
      float seam = smoothstep(0.478, 0.492, max(cell.x, cell.y));
      float broad = sin(q.x * 0.05 + time * 0.1) * sin(q.y * 0.043 - time * 0.08) * 0.5 + 0.5;
      vec3 c = mix(vec3(0.008, 0.05, 0.062), vec3(0.04, 0.2, 0.2), floor(broad * 6.0) / 6.0);
      float net = abs(sin(q.x * 0.26 + sin(q.y * 0.21 + time * 0.5) * 1.5)) + abs(sin(q.y * 0.24 - time * 0.36 + sin(q.x * 0.19) * 1.6));
      c += vec3(0.16, 0.42, 0.38) * (1.0 - smoothstep(0.12, 0.3, net)) * (0.35 + 0.65 * broad);
      c = mix(c, vec3(0.004, 0.03, 0.04), seam * 0.75);
      diffuseColor = vec4(c, 1.0);`);
  };
  const o = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateX(Math.PI / 2).translate(0, y, 0), m);
  o.frustumCulled = false;
  return o;
}

/** 丸い部屋を囲む水の壁。内側だけを見せる */
function round(R: number, h: number): Geo {
  const n = 56;
  const rows = [0, 1.5, h * 0.25, h * 0.6, h];
  const [pos, nor, col]: number[][] = [[], [], []];
  for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < n; i++) for (const [q, j] of [[k, i], [k + 1, i + 1], [k + 1, i], [k, i], [k, i + 1], [k + 1, i + 1]]) {
    const a = (j / n) * Math.PI * 2;
    // 裾は、重みで内側へわずかにふくらむ
    const r = R + (q === 0 ? 1 : q === 1 ? -0.5 : q === 2 ? 0.4 : 1);
    pos.push(Math.sin(a) * r, rows[q], Math.cos(a) * r);
    nor.push(-Math.sin(a), 0, -Math.cos(a));
    col.push(1, rows[q] / h, 1);
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list] of [['position', pos], ['normal', nor], ['color', col]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  return g;
}

/**
 * 積み残し。水の塊の中に残った、四角い隙間。壁も床の上の天井も水で、向こうは暗い。
 * 人の建物ではないので、明かりも扉も無い。上から差す光だけが動く
 */
export function buildHollow(world: World, seed: number, cutaway: <T extends THREE.Material>(m: T) => T): Factory {
  const rng = makeRng(seed);
  const group = new THREE.Group();
  const top = world.ceiling!;
  const blocks = world.blocks.filter((b) => b.kind === 'water');
  const tall = blocks.filter((b) => b.h > top);
  // 壁に囲まれていない部屋は、まわりを丸い水の壁で閉じる
  const open = blocks.length < 12;
  const walls = solid([...blocks.map(slab), ...(open ? [round(world.radius + 2, top + 1)] : [])], water(cutaway));
  walls.name = 'walls';
  walls.castShadow = walls.receiveShadow = walls.frustumCulled = false;
  walls.renderOrder = 1;
  group.add(seabed(), wet(blocks), above(top, world.radius + 34), walls);

  const salt: Geo[] = [];
  const at = (x: number, z: number, a: number) => salt.push(...crystal({ x, z, hx: a, hz: a, h: a * 1.8 }, rng));
  if (open) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.35;
      at(Math.sin(a) * (world.radius + 1), Math.cos(a) * (world.radius + 1), 1.2 + rng() * 1.6);
    }
  } else for (const b of tall) if (Math.hypot(b.x, b.z) < 95 && rng() < 0.45) at(b.x + b.hx * (rng() < 0.5 ? 1 : -1), b.z + (rng() - 0.5) * b.hz, 0.7 + rng() * 0.9);
  const crust = solid(salt, salty());
  crust.frustumCulled = crust.receiveShadow = false;
  group.add(crust, climbing(tall));
  if (!open) {
    // どかすときに一緒に持ち上がった船。天井の水から、舳先だけが下りてきている
    const wreck = solid([...put(ship(74), 42, 30, -52, 2.4, 0.62, 0.2), ...put(ship(58), -56, 27, 40, 0.5, 0.5, -0.3)], hull());
    wreck.frustumCulled = wreck.receiveShadow = false;
    group.add(wreck);
  }
  return { group, update: (t) => void (time.value = t) };
}
