import * as THREE from 'three';
import { clamp, damp } from '../../core/math';
import type { MechSpec } from '../../core/look';
import type { Slot } from '../../core/inventory';
import type { Rig, Shape } from '../frame';
import type { Mech } from '../mechModel';
import { along, disc, join, loft, move, nozzle, pair, rod, shell, slab, type V } from '../sculpt';
import { armor, tube } from '../shapes';
import { both, lay, skeleton } from './skeleton';

/** 襲う前の、目が赤く変わって羽の震えが増す間 */
const HOT = new THREE.Color('#ff3a1c');
const rage = new WeakMap<Mech, number>();
export const enrage = (m: Mech, sec: number) => rage.set(m, sec);

/** 羽。根元から外（+x）へ伸び、y は後ろ。前縁の骨と、透ける膜に分ける */
const RIM: [number, number][] = [[0, -0.2], [2.4, -0.75], [5.0, -0.1], [5.5, 0.5], [4.7, 0.18], [2.4, -0.3], [0, 0.3]];
const FILM: [number, number][] = [[0.2, 0.1], [2.4, -0.4], [4.8, 0.1], [5.45, 0.55], [4.6, 1.35], [2.6, 1.6], [0.9, 1.0]];
const flat = (g: THREE.BufferGeometry) => g.rotateX(-Math.PI / 2);
const scaled = (p: [number, number][], k: number): [number, number][] => p.map(([x, y]) => [x * k, y * k]);

