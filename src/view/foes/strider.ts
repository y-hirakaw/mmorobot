import * as THREE from 'three';
import type { Slot } from '../../core/inventory';
import { sweepAt } from '../../core/foes/strider';
import type { MechSpec } from '../../core/look';
import { clamp, damp, type Vec3 } from '../../core/math';
import foe from '../../data/enemies/strider.json';
import type { Rig, Shape } from '../frame';
import { stolenArm } from '../stolen';
import { ACTOR, MAIN_ONLY } from '../layers';
import type { Mech } from '../mechModel';
import type { Motion } from '../mechMotion';
import { cable, disc, join, loft, move, pair, rod, shell, slab, type V } from '../sculpt';
import { tube } from '../shapes';
import { bar, lay, layShell, Loose, spring, Titan } from './titan';

/** 胴の高さ、もも、すね、足首から足裏まで（scale を掛ける前） */
const H = 7.3;
const THIGH = 4;
const SHIN = 8.2;
const SOLE = 0.5;
/** 股の位置と、足を置く所。左前、右前、左後、右後 */
const HIPS = [[1.8, 2.0], [-1.8, 2.0], [1.8, -2.0], [-1.8, -2.0]].map(([x, z]) => new THREE.Vector3(x, 0, z));
const HOME = [[4.2, 4.5], [-4.2, 4.5], [4.3, -4.3], [-4.3, -4.3]].map(([x, z]) => new THREE.Vector3(x, 0, z));
/** 胴を太らせる倍率 */
const FAT: V = [1.25, 1.3, 1.15];
/** 同時に上げる、対角の2本 */
const PAIRS = [[0, 3], [1, 2]];
/** 1歩で足を運ぶ秒数と、上げる高さ（m） */
const SWING = 0.62;
const LIFT = 3.4;
/** 弧の線を刻む数 */
const ARC = 44;

/** core/foes/strider の出来事を、体に見せるための受け皿。left は、知らせが途切れてから消えるまで */
export interface Show {
  mark?: { mem: Record<string, number>; left: number };
  beam?: { to: Vec3; left: number };
  raise?: { t: number; time: number };
}
export const showOf = (m: Mech) => (m.root.userData.show ??= {}) as Show;

