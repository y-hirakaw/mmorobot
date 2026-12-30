import type { MechSpec } from '../../core/look';
import { damp } from '../../core/math';
import type { Rig, Shape } from '../frame';
import { held } from '../held';
import type { Mech } from '../mechModel';
import { animateMech, type Motion } from '../mechMotion';
import { cable, disc, join, loft, move, nozzle, pair, rod, shell, slab } from '../sculpt';
import { armor, axle, box } from '../shapes';
import { forge, wall } from './forge';

/** 盾の輪郭。上は兜のように尖り、下は杭のように細る */
const SHIELD: [number, number][] = [[-1.55, 2.5], [-0.62, 3.15], [0.62, 3.15], [1.55, 2.5], [1.8, 0.6], [1.5, -2.0], [0.62, -3.3], [-0.62, -3.3], [-1.5, -2.0], [-1.8, 0.6]];
const HALF = 2;

export function wardenBody(spec: MechSpec): Mech {
  const f = forge(spec);
  const { mech: m } = f;
  const { legs, core, armR, armL, head } = m.parts;

  // 腰と脚。盾を支えるため、太く低い
  legs.position.y = HALF * 2;
  f.add('legs', legs, [
    loft('frame', [{ y: -0.5, w: 1.3, f: 0.6 }, { y: 0, w: 2.5, f: 0.75 }, { y: 0.45, w: 1.9, f: 0.7 }]), disc('metal', 0.48, 3.5),
  ]);
  f.plate('legs', legs, [move(slab('main', [[-0.75, 0.4], [0.75, 0.4], [0.9, -0.3], [0.35, -1.25], [-0.35, -1.25], [-0.9, -0.3]], 0.22, [0.1, 0.05]), 0, 0, 0.72, -0.12), move(slab('sub', [[-0.24, 0.2], [0.24, 0.2], [0.16, -0.7], [-0.16, -0.7]], 0.08), 0, 0, 0.96, -0.12)]);
  f.plate('legs', legs, [move(slab('main', [[-1.0, 0.4], [1.0, 0.4], [1.15, -0.8], [-1.15, -0.8]], 0.2, [0.1, 0.05]), 0, 0, -0.7, 0.12, Math.PI)]);
  for (const [s, leg] of [[-1, m.legR], [1, m.legL]] as const) {
    leg.thigh.position.set(s * spec.hipWidth, 0, 0);
    leg.shin.position.y = -HALF;
    leg.foot.position.y = -HALF * 0.86;
    f.add('legs', leg.thigh, [disc('metal', 0.5, 1.2), loft('frame', [{ y: -HALF, w: 0.7, f: 0.4 }, { y: 0, w: 0.9, f: 0.5 }]), rod('metal', [0, -0.3, -0.45], [0, -HALF * 0.95, -0.5], 0.09, 0.09, 0.15)]);
    f.plate('legs', leg.thigh, [
      shell('main', [{ y: -1.55, w: 1.3, f: 0.75, b: 0.5, e: 4 }, { y: -0.5, w: 1.5, f: 0.8, b: 0.6, e: 4 }, { y: 0.25, w: 1.15, f: 0.55, b: 0.5, e: 4 }], 16),
      wall('sub', [[-0.45, 0.1], [0.45, 0.1], [0.35, -1.1], [-0.3, -1.1]], 0.12, s).translate(s * 0.72, 0, 0),
    ], [s * 0.1, 0, 0]);
    f.add('legs', leg.shin, [disc('metal', 0.5, 1.15), loft('frame', [{ y: -HALF * 0.9, w: 0.62, f: 0.36 }, { y: 0, w: 0.8, f: 0.45 }])]);
    f.plate('legs', leg.shin, [
      // すねは足元へ大きく開く
      shell('main', [{ y: -HALF * 0.86, w: 1.75, f: 0.95, b: 0.75, k: 0.12, e: 4 }, { y: -HALF * 0.5, w: 1.55, f: 0.85, b: 0.65, k: 0.12, e: 4 }, { y: -HALF * 0.46, w: 1.42, f: 0.76, b: 0.6, k: 0.1, e: 4, c: 'dark' }, { y: -HALF * 0.42, w: 1.5, f: 0.82, b: 0.62, k: 0.12, e: 4 }, { y: 0.15, w: 1.05, f: 0.62, b: 0.45, e: 4 }], 18),
      move(slab('sub', [[-0.4, 0.3], [0, 0.55], [0.4, 0.3], [0.3, -0.3], [-0.3, -0.3]], 0.16), 0, 0.05, 0.62, -0.1),
    ]);
    f.add('legs', leg.foot, [
      loft('frame', [{ y: -0.3, w: 1.5, f: 1.35, b: 0.85, e: 5 }, { y: -0.05, w: 1.4, f: 1.2, b: 0.8, e: 5 }, { y: 0.2, w: 0.8, f: 0.5, b: 0.5, e: 4 }], 16),
      ...[-0.45, 0.45].map((x) => move(slab('sub', [[-0.3, 0], [0.3, 0], [0.24, 0.75], [-0.24, 0.75]], 0.16), x, -0.12, 0.85, Math.PI / 2 + 0.16)),
    ]);
  }

  // 胴。樽のように丸く、首が埋もれている
  f.add('core', core, [
    loft('frame', [{ y: -0.1, w: 1.5, f: 0.7 }, { y: 0.35, w: 1.9, f: 0.9 }, { y: 0.4, w: 1.7, f: 0.8, c: 'metal' }, { y: 0.6, w: 2.1, f: 0.95 }, { y: 1.5, w: 2.9, f: 1.3, b: 1.2 }, { y: 2.4, w: 2.6, f: 0.9, b: 1.2 }], 18),
    move(disc('metal', 0.55, 5.0), 0, 1.75, 0),
    ...pair(cable('accent', [0.6, 0.5, 0.8], [1.2, 1.3, 1.1], [0.35, -0.2, 0.3], 0.08)),
  ]);
  f.plate('core', core, [
    loft('main', [{ y: 0.75, w: 2.3, f: 1.35, b: -0.4, k: 0.15, e: 4 }, { y: 1.45, w: 3.3, f: 1.75, b: -0.4, k: 0.25, e: 4 }, { y: 1.5, w: 3.15, f: 1.65, b: -0.4, k: 0.22, e: 4, c: 'dark' }, { y: 1.56, w: 3.3, f: 1.72, b: -0.4, k: 0.25, e: 4 }, { y: 2.45, w: 2.9, f: 1.05, b: -0.2, k: 0.05, e: 4 }], 20),
    ...pair(move(slab('sub', [[-0.42, 0.2], [0.35, 0.32], [0.42, -0.1], [-0.25, -0.24]], 0.1), 0.85, 1.95, 1.5, -0.55, 0.25)),
    ...pair(join([0, 1, 2].map((i) => move(slab('dark', [[-0.28, 0.05], [0.28, 0.05], [0.24, -0.05], [-0.24, -0.05]], 0.06), 0.62, 1.2 - i * 0.16, 1.68 - i * 0.1, 0.35, 0.2)))),
  ]);
  for (const s of [-1, 1]) f.plate('core', core, [shell('main', [{ y: 0.7, w: 0.7, f: 0.8, b: 1.0, x: s * 1.15, e: 4 }, { y: 1.6, w: 0.9, f: 1.0, b: 1.2, x: s * 1.4, e: 4 }, { y: 2.6, w: 0.7, f: 0.7, b: 1.0, x: s * 1.2, e: 4 }], 16)]);
  // 背中の動力。盾の重さと釣り合う大きな塊
  f.add('core', core, [
    shell('main', [{ y: 0.5, w: 1.9, f: 0.4, b: 0.7, z: -1.3, e: 5 }, { y: 1.5, w: 2.6, f: 0.5, b: 1.05, z: -1.3, e: 5 }, { y: 1.55, w: 2.45, f: 0.45, b: 0.95, z: -1.3, e: 5, c: 'dark' }, { y: 1.6, w: 2.6, f: 0.5, b: 1.05, z: -1.3, e: 5 }, { y: 2.75, w: 2.0, f: 0.4, b: 0.7, z: -1.3, e: 5 }], 18),
    ...pair(nozzle([0.75, 0.85, -1.9], [0.08, -0.6, -0.4], 0.36)), ...pair(move(disc('sub', 0.24, 0.9, 'y', 'dark'), 0.7, 3.05, -1.5)),
  ]);
  const jet = f.group(core, [0, 0.4, -2.2]);
  m.nozzles.push(jet);

  // 頭。肩より低い、横長の覗き窓だけの兜
  head.position.set(0, 2.45, 0.35);
  f.add('head', head, [loft('frame', [{ y: -0.2, w: 1.0, f: 0.5 }, { y: 0.45, w: 0.9, f: 0.5 }])]);
  f.add('head', head, [
    shell('main', [{ y: -0.05, w: 1.25, f: 0.72, b: 0.6, k: 0.15, e: 4 }, { y: 0.32, w: 1.3, f: 0.75, b: 0.65, k: 0.15, e: 4 }, { y: 0.35, w: 1.15, f: 0.62, b: 0.6, e: 4, c: 'dark' }, { y: 0.52, w: 1.15, f: 0.62, b: 0.6, e: 4, c: 'dark' }, { y: 0.55, w: 1.3, f: 0.78, b: 0.66, k: 0.12, e: 4 }, { y: 0.95, w: 0.85, f: 0.4, b: 0.5, e: 4 }], 18),
    move(slab('sub', [[-0.09, 0], [0.09, 0], [0.05, 0.75], [-0.05, 0.75]], 0.6), 0, 0.72, -0.35),
  ]);
  f.lamp(head, [0.72, 0.13, 0.1], [0, 0.44, 0.62]);

  // 右腕。二の腕から先が、2本の太く短い砲身になっている
  armR.position.set(-spec.shoulderWidth, 1.85, 0);
  f.add('armR', armR, [
    disc('metal', 0.55, 1.3), loft('frame', [{ y: -1.5, w: 0.75, f: 0.42 }, { y: 0, w: 0.9, f: 0.5 }]), move(disc('metal', 0.42, 1.1), 0, -1.45, 0),
    ...pair(loft('metal', [{ y: 0.9, w: 0.56, f: 0.28, e: 2, x: 0.32 }, { y: 2.5, w: 0.52, f: 0.26, e: 2, x: 0.32, c: 'dark' }, { y: 2.54, w: 0.68, f: 0.34, e: 2, x: 0.32 }, { y: 3.0, w: 0.7, f: 0.35, e: 2, x: 0.32 }, { y: 2.98, w: 0.44, f: 0.22, e: 2, x: 0.32, c: 'dark' }], 12)).map((g) => g.rotateX(Math.PI / 2).translate(0, -1.55, 0)),
    // 弾倉の太鼓
    move(disc('sub', 0.72, 0.62, 'x', 'dark'), 0, -2.05, 0.35), move(disc('metal', 0.22, 0.75, 'x'), 0, -2.05, 0.35),
    ...pair(rod('frame', [0.32, -1.95, 1.2], [0.32, -1.95, 2.4], 0.1)),
  ]);
  m.muzzleR.position.set(0, -1.55, 3.1);
  f.plate('armR', armR, [
    shell('main', [{ y: -0.95, w: 1.5, f: 1.0, b: 0.95, e: 4 }, { y: 0.1, w: 1.8, f: 1.15, b: 1.1, e: 4 }, { y: 0.16, w: 1.66, f: 1.05, b: 1.0, e: 4, c: 'dark' }, { y: 0.22, w: 1.75, f: 1.1, b: 1.05, e: 4 }, { y: 0.8, w: 1.1, f: 0.65, b: 0.65, e: 4 }], 18),
    wall('sub', [[-0.55, 0.4], [0.55, 0.4], [0.4, -0.45], [-0.4, -0.45]], 0.14, -1).translate(-0.85, -0.1, 0),
  ], [-0.25, 0.2, 0]);
  f.plate('armR', armR, [
    shell('main', [{ y: -0.6, w: 1.2, f: 0.55, b: 0.6, e: 4 }, { y: 0.9, w: 1.5, f: 0.66, b: 0.62, e: 4 }, { y: 0.96, w: 1.36, f: 0.58, b: 0.55, e: 4, c: 'dark' }, { y: 1.02, w: 1.5, f: 0.66, b: 0.62, e: 4 }, { y: 1.5, w: 1.3, f: 0.5, b: 0.5, e: 4 }], 18).rotateX(Math.PI / 2),
  ], [0, -1.55, 0]);

  // 左腕。体の前に回した大盾。腕の付け根から盾までを1つの部位にする
  armL.position.set(spec.shoulderWidth, 1.85, 0);
  f.add('armL', armL, [
    disc('metal', 0.55, 1.3), rod('frame', [0, 0, 0], [0.1, -1.3, 0.8], 0.36, 0.3), move(disc('metal', 0.42, 0.95), 0.1, -1.3, 0.8), rod('frame', [0.1, -1.3, 0.8], [-1.1, -1.35, 2.5], 0.32, 0.36),
    ...[-0.5, 0.4].map((y) => rod('metal', [-0.2, -1.3 + y * 0.4, 1.3], [-1.3, -1.35 + y * 2.2, 2.6], 0.1)),
  ]);
  f.plate('armL', armL, [
    shell('main', [{ y: -0.95, w: 1.5, f: 1.0, b: 0.95, e: 4 }, { y: 0.1, w: 1.8, f: 1.15, b: 1.1, e: 4 }, { y: 0.16, w: 1.66, f: 1.05, b: 1.0, e: 4, c: 'dark' }, { y: 0.22, w: 1.75, f: 1.1, b: 1.05, e: 4 }, { y: 0.8, w: 1.1, f: 0.65, b: 0.65, e: 4 }], 18),
  ], [0.25, 0.2, 0]);
  const shield = f.group(armL, [-1.35, -1.75, 2.75]);
  shield.rotation.y = 0.16;
  const curve: [number, number] = [0.13, 0.018];
  f.add('armL', shield, [
    slab('metal', SHIELD, 0.2, curve, 0.05),
    // 縁取りの下に、重ねた板の段を見せる
    slab('main', SHIELD.map(([x, y]) => [x * 0.95, y * 0.96]), 0.16, curve, 0.05).translate(0, 0, 0.14),
    // 覗き穴
    move(slab('dark', [[-0.55, 0.12], [0.55, 0.12], [0.45, -0.12], [-0.45, -0.12]], 0.05), 0, 1.95, 0.34 - 0.07),
    ...pair(rod('metal', [1.62, 1.9, 0.0], [1.72, -1.2, -0.05], 0.09)),
  ]);
  // 剥がれる表の板。真ん中の太い帯が、遠くからの目印になる
  f.plate('armL', shield, [slab('sub', [[-0.36, 1.55], [0.36, 1.55], [0.5, 0], [0.3, -2.7], [-0.3, -2.7], [-0.5, 0]], 0.2, [0.13, 0.018], 0.06), move(disc('metal', 0.42, 0.3, 'z', 'dark'), 0, 0.35, 0.3)], [0, 0, 0.3]);
  for (const s of [-1, 1]) {
    const side: [number, number][] = [[0.62, 1.5], [1.32, 1.1], [1.48, 0.35], [1.25, -1.6], [0.62, -2.35], [0.72, 0]];
    f.plate('armL', shield, [
      slab('main', side.map(([x, y]) => [x * s, y]), 0.17, curve, 0.05),
      slab('sub', [[0.78, -0.55], [1.22, -0.2], [1.2, -0.5], [0.78, -0.85]].map(([x, y]) => [x * s, y]), 0.06, curve, 0.02).translate(0, 0, 0.16),
      slab('sub', [[0.76, -1.15], [1.18, -0.8], [1.15, -1.1], [0.74, -1.45]].map(([x, y]) => [x * s, y]), 0.06, curve, 0.02).translate(0, 0, 0.16),
    ], [0, 0, 0.27]);
  }
  for (const s of [-1, 1]) f.lamp(shield, [0.13, 0.5, 0.08], [s * 1.02, 2.1, 0.22]);
  m.muzzleL.position.set(-1.35, -1.75, 3);

  Object.assign(m.root.userData, { pull: 0, pulled: 0, thrust: 0 });
  m.walk = march;
  return m;
}