/** 羽音。黒い胴に黄の帯、垂れた尾、震える4枚の羽 */
export function buildHornet(spec: MechSpec): Mech {
  const k = skeleton(spec, { accent: '#f1cf6a', metal: '#8b9298' });
  const { parts, body } = k;
  const { core, armR, legs } = parts;

  // 胸。羽を動かす筋肉が詰まった、いちばん太い所
  k.put('core', core, lay(loft('frame', [{ y: -1.5, w: 1, f: 0.5 }, { y: 0, w: 1.6, f: 0.7 }, { y: 1.8, w: 0.8, f: 0.4 }])), ...pair(nozzle([0.55, -0.35, -1.1], [0.12, -0.25, -0.8], 0.27)));
  k.plate('core', core, lay(shell('main', [{ y: -1.4, w: 1.4, f: 0.55, b: 0.75 }, { y: -0.55, w: 2.2, f: 0.8, b: 1.15, e: 2.8 }, { y: 0.1, w: 2.2, f: 0.8, b: 1.15, e: 2.8, c: 'sub' }, { y: 0.42, w: 2.05, f: 0.75, b: 1.05, e: 2.8 }, { y: 1.5, w: 1.1, f: 0.5, b: 0.6 }], 16)));
  // 頭。左右の大きな目と、前へ伸びた触角
  k.plate('core', core, lay(shell('main', [{ y: 1.6, w: 1.0, f: 0.45, b: 0.5 }, { y: 2.3, w: 1.35, f: 0.55, b: 0.55, e: 2.6 }, { y: 3.3, w: 0.45, f: 0.45, b: 0.1 }], 14)), move(slab('sub', [[-0.2, 0.7], [0.2, 0.7], [0.34, -0.4], [0, -0.75], [-0.34, -0.4]], 0.1), 0, 0.52, 2.5, -Math.PI / 2 + 0.25));
  k.put('core', core, ...pair(rod('metal', [0.28, 0.42, 2.9], [0.75, 1.15, 3.7], 0.06, 0.05)), ...pair(rod('metal', [0.75, 1.15, 3.7], [1.05, 0.95, 4.9], 0.05, 0.02)));
  for (const s of [-1, 1]) k.lamp(core, new THREE.IcosahedronGeometry(0.46, 1).scale(0.62, 0.85, 1.35), s * 0.62, 0.16, 2.55, 0.25, s * 0.42);

  // 尾。節ごとに黒と黄が替わり、下へ巻いて針で終わる
  const tail = new THREE.Group();
  tail.position.set(0, 0, -1.4);
  core.add(tail);
  const spine: V[] = [[0, 0, 0], [0, 0.12, -1.0], [0, -0.05, -2.05], [0, -0.6, -3.0], [0, -1.45, -3.6]];
  const wide = [1.5, 1.95, 1.75, 1.2, 0.5];
  k.put('core', tail, ...spine.slice(1).map((p, i) => rod('frame', spine[i], p, wide[i] * 0.26, wide[i + 1] * 0.26)), along(loft('metal', [{ y: -0.6, w: 0.4, f: 0.2, e: 2 }, { y: 0.7, w: 0.03, f: 0.015, e: 2 }], 8), [0, -1.4, -3.55], [0, -2.5, -3.75]));
  spine.slice(1).forEach((p, i) => {
    const a = spine[i];
    const l = Math.hypot(p[1] - a[1], p[2] - a[2]);
    k.plate('core', tail, along(shell(i % 2 ? 'sub' : 'main', [{ y: -l * 0.5, w: wide[i] * 0.86, f: wide[i] * 0.42 }, { y: 0, w: (wide[i] + wide[i + 1]) / 2 * 1.05, f: (wide[i] + wide[i + 1]) * 0.27 }, { y: l * 0.5, w: wide[i + 1] * 0.94, f: wide[i + 1] * 0.46 }], 14), a, p));
  });
  // 折りたたんだ細い脚
  k.put('core', core, ...[0.9, 0.1, -0.7].flatMap((z) => [...pair(rod('frame', [0.5, -0.45, z], [1.25, -0.95, z - 0.35], 0.09, 0.07)), ...pair(rod('metal', [1.25, -0.95, z - 0.35], [0.85, -1.75, z - 1.25], 0.07, 0.02))]));

  // あごの下の機関砲
  armR.position.set(0, -0.8, 1.2);
  k.put('armR', armR, disc('frame', 0.3, 0.8), lay(loft('frame', [{ y: -0.6, w: 0.6, f: 0.45, b: 0.3 }, { y: 1.1, w: 0.55, f: 0.35, b: 0.25 }])).translate(0, -0.3, 0), ...pair(rod('metal', [0.16, -0.3, 0.9], [0.16, -0.3, 3.2], 0.1, 0.085)), ...pair(move(disc('dark', 0.15, 0.4, 'z'), 0.16, -0.3, 3.1)));
  k.plate('armR', armR, lay(shell('main', [{ y: -0.3, w: 0.8, f: 0.4, b: 0.42 }, { y: 1.4, w: 0.7, f: 0.3, b: 0.36 }])).translate(0, -0.26, 0.2), move(disc('sub', 0.42, 0.44, 'x', 'metal'), 0, -0.62, 0.1));

  // 羽は左右で1組ずつ。墜とされると、左の組がもげる
  legs.position.set(0, 0.85, 0);
  const film = new THREE.MeshBasicMaterial({ color: spec.colors.glow, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
  const blades: { o: THREE.Object3D; side: number; back: number }[] = [];
  const wings = (side: number) => {
    const limb = k.limb();
    limb.thigh.position.set(side * 0.75, 0, 0);
    legs.add(limb.thigh);
    k.put('legs', limb.thigh, move(disc('metal', 0.34, 0.5, 'y', 'dark'), 0, -0.05, 0.35), move(disc('metal', 0.28, 0.46, 'y', 'dark'), 0, -0.05, -0.65));
    for (const back of [0, 1]) {
      const size = back ? 0.72 : 1;
      const hinge = new THREE.Group();
      hinge.position.set(0, 0.15, back ? -0.65 : 0.35);
      const one = new THREE.Group();
      // 右の羽は、左を裏返して作る
      one.scale.x = side;
      const vein = (a: V, b: V) => rod('accent', a, b, 0.045 * size, 0.02);
      k.put('legs', one, flat(slab('sub', scaled(RIM, size), 0.13)), vein([0.4 * size, 0.06, -0.3 * size], [3.9 * size, 0.06, -1.3 * size]), vein([1.6 * size, 0.06, 0], [5.0 * size, 0.06, -0.85 * size]));
      const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(scaled(FILM, size).map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2), film);
      one.add(m);
      hinge.add(one);
      limb.thigh.add(hinge);
      blades.push({ o: hinge, side, back });
    }
    return limb;
  };
  const legR = wings(-1);
  const legL = wings(1);

  const base = k.glow.color.clone();
  let hot = 0;
  let hum = Math.random() * 9;
  return k.done(legL, legR, (m, s, dt) => {
    const fallen = legL.thigh.parent !== legs;
    const left = Math.max(0, (rage.get(m) ?? 0) - dt);
    rage.set(m, left);
    hot += ((left > 0 ? 1 : 0) - hot) * damp(9, dt);
    k.glow.color.copy(base).lerp(HOT, hot);
    film.color.copy(k.glow.color);
    film.opacity = 0.34 + 0.2 * hot;
    m.breath += dt;
    m.phase += dt;
    hum += dt * (fallen ? 26 : 74 + 30 * hot);
    for (const b of blades) {
      // 前後の羽は逆に振る。墜ちたあとは力なく痙攣する
      const beat = Math.sin(hum + b.back * Math.PI) * (fallen ? 0.16 * Math.max(0, Math.sin(m.breath * 5)) : 0.36);
      b.o.rotation.set(0, b.side * (b.back ? 0.5 : 0.12) * (1 + 0.5 * hot), b.side * (beat + (fallen ? -0.3 : 0.24)));
    }
    m.upper.position.y = 3 + Math.sin(m.breath * 2.6) * 0.18 - m.crouch * 0.4;
    m.crouchVel += (-m.crouch * 130 - m.crouchVel * 13) * dt;
    m.crouch = clamp(m.crouch + m.crouchVel * dt, -0.25, 1);
    legs.position.y = fallen ? 1.95 : 0.85;
    // 進む向きへ深く傾く
    const f = damp(6, dt);
    body.rotation.x += (clamp(s.forward / 34, -0.5, 0.6) - 0.24 * hot + (fallen ? 0.25 : 0) - body.rotation.x) * f;
    m.root.rotation.x *= 1 - f;
    m.root.rotation.z += (clamp(s.right / 30, -0.65, 0.65) - m.root.rotation.z) * f;
    tail.rotation.x = Math.sin(m.breath * 2.6 - 1) * 0.08 - body.rotation.x * 0.55 - 0.3 * hot;
    tail.rotation.y = Math.sin(m.breath * 1.7) * 0.1;
    armR.rotation.x = -body.rotation.x * 0.8 + 0.12 * hot;
    return false;
  });
}

export const HORNET_GEAR: Partial<Record<Slot, Record<string, (r: Rig, S: Shape) => void>>> = {
  armR: {
    /** 羽音の機関砲を、あごの付け根ごと腕に継ぐ */
    needle: (r, S) => {
      const L = S.limb;
      const y = -S.fore * 0.55;
      const tones = { main: 'dark', sub: 'accent' } as const;
      r.add('forearmR', move(shell(tones.main, [{ y: -0.36, w: 0.5 * L, f: 0.34 * L, b: 0.3 * L }, { y: 0, w: 0.6 * L, f: 0.38 * L, b: 0.36 * L }, { y: 0.34, w: 0.46 * L, f: 0.28 * L }], 14), 0, y, 0), move(disc(tones.sub, 0.33 * L, 0.1, 'y'), 0, y + 0.04, 0));
      r.add('gripR', join([
        // 節のある胴。尾と同じ、細い段を重ねる
        ...[0, 1, 2].map((i) => shell(i % 2 ? tones.sub : tones.main, [{ y: -0.5 + i * 0.34, w: 0.42 - i * 0.05, f: 0.24 - i * 0.03, b: 0.27 - i * 0.03, e: 2.6 }, { y: -0.2 + i * 0.34, w: 0.46 - i * 0.05, f: 0.26 - i * 0.03, b: 0.29 - i * 0.03, e: 2.6 }], 14)),
        // 3本の針を束ねた銃身
        ...[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2;
          return rod('metal', [Math.sin(a) * 0.09, 0.4, Math.cos(a) * 0.09], [Math.sin(a) * 0.05, 2.05, Math.cos(a) * 0.05], 0.045, 0.014);
        }),
        loft('frame', [{ y: 0.95, w: 0.3, f: 0.15, e: 2 }, { y: 1.08, w: 0.3, f: 0.15, e: 2 }], 12),
        // 横に張った小さな羽が、熱を逃がす
        ...pair(along(both(slab('sub', [[-0.12, -0.5], [0.14, -0.4], [0.05, 0.5], [-0.05, 0.48]], 0.03)), [0.2, 0.25, -0.12], [0.85, -0.35, -0.42])),
      ]).rotateX(Math.PI / 2));
      r.streak('gripR', [0, 0.27, -0.25], [0, 0.22, 0.35], 0.07);
      r.muzzles.R = [0, 0, 2.1];
    },
  },
  back: {
    /** 肩甲骨から後ろへ流した、2対の細い羽。光る膜の縁だけを見せる */
    vibe: (r, S) => {
      const q = S.W;
      r.drop('backPack');
      r.nozzles.length = 0;
      r.jet('chest', [0.3 * q, 0.3, -1.05]);
      r.add('chest', move(shell('sub', [{ y: -0.42, w: 0.34 * q, f: 0.14, b: 0.26 }, { y: 0.16, w: 0.66 * q, f: 0.16, b: 0.36 }, { y: 0.44, w: 0.5 * q, f: 0.14, b: 0.24 }], 16), 0, 0.72, -0.62), ...pair(move(disc('metal', 0.17, 0.3, 'z', 'dark'), 0.3 * q, 0.98, -0.86)), ...pair(nozzle([0.24 * q, 0.42, -0.72], [0.05, -0.24, -0.2], 0.13)));
      const wing = (a: V, b: V, w: number) => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        r.add('chest', ...pair(along(both(slab('main', [[-w * 0.35, -l / 2], [w * 0.3, -l / 2], [w * 0.85, -l * 0.08], [w * 0.55, l * 0.3], [-w * 0.05, l / 2], [-w * 0.1, l * 0.1]], 0.05)), a, b)), ...pair(along(both(slab('accent', [[-w * 0.36, -l * 0.42], [-w * 0.18, -l * 0.42], [-w * 0.02, l * 0.46], [-w * 0.16, l * 0.1]], 0.08)), a, b)));
        for (const s of [-1, 1]) r.streak('chest', [s * (a[0] + (b[0] - a[0]) * 0.3 + w * 0.42), a[1] + (b[1] - a[1]) * 0.3, a[2] + (b[2] - a[2]) * 0.3 - 0.05], [s * (a[0] + (b[0] - a[0]) * 0.8 + w * 0.34), a[1] + (b[1] - a[1]) * 0.8, a[2] + (b[2] - a[2]) * 0.8 - 0.05], 0.045);
      };
      wing([0.3 * q, 1.0, -0.95], [1.75 * q, 2.35, -2.3], 0.62);
      wing([0.28 * q, 0.75, -0.95], [1.55 * q, 0.05, -2.35], 0.46);
    },
  },
};

/** 素材の絵。1枚の羽と、根元の節 */
export const hornetMat = ([a, b, c]: string[]): THREE.BufferGeometry[] => [
  ...[0, 1, 2, 3].map((i) => armor(a, 0.62 + i * 0.13 - (i === 3 ? 0.3 : 0), 0.1, 0.62, -0.75 + i * 0.52, i * 0.05, 0.06 * i, 0.86)),
  tube(c, 0.07, 2.4, 0, 0, 0, 0.03, 6).rotateY(Math.PI / 2).translate(0.1, 0.12, 0.36),
  tube(c, 0.045, 1.5, 0, 0, 0, 0.02, 6).rotateY(Math.PI / 2 + 0.3).translate(0.1, 0.12, -0.02),
  tube(b, 0.26, 0.42, 0, 0, 0, 0.2, 8).rotateY(Math.PI / 2).translate(-1.15, 0, 0.2),
];
