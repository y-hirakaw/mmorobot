import * as THREE from 'three';
import wringer from '../../data/enemies/wringer.json';
import { damp } from '../../core/math';
import type { MechSpec } from '../../core/look';
import type { Rig, Shape } from '../frame';
import { held } from '../held';
import { ACTOR, MAIN_ONLY } from '../layers';
import type { Mech, PartId } from '../mechModel';
import { cable, join, loft, move, pair, rod, slab, type V } from '../sculpt';
import { armor } from '../shapes';
import { both, skeleton } from './skeleton';
import { Loose } from './titan';

const { special: P, scale: SCALE, parts: PART } = wringer;
/** core/foes/wringer の PLATES と同じ順。上から見て右回り */
const PLATES = ['head', 'armL', 'legs', 'armR'] as const satisfies readonly PartId[];
const MID = 3.6;
/** 板の中心までの距離。開いたとき、縮めきったとき */
const OPEN = PART.head.offset[2];
const SHUT = 1.05;
/** 水の塊の半分の幅。空、満ちたとき、縮めきったとき */
const FULL = 2.2;
const TIGHT = 0.62;

export interface Wring {
  /** core の mem をそのまま見る。刃の長さと向きは、毎コマそこから読む */
  mem: Record<string, number>;
  at: { x: number; y: number; z: number };
  draw(time: number): void;
  press(time: number): void;
  cut(): void;
  ease(): void;
  burst(): void;
}
export const wringOf = (m: Mech) => m.root.userData.wring as Wring;

/** 水の塊。上の縁ほど明るい四角。揺れは頂点を動かして付ける */
function cubeGeo(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(2, 2, 2, 5, 5, 5);
  const p = g.getAttribute('position');
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)];
    const rim = v.filter((n) => Math.abs(n) > 0.95).length > 1 ? 1 : 0;
    const k = 0.42 + 0.22 * (v[1] + 1) / 2 + rim * 0.36;
    c.set([k * 0.82, k, k * 0.98], i * 3);
    // 器が無いので、面はわずかにふくらむ
    const puff = 1 + 0.07 * (1 - Math.max(...v.map((n) => Math.abs(n) % 1)));
    p.setXYZ(i, v[0] * puff, v[1] * puff, v[2] * puff);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** 絞り。同じ圧し板が四方から水の塊を挟み、上下の十字の枠に沿って動く */
