import * as THREE from 'three';
import { clamp, damp, lerp, wrapAngle } from '../../core/math';
import type { MechSpec } from '../../core/look';
import type { Slot } from '../../core/inventory';
import type { Rig, Shape } from '../frame';
import type { Mech } from '../mechModel';
import { along, cable, disc, join, loft, move, nozzle, pair, rod, shell, slab } from '../sculpt';
import { armor, axle, tube } from '../shapes';
import { both, lay, skeleton } from './skeleton';

/** 飛びかかる一連の形。core/foes/hound.ts の合図で替わる */
type Pose = 'run' | 'crouch' | 'leap' | 'rest';
const poses = new WeakMap<Mech, { id: Pose; t: number; sec: number }>();
export const strike = (m: Mech, id: Pose, sec: number) => poses.set(m, { id, t: 0, sec });

/** 脚1本。もも、すね、甲の長さと、甲の傾き。bend はひざの向き（1 で後ろへ、-1 で前へ折れる） */
interface Leg { limb: Mech['legL']; x: number; y: number; z: number; a: number; b: number; c: number; lean: number; bend: number; fore: boolean; beat: number }
/** 立ったときの背の高さ */
const TALL = 4.9;

/** 縦に立てて前後へ流した板。x が後ろ、y が上 */
const fin = (tone: Parameters<typeof slab>[0], pts: [number, number][], thick: number) => both(slab(tone, pts, thick / 2)).rotateY(Math.PI / 2);

