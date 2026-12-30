import * as THREE from 'three';
import { isOptional, itemDef, picksOf, SLOTS, type Body, type Inventory, type Picks, type Slot } from '../core/inventory';
import { pilotType, type PilotType } from '../core/arts';
import { ENEMIES } from '../core/enemy';
import pilot from '../data/pilot.json';
import schemes from '../data/schemes.json';
import { BENT, buildFrame, link, metaOf, Rig, RISE, shinOf, soleOf, type Shape } from './frame';
import { GEAR } from './gear';
import { ORGANS } from './organs';
import { armOf, poseArm } from './hold';
import type { Gait, Mech, PartId } from './mechModel';
import { HIP_AT, legAt, TORSO } from './stance';

export type Outfit = Partial<Record<Slot, string>>;
/** ゲームの中の大きさ。胴を敵と同じ寸法に合わせる */
export const SCALE = 1.12;
export const LOOT = { loot: ENEMIES.howitzer.look.colors.main, lootMark: ENEMIES.howitzer.look.colors.sub };

export const outfitOfPicks = (picks: Picks): Outfit =>
  Object.fromEntries(SLOTS.map((s) => [s, picks[s] ? itemDef(picks[s]).gear : undefined]));
export const outfitOf = (inv: Pick<Inventory, 'parts' | 'equip'>) => outfitOfPicks(picksOf(inv));

function build(body: Body, outfit: Outfit, type?: PilotType) {
  const r = new Rig();
  const S = buildFrame(r, body);
  r.see();
  for (const s of SLOTS) {
    const g = outfit[s];
    if (g) GEAR[s][g]?.(r, S);
    if (isOptional(s)) r.own(s);
    else r.see();
  }
  if (type) ORGANS[type](r, S);
  return { r, S, ...link(r, S, body.legs, { ...schemes[body.scheme], ...LOOT, ...(type ? { glow: pilotType(type).glow } : {}) }) };
}

const gaitOf = (S: Shape, legs: Body['legs']): Gait => ({
  thigh: S.thigh, shin: shinOf(S, legs), meta: metaOf(S, legs), sole: soleOf(S, legs) + 0.05, rise: RISE,
  bend: legs === 'reverse' ? BENT : { thigh: 0.06, shin: -0.13, foot: 0 },
});

/** 格納庫で見せる、立ち姿の1体。aim で武器を構える */
export function buildStatue(body: Body, outfit: Outfit, aim = false, type?: PilotType): THREE.Group {
  const { r, S, root, at } = build(body, outfit, type);
  const gait = gaitOf(S, body.legs);
  const hip = body.legs === 'reverse' ? HIP_AT.idle * 0.86 : aim ? HIP_AT.aim : HIP_AT.idle;
  at.pelvis.rotation.y = TORSO.hip;
  at.chest.rotation.set(TORSO.lean, TORSO.twist, 0);
  at.head.rotation.set(-TORSO.lean * 0.6, TORSO.head + 0.12, 0);
  (['L', 'R'] as const).forEach((q) => {
    const p = legAt(gait, q, hip);
    at[`thigh${q}`].rotation.set(p.thigh, p.turn, p.open);
    at[`shin${q}`].rotation.x = p.shin;
    at[`foot${q}`].rotation.x = gait.bend.foot - p.thigh - p.shin;
    at[`toe${q}`].rotation.set(-gait.bend.foot, 0, -p.open);
    poseArm(armOf(S, at, q, r.hold[q]), aim ? 1 : 0);
  });
  root.updateMatrixWorld(true);
  const low = Math.min(...(['L', 'R'] as const).map((q) => at[`toe${q}`].getWorldPosition(new THREE.Vector3()).y));
  at.pelvis.position.y = soleOf(S, body.legs) - low;
  return root;
}

/** ゲームで動かす自機。敵と同じ mechMotion で動く */
export function buildPlayer(body: Body, outfit: Outfit, type?: PilotType): Mech {
  const { r, S, root: figure, at, gear, material } = build(body, outfit, type);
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
  const point = (o: THREE.Object3D, p: readonly number[]) => {
    const n = new THREE.Object3D();
    n.position.set(p[0], p[1], p[2]);
    o.add(n);
    return n;
  };
  const ids: PartId[] = ['core', 'head', 'armR', 'armL', 'legs'];
  const leg = (q: 'L' | 'R') => ({ thigh: at[`thigh${q}`], shin: at[`shin${q}`], foot: at[`foot${q}`], toe: at[`toe${q}`] });
  return {
    root, lower, upper,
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
    arms, aim: 1,
    phase: 0, crouch: 0, crouchVel: 0, recoilR: 0, recoilL: 0, still: 1, breath: 0,
  };
}
