import * as THREE from 'three';
import type { MechSpec } from '../../core/look';
import type { Mech, PartId } from '../mechModel';
import { flip, join, paint, skin, type Scheme } from '../sculpt';

const IDS: PartId[] = ['core', 'head', 'armR', 'armL', 'legs'];

/** 2本脚でない体の土台。敵の見た目（enemyView）が触る入れ物をそろえ、形と動きだけを敵ごとに書けるようにする */
export function skeleton(spec: MechSpec, tones: { accent: string; metal: string }) {
  const { main, sub, frame, dark, glow: light } = spec.colors;
  const scheme: Scheme = { name: '', main, sub, frame, dark, glow: light, loot: main, lootMark: sub, ...tones };
  const group = () => new THREE.Group();
  const root = group();
  const lower = group();
  const upper = group();
  /** 前後の傾きと上下の揺れは、ここに付ける。upper の傾きは、撃たれてのけぞる動きが使う */
  const body = group();
  root.add(lower, upper.add(body));
  const parts = Object.fromEntries(IDS.map((id) => [id, group()])) as Mech['parts'];
  body.add(...IDS.map((id) => parts[id]));
  const materials = Object.fromEntries(IDS.map((id) => [id, skin()])) as Mech['materials'];
  const plates = Object.fromEntries(IDS.map((id) => [id, [] as THREE.Mesh[]])) as Mech['plates'];
  const glow = new THREE.MeshBasicMaterial({ color: light });
  const limb = () => ({ thigh: group(), shin: group(), foot: group() });

  return {
    body, parts, glow, limb,
    /** 部位の色で形を足す */
    put(id: PartId, parent: THREE.Object3D, ...geos: THREE.BufferGeometry[]) {
      const m = paint(geos, scheme, materials[id]);
      parent.add(m);
      return m;
    },
    /** 傷むと剥がれる外装。書いた順に落ちる */
    plate(id: PartId, parent: THREE.Object3D, ...geos: THREE.BufferGeometry[]) {
      const m = paint(geos, scheme, materials[id]);
      parent.add(m);
      plates[id].push(m);
    },
    lamp(parent: THREE.Object3D, geo: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
      const m = new THREE.Mesh(geo, glow);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      parent.add(m);
      return m;
    },
    done(legL: Mech['legL'], legR: Mech['legR'], walk: Mech['walk']): Mech {
      const end = group();
      return {
        root, lower, upper, parts, plates, materials, glow, legL, legR, walk, spec,
        muzzleR: end, muzzleL: end, nozzles: [],
        gait: { thigh: 1, shin: 1, meta: 0, sole: 0, rise: 0, bend: { thigh: 0, shin: 0, foot: 0 } },
        aim: 1, phase: Math.random() * 6, crouch: 0, crouchVel: 0, recoilR: 0, recoilL: 0, still: 1, breath: Math.random() * 6,
      };
    },
  };
}

/** 表裏のある板。slab を背中合わせに貼り、どちらから見ても塗装が見えるようにする */
export const both = (g: THREE.BufferGeometry) => join([g, flip(g.clone().rotateY(Math.PI))]);

/** 縦に作った断面の立体を、前後に寝かせる。y が前、f が腹、b が背になる */
export const lay = (g: THREE.BufferGeometry) => g.rotateX(Math.PI / 2);
