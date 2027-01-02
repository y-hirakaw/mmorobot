import * as THREE from 'three';
import type { CaptivePart } from '../core/unpick';
import type { MechSpec } from '../core/look';
import { enemyDef } from '../core/enemy';
import { damp } from '../core/math';
import { asActor } from './layers';
import { buildMech, type Mech } from './mechModel';
import { disc, facets, join, loft, move, paint, rod, skin, slab, type Scheme, type V } from './sculpt';

/**
 * 第4話の、動けないヒナノの機体。今ある機体（view/foes/hinano.ts）を、耳、扇、腕、脚に分け、1つずつ外せるようにする。
 * 仰向けに寝かせる姿勢と、壁に寄りかかる姿勢、胸の扉、吐き出される操縦席もここ
 */
const SPEC = (): MechSpec => enemyDef({ type: 'hinano' }).look;
const schemeOf = ({ colors: c, wear }: MechSpec): Scheme => ({ name: '', main: c.main, sub: c.sub, frame: c.frame, dark: c.dark, glow: c.glow, accent: wear!.accent, metal: wear!.metal, loot: c.sub, lootMark: wear!.accent });

/** つながった面ごとに分け、pick が true の塊だけを別の面にして返す */
function split(m: THREE.Mesh, pick: (center: THREE.Vector3) => boolean): THREE.Mesh {
  const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
  const p = g.getAttribute('position');
  const n = p.count / 3;
  const head = Array.from({ length: n }, (_, i) => i);
  const find = (i: number): number => (head[i] === i ? i : (head[i] = find(head[i])));
  const seen = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    const key = `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
    const t = Math.floor(i / 3);
    const was = seen.get(key);
    if (was === undefined) seen.set(key, t);
    else head[find(t)] = find(was);
  }
  const sum = new Map<number, { c: THREE.Vector3; n: number }>();
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const r = find(Math.floor(i / 3));
    const s = sum.get(r) ?? sum.set(r, { c: new THREE.Vector3(), n: 0 }).get(r)!;
    s.c.add(v.fromBufferAttribute(p, i));
    s.n++;
  }
  const out = new Set([...sum].filter(([, s]) => pick(s.c.divideScalar(s.n))).map(([r]) => r));
  const cut = (want: boolean) => {
    const keep = Array.from({ length: n }, (_, t) => t).filter((t) => out.has(find(t)) === want);
    const to = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) {
      const k = a.itemSize * 3;
      const list = new Float32Array(keep.length * k);
      keep.forEach((t, i) => list.set(a.array.slice(t * k, t * k + k), i * k));
      to.setAttribute(name, new THREE.BufferAttribute(list, a.itemSize, a.normalized));
    }
    return to;
  };
  const off = new THREE.Mesh(cut(true), m.material);
  off.castShadow = m.castShadow;
  off.receiveShadow = m.receiveShadow;
  m.geometry = cut(false);
  return off;
}

export interface Hatch { root: THREE.Group; /** ちょうつがいを軸に開く。外すときは中身ごと投げる */ door: THREE.Group; hole: THREE.Mesh }
/** 胸の扉。右上の角がつぶれて枠ごと内側へ曲がり、めくれた扉の角が枠に食いこんでいる。中は、面のすぐ手前に置いた黒い板で、深さがあるように見せる */
export function buildHatch(spec = SPEC()): Hatch {
  const scheme = schemeOf(spec);
  const root = new THREE.Group();
  const mat = skin();
  const [W, H] = [0.5, 0.52];
  // 枠。角を落とした4本の縁
  const [dx, dy] = [W - 0.11, H - 0.1];
  const rim = ([[-W, -H, W, -H], [W, -H, W + 0.02, 0.08], [W + 0.02, 0.08, dx, dy], [dx, dy, 0.06, H + 0.03], [0.06, H + 0.03, -W, H], [-W, H, -W, -H]] as const).map(([a, b, c, d]) => rod('frame', [a, b, 0], [c, d, 0], 0.075));
  root.add(paint([...rim, ...[[-W, -H], [W, -H], [dx, dy], [-W, H]].map(([x, y]) => disc('metal', 0.1, 0.16, 'z', 'dark').translate(x, y, 0))], scheme, mat));
  const hole = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[-W, -H], [W, -H], [W + 0.02, 0.08], [dx, dy], [0.06, H + 0.03], [-W, H]].map(([x, y]) => new THREE.Vector2(x, y)))), new THREE.MeshBasicMaterial({ color: '#07090d' }));
  hole.position.z = -0.01;
  root.add(hole);
  const door = new THREE.Group();
  door.position.set(-W, 0, 0.03);
  const [w, h] = [W * 2 - 0.1, H * 2 - 0.1];
  const at = (x: number, y: number, z: number): V => [x * w, (y - 0.5) * h, z];
  // 表。角へ向けた折れ目が入り、そこから先がへこむ
  const T = 0.1;
  const P = { a: at(0, 0, T), b: at(1, 0, T), c: at(1, 0.6, T), d: at(0.56, 1, T), e: at(0, 1, T), dent: at(0.98, 0.99, T + 0.3), m: at(0.5, 0.52, T + 0.05) };
  const face = facets('main', [[P.a, P.b, P.m], [P.b, P.c, P.m], [P.c, P.d, P.m], [P.d, P.e, P.m], [P.e, P.a, P.m], [P.c, P.dent, P.d]], () => 1, 0.1);
  const side = facets('dark', [[P.a, at(0, 0, -0.03), P.b], [P.b, at(0, 0, -0.03), at(1, 0, -0.03)], [P.b, at(1, 0, -0.03), P.c], [P.c, at(1, 0, -0.03), P.dent], [P.e, at(0, 1, -0.03), P.a], [P.a, at(0, 1, -0.03), at(0, 0, -0.03)], [P.d, P.dent, at(0, 1, -0.03)], [P.d, at(0, 1, -0.03), P.e]], () => 1, 0.1);
  const back = facets('dark', [[at(0, 0, -0.03), at(0, 1, -0.03), P.dent], [at(0, 0, -0.03), P.dent, at(1, 0, -0.03)]]);
  door.add(paint([face, side, back, rod('metal', at(1, 0.6, T + 0.01), at(0.56, 1, T + 0.01), 0.022), move(slab('sub', [[-0.07, 0.3], [0.07, 0.3], [0.07, -0.3], [-0.07, -0.3]], 0.05), 0.2, -0.05, T + 0.01), move(slab('metal', [[-0.1, 0.035], [0.1, 0.035], [0.1, -0.035], [-0.1, -0.035]], 0.05), 0.62, -0.28, T + 0.02),
    disc('metal', 0.06, 0.34, 'y', 'dark').translate(0, 0.28, 0.02), disc('metal', 0.06, 0.34, 'y', 'dark').translate(0, -0.28, 0.02)], scheme, mat));
  root.add(door);
  return { root, door, hole };
}

/** 操縦席だけ。体の芯から、そのまま抜けた形。切り口のつめと管が残る */
export function buildPod(): { root: THREE.Group; hatch: Hatch } {
  const spec = SPEC();
  const root = new THREE.Group();
  const mat = skin();
  root.add(paint([
    loft('main', [{ y: -0.95, w: 1.0, f: 0.52, e: 4 }, { y: -0.72, w: 1.5, f: 0.74, b: 0.7, e: 4 }, { y: 0.3, w: 1.62, f: 0.78, b: 0.78, e: 4 }, { y: 0.72, w: 1.36, f: 0.7, b: 0.68, e: 4 }, { y: 0.98, w: 0.8, f: 0.42, e: 4 }], 20),
    loft('sub', [{ y: -0.5, w: 1.66, f: 0.79, b: 0.8, e: 4 }, { y: -0.36, w: 1.67, f: 0.8, b: 0.81, e: 4 }], 20),
    loft('frame', [{ y: 0.9, w: 0.5, f: 0.25 }, { y: 1.15, w: 0.4, f: 0.2 }]), loft('frame', [{ y: -1.15, w: 0.62, f: 0.3 }, { y: -0.9, w: 0.74, f: 0.36 }]),
    // 肩だった所の、外れた継ぎ手
    ...[-1, 1].flatMap((s) => [disc('metal', 0.26, 0.3, 'x', 'dark').translate(s * 0.86, 0.42, 0), rod('dark', [s * 0.9, 0.3, 0.1], [s * 1.16, 0.04, 0.2], 0.05)]),
    rod('dark', [0.1, 1.1, 0], [0.34, 1.36, 0.1], 0.045), rod('dark', [-0.1, -1.1, 0], [-0.4, -1.3, 0.16], 0.045),
  ], schemeOf(spec), mat));
  const hatch = buildHatch(spec);
  hatch.root.position.set(0, 0.06, 0.83);
  root.add(hatch.root);
  return { root: asActor(root), hatch };
}

const X = new THREE.Vector3(1, 0, 0);
const turn = new THREE.Quaternion();
const swing = (o: THREE.Object3D, x: number, y = 0, z = 0) => void o.rotation.set(x, y, z);

/** 分けた機体。lay（仰向け）か sit（寄りかかる）を、毎コマ呼んで姿勢を決める */
export class Bound {
  readonly pieces: Record<CaptivePart, THREE.Object3D>;
  readonly hatch: Hatch;
  readonly off = new Set<CaptivePart>();
  /** 部位ごとの揺れの強さ。外されかけると上がる */
  readonly shake: Partial<Record<CaptivePart, number>> = {};
  /** 体全体の揺れ。中から扉をたたいたときなど */
  jolt = 0;
  private readonly home = new Map<THREE.Object3D, { p: THREE.Vector3; parent: THREE.Object3D }>();
  private time = 0;

  constructor(readonly mech: Mech = buildMech(SPEC())) {
    const { parts, legL, legR, gear } = mech;
    const head = parts.head.children.find((o): o is THREE.Mesh => o instanceof THREE.Mesh && !!o.geometry.getAttribute('normal') && !(o.material instanceof THREE.MeshBasicMaterial))!;
    const ear = (s: number) => {
      const g = new THREE.Group();
      g.add(split(head, (c) => c.x * s > 0.27));
      parts.head.add(g);
      return g;
    };
    const fan = new THREE.Group();
    parts.armL.add(fan);
    const own = (gear?.shoulder ?? []).filter((m) => m.parent === parts.armL);
    const lamps = parts.armL.children.filter((o) => o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial);
    fan.add(...own, ...lamps);
    this.pieces = { earL: ear(1), earR: ear(-1), fan, armL: parts.armL, armR: parts.armR, legL: legL.thigh, legR: legR.thigh };
    for (const o of Object.values(this.pieces)) this.home.set(o, { p: o.position.clone(), parent: o.parent! });
    this.hatch = buildHatch(mech.spec);
    this.hatch.root.position.set(0, 0.56, 0.96);
    this.hatch.root.rotation.x = -0.06;
    parts.core.add(this.hatch.root);
    asActor(mech.root);
  }

  /** 部位を、いまの場所のまま切り離して返す。もう無ければ null */
  take(part: CaptivePart, to: THREE.Object3D): THREE.Object3D | null {
    if (this.off.has(part)) return null;
    this.off.add(part);
    const o = this.pieces[part];
    this.mech.root.updateMatrixWorld(true);
    to.attach(o);
    return o;
  }
  /** 見せずに外しておく */
  drop(part: CaptivePart) {
    if (this.off.has(part)) return;
    this.off.add(part);
    this.pieces[part].removeFromParent();
  }

  /** 腰と胸の高さ。脚を伸ばした立ち姿が基準 */
  private raise(hip: number) {
    const { mech } = this;
    mech.parts.legs.position.y = hip;
    mech.upper.position.y = hip + mech.gait.rise;
  }
  /** 立っているときの、腰の高さ（拡大する前） */
  get hip() {
    const { thigh, shin, sole } = this.mech.gait;
    return thigh + shin + sole;
  }
  private limp(arm: { L: number[]; R: number[] }) {
    const { arms } = this.mech;
    for (const q of ['L', 'R'] as const) {
      const [x, z, bend] = arm[q];
      swing(arms![q].shoulder, x, 0, (q === 'L' ? 1 : -1) * z);
      swing(arms![q].fore, bend);
    }
  }
  private tremble(dt: number) {
    this.time += dt;
    const t = this.time;
    this.jolt *= 1 - damp(7, dt);
    for (const [k, v] of Object.entries(this.shake) as [CaptivePart, number][]) {
      const o = this.pieces[k];
      if (this.off.has(k) || !v) continue;
      o.rotation.x += Math.sin(t * 43) * 0.07 * v;
      o.rotation.z += Math.sin(t * 57 + 1) * 0.09 * v;
    }
  }

  /** 帯の上に仰向け。足は機体の正面へ、頭は後ろへ向く。p は体の真ん中 */
  lay(p: { x: number; y: number; z: number }, yaw: number, dt: number) {
    const { mech } = this;
    const { root, legL, legR, parts } = mech;
    const k = root.scale.x;
    const mid = this.hip * 0.94 * k;
    root.rotation.set(-Math.PI / 2, yaw, 0);
    root.position.set(p.x + Math.sin(yaw) * mid, p.y + 1.05 + Math.abs(Math.sin(this.time * 31)) * this.jolt * 0.12, p.z + Math.cos(yaw) * mid);
    this.raise(this.hip);
    swing(parts.legs, 0);
    swing(mech.upper, 0);
    swing(mech.lower, 0);
    // 耳と扇は後ろへ流れる形なので、床へ沈まないよう、頭と付け根を起こす
    swing(parts.head, 0.86);
    swing(this.pieces.fan, 0.62, 0, -0.16);
    swing(this.pieces.earL, 0, 0, 0);
    swing(this.pieces.earR, 0, 0, 0);
    this.limp({ L: [-0.1, 0.42, -0.24], R: [-0.14, 0.34, -0.16] });
    const grip = mech.arms!.R.grip;
    grip.quaternion.copy(turn.setFromAxisAngle(X, 1.42));
    for (const [leg, s] of [[legL, 1], [legR, -1]] as const) {
      swing(leg.thigh, -0.1, s * 0.12, s * 0.13);
      swing(leg.shin, 0.2);
      swing(leg.foot, 0.34);
      swing(leg.toe ?? leg.foot, 0.2);
    }
    if (mech.skirt) swing(mech.skirt, 0.5);
    this.tremble(dt);
  }

  /** 壁に寄りかかって座る。胸の扉が正面を向く。脚が無ければ、腰が床に着く */
  sit(p: { x: number; y: number; z: number }, yaw: number, dt: number, lean = 0.34) {
    const { mech } = this;
    const { root, legL, legR, parts } = mech;
    root.rotation.set(-lean, yaw, Math.sin(this.time * 33) * this.jolt * 0.02);
    root.position.set(p.x, p.y, p.z);
    this.raise(0.5);
    swing(parts.legs, 0);
    swing(mech.upper, 0);
    swing(parts.head, 0.3, 0.34, -0.1);
    swing(this.pieces.fan, 0.1);
    this.limp({ L: [-0.1, 0.24, -0.5], R: [-0.12, 0.2, -0.34] });
    mech.arms!.R.grip.quaternion.copy(turn.setFromAxisAngle(X, 1.1));
    for (const [leg, s] of [[legL, 1], [legR, -1]] as const) {
      swing(leg.thigh, -1.5 + lean, s * 0.24, 0);
      swing(leg.shin, 0.34);
      swing(leg.foot, 0.1);
      swing(leg.toe ?? leg.foot, 0);
    }
    if (mech.skirt) swing(mech.skirt, -0.9);
    this.tremble(dt);
  }
}

/** 帯の両わきから起きて、腕と脚をはさむ留め具。k が 0 で寝て、1 で閉じる */
export function buildClamps(): { root: THREE.Group; set: (k: number) => void } {
  const scheme: Scheme = { name: '', main: '#46544c', sub: '#333f38', frame: '#7f8f76', dark: '#1f2a24', glow: '#d8f06a', accent: '#97a58a', metal: '#dfe6cf', loot: '#46544c', lootMark: '#333f38' };
  const root = new THREE.Group();
  const mat = skin();
  const claw = (s: number) => join([
    disc('dark', 0.3, 0.8, 'z', 'frame'), rod('accent', [0, 0, 0], [s * 0.1, 1.7, 0], 0.26, 0.24), rod('accent', [s * 0.1, 1.7, 0], [s * -1.1, 2.35, 0], 0.24, 0.2),
    move(loft('dark', [{ y: -0.45, w: 0.5, f: 0.34, e: 6 }, { y: 0.1, w: 0.6, f: 0.4, e: 6 }], 10), s * -1.2, 2.1, 0),
  ]);
  const list = ([[-1, 2.6], [1, 2.6], [-1, -2.2], [1, -2.2]] as const).map(([s, z]) => {
    const g = new THREE.Group();
    g.position.set(s * 2.75, 0.25, z);
    g.add(paint([claw(s)], scheme, mat));
    root.add(g);
    return { g, s };
  });
  asActor(root);
  const set = (k: number) => {
    for (const { g, s } of list) g.rotation.z = -s * 1.5 * (1 - k);
    root.visible = k > 0.01;
  };
  set(0);
  return { root, set };
}
