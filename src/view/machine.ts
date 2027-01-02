import * as THREE from 'three';
import { isGreat, isOptional, itemDef, picksOf, SLOTS, type Body, type Inventory, type Picks, type Slot } from '../core/inventory';
import { baseOf, pilotType, type Kind, type UpperId } from '../core/arts';
import { ENEMIES } from '../core/enemy';
import pilot from '../data/pilot.json';
import schemes from '../data/schemes.json';
import { BENT, buildFrame, link, metaOf, Rig, RISE, settle, shinOf, soleOf, type Shape } from './frame';
import { wear } from './gear';
import { ORGANS, UPPER_ORGANS } from './organs';
import { armOf, bothHands, poseArm } from './hold';
import type { Gait, Mech, PartId } from './mechModel';
import type { MechSpec } from '../core/look';
import { animateMech } from './mechMotion';
import { skin, type Scheme } from './sculpt';
import { HIP_AT, legAt, TORSO } from './stance';

export type Outfit = Partial<Record<Slot, string>>;
/** ゲームの中の大きさ。胴を敵と同じ寸法に合わせる */
export const SCALE = 1.12;
export const LOOT = { loot: ENEMIES.howitzer.look.colors.main, lootMark: ENEMIES.howitzer.look.colors.sub };

export const outfitOfPicks = (picks: Picks): Outfit =>
  Object.fromEntries(SLOTS.map((s) => [s, picks[s] ? itemDef(picks[s]).gear : undefined]));
export const outfitOf = (inv: Pick<Inventory, 'parts' | 'equip'>): Outfit => ({ ...outfitOfPicks(picksOf(inv)), ...(isGreat(inv) ? { armL: undefined } : {}) });

function build(body: Body, outfit: Outfit, type?: Kind, paint: Partial<Scheme> = {}) {
  const r = new Rig();
  const S = buildFrame(r, body);
  r.see();
  for (const s of SLOTS) {
    const g = outfit[s];
    if (g) wear(r, S, s, g);
    if (isOptional(s)) r.own(s);
    else r.see();
  }
  const base = type && baseOf(type);
  if (base) ORGANS[base](r, S);
  if (type && type !== base) UPPER_ORGANS[type as UpperId](r, S);
  return { r, S, ...link(r, S, body.legs, { ...schemes[body.scheme], ...LOOT, ...(base ? { glow: pilotType(base).glow } : {}), ...paint }) };
}

const gaitOf = (S: Shape, legs: Body['legs']): Gait => ({
  thigh: S.thigh, shin: shinOf(S, legs), meta: metaOf(S, legs), sole: soleOf(S, legs) + 0.05, rise: RISE,
  bend: legs === 'reverse' ? BENT : { thigh: 0.06, shin: -0.13, foot: 0 },
});

/** 格納庫で見せる、立ち姿の1体。aim で武器を構える */
export function buildStatue(body: Body, outfit: Outfit, aim = false, type?: Kind): THREE.Group {
  return stand(build(body, outfit, type), body.legs, aim);
}
/** 組んだ形に、立ち姿をとらせる */
export function stand({ r, S, root, at, live }: Pick<ReturnType<typeof build>, 'r' | 'S' | 'root' | 'at' | 'live'>, legs: Body['legs'], aim = false): THREE.Group {
  const gait = gaitOf(S, legs);
  const hip = legs === 'reverse' ? HIP_AT.idle * 0.86 : aim ? HIP_AT.aim : HIP_AT.idle;
  at.pelvis.rotation.y = TORSO.hip;
  at.chest.rotation.set(TORSO.lean, TORSO.twist, 0);
  at.head.rotation.set(-TORSO.lean * 0.6, TORSO.head + 0.12, 0);
  const arms = { L: armOf(S, at, 'L', r.hold.L), R: armOf(S, at, 'R', r.hold.R) };
  (['L', 'R'] as const).forEach((q) => {
    const p = legAt(gait, q, hip);
    at[`thigh${q}`].rotation.set(p.thigh, p.turn, p.open);
    at[`shin${q}`].rotation.x = p.shin;
    at[`foot${q}`].rotation.x = gait.bend.foot - p.thigh - p.shin;
    at[`toe${q}`].rotation.set(-gait.bend.foot, 0, -p.open);
    poseArm(arms[q], aim ? 1 : 0);
  });
  if (arms.R.hold === 'great') bothHands(arms);
  root.updateMatrixWorld(true);
  const low = Math.min(...(['L', 'R'] as const).map((q) => at[`toe${q}`].getWorldPosition(new THREE.Vector3()).y));
  at.pelvis.position.y = soleOf(S, legs) - low;
  settle(root, live);
  if (live.length) root.userData.live = live;
  return root;
}