function limb(t: Titan) {
  const thigh = new THREE.Group();
  thigh.rotation.order = 'YXZ';
  const shin = new THREE.Group();
  shin.position.y = -THIGH;
  const foot = new THREE.Group();
  foot.position.y = -SHIN;
  thigh.add(shin);
  shin.add(foot);
  t.solid('legs', thigh,
    disc('frame', 0.78, 1.15, 'x', 'metal'), disc('metal', 0.42, 1.35), loft('frame', [{ y: -THIGH, w: 0.5, f: 0.32 }, { y: -0.2, w: 0.72, f: 0.46 }]),
    // ももを持ち上げる油圧の筒
    ...pair(rod('metal', [0.34, -0.5, -0.62], [0.24, -THIGH * 0.92, -0.36], 0.09, 0.09, 0.17)), ...pair(cable('accent', [0.3, -0.2, 0.5], [0.24, -THIGH * 0.95, 0.36], [0.2, 0, 0.3], 0.05)));
  t.plate('legs', thigh, [0, -1.7, 0], shell('main', [{ y: -THIGH * 0.86, w: 0.84, f: 0.52, b: 0.34, e: 4, k: 0.08 }, { y: -THIGH * 0.5, w: 1.08, f: 0.66, b: 0.42, e: 4, k: 0.12 }, { y: -THIGH * 0.485, w: 1.0, f: 0.6, b: 0.38, e: 4, k: 0.1, c: 'dark' }, { y: -THIGH * 0.46, w: 1.1, f: 0.68, b: 0.42, e: 4, k: 0.12 }, { y: -0.55, w: 1.22, f: 0.78, b: 0.4, e: 4, k: 0.1 }], 18));
  t.plate('legs', thigh, [0, -1.1, 0.78], move(slab('sub', [[-0.3, 0.62], [0.3, 0.62], [0.42, 0.1], [0.2, -0.95], [-0.2, -0.95], [-0.42, 0.1]], 0.14, [0.3, 0.05]), 0, -1.1, 0.76, 0.08));
  // すね。上は太い装甲、下は細い軸がむき出しで、足元だけ鐘のように開く
  t.solid('legs', shin,
    disc('metal', 0.6, 1.05), disc('dark', 0.36, 1.2, 'x', 'metal'),
    loft('frame', [{ y: -SHIN, w: 0.36, f: 0.18, e: 2 }, { y: -SHIN * 0.5, w: 0.42, f: 0.21, e: 2 }, { y: 0, w: 0.6, f: 0.36 }]),
    ...[0.53, 0.6, 0.67].map((k) => move(disc('metal', 0.3, 0.14, 'y'), 0, -SHIN * k, 0)),
    ...pair(rod('metal', [0.27, -0.7, -0.42], [0.2, -SHIN * 0.8, -0.24], 0.07, 0.07, 0.14)), cable('accent', [0, -0.4, 0.4], [0, -SHIN * 0.74, 0.26], [0, 0, 0.5], 0.05));
  t.plate('legs', shin, [0, -2, 0], shell('main', [{ y: -SHIN * 0.5, w: 0.56, f: 0.36, b: 0.3, e: 4, k: 0.06 }, { y: -SHIN * 0.3, w: 0.8, f: 0.52, b: 0.42, e: 4, k: 0.12 }, { y: -SHIN * 0.29, w: 0.73, f: 0.47, b: 0.38, e: 4, k: 0.1, c: 'dark' }, { y: -SHIN * 0.275, w: 0.82, f: 0.54, b: 0.43, e: 4, k: 0.12 }, { y: -0.6, w: 0.92, f: 0.58, b: 0.5, e: 4, k: 0.12 }], 18));
  // 膝から上へ突き出す、刃のような膝当て
  t.plate('legs', shin, [0, 0.2, 0.66], move(slab('main', [[-0.34, -0.8], [0.34, -0.8], [0.46, 0.1], [0.14, 1.55], [-0.14, 1.55], [-0.46, 0.1]], 0.16, [0.7, 0.05]), 0, 0, 0.62, -0.1), move(slab('sub', [[-0.1, -0.6], [0.1, -0.6], [0.14, 0.2], [0, 1.1], [-0.14, 0.2]], 0.08), 0, 0, 0.8, -0.1));
  t.plate('legs', shin, [0, -SHIN * 0.86, 0], shell('sub', [{ y: -SHIN * 0.97, w: 1.06, f: 0.56, b: 0.52, e: 3 }, { y: -SHIN * 0.86, w: 0.72, f: 0.38, b: 0.36, e: 3 }, { y: -SHIN * 0.75, w: 0.54, f: 0.29, b: 0.28, e: 3 }], 14));
  // 足。4本の爪で地面をつかむ
  const claw = join([lay('frame', [{ y: 0.1, w: 0.42, f: 0.24, b: 0.2, e: 4 }, { y: 0.9, w: 0.46, f: 0.12, b: 0.34, e: 4 }, { y: 1.5, w: 0.16, f: 0.2, b: 0.04, e: 4 }], 10), lay('main', [{ y: 0.42, w: 0.5, f: 0.0, b: 0.36, e: 4 }, { y: 0.92, w: 0.54, f: 0.0, b: 0.42, e: 4 }, { y: 1.3, w: 0.34, f: 0.0, b: 0.22, e: 4 }], 10)]);
  t.solid('legs', foot, disc('metal', 0.34, 0.7, 'x'), loft('frame', [{ y: -SOLE, w: 0.9, f: 0.45, e: 2 }, { y: -0.2, w: 0.8, f: 0.4, e: 2 }, { y: 0.1, w: 0.5, f: 0.25, e: 2 }]), ...[0.35, -0.35, 2.4, -2.4].map((a) => claw.clone().translate(0, -SOLE + 0.22, 0.12).rotateY(a)));
  return { thigh, shin, foot };
}