/** 追い牙。白い殻、深い胸、背から尾へ流れる刃を持つ四つ脚 */
export function buildHound(spec: MechSpec): Mech {
  const k = skeleton(spec, { accent: '#c98a2e', metal: '#8f9599' });
  const { parts, body } = k;
  const { core, head, legs } = parts;

  // 背骨と、むき出しの腰。殻は胸と腰にだけ載せる
  k.put('core', core,
    lay(loft('frame', [{ y: -3.7, w: 0.9, f: 0.5 }, { y: -1.8, w: 0.8, f: 0.45 }, { y: 0.4, w: 1.1, f: 0.8 }, { y: 2.9, w: 1.3, f: 0.9, b: 0.6 }])),
    ...[-1.5, -1.0, -0.5, 0].map((z, i) => lay(loft(i % 2 ? 'metal' : 'dark', [{ y: z - 0.17, w: 1.05 + i * 0.12, f: 0.6 + i * 0.1, b: 0.5 }, { y: z + 0.17, w: 1.05 + i * 0.12, f: 0.6 + i * 0.1, b: 0.5 }]))),
    ...pair(cable('accent', [0.5, -0.35, 0.8], [0.6, -0.3, -2.0], [0.15, -0.35, 0], 0.075)), ...pair(rod('metal', [0.62, 0.15, 0.8], [0.6, 0.2, -1.9], 0.09, 0.09, 0.14)),
  );
  k.plate('core', core, lay(shell('main', [{ y: 0.3, w: 1.6, f: 1.05, b: 0.62 }, { y: 1.5, w: 2.35, f: 1.8, b: 0.95, e: 2.8, k: 0.2 }, { y: 2.5, w: 2.2, f: 1.65, b: 0.95, e: 2.8, k: 0.25 }, { y: 3.4, w: 1.2, f: 0.8, b: 0.6, k: 0.1 }], 18)));
  k.plate('core', core, lay(shell('main', [{ y: -3.9, w: 1.0, f: 0.4, b: 0.45 }, { y: -3.0, w: 1.95, f: 0.75, b: 0.8, e: 2.8 }, { y: -1.7, w: 1.25, f: 0.5, b: 0.6 }], 16)));
  // 胸の前の、割れた当て板
  k.plate('core', core, ...pair(move(slab('sub', [[-0.35, 0.75], [0.3, 0.5], [0.28, -0.5], [-0.2, -0.95]], 0.14, [0.3, 0.1]), 0.48, -0.55, 3.0, 0.45, 0.45)));
  // 背の刃。前ほど大きく、後ろへ流れる
  ([[2.7, 1.0], [1.5, 1.2], [0.2, 0.95], [-1.4, 0.8], [-2.7, 0.65]] as const).forEach(([z, s]) => {
    k.plate('core', core, fin('sub', [[-0.5, -0.2], [0.55, -0.2], [2.0, 1.15], [1.1, 0.95], [0.1, 0.55]].map(([x, y]): [number, number] => [x * s, y * s]), 0.2).translate(0, 0.72, z));
  });
  // 尾。2節でしなる
  const tail = new THREE.Group();
  tail.position.set(0, 0.3, -3.7);
  const tip = new THREE.Group();
  tip.position.set(0, 0.35, -1.9);
  core.add(tail.add(tip));
  k.put('core', tail, rod('frame', [0, 0, 0.2], [0, 0.35, -1.9], 0.26, 0.17), ...[0.3, 0.9, 1.5].map((d) => along(loft('main', [{ y: -0.24, w: 0.62 - d * 0.14, f: 0.31 - d * 0.07 }, { y: 0.24, w: 0.5 - d * 0.12, f: 0.25 - d * 0.06 }], 10), [0, d * 0.184 - 0.03, -d + 0.2], [0, d * 0.184 + 0.03, -d - 0.2])));
  k.put('core', tip, rod('frame', [0, 0, 0], [0, 0.2, -1.4], 0.16, 0.1), fin('sub', [[0.5, -0.1], [1.2, -0.28], [3.0, 0.75], [1.3, 0.42]], 0.12));

  // 首と頭。大きく割れるあご
  k.put('core', core, rod('frame', [0, 0.1, 2.9], [0, 0.75, 4.5], 0.5, 0.34), ...pair(cable('accent', [0.35, -0.3, 3.1], [0.3, 0.45, 4.5], [0.18, -0.25, 0.1], 0.07)));
  k.plate('core', core, along(shell('main', [{ y: -0.5, w: 1.35, f: 0.72 }, { y: 0.35, w: 1.0, f: 0.52 }], 14), [0, 0.35, 3.2], [0, 0.85, 4.4]));
  head.position.set(0, 0.85, 4.5);
  k.put('head', head, lay(loft('frame', [{ y: -0.4, w: 0.8, f: 0.35 }, { y: 0.9, w: 0.75, f: 0.2 }, { y: 2.0, w: 0.35, f: 0.08 }])));
  k.plate('head', head, lay(shell('main', [{ y: -0.6, w: 1.0, f: 0.3, b: 0.55 }, { y: 0.35, w: 1.35, f: 0.28, b: 0.6, e: 2.8 }, { y: 1.0, w: 0.85, f: 0.22, b: 0.36 }, { y: 2.35, w: 0.42, f: 0.16, b: 0.2 }], 14)));
  // 耳のように後ろへ流れる受信板
  k.plate('head', head, ...pair(move(fin('sub', [[-0.55, 0], [0.3, -0.1], [2.1, 0.95], [0.5, 0.5]], 0.13), 0.5, 0.4, 0.05, 0, 0.16, -0.32)));
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.22, 0.1);
  head.add(jaw);
  const fangs = (y: number, up: number, list: number[]) => list.flatMap((z) => pair(rod('metal', [0.42 - z * 0.12, y, z], [0.38 - z * 0.12, y + up * (z > 1.6 ? 0.55 : 0.32), z + 0.08], 0.075, 0.01)));
  k.put('head', head, ...fangs(-0.12, -1, [0.85, 1.25, 1.65, 2.05]));
  k.put('head', jaw, disc('metal', 0.26, 1.25, 'x', 'dark'), lay(shell('dark', [{ y: 0, w: 1.0, f: 0.42, b: 0.1 }, { y: 1.0, w: 0.75, f: 0.32, b: 0.08 }, { y: 2.1, w: 0.36, f: 0.16, b: 0.08 }], 12)), ...fangs(0.05, 1, [1.0, 1.45, 1.9]));
  // 細くつり上がった目と、口の奥の光
  for (const s of [-1, 1]) k.lamp(head, new THREE.BoxGeometry(0.14, 0.17, 0.85), s * 0.56, 0.22, 0.95, 0.2, s * -0.34);
  k.lamp(head, new THREE.BoxGeometry(0.5, 0.1, 0.9), 0, -0.2, 0.75);

  const all: Leg[] = [];
  const makeLeg = (side: number, fore: boolean, beat: number) => {
    const limb = k.limb();
    const l: Leg = fore
      ? { limb, x: side * 1.35, y: 0, z: 0, a: 2.15, b: 2.0, c: 0.95, lean: -0.22, bend: 1, fore, beat }
      : { limb, x: side * 1.05, y: 0.05, z: -2.9, a: 2.0, b: 1.95, c: 1.65, lean: -0.62, bend: -1, fore, beat };
    const id = fore ? 'legs' : 'core';
    limb.thigh.position.set(l.x, l.y, l.z);
    limb.shin.position.y = -l.a;
    limb.foot.position.y = -l.b;
    limb.thigh.add(limb.shin.add(limb.foot));
    (fore ? legs : core).add(limb.thigh);
    const w = fore ? 1 : 1.12;
    // 肩と腰は丸い軸に大きな殻をかぶせる
    k.put(id, limb.thigh, disc('metal', 0.5 * w, 0.62, 'x', 'dark'), loft('frame', [{ y: -l.a, w: 0.42, f: 0.24 }, { y: 0, w: 0.6, f: 0.42 }]), rod('metal', [side * 0.05, -0.3, -0.38 * l.bend], [0, -l.a * 0.92, -0.22 * l.bend], 0.07, 0.07, 0.12));
    k.plate(id, limb.thigh, move(shell('main', [{ y: -l.a * 0.84, w: 0.5 * w, f: 0.34 * w, b: 0.32 * w }, { y: -l.a * 0.3, w: 0.8 * w, f: 0.68 * w, b: 0.62 * w }, { y: 0.32, w: 0.72 * w, f: 0.62 * w, b: 0.6 * w }, { y: 0.68, w: 0.4 * w, f: 0.3 * w, b: 0.36 * w }], 14), side * 0.16, 0, 0, 0, 0, side * 0.06), move(slab('sub', [[-0.34, 0.42], [0.28, 0.5], [0.34, -0.3], [-0.05, -0.75], [-0.3, -0.35]], 0.08, [0.3, 0.15]), side * 0.56 * w, 0.02, 0, 0, side * Math.PI / 2));
    k.put(id, limb.shin, disc('metal', 0.3 * w, 0.62, 'x', 'dark'), loft('frame', [{ y: -l.b, w: 0.3, f: 0.17 }, { y: 0, w: 0.4, f: 0.24 }]));
    k.plate(id, limb.shin, shell('main', [{ y: -l.b * 0.9, w: 0.4 * w, f: 0.24, b: 0.22 }, { y: -l.b * 0.3, w: 0.58 * w, f: 0.36, b: 0.4 }, { y: 0.05, w: 0.46 * w, f: 0.28, b: 0.3 }], 12), fin('sub', [[-0.1, 0.45], [0.25, 0.3], [0.95, 1.0], [0.3, -0.45]].map(([x, y]): [number, number] => [x * 0.9 * l.bend, y]), 0.12).translate(0, -0.25, -0.12));
    // 甲と、地面をつかむ3本の爪
    const toe = (x: number, turn: number) => [rod('frame', [x * 0.4, -l.c + 0.22, 0], [x, -l.c + 0.24, 0.42], 0.15, 0.12), move(fin('metal', [[0.1, 0.16], [-0.35, 0.2], [-0.95, -0.2], [-0.25, -0.06], [0.1, -0.12]], 0.13), x, -l.c + 0.2, 0.42, 0, turn)];
    k.put(id, limb.foot, disc('metal', 0.22, 0.46, 'x', 'dark'), loft('frame', [{ y: -l.c + 0.12, w: 0.5, f: 0.26 }, { y: 0, w: 0.3, f: 0.17 }]), move(slab('main', [[-0.17, 0.1], [0.17, 0.1], [0.25, -l.c * 0.7], [-0.25, -l.c * 0.7]], 0.1), 0, 0, 0.16));
    // 足先は、甲の傾きを打ち消して地面と平らにする
    k.put(id, limb.foot, ...[toe(-0.3, -0.25), toe(0, 0), toe(0.3, 0.25)].flat().map((g) => g.translate(0, l.c, 0).rotateX(-l.lean).translate(0, -l.c, 0)));
    all.push(l);
    return limb;
  };
  legs.position.set(0, 0, 2.2);
  const legR = makeLeg(-1, true, 0.55);
  const legL = makeLeg(1, true, 0.43);
  makeLeg(-1, false, 0.1);
  makeLeg(1, false, 0);

  // 足先の場所（体の中心の下から見て、前と上）を決めると、脚の角度は計算で決まる
  const place = (l: Leg, y: number, z: number, curl: number) => {
    const p = body.rotation.x;
    const oz = l.z + (l.fore ? legs.position.z : 0);
    const hy = body.position.y + l.y * Math.cos(p) - oz * Math.sin(p);
    const hz = l.y * Math.sin(p) + oz * Math.cos(p);
    const c = l.lean + curl;
    const dy = y + l.c * Math.cos(c) - hy;
    const dz = z + l.c * Math.sin(c) - hz;
    const d = clamp(Math.hypot(dy, dz), Math.abs(l.a - l.b) + 0.3, (l.a + l.b) * 0.995);
    const to = Math.atan2(-dz, -dy);
    const a = to + l.bend * Math.acos(clamp((l.a * l.a + d * d - l.b * l.b) / (2 * l.a * d), -1, 1));
    const kneeY = -l.a * Math.cos(a);
    const kneeZ = -l.a * Math.sin(a);
    const b = Math.atan2(-(-d * Math.sin(to) - kneeZ), -(-d * Math.cos(to) - kneeY));
    l.limb.thigh.rotation.x = a - p;
    l.limb.shin.rotation.x = wrapAngle(b - a);
    l.limb.foot.rotation.x = wrapAngle(c - b);
  };

  const mix = { crouch: 0, leap: 0, rest: 0 };
  const base = k.glow.color.clone();
  const white = new THREE.Color('#fff0c8');
  let cycle = Math.random();
  let pace = 0;
  let yaw = 0;
  let sway = 0;
  return k.done(legL, legR, (m, s, dt) => {
    const lame = legL.thigh.parent !== legs;
    const pose = poses.get(m) ?? { id: 'run' as Pose, t: 0, sec: 1 };
    pose.t += dt;
    if (pose.t > pose.sec + (pose.id === 'crouch' ? 0.5 : 0) || lame) pose.id = 'run';
    const u = clamp(pose.t / pose.sec, 0, 1);
    for (const id of ['crouch', 'leap', 'rest'] as const) mix[id] += ((pose.id === id ? 1 : 0) - mix[id]) * damp(id === 'leap' ? 22 : pose.id === 'run' ? 7 : 12, dt);
    const { crouch, leap, rest } = mix;

    // 歩幅を速さに合わせ、足を滑らせない。速いほど、後ろ脚と前脚で交互に跳ねる走りになる
    const v = Math.hypot(s.forward, s.right);
    pace += (v - pace) * damp(10, dt);
    const run = clamp((pace - 6) / 14, 0, 1);
    const amp = clamp(pace / 4, 0, 1);
    const hold = lerp(0.62, 0.4, run);
    const step = lerp(2.4, 4.6, run) * Math.max(0.3, amp);
    const was = cycle;
    cycle += (dt * pace * hold * (s.forward < -1 ? -1 : 1)) / (step * (s.scale ?? 1) * (lame ? 0.6 : 1));
    m.breath += dt * (1.7 + rest * 5);

    m.crouchVel += (-m.crouch * 130 - m.crouchVel * 13) * dt;
    m.crouch = clamp(m.crouch + m.crouchVel * dt, -0.25, 1);
    const bound = Math.sin((cycle + 0.05) * Math.PI * 2) * run * amp;
    const free = 1 - Math.max(crouch, leap, rest);
    const shiver = crouch * (u > 0.55 ? Math.sin(m.breath * 47) * 0.05 : 0);
    const sunk = lame ? 0.35 : 0;
    m.upper.position.y = 0;
    body.position.y = TALL - 0.25 * run - sunk + free * bound * 0.32 + Math.sin(m.breath) * (0.05 + 0.12 * rest) - crouch * 1.75 - rest * 1.15 * (1 - u * u) - m.crouch * 0.5;
    body.position.x = shiver;
    const arcUp = lerp(-0.5, 0.42, u);
    body.rotation.x = free * bound * 0.1 + crouch * 0.17 + leap * arcUp + rest * 0.12 * (1 - u) + (lame ? 0.24 : 0);
    // 曲がる側へ体を傾け、尾を反対へ振る
    const turn = dt > 0 ? wrapAngle(m.root.rotation.y - yaw) / dt : 0;
    yaw = m.root.rotation.y;
    sway += (clamp(turn, -4, 4) * clamp(pace / 20, 0, 1) - sway) * damp(7, dt);
    m.root.rotation.x *= 1 - damp(8, dt);
    m.root.rotation.z = -sway * 0.12;

    legs.position.y = lame ? 1.1 : 0;
    for (const l of all) {
      const home = l.z + (l.fore ? 2.2 + 0.25 : 0.35);
      const p = (((cycle + (lame && !l.fore ? l.beat * 5 : lerp(l.fore === l.x > 0 ? 0 : 0.5, l.beat, run))) % 1) + 1) % 1;
      const air = p < hold ? 0 : (p - hold) / (1 - hold);
      const reach = p < hold ? 0.5 - p / hold : -0.5 + air * air * (3 - 2 * air);
      const lift = Math.sin(Math.PI * air) * (0.5 + 1.0 * run) * amp;
      let y = lift * free;
      let z = home + reach * step * amp * free;
      let curl = (Math.sin(Math.PI * air) * 0.9 * amp - (p < hold ? 0 : 0.1)) * free;
      z += crouch * (l.fore ? 1.0 : 1.15) + rest * (l.fore ? 1.1 * (1 - u) : 0.3);
      if (leap > 0.01) {
        // 前脚を突き出し、後ろ脚を伸ばしきってから、着地へ向けて引き寄せる
        const ty = body.position.y + (l.fore ? lerp(-0.7, -4.4, u * u) : lerp(-4.0, -3.4, u));
        const tz = l.fore ? home + lerp(4.0, 1.6, u * u) : home + lerp(-3.0, 1.2, u * u);
        y = lerp(y, ty, leap);
        z = lerp(z, tz, leap);
        curl = lerp(curl, l.fore ? -0.9 * (1 - u) : 0.9 * (1 - u), leap);
      }
      // 片脚を失った体は enemyView が沈めるので、足はその分だけ上へ
      place(l, y + (lame ? 1.1 : 0), z, curl);
    }

    const bite = Math.max(crouch * (0.25 + 0.25 * u), leap * 0.75 * (1 - u * 0.6), rest * (0.22 + 0.1 * Math.sin(m.breath)));
    jaw.rotation.x += (bite + 0.06 - jaw.rotation.x) * damp(20, dt);
    head.rotation.set(-body.rotation.x * 0.8 + crouch * 0.12 - free * run * 0.12 + rest * 0.35 * (1 - u), sway * 0.16, 0);
    tail.rotation.set(0.25 * crouch - 0.35 * leap + bound * 0.16 - rest * 0.3, -sway * 0.22 + Math.sin(m.breath * 0.8) * 0.14, 0);
    tip.rotation.set(tail.rotation.x * 0.8 + Math.sin(m.breath * 1.1) * 0.08, tail.rotation.y * 1.3 + crouch * Math.sin(m.breath * 6) * 0.3, 0);
    k.glow.color.copy(base).lerp(white, crouch * (0.35 + 0.65 * u) * (0.75 + 0.25 * Math.sin(m.breath * 40)));
    return pose.id === 'run' && amp > 0.4 && Math.floor(was * 2) !== Math.floor(cycle * 2);
  });
}

