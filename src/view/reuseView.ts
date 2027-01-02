import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pilotType } from '../core/arts';
import type { Game } from '../core/game';
import { itemDef, type Body, type Slot } from '../core/inventory';
import { hosts, type Host, type HostKind, type Used } from '../core/reuse';
import { mapDef } from '../core/world';
import schemes from '../data/schemes.json';
import { dispose } from './debris';
import { buildFrame, link, Rig, type Joint } from './frame';
import { gearBase, wear } from './gear';
import { asActor } from './layers';
import { LOOT, SCALE, stand } from './machine';
import { FOREIGN, move, paint, shell, slab, type Scheme } from './sculpt';
import { armor, axle, box, paint as tint, solid, toon } from './shapes';

/** 街の機体の塗り。どの乗り手の配色とも違う、町の壁になじむ沈んだ青緑1色。売った部品だけが、売った人の配色で浮く */
const TOWN: Scheme = { name: '', main: '#58807a', sub: '#3f5f5b', accent: '#58807a', frame: '#2f403f', metal: '#70827e', dark: '#1a2424', glow: '#ffd58a', ...LOOT };
const BODY: Record<HostKind, Pick<Body, 'head' | 'build' | 'arms' | 'legs'>> = {
  guard: { head: 'visor', build: 'middle', arms: 'plain', legs: 'human' },
  hauler: { head: 'visor', build: 'heavy', arms: 'plain', legs: 'human' },
};
/** 布を結ぶ所。関節と、そこから見た結び目の位置 */
const TIE: Partial<Record<Slot, [Joint, number, number, number]>> = {
  armR: ['shoulderR', -0.5, -0.35, 0.3],
  armL: ['shoulderL', 0.5, -0.35, 0.3],
  shoulder: ['shoulderL', 0.62, 0.1, 0.42],
  legs: ['thighL', 0.5, -0.35, 0.3],
  back: ['chest', -0.62, 1.05, 0.5],
  waist: ['pelvis', 0.42, 0.15, 0.6],
  chest: ['chest', 0.4, 0.75, 0.75],
  head: ['chest', 0, 1.2, 0.5],
};
/** 1体に結ぶ布の数 */
const CLOTHS = 2;

/** 外装のうち、どれだけが元の持ち主の色か。大きいほど、売った人の配色が出ない */
function foreign(list: THREE.BufferGeometry[]): number {
  let [own, other] = [0, 0];
  for (const g of list) {
    const t = g.getAttribute('tone');
    for (let i = 0; i < t.count; i++) {
      if (t.getX(i) >= FOREIGN) other++;
      else if (t.getX(i) < 3) own++;
    }
  }
  return other / Math.max(1, own + other);
}

/** 結んだ布。結び目から輪が左右に1つずつ出て、長さの違う端が2本、ひだを付けて垂れる。main は布の陰になる側の色 */
const cloth = () => {
  const loop = (s: number) => move(slab('accent', [[0, 0.07], [0.24, 0.24], [0.44, 0.2], [0.46, -0.02], [0.26, -0.1], [0, -0.07]].map(([x, y]) => [x * s, y] as [number, number]), 0.12), 0, 0, 0, 0, s * 0.35, s * -0.25);
  const tail = (x: number, len: number, lean: number) => [
    // 縦のひだ。明るい面と陰の面を、角度を付けて並べる
    move(slab('accent', [[0, 0], [0.12, 0], [0.3, -len], [0.15, -len + 0.2], [0, -len + 0.06]], 0.04), x, -0.05, 0.02, 0, -0.5, lean),
    move(slab('main', [[0, 0], [-0.1, 0], [-0.22, -len - 0.1], [-0.1, -len + 0.14], [0, -len + 0.06]], 0.04), x, -0.05, 0.02, 0, 0.6, lean),
  ];
  const all = [loop(1), loop(-1), slab('main', [[-0.1, 0.13], [0.1, 0.13], [0.12, -0.13], [-0.12, -0.13]], 0.24), ...tail(0.08, 1.9, 0.08), ...tail(-0.1, 1.3, -0.12)];
  // 板の裏は黒いので、布では陰の色に替える
  for (const g of all) {
    const t = g.getAttribute('tone');
    for (let i = 0; i < t.count; i++) if (t.getX(i) > 2) t.setX(i, 0);
  }
  return all;
};