/** ゲームで動かす自機。敵と同じ mechMotion で動く */
export function buildPlayer(body: Body, outfit: Outfit, type?: Kind, paint?: Partial<Scheme>): Mech {
  const { r, S, root: figure, at, gear, material, live } = build(body, outfit, type, paint);
  figure.remove(at.pelvis);
  const root = new THREE.Group();
  const lower = new THREE.Group();
  const upper = new THREE.Group();
  root.add(lower, upper);
  root.rotation.order = 'YXZ';
  root.scale.setScalar(SCALE);
  lower.add(at.pelvis);
  at.pelvis.remove(at.chest);
  at.chest.position.set(0, 0, 0);
  upper.add(at.chest);
  const arms = { L: armOf(S, at, 'L', r.hold.L), R: armOf(S, at, 'R', r.hold.R) };
  poseArm(arms.L, 1);
  poseArm(arms.R, 1);
  for (const l of live) l.root = root;
  const point = (o: THREE.Object3D, p: readonly number[]) => {
    const n = new THREE.Object3D();
    n.position.set(p[0], p[1], p[2]);
    o.add(n);
    return n;
  };
  const ids: PartId[] = ['core', 'head', 'armR', 'armL', 'legs'];
  const leg = (q: 'L' | 'R') => ({ thigh: at[`thigh${q}`], shin: at[`shin${q}`], foot: at[`foot${q}`], toe: at[`toe${q}`] });
  return {
    root, lower, upper, trail: r.trail,
    parts: { core: at.chest, head: at.head, armR: at.shoulderR, armL: at.shoulderL, legs: at.pelvis },
    plates: Object.fromEntries(ids.map((i) => [i, []])) as unknown as Mech['plates'],
    materials: Object.fromEntries(ids.map((i) => [i, material])) as Mech['materials'],
    gear,
    glow: new THREE.MeshBasicMaterial(),
    legR: leg('R'), legL: leg('L'),
    muzzleR: point(at.gripR, r.muzzles.R), muzzleL: point(at.gripL, r.muzzles.L),
    nozzles: r.nozzles.map((n) => point(at[n.joint], n.p)),
    spec: pilot,
    gait: gaitOf(S, body.legs),
    skirt: at.skirt,
    // 外れて飛んだ布は、そのままの形で転がす
    sway: (dt, thrust) => live.forEach((l) => (l.mesh.parent === at.chest || l.mesh.parent === at.pelvis) && l.step(dt, thrust)),
    arms, aim: 1,
    phase: 0, crouch: 0, crouchVel: 0, recoilR: 0, recoilL: 0, still: 1, breath: 0,
  };
}

/** 人の乗る敵。自機と同じ作りに、敵としての傷みと光り方を付ける */
export function buildRider(spec: MechSpec): Mech {
  const w = spec.wear!;
  const { main, sub, frame, dark, glow } = spec.colors;
  const m = buildPlayer(w.body, w.gear, undefined, { main, sub, frame, dark, glow, accent: w.accent, metal: w.metal, loot: sub, lootMark: w.accent });
  // 部位ごとに色を変えられるよう、材質を分ける。腕と頭は胸の下にぶら下がっているので、先に胸を塗る
  const was = m.materials.core;
  for (const id of ['core', 'head', 'armR', 'armL', 'legs'] as PartId[]) {
    const own = skin();
    m.parts[id].traverse((o) => {
      if (o instanceof THREE.Mesh && (o.material === was || o.userData.rider)) {
        o.material = own;
        o.userData.rider = true;
      }
    });
    m.materials[id] = own;
  }
  const walk: Mech['walk'] = (k, s, dt) => {
    k.walk = undefined;
    const stepped = animateMech(k, { ...s, boosting: Math.hypot(s.right, s.forward) > s.walkSpeed * 1.6, aiming: s.pitch !== 0 || !!k.root.userData.armed }, dt);
    k.walk = walk;
    after.get(k)?.(dt);
    return stepped;
  };
  // もいだ切り口は、実際の肩と首の付け根に付ける
  const joint = (id: PartId) => m.parts[id].position.toArray() as [number, number, number];
  return Object.assign(m, { spec, walk, stumps: { armR: joint('armR'), armL: joint('armL'), head: joint('head') }, stumpSize: { armR: 0.55, armL: 0.55, head: 0.4 } });
}
/** 姿勢を決めたあとに足す動き。斬る動きは play/foes が入れる */
export const after = new WeakMap<Mech, (dt: number) => void>();