/** 歩き方は2本脚のまま、盾の腕だけを別に動かす。userData の pull は引いて溜める度合い、thrust は突き出した勢い */
function march(m: Mech, s: Motion, dt: number): boolean {
  const u = m.root.userData;
  m.walk = undefined;
  const stepped = animateMech(m, { ...s, pitch: 0 }, dt);
  m.walk = march;
  u.pulled += (u.pull - u.pulled) * damp(u.pull ? 7 : 5, dt);
  u.thrust *= 1 - damp(5.5, dt);
  const a = m.parts.armL;
  a.rotation.set(-0.12 * u.pulled + 0.1 * u.thrust + m.crouch * 0.3, -0.5 * u.pulled + 0.12 * u.thrust, 0);
  a.position.z = -1.15 * u.pulled + 1.7 * u.thrust;
  // 盾を引くと、体ごと左肩を後ろへひねる
  m.upper.rotation.y += -0.35 * u.pulled + 0.4 * u.thrust;
  m.upper.position.y -= 0.35 * u.pulled;
  const r = m.parts.armR;
  r.rotation.set(-s.pitch * 0.5 - m.recoilR * 0.28, 0, 0);
  r.position.z = -m.recoilR * 0.7;
  m.recoilR *= 1 - damp(3, dt) * 0.5;
  return stepped;
}