export const HOUND_GEAR: Partial<Record<Slot, Record<string, (r: Rig, S: Shape) => void>>> = {
  armR: {
    /** 前脚の甲ごと、腕に継いだ3本の長い爪 */
    claw: (r, S) => {
      const L = S.limb;
      const F = S.fore;
      const nail = (x: number, l: number, turn: number) => {
        const pts: [number, number][] = [[-0.16, 0], [0.13, 0], [0.2, l * 0.45], [-0.02, l], [0.02, l * 0.55]];
        // 刃は下（-Y）を向く。武器は +Z が切っ先
        return move(join([both(slab('metal', pts, 0.07)), both(slab('accent', [[-0.17, -0.05], [-0.06, -0.05], [-0.07, l * 0.2], [-0.12, l * 0.22]], 0.09))]).rotateY(-Math.PI / 2).rotateX(Math.PI / 2), x, 0, 0.35, 0, turn);
      };
      r.add('forearmR', move(shell('main', [{ y: -F * 0.98, w: 0.72 * L, f: 0.4 * L, b: 0.4 * L }, { y: -F * 0.5, w: 0.82 * L, f: 0.46 * L, b: 0.52 * L }, { y: -F * 0.05, w: 0.5 * L, f: 0.3 * L, b: 0.36 * L }], 16), 0, 0, 0),
        // ひじの後ろへ伸びる、脚の名残の刃
        move(both(slab('sub', [[-0.12, -F * 0.6], [0.16, -F * 0.5], [0.34, F * 0.2], [1.1, F * 0.85], [0.2, F * 0.45]], 0.06)), -0.05, -F * 0.45, -0.3 * L, 0, Math.PI / 2), disc('metal', 0.24 * L, 0.7 * L));
      r.add('gripR', join([
        loft('frame', [{ y: -0.5, w: 0.62, f: 0.22, b: 0.3 }, { y: 0.1, w: 0.95, f: 0.24, b: 0.32, e: 4 }, { y: 0.42, w: 0.85, f: 0.18, b: 0.22, e: 4 }]).rotateX(Math.PI / 2),
        move(slab('main', [[-0.42, -0.45], [0.42, -0.45], [0.52, 0.25], [0.2, 0.62], [-0.2, 0.62], [-0.52, 0.25]], 0.12, [0.35, 0.1]).rotateX(-Math.PI / 2), 0, 0.26, 0.05),
        ...[-0.34, 0, 0.34].map((x) => move(disc('metal', 0.14, 0.2, 'x'), x, 0, 0.38)),
        nail(-0.34, 2.7, -0.09), nail(0, 3.15, 0), nail(0.34, 2.7, 0.09),
      ]));
      r.hold.R = 'mount';
      r.muzzles.R = [0, 0, 3.2];
    },
  },
  legs: {
    /** 細く絞った前板と、ひざ裏から足首へ張った筋。かかとの刃で地面を蹴る */
    fleet: (r, S) => {
      const L = S.limb;
      const K = S.shin;
      const cord = (x: number): THREE.BufferGeometry => rod('metal', [x, -K * 0.1, -0.34 * L], [x * 0.5, -K * 0.86, -0.42 * L], 0.05, 0.05, 0.09);
      const heel: [number, number][] = [[-0.1, 0.1], [0.12, 0.2], [0.85, 0.95], [0.5, 0.1], [0.16, -0.62], [-0.06, -0.5]];
      r.both('shin',
        move(shell('main', [{ y: -K * 0.4, w: 0.34 * L, f: 0.14 * L, b: 0.05, k: 0.05 }, { y: 0, w: 0.54 * L, f: 0.2 * L, b: 0.06, k: 0.12 }, { y: K * 0.34, w: 0.36 * L, f: 0.14 * L, b: 0.05, k: 0.08 }], 14), 0, -K * 0.44, 0.24 * L, -0.06),
        // ひざの前で上へとがる
        move(slab('sub', [[-0.13, -0.3], [0.13, -0.3], [0.2, 0.05], [0, 0.72], [-0.2, 0.05]].map(([x, y]): [number, number] => [x * L, y * L]), 0.08, [0.9, 0]), 0, 0.02, 0.38 * L, 0.18),
        cord(0.14 * L), cord(-0.14 * L), move(disc('metal', 0.1 * L, 0.42 * L), 0, -K * 0.1, -0.34 * L),
        move(both(slab('sub', heel.map(([x, y]): [number, number] => [x * L, y * L]), 0.06)), -0.05, -K * 0.72, -0.4 * L, 0, Math.PI / 2),
        nozzle([0, -K * 0.62, -0.5 * L], [0, -0.22, -0.16], 0.1 * L));
      r.both('thigh', move(slab('main', [[-0.12, 0.3], [0.14, 0.4], [0.2, -0.2], [0, -0.62], [-0.16, -0.2]].map(([x, y]): [number, number] => [x * L, y * L]), 0.08), 0.36 * L, -S.thigh * 0.45, 0.04, 0, Math.PI / 2));
    },
  },
};

/** 素材の絵。根元の軸に付いた、曲がった牙 */
export const houndMat = ([a, b, c]: string[]): THREE.BufferGeometry[] => [
  ...[0, 1, 2, 3, 4].map((i): THREE.BufferGeometry => {
    const q = 0.2 + i * 0.27;
    return tube(a, 0.42 - i * 0.075, 0.56, 0, 0, 0, 0.42 - (i + 1) * 0.082, 8).rotateX(-Math.PI / 2 - q * 0.55).translate(0, -0.55 + i * 0.44, -0.42 * (i * 0.27) ** 2 * 3);
  }),
  axle(b, 0.52, 0.8, 0, -0.95, 0), axle(c, 0.3, 0.92, 0, -0.95, 0), armor(b, 0.9, 0.35, 0.9, 0, -0.62, 0, 0.75),
];