/** 動かない形を、塗った面と光る面の2つにまとめる。機体が増えても描く回数を増やさない */
function bake(o: THREE.Object3D): THREE.Group {
  o.updateMatrixWorld(true);
  const back = o.matrixWorld.clone().invert();
  const hard: THREE.BufferGeometry[] = [];
  const lit: THREE.BufferGeometry[] = [];
  const loose: THREE.Mesh[] = [];
  let skin: THREE.Material | null = null;
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    const at = back.clone().multiply(m.matrixWorld);
    const g = (m.geometry as THREE.BufferGeometry).clone().applyMatrix4(at);
    // 模様のある布は、ほかの面と材質が違うのでまとめない
    if ((m.material as THREE.MeshToonMaterial).map) loose.push(Object.assign(new THREE.Mesh(g, m.material), { castShadow: true, receiveShadow: true }));
    else if (m.material instanceof THREE.MeshBasicMaterial) lit.push(tint(g, `#${m.material.color.getHexString()}`, 0));
    else {
      skin = m.material as THREE.Material;
      hard.push(g);
    }
  });
  dispose(o);
  const out = new THREE.Group();
  for (const m of loose) out.add(m);
  if (skin) out.add(solid(hard, skin));
  if (lit.length) {
    const l = new THREE.Mesh(mergeGeometries(lit), new THREE.MeshBasicMaterial({ vertexColors: true }));
    out.add(l);
  }
  return out;
}

/** 街の機体に、売った部品を付けて立たせる */
function figure(kind: HostKind, used: Used[]) {
  const body = BODY[kind];
  const r = new Rig();
  const S = buildFrame(r, body);
  r.see();
  const worn = new Map(used.map((u) => [itemDef(u.item).slot, u]));
  for (const [slot, u] of worn) {
    const n = r.lights.length;
    const gear = itemDef(u.item).gear!;
    wear(r, S, slot, gear);
    // 重い機体に合わせた脛当ては、細い脚から浮く。裏に詰め物をして埋める
    if (gearBase(gear) === 'greave') r.both('shin', shell('sub', [{ y: -S.shin * 0.94, w: 0.66, f: 0.42, b: 0.24 }, { y: -S.shin * 0.5, w: 0.56, f: 0.4, b: 0.24 }, { y: -S.shin * 0.14, w: 0.44, f: 0.38, b: 0.2 }]));
    r.own(slot);
    for (const l of r.lights.slice(n)) l.color ??= schemes[u.scheme].glow;
  }
  // 部品だけを、売った人の配色で塗る
  const parts: { j: Joint; slot: Slot; list: THREE.BufferGeometry[] }[] = [];
  for (const j of Object.keys(r.geo) as Joint[]) {
    for (const slot of worn.keys()) {
      const list = r.geo[j].filter((g) => g.userData.slot === slot);
      if (list.length) parts.push({ j, slot, list });
    }
    r.geo[j] = r.geo[j].filter((g) => !g.userData.slot);
  }
  const made = link(r, S, body.legs, TOWN);
  for (const { j, slot, list } of parts) made.at[j].add(paint(list, { ...schemes[worn.get(slot)!.scheme], ...LOOT }, made.material));
  stand({ r, S, ...made }, body.legs, kind === 'hauler');
  // 元の持ち主の色が濃くて見分けにくい部品から順に、布を結ぶ。布は体の傾きに関わらず、まっすぐ垂れる
  made.root.updateMatrixWorld(true);
  const own = (slot: Slot) => foreign(parts.filter((p) => p.slot === slot).flatMap((p) => p.list));
  const tied = [...worn].map(([slot, u]) => ({ slot, u, k: own(slot) })).sort((a, b) => b.k - a.k).slice(0, CLOTHS);
  for (const { slot, u } of tied) {
    let [j, x, y, z] = TIE[slot]!;
    // 左腕にも結ぶときは、肩の布を右へ回す
    if (slot === 'shoulder' && tied.some((t) => t.slot === 'armL')) [j, x] = ['shoulderR', -x];
    const color = pilotType(u.type).color;
    const m = paint(cloth(), { ...TOWN, accent: color, main: `#${new THREE.Color(color).multiplyScalar(0.55).getHexString()}` }, made.material);
    const on = made.at[j === 'thighL' || j === 'pelvis' ? 'pelvis' : 'chest'];
    m.position.copy(on.worldToLocal(made.at[j].localToWorld(new THREE.Vector3(x, y, z))));
    m.quaternion.copy(on.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), x * 0.9));
    // 荷運びの布は、向き直るときに荷へ触れない長さにする
    if (kind === 'hauler') m.scale.setScalar(0.85);
    on.add(m);
  }
  return made;
}