/** 2本の太い銃身と、横に抱えた太鼓型の弾倉 */
const twin = () => join([
  shell('loot', [{ y: -0.75, w: 0.34, f: 0.24, b: 0.26, e: 4 }, { y: -0.2, w: 0.52, f: 0.3, b: 0.32, e: 4 }, { y: 0.35, w: 0.6, f: 0.32, b: 0.34, e: 4 }, { y: 0.39, w: 0.54, f: 0.28, b: 0.3, e: 4, c: 'dark' }, { y: 0.43, w: 0.6, f: 0.32, b: 0.34, e: 4 }, { y: 0.75, w: 0.52, f: 0.26, b: 0.28, e: 4 }], 18),
  ...pair(loft('metal', [{ y: 0.65, w: 0.25, f: 0.125, e: 2, x: 0.145 }, { y: 1.55, w: 0.24, f: 0.12, e: 2, x: 0.145, c: 'dark' }, { y: 1.58, w: 0.3, f: 0.15, e: 2, x: 0.145 }, { y: 1.85, w: 0.31, f: 0.155, e: 2, x: 0.145 }, { y: 1.84, w: 0.2, f: 0.1, e: 2, x: 0.145, c: 'dark' }], 12)),
  // 銃身の下の送り
  loft('lootMark', [{ y: 0.95, w: 0.4, f: 0.14, e: 4, z: 0.2 }, { y: 1.4, w: 0.36, f: 0.12, e: 4, z: 0.2 }], 12),
  move(disc('lootMark', 0.36, 0.34, 'x', 'dark'), 0, 0.1, 0.42), move(disc('metal', 0.12, 0.42, 'x'), 0, 0.1, 0.42),
]).rotateX(Math.PI / 2).scale(1.15, 1.15, 1.15);

