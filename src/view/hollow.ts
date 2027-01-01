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
  // 主の部屋は、1枚の長い壁4つで囲む。塩は壁の裾に付ける
  const lair = blocks.length < 12;
  const walls = solid(blocks.map(slab), water(cutaway));
  walls.name = 'walls';
  walls.castShadow = walls.receiveShadow = walls.frustumCulled = false;
  walls.renderOrder = 1;
  group.add(seabed(), wet(blocks), above(top, world.radius + 34), walls);

  const salt: Geo[] = [];
  const at = (x: number, z: number, a: number) => salt.push(...crystal({ x, z, hx: a, hz: a, h: a * 1.8 }, rng));
  if (lair) {
    const r = blocks[2].x < 0 ? -blocks[2].x - blocks[2].hx : 0;
    for (let i = 0; i < 12; i++) {
      const k = (rng() - 0.5) * 1.7 * r;
      const s = i % 2 ? r : -r;
      if (i % 4 > 1) at(s, k, 0.9 + rng() * 1.4);
      else if (Math.abs(k) > 12) at(k, s, 0.9 + rng() * 1.4);
    }
  } else for (const b of tall) if (Math.hypot(b.x, b.z) < 95 && rng() < 0.45) at(b.x + b.hx * (rng() < 0.5 ? 1 : -1), b.z + (rng() - 0.5) * b.hz, 0.7 + rng() * 0.9);
  const crust = solid(salt, salty());
  crust.frustumCulled = crust.receiveShadow = false;
  group.add(crust, climbing(tall));
  if (!lair) {
    // どかすときに一緒に持ち上がった船。天井の水から、舳先だけが下りてきている
    const wreck = solid([...put(ship(74), 42, 30, -52, 2.4, 0.62, 0.2), ...put(ship(58), -56, 27, 40, 0.5, 0.5, -0.3)], hull());
    wreck.frustumCulled = wreck.receiveShadow = false;
    group.add(wreck);
  }
  return { group, update: (t) => void (time.value = t) };
}