/** 脚の代わりに履帯の台へ据えた、荷運び。上半身が、前と、後ろに積んだ荷のあいだを向き直る */
function hauler(used: Used[]): { group: THREE.Group; turn: THREE.Object3D } {
  const { root, at } = figure('hauler', used);
  at.pelvis.remove(at.thighL, at.thighR, at.skirt, at.chest);
  for (const o of [at.thighL, at.thighR, at.skirt]) dispose(o);
  const deck = 1.3;
  const front = 0.95;
  // 腕が荷の上を通れるよう、台より高く据える
  const seat = deck + 1.45;
  at.pelvis.position.set(0, seat, front);
  at.pelvis.rotation.set(0, 0, 0);
  const turn = new THREE.Group();
  turn.name = 'hauler';
  turn.position.set(0, seat + at.chest.position.y, front);
  at.chest.position.set(0, 0, 0);
  turn.add(bake(new THREE.Group().add(at.chest)));
  const group = new THREE.Group();
  group.add(bake(root), turn, solid([
    armor('#8d958c', 3.1, 0.5, 4.5, 0, deck - 0.2, 0),
    box('#2b3d3f', 2.2, 0.7, 4, 0, 0.75, 0),
    armor('#3f5f5b', 1.7, 1.3, 1.5, 0, deck + 0.6, front, 0.8),
    ...[-1, 1].flatMap((s) => [
      armor('#2f3a3a', 0.8, 1.05, 4.7, s * 1.45, 0.55, 0, 1, 0.86),
      ...[-1.6, -0.55, 0.55, 1.6].map((z) => axle('#70827e', 0.36, 0.14, s * 1.88, 0.5, z)),
    ]),
    // 後ろに積んだ荷
    armor('#8a6a45', 1.35, 0.65, 1.3, -0.72, deck + 0.37, -1.4), armor('#a4532f', 1.35, 0.5, 1.3, 0.72, deck + 0.3, -1.4),
  ], toon()));
  return { group, turn };
}
/** 荷を向くまでに回る角度と、向き直る速さ */
const SWING = { far: 2.75, pace: 0.24 };

/** 売った部品を付けて使う、街の門番と荷運び */
export class ReuseView {
  private readonly group = new THREE.Group();
  private readonly made: { key: string; o: THREE.Group; turn?: THREE.Object3D }[] = [];
  constructor(scene: THREE.Scene) {
    scene.add(this.group);
  }

  load(g: Game) {
    this.group.visible = !!g.world.safe;
    // 街の外では組まない。1つ売ったときは、付いた機体だけを組み直す
    if (!g.world.safe) return;
    hosts().forEach((h, i) => {
      const used = (g.inv.used ?? []).filter((u) => u.at === i);
      const key = used.map((u) => `${u.item}/${u.scheme}/${u.type}`).sort().join();
      const was = this.made[i];
      if (was?.key === key) return;
      if (was) {
        this.group.remove(was.o);
        dispose(was.o);
      }
      const now = this.build(h, used);
      this.made[i] = { key, ...now };
      now.o.name = `host${i}`;
      this.group.add(now.o);
    });
  }

  private build(h: Host, used: Used[]): { o: THREE.Group; turn?: THREE.Object3D } {
    const o = new THREE.Group();
    let turn: THREE.Object3D | undefined;
    if (h.kind === 'hauler') {
      const m = hauler(used);
      turn = m.turn;
      o.add(m.group);
    } else {
      const m = bake(figure(h.kind, used).root);
      m.position.y = 0.3 / SCALE;
      o.add(m, solid([armor('#6f7a75', 3.1, 0.3, 3.1, 0, 0.13, 0)], toon()));
    }
    o.scale.setScalar(SCALE);
    o.position.set(h.x, 0, h.z);
    // 街へ着いた人のほうを向く
    const [x, z] = mapDef('town').arrive!;
    o.rotation.y = Math.atan2(x - h.x, z - h.z);
    return { o: asActor(o), turn };
  }

  update(time: number) {
    if (!this.group.visible) return;
    // 慣れない手つきで、荷へゆっくり向き直っては止まる
    const k = 0.5 - 0.5 * Math.max(-1, Math.min(1, Math.cos(time * SWING.pace) * 1.8));
    for (const { turn } of this.made) if (turn) turn.rotation.y = SWING.far * k;
  }
}