export const wardenGear = {
  armR: { scatter: (r: Rig, S: Shape) => held(r, S, 'R', twin(), 0.24, 0.2, 2.1) },
  shoulder: {
    // 盾を割って重ねた肩。外へ大きく張り出し、帯の色で元の持ち主が分かる
    ward: (r: Rig) => {
      const out: [number, number][] = [[-0.62, 0.42], [-0.26, 0.74], [0.26, 0.74], [0.62, 0.42], [0.58, -0.35], [0.24, -1.05], [-0.24, -1.05], [-0.58, -0.35]];
      const hang = (g: ReturnType<typeof slab>, x: number, y = 0) => move(g, x, y, 0, 0, Math.PI / 2, 0.14);
      r.both('shoulder',
        move(shell('main', [{ y: -0.16, w: 0.66, f: 0.52 }, { y: 0.14, w: 0.7, f: 0.52 }, { y: 0.42, w: 0.42, f: 0.3 }], 18), 0.2, 0.18, 0, 0, 0, 0.16),
        hang(slab('main', out, 0.12, [0.3, 0.05], 0.045), 0.5, 0.08),
        hang(slab('sub', out.map(([x, y]) => [x * 0.84, y * 0.8]), 0.1, [0.3, 0.05], 0.04), 0.63, 0.02),
        hang(slab('main', out.map(([x, y]) => [x * 0.62, y * 0.58]), 0.09, [0.3, 0.05], 0.04), 0.74, 0),
        hang(slab('accent', [[-0.06, 0.34], [0.06, 0.34], [0.05, -0.46], [-0.05, -0.46]], 0.05), 0.83, 0),
        rod('metal', [0.1, 0.1, 0], [0.56, 0.05, 0], 0.09), ...[-0.36, 0.36].map((z) => move(disc('metal', 0.06, 0.12), 0.72, 0.2, z)),
      );
    },
  },
};

/** 盾の欠片。反った厚板に帯が1本残る */
export const wardenMat = ([a, b, c]: string[]) => [
  armor(a, 1.7, 1.5, 0.36, 0, 0, 0, 0.72, 0.9), armor(b, 1.2, 0.8, 0.3, 0.42, -0.4, -0.3, 0.7), box(c, 0.34, 1.42, 0.12, -0.08, 0, 0.2, 0.8), axle(b, 0.12, 0.2, -0.55, 0.3, 0.15),
];