export function striderBody(spec: MechSpec): Mech {
  const t = new Titan(spec, '#d08a3c');
  const { core, head, armR, armL, legs } = t.parts;
  core.add(head, armR, armL);
  core.rotation.order = 'YXZ';
  armL.visible = false;

  // 胴は、下の寸法で作ってからひと回り太らせる
  const fat = (g: THREE.BufferGeometry) => g.scale(...FAT);
  const hull = (...g: THREE.BufferGeometry[]) => t.solid('core', core, ...g.map(fat));
  const skirt = (at: V, ...g: THREE.BufferGeometry[]) => t.plate('core', core, [at[0] * FAT[0], at[1] * FAT[1], at[2] * FAT[2]], ...g.map(fat));
  // 胴。骨組みの上に、鎧のような殻を3枚重ねる
  hull(
    lay('frame', [{ y: -3.3, w: 0.9, f: 0.4, b: 0.3 }, { y: -2.2, w: 1.9, f: 0.85, b: 0.7 }, { y: 0.4, w: 2.5, f: 1.05, b: 0.9 }, { y: 2.2, w: 1.8, f: 0.85, b: 0.6 }, { y: 3.4, w: 0.9, f: 0.5, b: 0.3 }], 18),
    ...[-2.1, -1.2, 1.5, 2.3].map((z) => move(disc('metal', 0.95, 0.16, 'z'), 0, -0.1, z)),
    ...pair(cable('dark', [0.7, -0.7, -2.6], [0.9, -0.75, 0.2], [0.2, -0.7, 0], 0.09)), ...pair(cable('accent', [0.5, -0.8, 2.6], [0.8, -0.9, 0.6], [0.1, -0.5, 0], 0.07)),
    // 股を受ける太い軸
    ...[-1.75, 1.75].map((z) => move(disc('frame', 0.52, 3.3, 'x', 'metal'), 0, 0, z)),
    ...pair(move(disc('dark', 0.24, 0.9, 'z', 'metal'), 0.55, 0.25, -3.5)));
  skirt([0, 0.4, 2.6], layShell('main', [{ y: 1.35, w: 2.7, f: 0.28, b: 1.18, e: 3.4 }, { y: 2.5, w: 2.2, f: 0.34, b: 1.0, e: 3.4 }, { y: 2.55, w: 2.05, f: 0.3, b: 0.92, e: 3.4, c: 'dark' }, { y: 2.62, w: 2.2, f: 0.34, b: 1.0, e: 3.4 }, { y: 3.9, w: 1.1, f: 0.2, b: 0.48, e: 3 }], 20));
  skirt([0, 0.6, 0.2], layShell('main', [{ y: -1.3, w: 3.1, f: 0.3, b: 1.42, e: 3.4 }, { y: 0.1, w: 3.3, f: 0.34, b: 1.5, e: 3.4 }, { y: 0.15, w: 3.15, f: 0.3, b: 1.42, e: 3.4, c: 'dark' }, { y: 0.22, w: 3.3, f: 0.34, b: 1.5, e: 3.4 }, { y: 1.6, w: 3.0, f: 0.3, b: 1.34, e: 3.4 }], 20));
  skirt([0, 0.4, -2.3], layShell('main', [{ y: -3.7, w: 1.3, f: 0.2, b: 0.62, e: 3 }, { y: -2.7, w: 2.3, f: 0.3, b: 1.05, e: 3.4 }, { y: -1.05, w: 2.85, f: 0.3, b: 1.28, e: 3.4 }], 20));
  // 腰骨の外を守る板と、背に立つ放熱の背びれ
  for (const z of [-1.75, 1.75]) skirt([0, 0.3, z], ...pair(move(slab('sub', [[-0.75, 0.35], [-0.35, 0.72], [0.35, 0.72], [0.75, 0.35], [0.5, -0.3], [-0.5, -0.3]], 0.14, [0.1, 0.1]), 1.72, 0.55, z, 0, Math.PI / 2, 0.3)));
  const fin = (z: number, h: number) => join([move(slab('sub', [[-0.5, 0], [0.5, 0], [0.12, h], [-0.42, h * 0.92]], 0.09), -0.045, 1.25, z, 0, Math.PI / 2)]);
  skirt([0, 1.6, -0.6], fin(0.9, 0.7), fin(0.0, 1.0), fin(-0.9, 1.25), fin(-1.8, 0.95));
  hull( rod('metal', [0.5, 1.2, -2.2], [0.62, 3.3, -2.9], 0.05, 0.02), rod('metal', [0.36, 1.2, -2.5], [0.4, 2.5, -3.1], 0.04, 0.02), ...pair(join([0, 1, 2].map((i) => move(bar('dark', 0.05, 0.12, 0.9), 1.55 - i * 0.12, 0.72 + i * 0.2, 0.15)))));
  // 脇腹の吸気口と、殻の継ぎ目に沿った帯、腹の下に吊った槽
  skirt([0, 0.3, 0.1], ...pair(move(slab('sub', [[-0.95, 0.2], [0.95, 0.28], [0.8, -0.26], [-0.8, -0.3]], 0.12, [0.05, 0.2]), 1.6, 0.55, 0.12, 0, Math.PI / 2, 0.28)));
  hull(...pair(join([-0.55, -0.18, 0.18, 0.55].map((z) => move(slab('dark', [[-0.12, 0.17], [0.12, 0.17], [0.12, -0.17], [-0.12, -0.17]], 0.07), 1.68, 0.55, 0.12 + z, 0, Math.PI / 2, 0.28)))),
    ...pair(lay('metal', [{ y: -2.6, w: 0.3, f: 0.15, e: 2 }, { y: -2.4, w: 0.5, f: 0.25, e: 2 }, { y: -0.9, w: 0.5, f: 0.25, e: 2 }, { y: -0.7, w: 0.3, f: 0.15, e: 2 }], 12).translate(0.62, -0.95, 0)));
  for (const q of [-1, 1]) for (const z of [-2.6, -2.2]) t.lamp(core, [q * 1.62, 0.5, z * 1.1], [0.08, 0.12, 0.3]);

  // 頭。舳先の下に吊った、横一文字の照準眼
  head.position.set(0, -0.1, 3.75);
  head.scale.setScalar(1.25);
  t.solid('head', head, lay('frame', [{ y: -0.4, w: 0.7, f: 0.3 }, { y: 0.5, w: 0.9, f: 0.34 }]), lay('dark', [{ y: 0.3, w: 1.35, f: 0.32, b: 0.28, e: 4 }, { y: 1.0, w: 1.2, f: 0.26, b: 0.24, e: 4 }]), ...pair(rod('metal', [0.5, 0.2, 0.4], [0.72, 1.0, -0.1], 0.03, 0.02)));
  t.plate('head', head, [0, 0.2, 0.7], layShell('main', [{ y: 0.1, w: 1.5, f: -0.06, b: 0.44, e: 4 }, { y: 0.9, w: 1.5, f: -0.08, b: 0.4, e: 4 }, { y: 1.35, w: 1.1, f: -0.1, b: 0.24, e: 4 }]), move(slab('sub', [[-0.6, 0.05], [0.6, 0.05], [0.4, -0.35], [-0.4, -0.35]], 0.1), 0, -0.12, 0.98, 0.3));
  t.lamp(head, [0, 0.0, 1.01], [1.0, 0.13, 0.06]);
  t.lamp(head, [0.3, 0.0, 1.04], [0.2, 0.22, 0.06]);

  // 腹の光砲。玉の関節で吊り、どちらへも向く
  armR.position.set(0, -1.6, 0.8);
  armR.scale.setScalar(1.15);
  armR.rotation.order = 'YXZ';
  t.solid('core', core, move(disc('metal', 1.1, 0.4, 'y'), 0, -1.35, 0.8));
  t.solid('armR', armR,
    loft('frame', [{ y: -0.66, w: 0.5, f: 0.25, e: 2 }, { y: -0.4, w: 1.1, f: 0.55, e: 2 }, { y: 0, w: 1.35, f: 0.68, e: 2 }, { y: 0.45, w: 1.0, f: 0.5, e: 2 }], 16),
    lay('dark', [{ y: 0.3, w: 0.72, f: 0.36, e: 2 }, { y: 2.5, w: 0.56, f: 0.28, e: 2 }, { y: 2.55, w: 0.86, f: 0.43, e: 2, c: 'metal' }, { y: 2.85, w: 0.92, f: 0.46, e: 2, c: 'metal' }, { y: 2.9, w: 0.7, f: 0.35, e: 2 }]),
    ...[0.95, 1.3, 1.65, 2.0].map((z) => move(disc('accent', 0.44, 0.15, 'z', 'metal'), 0, 0, z)),
    ...pair(rod('metal', [0.42, 0.1, 0.2], [0.5, 0.05, 2.6], 0.06)), cable('accent', [0, 0.5, -0.3], [0, 0.42, 1.0], [0, 0.4, 0], 0.07));
  t.plate('armR', armR, [0, 0, 0.5], ...pair(move(slab('main', [[-0.75, 0.36], [0.5, 0.42], [1.35, 0.14], [1.35, -0.16], [0.5, -0.44], [-0.75, -0.36]], 0.13, [0.06, 0.4]), 0.62, 0, 0.4, 0, Math.PI / 2)));
  t.plate('armR', armR, [0, 0, 2.4], ...[0.6, 2.1, 3.7, 5.25].map((a) => move(slab('sub', [[-0.16, -0.5], [0.16, -0.5], [0.1, 0.62], [-0.1, 0.62]], 0.07), 0, 0.47, 2.6, Math.PI / 2 + 0.12).rotateZ(a)));
  const lens = new THREE.MeshBasicMaterial({ color: spec.colors.glow });
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), lens);
  eye.position.z = 2.86;
  const muzzle = new THREE.Object3D();
  muzzle.position.z = 3.1;
  armR.add(eye, muzzle);

  const limbs = HIPS.map(() => limb(t));
  for (const l of limbs) legs.add(l.thigh);

  // 光線と、地面の予告線
  const halo = new THREE.MeshBasicMaterial({ color: '#ff6430', transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const tubeGeo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  const beamCore = new Loose(tubeGeo, new THREE.MeshBasicMaterial({ color: '#fff3dc', fog: false }), ACTOR);
  const beamHalo = new Loose(tubeGeo.clone(), halo, MAIN_ONLY);
  const strip = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((ARC + 1) * 6), 3).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(Array.from({ length: ARC }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2]).flat());
    return g;
  };
  const warn = (opacity: number) => new THREE.MeshBasicMaterial({ color: '#ff5a3c', transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const line = new Loose(strip(), warn(0.95), MAIN_ONLY);
  const run = new Loose(strip(), warn(0.34), MAIN_ONLY);
  const band = new Loose(strip(), warn(0.13), MAIN_ONLY);
  t.root.add(beamCore, beamHalo, line, run, band);

  const m = t.mech({
    legL: limbs[0], legR: limbs[1], limbs: [limbs[2].thigh, limbs[3].thigh],
    muzzleR: muzzle, muzzleL: armL, foot: new THREE.Vector3(),
    stumps: { armR: [0, -1.4, 0.8], head: [0, 0, 3.6], legs: [1.9, 0, 2.0] },
  });
  m.walk = walker(m, { lens, eye, halo, beamCore, beamHalo, line, run, band });
  t.upper.position.y = legs.position.y = H;
  return m;
}

interface Bits { lens: THREE.MeshBasicMaterial; eye: THREE.Object3D; halo: THREE.MeshBasicMaterial; beamCore: Loose; beamHalo: Loose; line: Loose; run: Loose; band: Loose }
interface Step { at: THREE.Vector3; from: THREE.Vector3; to: THREE.Vector3; t: number }

/** 足を地面に置いたまま体を運ぶ。対角の2本ずつを入れ替え、離れすぎた足だけを次の置き場所へ運ぶ */
function walker(m: Mech, b: Bits) {
  const limbs = [m.legL, m.legR, ...m.limbs!.map((thigh) => { const shin = thigh.children.find((c) => c instanceof THREE.Group) as THREE.Group; return { thigh: thigh as THREE.Group, shin, foot: shin.children.find((c) => c instanceof THREE.Group) as THREE.Group }; })];
  const legs = m.parts.legs;
  const { core, armR, head } = m.parts;
  const steps: Step[] = [];
  let last = 1;
  let fall = 0;
  let fallVel = 0;
  let hot = 0;
  let roll = 0;
  const v = new THREE.Vector3();
  const q = new THREE.Vector3();
  const mat = new THREE.Matrix4();
  const UP = new THREE.Vector3(0, 1, 0);

  return (_: Mech, s: Motion, dt: number): boolean => {
    const { root } = m;
    const k = root.scale.x;
    const yaw = root.rotation.y;
    const show = showOf(m);
    root.rotation.x = root.rotation.z = 0;
    const place = (i: number, out: THREE.Vector3) => out.copy(HOME[i]).multiplyScalar(k * (1 + fall * 0.045)).applyAxisAngle(UP, yaw).add(root.position);
    const standing = (i: number) => limbs[i].thigh.parent === legs;
    if (!steps.length || steps[1].at.distanceTo(root.position) > 40) for (let i = 0; i < 4; i++) steps[i] = { at: place(i, new THREE.Vector3()), from: new THREE.Vector3(), to: new THREE.Vector3(), t: -1 };

    // 進む速さ（世界の向き）
    const vx = s.forward * Math.sin(yaw) - s.right * Math.cos(yaw);
    const vz = s.forward * Math.cos(yaw) + s.right * Math.sin(yaw);
    const speed = Math.hypot(vx, vz);
    let landed = false;
    // 前脚を振り上げて、踏み下ろす
    let rear = 0;
    if (show.raise) {
      show.raise.t += dt;
      const p = show.raise.t / show.raise.time;
      rear = p < 0.85 ? Math.sin(Math.min(1, p / 0.6) * Math.PI / 2) : Math.max(0, 1 - ((p - 0.85) / 0.13) ** 2);
      if (p >= 1) show.raise = undefined;
    }
    if (!s.grounded) {
      for (let i = 0; i < 4; i++) Object.assign(steps[i], { t: -1 }), place(i, steps[i].at);
    } else {
      const busy = steps.some((f, i) => f.t >= 0 && standing(i));
      if (!busy && rear === 0) {
        const off = PAIRS.map((p) => Math.max(...p.filter(standing).map((i) => steps[i].at.distanceTo(place(i, v))), 0));
        const want = speed > 1.2 ? 1 - last : off[0] > off[1] ? 0 : 1;
        if (off[want] > (speed > 1.2 ? 0.5 : 1.3)) {
          last = want;
          for (const i of PAIRS[want]) {
            const f = steps[i];
            f.t = 0;
            f.from.copy(f.at);
          }
        }
      }
      for (let i = 0; i < 4; i++) {
        const f = steps[i];
        if (f.t < 0) continue;
        f.t += dt / SWING;
        // 着く所は、体の進みを見ながら先へずらす
        const ahead = SWING * (1 - Math.min(1, f.t)) + SWING * 0.5;
        place(i, f.to);
        f.to.x += vx * ahead;
        f.to.z += vz * ahead;
        const p = Math.min(1, f.t);
        f.at.lerpVectors(f.from, f.to, p * p * (3 - 2 * p));
        f.at.y = root.position.y + LIFT * Math.sin(Math.PI * p ** 0.8) ** 1.1;
        if (p < 1) continue;
        f.at.copy(f.to).y = root.position.y;
        f.t = -1;
        if (!standing(i)) continue;
        landed = true;
        m.foot!.copy(f.at);
        m.crouchVel += 0.5;
      }
    }

    // 前脚が折れると、膝をついて胴が落ちる
    const down = standing(0) ? 0 : 1;
    if (down) {
      fallVel += (down - fall) * 34 * dt;
      fallVel *= Math.exp(-dt * 5);
      fall = clamp(fall + fallVel * dt * 3, 0, 1.06);
    }
    m.breath += dt;
    const sink = spring(m, dt) * 0.5;
    const bob = Math.max(...steps.map((f) => (f.t >= 0 ? Math.sin(Math.PI * f.t) : 0)));
    const y = H - fall * foe.stilts - sink + bob * 0.12 + Math.sin(m.breath * 0.9) * 0.05 + rear * 0.5;
    legs.position.y = m.upper.position.y = y;
    const side = steps[0].t >= 0 || steps[2].t >= 0 ? (steps[0].t >= 0 ? 1 : -1) * bob : 0;
    roll += (side * 0.028 - roll) * damp(5, dt);
    core.rotation.set(clamp(s.forward / 40, -0.2, 0.2) * 0.25 - rear * 0.2 + fall * 0.15, 0, roll - fall * 0.17);
    head.rotation.y = clamp(s.bearing ?? 0, -0.8, 0.8);
    head.rotation.x = 0.12 + (rear * 0.3);

    for (let i = 0; i < 4; i++) {
      if (!standing(i)) continue;
      const l = limbs[i];
      l.thigh.position.copy(HIPS[i]).applyEuler(core.rotation);
      // 足首の位置を、股から見た向きと距離に直す
      v.copy(steps[i].at).sub(root.position);
      if (!s.grounded) v.y -= 0.8 * k;
      if (i < 2) {
        v.y += rear * 7.5;
        const out = 1 - rear * 0.22;
        v.x *= out;
        v.z *= out;
      }
      v.applyAxisAngle(UP, -yaw).divideScalar(k);
      v.y += SOLE - y;
      v.sub(l.thigh.position);
      const h = Math.hypot(v.x, v.z);
      const reach = Math.min((THIGH + SHIN) * 0.995, Math.hypot(h, v.y));
      const open = Math.acos(clamp((THIGH ** 2 + reach ** 2 - SHIN ** 2) / (2 * THIGH * reach), -1, 1));
      const a = Math.atan2(h, -v.y) + open;
      const c = Math.atan2(h - THIGH * Math.sin(a), -v.y - THIGH * Math.cos(a));
      l.thigh.rotation.set(-a, Math.atan2(v.x, v.z), 0);
      l.shin.rotation.x = a - c;
      l.foot.rotation.x = c;
    }

    // 砲口。光線の先か、予告の弧の始まりへ向ける
    const { mark, beam } = show;
    if (mark && (mark.left -= dt) <= 0) show.mark = undefined;
    if (beam && (beam.left -= dt) <= 0) show.beam = undefined;
    const aim = beam ? beam.to : mark ? sweepAt(mark.mem, foe.special, 0) : null;
    let ax = 0.5;
    let ay = 0;
    if (aim) {
      v.set(aim.x, aim.y, aim.z).sub(root.position).applyAxisAngle(UP, -yaw).divideScalar(k);
      v.y -= y;
      v.sub(q.copy(armR.position).applyEuler(core.rotation)).applyEuler(new THREE.Euler(-core.rotation.x, 0, -core.rotation.z, 'ZXY'));
      ay = Math.atan2(v.x, v.z);
      ax = Math.atan2(-v.y, Math.hypot(v.x, v.z));
    }
    const near = beam ? 1 : damp(7, dt);
    armR.rotation.x += (ax - armR.rotation.x) * near;
    armR.rotation.y += Math.atan2(Math.sin(ay - armR.rotation.y), Math.cos(ay - armR.rotation.y)) * near;
    armR.rotation.z = 0;
    hot += ((beam ? 1 : mark ? 1 - mark.mem.clock / foe.special.warn : 0) - hot) * damp(beam ? 20 : 8, dt);
    b.lens.color.set(m.spec.colors.dark).lerp(q3(m.spec.colors.glow), 0.35 + 0.65 * Math.min(1, hot * 2)).lerp(q3('#fff0d0'), Math.max(0, hot * 1.4 - 0.5));
    b.eye.scale.setScalar(1 + hot * 0.7);

    const armed = m.parts.armR.parent === core;
    const on = !!beam && armed;
    b.beamCore.show(on);
    b.beamHalo.show(on);
    if (on) {
      root.updateMatrixWorld(true);
      m.muzzleR.getWorldPosition(v);
      q.set(beam.to.x, beam.to.y, beam.to.z);
      const len = v.distanceTo(q);
      mat.lookAt(q, v, UP).setPosition(v);
      const beat = 1 + Math.sin(m.breath * 70) * 0.12;
      b.beamCore.matrix.copy(mat).scale(q.set(0.42 * beat, 0.42 * beat, len));
      b.beamHalo.matrix.copy(mat).scale(q.set(1.15 * beat, 1.15 * beat, len));
    }
    const warned = !!mark && armed;
    for (const l of [b.line, b.run, b.band]) l.show(warned);
    if (warned) {
      const { mem } = mark;
      const done = clamp(1 - mem.clock / foe.special.warn, 0.02, 1);
      const locked = mem.clock < foe.special.lock;
      const ribbon = (l: Loose, near: number, wide: number, part: number) => {
        const p = l.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i <= ARC; i++) {
          const e = sweepAt(mem, foe.special, (i / ARC) * part);
          const x = e.x - mem.cx;
          const z = e.z - mem.cz;
          for (const [n, r] of [[0, near], [1, 1 + wide / mem.far]] as const) p.setXYZ(i * 2 + n, mem.cx + x * r, root.position.y + 0.16, mem.cz + z * r);
        }
        p.needsUpdate = true;
      };
      ribbon(b.line, 1 - 0.45 / mem.far, locked ? 0.9 : 0.45, 1);
      // 薙ぐ側から満ちていき、満ちきると照射が始まる
      ribbon(b.run, 0.42, 0, done);
      ribbon(b.band, 0.42, 0, 1);
      (b.line.material as THREE.MeshBasicMaterial).color.set(locked && Math.sin(m.breath * 45) > 0 ? '#ffd9a0' : '#ff5a3c');
    }
    return landed;
  };
}
const tint = new THREE.Color();
const q3 = (c: string) => tint.set(c);

