import * as THREE from 'three';
import { equipped, itemDef, SLOTS, type Body, type Inventory, type Slot } from '../core/inventory';
import mechs from '../data/mechs.json';
import schemes from '../data/schemes.json';
import { BENT, buildFrame, levelGrips, link, metaOf, Rig, RISE, shinOf, soleOf } from './frame';
import { GEAR } from './gear';
import type { Mech, PartId } from './mechModel';

export type Outfit = Partial<Record<Slot, string>>;
/** ゲームの中の大きさ。胴を敵と同じ寸法に合わせる */
const SCALE = 1.12;
const LOOT = { loot: mechs.howitzer.colors.main, lootMark: mechs.howitzer.colors.sub };

export const outfitOf = (inv: Inventory): Outfit =>
  Object.fromEntries(SLOTS.map((s) => [s, equipped(inv, s)]).map(([s, p]) => [s, p && itemDef((p as { item: Parameters<typeof itemDef>[0] }).item).gear]));

function build(body: Body, outfit: Outfit) {
  const r = new Rig();
  const S = buildFrame(r, body);
  for (const s of SLOTS) {
    const g = outfit[s];
    if (g) GEAR[s][g]?.(r, S);
  }
  return { r, S, ...link(r, S, body.legs, { ...schemes[body.scheme], ...LOOT }) };
}

type Pair = [number, number, number][];
/** 立ち姿。左、右の順。x は前後、y はひねり、z は開き */
const STAND = { hip: [[-0.16, 0.14, 0.13], [0.1, -0.22, -0.15]] as Pair, knee: [0.3, 0.24], arm: [[0.14, 0.1, 0.2], [-0.1, -0.1, -0.2]] as Pair, elbow: [-0.7, -0.95] };

/** 格納庫で見せる、立ち姿の1体 */
export function buildStatue(body: Body, outfit: Outfit): THREE.Group {
  const { S, root, at } = build(body, outfit);
  const rev = body.legs === 'reverse';
  at.chest.rotation.set(0.05, -0.16, 0);
  at.head.rotation.set(0.02, 0.22, 0);
  (['L', 'R'] as const).forEach((q, i) => {
    const [x, y, z] = STAND.hip[i];
    const thigh = x + (rev ? BENT.thigh : 0);
    const shin = STAND.knee[i] + (rev ? BENT.shin : 0);
    at[`thigh${q}`].rotation.set(thigh, y, z);
    at[`shin${q}`].rotation.x = shin;
    at[`foot${q}`].rotation.x = (rev ? BENT.foot : 0) - thigh - shin;
    at[`toe${q}`].rotation.set(rev ? -BENT.foot : 0, 0, -z);
    at[`shoulder${q}`].rotation.set(...STAND.arm[i]);
    at[`forearm${q}`].rotation.x = STAND.elbow[i];
  });
  levelGrips(root, at);
  const low = Math.min(...(['L', 'R'] as const).map((q) => at[`toe${q}`].getWorldPosition(new THREE.Vector3()).y));
  at.pelvis.position.y = soleOf(S, body.legs) - low;
  return root;
}

/** 戦闘中の腕の形。肩は mechMotion が上下に振る */
const AIM = { spread: 0.16, elbow: -1.5 };

/** ゲームで動かす自機。敵と同じ mechMotion で動く */
export function buildPlayer(body: Body, outfit: Outfit): Mech {
  const { r, S, root: figure, at } = build(body, outfit);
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
  for (const [q, s] of [['L', 1], ['R', -1]] as const) {
    at[`shoulder${q}`].rotation.set(0, 0, s * AIM.spread);
    at[`forearm${q}`].rotation.x = AIM.elbow;
  }
  levelGrips(root, at);
  const point = (o: THREE.Object3D, p: readonly number[]) => {
    const n = new THREE.Object3D();
    n.position.set(p[0], p[1], p[2]);
    o.add(n);
    return n;
  };
  const ids: PartId[] = ['core', 'head', 'armR', 'armL', 'legs'];
  const leg = (q: 'L' | 'R') => ({ thigh: at[`thigh${q}`], shin: at[`shin${q}`], foot: at[`foot${q}`], toe: at[`toe${q}`] });
  const rev = body.legs === 'reverse';
  return {
    root, lower, upper,
    parts: { core: at.chest, head: at.head, armR: at.shoulderR, armL: at.shoulderL, legs: at.pelvis },
    plates: Object.fromEntries(ids.map((i) => [i, []])) as unknown as Mech['plates'],
    materials: {} as Mech['materials'],
    glow: new THREE.MeshBasicMaterial(),
    legR: leg('R'), legL: leg('L'),
    muzzleR: point(at.gripR, r.muzzles.R), muzzleL: point(at.gripL, r.muzzles.L),
    nozzles: r.nozzles.map((n) => point(at[n.joint], n.p)),
    spec: mechs.player,
    gait: {
      thigh: S.thigh, shin: shinOf(S, body.legs), meta: metaOf(S, body.legs), sole: soleOf(S, body.legs) + 0.05, rise: RISE,
      bend: rev ? BENT : { thigh: 0.06, shin: -0.13, foot: 0 },
    },
    skirt: at.skirt,
    phase: 0, crouch: 0, crouchVel: 0, recoilR: 0, recoilL: 0,
  };
}