export function body(spec: MechSpec): Mech {
  const k = skeleton(spec, { accent: '#d7e2dc', metal: '#8fa09f' });
  const { parts } = k;

  // 十字の枠と、真ん中の軸受け。上下で同じ。枠の先を柱でつなぎ、板を押す筒を受け止める
  const ARM = 4.35;
  const cross = (y: number) => [0, Math.PI / 2].map((a) => loft('frame', [{ y: -ARM - 0.3, w: 0.5, f: 0.24, e: 8 }, { y: -ARM, w: 0.66, f: 0.34, e: 8 }, { y: 0, w: 0.9, f: 0.42, e: 8 }, { y: ARM, w: 0.66, f: 0.34, e: 8 }, { y: ARM + 0.3, w: 0.5, f: 0.24, e: 8 }], 12).rotateX(Math.PI / 2).rotateY(a).translate(0, y, 0));
  const hub = (y: number, s: number) => move(loft('sub', [{ y: -0.5, w: 2.5, f: 1.25, e: 2, c: 'dark' }, { y: -0.36, w: 2.5, f: 1.25, e: 2 }, { y: 0.16, w: 2.1, f: 1.05, e: 2, c: 'dark' }, { y: 0.24, w: 2.1, f: 1.05, e: 2 }, { y: 0.5, w: 1.1, f: 0.55, e: 2 }], 20), 0, y, 0, s < 0 ? Math.PI : 0);
  const post = (i: number) => join([
    loft('frame', [{ y: -2.95, w: 0.5, f: 0.26, e: 7 }, { y: -0.9, w: 0.5, f: 0.26, e: 7 }, { y: -0.7, w: 1.15, f: 0.42, e: 7, c: 'sub' }, { y: 0.7, w: 1.15, f: 0.42, e: 7, c: 'sub' }, { y: 0.9, w: 0.5, f: 0.26, e: 7 }, { y: 2.95, w: 0.5, f: 0.26, e: 7 }], 12),
  ]).translate(0, MID, ARM).rotateY((i * Math.PI) / 2);
  k.put('core', parts.core, ...cross(MID + 3), ...cross(MID - 3), hub(MID + 3.35, 1), hub(MID - 3.35, -1), ...[0, 1, 2, 3].map(post));

  const rows = PLATES.map((id, i) => {
    const o = id === 'legs' ? k.limb().thigh : parts[id];
    if (id === 'legs') parts.legs.add(o);
    const turn = (i * Math.PI) / 2;
    o.rotation.y = turn;
    // 水を押す面は縦に長い六角。幅は水より狭く、角から水がはみ出して見える
    const face = (w: number, h: number): [number, number][] => [[-w * 0.55, -h], [w * 0.55, -h], [w, -h * 0.62], [w, h * 0.62], [w * 0.55, h], [-w * 0.55, h], [-w, h * 0.62], [-w, -h * 0.62]];
    k.plate(id, o, both(slab('main', face(1.28, 2.5), 0.17)));
    k.plate(id, o, slab('sub', face(0.92, 1.9), 0.16).translate(0, 0, 0.17), ...[-1, 1].map((n) => loft('dark', [{ y: -0.62, w: 0.16, f: 0.1, e: 6 }, { y: 0.62, w: 0.16, f: 0.1, e: 6 }], 10).rotateZ(Math.PI / 2).translate(0, n * 1.25, 0.36)));
    // 板を押す太い筒。柱の輪を通って外へ突き出す
    k.put(id, o, loft('metal', [{ y: 0.2, w: 0.95, f: 0.475, e: 2, c: 'dark' }, { y: 0.5, w: 0.95, f: 0.475, e: 2, c: 'dark' }, { y: 0.52, w: 0.62, f: 0.31, e: 2 }, { y: 2.9, w: 0.62, f: 0.31, e: 2 }, { y: 2.92, w: 0.86, f: 0.43, e: 2, c: 'sub' }, { y: 3.25, w: 0.86, f: 0.43, e: 2, c: 'sub' }, { y: 3.27, w: 0.5, f: 0.25, e: 2, c: 'dark' }], 16).rotateX(Math.PI / 2));
    return { id, o, turn, far: OPEN, kick: 0 };
  });

  const wet = new THREE.MeshBasicMaterial({ color: '#58b9b4', vertexColors: true, transparent: true, opacity: 0.86 });
  const cube = new THREE.Mesh(cubeGeo(), wet);
  cube.position.y = MID;
  parts.core.add(cube);
  // 床から吸い上がる水の粒
  const beads = Array.from({ length: 9 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.1, 0.26), new THREE.MeshBasicMaterial({ color: i % 3 ? '#8fe0d8' : '#e6fffa' }));
    m.userData.a = i * 2.4;
    parts.core.add(m);
    return m;
  });

  // 刃と、出る前に床へ引く線
  const bar = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5);
  const sharp = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false });
  const mist = new THREE.MeshBasicMaterial({ color: '#7fe3da', transparent: true, opacity: 0.4, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  const line = new THREE.MeshBasicMaterial({ color: '#8ff4e8', transparent: true, opacity: 0.8, depthWrite: false, fog: false });
  const ghost = new THREE.MeshBasicMaterial({ color: '#8ff4e8', transparent: true, opacity: 0.3, depthWrite: false, fog: false });
  const jets = PLATES.map(() => ({ core: new Loose(bar, sharp, ACTOR), halo: new Loose(bar, mist, MAIN_ONLY), line: new Loose(bar, line, 0), ghost: new Loose(bar, ghost, 0) }));

  let phase: 'draw' | 'press' | 'cut' | 'ease' = 'ease';
  let clock = 0;
  let span = 1;
  let size = 0.5;
  let flash = 0;
  const go = (p: typeof phase, time = 1) => { phase = p; clock = 0; span = Math.max(0.01, time); };
  const wring: Wring = {
    mem: {}, at: { x: 0, y: 0, z: 0 },
    draw: (t) => go('draw', t),
    press: (t) => go('press', t),
    cut: () => go('cut'),
    ease: () => go('ease'),
    burst: () => { go('ease'); size = 0.35; flash = 1; for (const r of rows) r.kick = 1; },
  };

  const deep = new THREE.Color('#3f9c9a');
  const bright = new THREE.Color('#dffff8');
  const frost = new THREE.Color('#e9f6ff');
  const turnM = new THREE.Matrix4();
  const part = new THREE.Matrix4();
  const lay = (l: Loose, yaw: number, y: number, from: number, len: number, w: number, h: number, tip = 0) => l.matrix.copy(turnM.makeRotationY(yaw).setPosition(wring.at.x, wring.at.y + y, wring.at.z)).multiply(part.makeRotationX(-tip)).multiply(part.makeTranslation(0, 0, from)).multiply(part.makeScale(w, h, Math.max(0.01, len)));

  const m = k.done({ thigh: rows[2].o as THREE.Group, shin: new THREE.Group(), foot: new THREE.Group() }, { thigh: new THREE.Group(), shin: new THREE.Group(), foot: new THREE.Group() }, (mech, _, dt) => {
    mech.breath += dt;
    clock += dt;
    flash *= 1 - damp(6, dt);
    const { mem } = wring;
    mech.root.rotation.x = mech.root.rotation.z = 0;
    mech.crouchVel += (-mech.crouch * 90 - mech.crouchVel * 12) * dt;
    mech.crouch = Math.max(-0.3, Math.min(0.9, mech.crouch + mech.crouchVel * dt));
    const t = Math.min(1, clock / span);
    // 満ちるほど膨らみ、縮めると小さく明るくなる。軽い間は浮いて揺れる
    const want = phase === 'draw' ? 0.5 + (FULL - 0.5) * t : phase === 'press' ? FULL + (TIGHT - FULL) * t ** 0.6 : phase === 'cut' ? TIGHT * (1 - 0.35 * Math.min(1, clock / 3)) : 0.5;
    size += (want - size) * damp(mem.ice ? 0 : 9, dt);
    const squeeze = Math.max(0, Math.min(1, (FULL - size) / (FULL - TIGHT))) * (phase === 'press' || phase === 'cut' ? 1 : 0);
    k.body.position.y = -mech.crouch * 0.4 + (phase === 'press' || phase === 'cut' ? 0 : Math.sin(mech.breath * 2.1) * 0.16);
    const shake = phase === 'press' ? 0.05 * t : phase === 'cut' ? 0.03 : 0;
    const wob = mem.ice ? 0 : 0.05 * (1 - squeeze);
    cube.scale.set(size * (1 + wob * Math.sin(mech.breath * 5)), Math.min(2.5, size * (phase === 'press' || phase === 'cut' ? 2.6 : 1.12)) * (1 + wob * Math.sin(mech.breath * 5 + 2)), size * (1 + wob * Math.sin(mech.breath * 5 + 4)));
    wet.color.copy(deep).lerp(mem.ice ? frost : bright, mem.ice ? 0.9 : Math.max(squeeze ** 2, flash));
    wet.opacity = mem.ice ? 1 : 0.8 + 0.2 * squeeze;
    beads.forEach((b, i) => {
      b.visible = phase === 'draw' && !mem.ice && !mem.wet;
      const up = (mech.breath * 1.9 + i * 0.37) % 1;
      const r = 1.5 * (1 - up) + 0.3;
      b.position.set(Math.sin(b.userData.a + up) * r, -1.2 + up * 3, Math.cos(b.userData.a + up) * r);
      b.scale.setScalar(0.6 + up * 0.5);
    });
    for (const r of rows) {
      if (!attached(r.o, mech.root)) continue;
      r.kick *= 1 - damp(4, dt);
      const far = phase === 'press' || phase === 'cut' ? Math.max(SHUT, size + 0.2) : Math.max(OPEN - 0.5, size + 0.2);
      r.far += (far + r.kick * 1.1 - r.far) * damp(12, dt);
      const j = (Math.random() - 0.5) * shake;
      r.o.position.set(Math.sin(r.turn) * r.far + j, MID, Math.cos(r.turn) * r.far + j);
    }
    const on = (i: number) => attached(rows[i].o, mech.root) && attached(rows[(i + 1) % 4].o, mech.root);
    jets.forEach((q, i) => {
      const a = (mem.aim ?? 0) + Math.PI / 4 + (i * Math.PI) / 2;
      const len = (mem[`b${i}`] ?? 0) * P.length;
      const live = (mem.phase === 2 || mem.phase === 3) && len > 0;
      const rising = mem.phase === 3;
      const from = SHUT * SCALE;
      const beat = 0.85 + Math.random() * 0.3;
      q.core.show(live);
      q.halo.show(live);
      const y = rising ? 3 : 1.3;
      lay(q.core, a, y, from, len - from, 0.13 * beat, 0.26 * beat, rising ? mem.tip : 0);
      lay(q.halo, a, y, from, len - from, 0.42 * beat, 0.85 * beat, rising ? mem.tip : 0);
      // 前ぶれ。刃の出る所に線を引き、回る側へ薄い線をずらして向きを教える
      const warn = phase === 'press' && mem.phase === 1 && on(i) && (!mem.up || mem.one === i);
      const grow = Math.min(1, t * 1.7);
      q.line.show(warn && (t < 0.75 || Math.sin(clock * 46) > -0.2));
      lay(q.line, a, 0.12, from, P.length * grow - from, 0.3, 0.02);
      q.ghost.show(warn && !mem.up);
      lay(q.ghost, a + mem.way * 0.34 * ((clock * 1.3) % 1), 0.1, from, P.length * grow - from, 0.9, 0.02);
    });
    return false;
  });
  for (const q of jets) m.root.add(q.core, q.halo, q.line, q.ghost);
  for (const list of Object.values(m.plates)) for (const p of list) p.userData.keep = true;
  m.root.userData.wring = wring;
  const end = (i: number): V => [Math.sin(rows[i].turn) * OPEN, MID, Math.cos(rows[i].turn) * OPEN];
  return Object.assign(m, { kneels: true, limbs: [], stumps: { head: end(0), armL: end(1), legs: end(2), armR: end(3) } });
}

function attached(o: THREE.Object3D, root: THREE.Object3D): boolean {
  let p: THREE.Object3D | null = o;
  while (p && p !== root) p = p.parent;
  return p === root;
}

export const gear = {
  armR: {
    // 水刃銃。圧し板2枚で水の槽を挟み、針のように細い口へ絞る
    waterCutter: (r: Rig, S: Shape) => {
      held(r, S, 'R', join([
        ...pair(move(slab('loot', [[-0.34, -0.62], [0.3, -0.62], [0.38, -0.5], [0.38, 0.62], [0.26, 0.78], [-0.3, 0.78], [-0.4, 0.62], [-0.4, -0.5]], 0.09), 0.24, 0.1, 0, 0, Math.PI / 2)),
        ...pair(join([-0.26, 0.06, 0.38].map((y) => move(loft('lootMark', [{ y: -0.3, w: 0.1, f: 0.05, e: 6 }, { y: 0.3, w: 0.1, f: 0.05, e: 6 }], 8).rotateX(Math.PI / 2), 0.37, y, 0)))),
        loft('accent', [{ y: -0.5, w: 0.3, f: 0.2, e: 6 }, { y: -0.42, w: 0.4, f: 0.27, e: 6 }, { y: 0.62, w: 0.4, f: 0.27, e: 6 }, { y: 0.7, w: 0.3, f: 0.2, e: 6 }], 14),
        loft('dark', [{ y: 0.78, w: 0.44, f: 0.22, e: 3 }, { y: 1.0, w: 0.34, f: 0.17, e: 3 }, { y: 1.5, w: 0.2, f: 0.1, e: 2, c: 'metal' }, { y: 1.52, w: 0.3, f: 0.15, e: 2, c: 'lootMark' }, { y: 1.62, w: 0.3, f: 0.15, e: 2, c: 'metal' }, { y: 1.64, w: 0.13, f: 0.065, e: 2, c: 'metal' }, { y: 2.9, w: 0.1, f: 0.05, e: 2 }, { y: 2.92, w: 0.2, f: 0.1, e: 2, c: 'lootMark' }, { y: 3.04, w: 0.2, f: 0.1, e: 2, c: 'dark' }, { y: 3.12, w: 0.07, f: 0.035, e: 2, c: 'dark' }], 14),
        ...pair(rod('metal', [0.2, 0.8, 0.0], [0.08, 2.85, 0.0], 0.035)),
        cable('dark', [0, -0.55, -0.1], [0, -1.15, -0.2], [0, -0.2, -0.3], 0.07),
      ]).rotateX(Math.PI / 2), 0.3, 0.2, 3.1);
      r.hold.R = 'long';
    },
  },
  back: {
    // 圧縮水槽。四角い水を、背負い枠の2枚の板が上下から締めている
    pressTank: (r: Rig, S: Shape) => {
      const q = S.W;
      r.drop('backPack');
      const clamp = (y: number, up: number) => move(loft('loot', [{ y: 0, w: 1.5 * q, f: 0.5, e: 7 }, { y: 0.12, w: 1.6 * q, f: 0.54, e: 7 }, { y: 0.2, w: 1.3 * q, f: 0.42, e: 7, c: 'lootMark' }, { y: 0.3, w: 0.7 * q, f: 0.24, e: 5, c: 'dark' }], 16), 0, y, -1.28, up < 0 ? Math.PI : 0);
      r.add('chest',
        move(loft('accent', [{ y: -0.56, w: 1.2 * q, f: 0.4, e: 9 }, { y: -0.48, w: 1.3 * q, f: 0.44, e: 9 }, { y: 0.48, w: 1.3 * q, f: 0.44, e: 9 }, { y: 0.56, w: 1.2 * q, f: 0.4, e: 9 }], 20), 0, 0.6, -1.28),
        clamp(1.16, 1), clamp(0.04, -1),
        ...pair(join([rod('metal', [0.7 * q, -0.06, -1.62], [0.7 * q, 1.26, -1.62], 0.06), rod('metal', [0.7 * q, -0.06, -0.94], [0.7 * q, 1.26, -0.94], 0.06)])),
        loft('frame', [{ y: 0.1, w: 0.8 * q, f: 0.14 }, { y: 1.1, w: 0.9 * q, f: 0.16 }]).translate(0, 0, -0.74),
        ...pair(cable('lootMark', [0.3 * q, 1.4, -1.2], [0.42 * q, 1.2, -0.4], [0.1, 0.25, 0], 0.06)));
      for (const s of [-1, 1]) r.streak('chest', [0.5 * q * s, 0.2, -1.74], [0.5 * q * s, 1.0, -1.74], 0.1);
      r.nozzles.length = 0;
      r.jet('chest', [0.5 * q, -0.3, -1.2]);
    },
  },
};

/** 素材の絵。板2枚に挟まれた、四角いままの水 */
export const mat = ([a, b, c]: string[]): THREE.BufferGeometry[] => [
  armor(b, 1.5, 1.05, 1.5, 0, 0, 0, 0.96, 0.96),
  armor(a, 1.9, 0.26, 1.9, 0, 0.7, 0, 0.9, 0.9),
  armor(a, 1.9, 0.26, 1.9, 0, -0.7, 0, 0.9, 0.9),
  ...[-0.82, 0.82].map((x) => armor(c, 0.14, 1.5, 0.14, x, 0, 0.82)),
];
