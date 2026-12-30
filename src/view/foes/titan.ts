import * as THREE from 'three';
import type { MechSpec } from '../../core/look';
import type { Gait, Mech, PartId } from '../mechModel';
import { loft, paint, shell, skin, type Cut, type Scheme, type Tone, type V } from '../sculpt';

/** 大きな敵の体を組む道具。自機と同じ削り出しの形（sculpt）を、敵の部位ごとの材質で塗る */
const IDS: PartId[] = ['core', 'head', 'armR', 'armL', 'legs'];

export class Titan {
  readonly root = new THREE.Group();
  readonly lower = new THREE.Group();
  readonly upper = new THREE.Group();
  readonly parts = Object.fromEntries(IDS.map((id) => [id, new THREE.Group()])) as Mech['parts'];
  readonly plates = Object.fromEntries(IDS.map((id) => [id, [] as THREE.Mesh[]])) as Mech['plates'];
  readonly materials = Object.fromEntries(IDS.map((id) => [id, skin()])) as Mech['materials'];
  readonly glow: THREE.MeshBasicMaterial;
  private readonly scheme: Scheme;

  constructor(readonly spec: MechSpec, accent: string, metal = '#8c918d') {
    const c = spec.colors;
    this.scheme = { name: '', ...c, accent, metal, loot: c.main, lootMark: c.sub };
    this.glow = new THREE.MeshBasicMaterial({ color: c.glow });
    this.root.add(this.lower, this.upper);
    this.lower.add(this.parts.legs);
    this.upper.add(this.parts.core);
  }
  /** 骨組みや機械。壊れるまで残る */
  solid(part: PartId, to: THREE.Object3D, ...geos: THREE.BufferGeometry[]): THREE.Mesh {
    const m = paint(geos, this.scheme, this.materials[part]);
    to.add(m);
    return m;
  }
  /** 傷むと剥がれる外装。at は剥がれるときの回る中心。胴の大きな殻は、初めから欠けている物に選ばれない */
  plate(part: PartId, to: THREE.Object3D, at: V, ...geos: THREE.BufferGeometry[]): THREE.Mesh {
    const m = this.solid(part, to, ...geos.map((g) => g.translate(-at[0], -at[1], -at[2])));
    m.position.set(...at);
    m.userData.keep = part === 'core' || part === 'armR';
    this.plates[part].push(m);
    return m;
  }
  lamp(to: THREE.Object3D, p: V, s: V, mat = this.glow): THREE.Mesh {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...s), mat);
    m.position.set(...p);
    to.add(m);
    return m;
  }
  mech(o: Pick<Mech, 'legR' | 'legL' | 'muzzleR' | 'muzzleL' | 'walk'> & Partial<Mech>): Mech {
    const { root, lower, upper, parts, plates, materials, glow, spec } = this;
    const gait: Gait = { thigh: spec.legLength / 2, shin: spec.legLength / 2, meta: 0, sole: 0, rise: 0, bend: { thigh: 0, shin: 0, foot: 0 } };
    return { root, lower, upper, parts, plates, materials, glow, spec, gait, nozzles: [], kneels: true, aim: 1, phase: 0, crouch: 0, crouchVel: 0, recoilR: 0, recoilL: 0, still: 1, breath: 0, ...o };
  }
}

/** 前後に寝かせた断面。y が前（+Z）、f が下、b が上の厚み */
export const lay = (tone: Tone, cuts: Cut[], sides = 16) => loft(tone, cuts, sides).rotateX(Math.PI / 2);
export const layShell = (tone: Tone, cuts: Cut[], sides = 16) => shell(tone, cuts, sides).rotateX(Math.PI / 2);
/** 角の立った棒や箱。大きな形の上に載せる細部にだけ使う */
export const bar = (tone: Tone, w: number, h: number, d: number) => loft(tone, [{ y: -h / 2, w: w * 0.96, f: d * 0.48, e: 24 }, { y: -h * 0.4, w, f: d / 2, e: 24 }, { y: h * 0.4, w, f: d / 2, e: 24 }, { y: h / 2, w: w * 0.96, f: d * 0.48, e: 24 }], 4);

/** 着地や被弾で沈むばね。Mech の crouch を使い、沈んだ深さを返す */
export function spring(m: Mech, dt: number): number {
  m.crouchVel += (-m.crouch * 60 - m.crouchVel * 9) * dt;
  m.crouch = Math.max(-0.4, Math.min(1.4, m.crouch + m.crouchVel * dt));
  return m.crouch;
}

/** 機体に付いていながら、世界の座標のまま置く形。光線や地面の線に使う。真っ二つに割るときは数えない */
export class Loose extends THREE.Mesh {
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, private readonly layer: number) {
    super(geo, mat);
    this.matrixAutoUpdate = this.frustumCulled = this.visible = this.castShadow = false;
    this.userData.loose = true;
  }
  show(on: boolean) {
    this.visible = on;
    this.layers.set(this.layer);
  }
  override updateMatrixWorld() {
    this.matrixWorld.copy(this.matrix);
  }
  override updateWorldMatrix() {
    this.matrixWorld.copy(this.matrix);
    return true;
  }
}
