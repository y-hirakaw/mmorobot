import type * as THREE from 'three';
import type { Rig, Shape, Side } from './frame';
import { cable, disc, flip, loft, move, pair, shell, slab, type Tone } from './sculpt';

/** 握りの付いた武器を、こぶしごと持たせる。up と ahead は握りから見た銃の位置 */
export function held(r: Rig, S: Shape, q: Side, gun: THREE.BufferGeometry, up: number, ahead: number, muzzle: number) {
  const L = S.limb;
  r.geo[`hand${q}`] = [loft('frame', [{ y: -0.12 * L, w: 0.2 * L, f: 0.1 * L }, { y: 0.04, w: 0.22 * L, f: 0.12 * L }])];
  const fist = [
    loft('dark', [{ y: -0.2 * L, w: 0.12, f: 0.09 }, { y: up, w: 0.13, f: 0.1 }]),
    loft('frame', [{ y: -0.15 * L, w: 0.24 * L, f: 0.06 * L, b: 0.15 * L }, { y: 0.14 * L, w: 0.26 * L, f: 0.06 * L, b: 0.16 * L }]),
    ...[0, 1, 2, 3].map((i) => move(loft('metal', [{ y: -0.12 * L, w: 0.07 * L, f: 0.06 * L, e: 3 }, { y: 0.12 * L, w: 0.07 * L, f: 0.06 * L, e: 3 }], 8), 0, (0.11 - i * 0.075) * L, 0.1 * L, 0, 0, Math.PI / 2)),
    move(slab('sub', [[-0.12, 0.13], [0.1, 0.13], [0.12, -0.12], [-0.1, -0.14]].map(([x, y]) => [x * L, y * L]), 0.05), 0.12 * L, 0, -0.03 * L, 0, Math.PI / 2),
  ];
  r.add(`grip${q}`, ...(q === 'R' ? fist.map(flip) : fist), move(gun, 0, up, ahead));
  r.hold[q] = q === 'R' ? 'gun' : 'cannon';
  r.muzzles[q] = [0, up, muzzle + ahead];
}

/** 機械から奪った腕を、ひじから先に継ぐ。色は元の持ち主のまま */
export function stolenArm(r: Rig, S: Shape, q: Side, k = 1, [skin, mark]: [Tone, Tone] = ['loot', 'lootMark']) {
  r.drop(`fore${q}`);
  r.geo[`hand${q}`] = [];
  const F = S.fore;
  const add = [
    loft('dark', [{ y: -F, w: 0.44, f: 0.24 }, { y: 0.1, w: 0.34, f: 0.22 }]),
    shell(skin, [{ y: -F * 0.98, w: 0.74 * k, f: 0.42 * k, b: 0.46 * k }, { y: -F * 0.6, w: 0.86 * k, f: 0.46 * k, b: 0.52 * k }, { y: -F * 0.1, w: 0.6 * k, f: 0.34 * k }], 18),
    disc('metal', 0.3 * k, 0.66 * k),
    move(slab(mark, [[-0.16, 0.3], [0.16, 0.36], [0.12, -0.3], [-0.12, -0.36]], 0.06), 0.4 * k, -F * 0.55, 0, 0, Math.PI / 2),
    ...pair(cable(mark, [0.24, 0.1, -0.24], [0.34 * k, -F * 0.75, -0.44 * k], [0.12, 0, -0.18], 0.05)),
  ];
  r.add(`forearm${q}`, ...(q === 'R' ? add.map(flip) : add));
  // 継ぎ目を締める帯
  r.add(`shoulder${q}`, move(disc(mark, 0.27 * S.limb, 0.16, 'y', 'metal'), 0, -S.upper * 0.8, 0));
}