/** 奪った光線砲と、長い脚を継いだすね当て */
export const striderGear: Partial<Record<Slot, Record<string, (r: Rig, S: Shape) => void>>> = {
  armL: {
    ray: (r, S) => {
      stolenArm(r, S, 'L', 1.05, ['sub', 'accent']);
      r.add('gripL', join([
        shell('main', [{ y: -0.7, w: 0.7, f: 0.36, b: 0.44, e: 4 }, { y: 0.1, w: 0.86, f: 0.44, b: 0.54, e: 4 }, { y: 0.14, w: 0.78, f: 0.4, b: 0.49, e: 4, c: 'dark' }, { y: 0.18, w: 0.86, f: 0.44, b: 0.54, e: 4 }, { y: 0.6, w: 0.62, f: 0.32, b: 0.4, e: 4 }], 18),
        loft('dark', [{ y: 0.5, w: 0.4, f: 0.2, e: 2 }, { y: 2.5, w: 0.3, f: 0.15, e: 2 }, { y: 2.54, w: 0.56, f: 0.28, e: 2, c: 'metal' }, { y: 2.76, w: 0.6, f: 0.3, e: 2, c: 'metal' }, { y: 2.8, w: 0.42, f: 0.21, e: 2 }], 14),
        ...[0.85, 1.15, 1.45, 1.75].map((y) => move(disc('accent', 0.29, 0.11, 'y', 'metal'), 0, y, 0)),
        // 光を絞る4枚の羽根。筒を囲んで先へ伸びる
        ...[0.785, 2.356, 3.927, 5.498].map((a) => move(slab('sub', [[-0.13, -0.55], [0.13, -0.55], [0.16, 0.2], [0.05, 0.95], [-0.05, 0.95], [-0.16, 0.2]], 0.06), 0, 2.35, 0.3, 0.06).rotateY(a)),
        ...pair(rod('metal', [0.3, 0.3, -0.12], [0.26, 2.5, -0.06], 0.04)), cable('accent', [0, -0.3, -0.5], [0, 1.0, -0.3], [0, 0, -0.3], 0.05),
      ]).rotateX(Math.PI / 2));
      r.streak('gripL', [0, 0, 2.6], [0, 0, 2.92], 0.3, '#ff7a4a');
      r.streak('gripL', [0, 0.53, -0.3], [0, 0.53, 0.35], 0.07, '#ff7a4a');
      r.hold.L = 'huge';
      r.muzzles.L = [0, 0, 3];
    },
  },
  legs: {
    stilt: (r, S) => {
      const L = S.limb;
      const K = S.shin;
      // 膝の上まで突き出す細い前板と、外を通る長い軸。隙間を残して軽く見せる
      r.both('shin',
        move(slab('main', [[-0.15, -0.5], [0.15, -0.5], [0.25, 0.42], [0.09, 1.12], [-0.09, 1.12], [-0.25, 0.42]].map(([x, y]) => [x * L, y * K * 0.72]), 0.11, [1.1 / L, 0.04]), 0, -K * 0.42, 0.4 * L, -0.08),
        move(slab('accent', [[-0.045, -0.4], [0.045, -0.4], [0.06, 0.3], [0, 0.92], [-0.06, 0.3]].map(([x, y]) => [x * L, y * K * 0.72]), 0.05), 0, -K * 0.42, 0.4 * L + 0.11, -0.08),
        ...[-1, 1].map((q) => rod('metal', [q * 0.34 * L, K * 0.06, -0.06], [q * 0.4 * L, -K * 0.92, -0.12], 0.05 * L, 0.05 * L, 0.1 * L)),
        ...[0.02, 0.9].map((y) => move(disc('sub', 0.13 * L, 0.94 * L, 'x', 'metal'), 0, -K * y, -0.1)),
        // かかとの後ろで支える、曲がった板ばね
        move(slab('sub', [[-0.11, 0.62], [0.11, 0.62], [0.15, -0.3], [0.05, -0.72], [-0.05, -0.72], [-0.15, -0.3]].map(([x, y]) => [x * L, y * K * 0.6]), 0.07, [0, -0.42]), 0, -K * 0.5, -0.46 * L, 0.1, Math.PI),
        rod('metal', [0, -K * 0.2, -0.24 * L], [0, -K * 0.62, -0.56 * L], 0.045 * L));
      r.both('thigh', move(slab('main', [[-0.2, 0.5], [0.18, 0.56], [0.24, -0.2], [0, -0.62], [-0.22, -0.2]].map(([x, y]) => [x * L, y]), 0.08, [0.2, 0.05]), 0.36 * L, -S.thigh * 0.46, 0.02, 0, Math.PI / 2, 0.05));
    },
  },
};
/** 脚を引く、撚った鋼の束。2か所を金具で締めてある */
export const striderMat = ([a, b, c]: string[]) => [
  ...[0, 1, 2, 3, 4].map((i) => tube(i % 2 ? b : a, 0.2, 2.1, 0, 0, 0, 0.2, 7).rotateX(0.16).translate(0, 0.3, 0).rotateZ((i / 5) * Math.PI * 2)),
  tube(b, 0.17, 2.3, 0, 0, 0, 0.17, 7),
  ...[-0.55, 0.55].map((z) => tube(c, 0.62, 0.3, 0, 0, z, 0.62, 12)),
].map((g) => g.rotateY(0.9).rotateX(0.35));
