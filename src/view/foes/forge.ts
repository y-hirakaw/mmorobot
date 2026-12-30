import * as THREE from 'three';
import type { MechSpec } from '../../core/look';
import type { Mech, PartId } from '../mechModel';
import { paint, skin, slab, type Scheme, type Tone, type V } from '../sculpt';

/** 削り出した形（view/sculpt.ts）で敵の体を組む道具。色は敵のデータから取る */
export interface Forge {
  mech: Mech;
  /** 部品を関節に固定する */
  add: (part: PartId, parent: THREE.Object3D, geos: THREE.BufferGeometry[], at?: V) => THREE.Mesh;
  /** 傷むと剥がれ落ちる外装。足した順に落ちる */
  plate: (part: PartId, parent: THREE.Object3D, geos: THREE.BufferGeometry[], at?: V) => THREE.Mesh;
  lamp: (parent: THREE.Object3D, size: V, at: V) => THREE.Mesh;
  group: (parent: THREE.Object3D, at?: V) => THREE.Group;
  scheme: Scheme;
}

export function forge(spec: MechSpec): Forge {
  const { main, sub, frame, dark, glow } = spec.colors;
  const scheme: Scheme = { name: '', main, sub, accent: sub, frame, metal: '#8d8b84', dark, loot: main, lootMark: sub, glow };
  const ids: PartId[] = ['core', 'head', 'armR', 'armL', 'legs'];
  const materials = Object.fromEntries(ids.map((id) => [id, skin()])) as Mech['materials'];
  const light = new THREE.MeshBasicMaterial({ color: glow });
  const group = (parent: THREE.Object3D, at: V = [0, 0, 0]) => {
    const g = new THREE.Group();
    g.position.set(...at);
    parent.add(g);
    return g;
  };
  const root = new THREE.Group();
  const lower = group(root);
  const upper = group(root);
  const parts = { core: group(upper), head: group(upper), armR: group(upper), armL: group(upper), legs: group(lower) };
  const leg = () => {
    const thigh = group(parts.legs);
    const shin = group(thigh);
    return { thigh, shin, foot: group(shin) };
  };
  const half = spec.legLength / 2;
  const mech: Mech = {
    root, lower, upper, parts,
    plates: { core: [], head: [], armR: [], armL: [], legs: [] },
    materials, glow: light, legR: leg(), legL: leg(),
    muzzleR: group(parts.armR), muzzleL: group(parts.armL), nozzles: [],
    spec, gait: { thigh: half, shin: half, meta: 0, sole: 0.05, rise: 0.35, bend: { thigh: 0, shin: 0, foot: 0 } },
    aim: 1, phase: 0, crouch: 0, crouchVel: 0, recoilR: 0, recoilL: 0, still: 1, breath: 0,
  };
  const add: Forge['add'] = (part, parent, geos, at = [0, 0, 0]) => {
    const m = paint(geos, scheme, materials[part]);
    m.position.set(...at);
    parent.add(m);
    return m;
  };
  return {
    mech, add, group, scheme,
    plate: (part, parent, geos, at) => {
      const m = add(part, parent, geos, at);
      mech.plates[part].push(m);
      return m;
    },
    lamp: (parent, size, at) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...size), light);
      m.position.set(...at);
      parent.add(m);
      return m;
    },
  };
}

/** 体の横に立てる板。輪郭は [前後, 高さ] で書き、side が 1 なら左、-1 なら右の外を向く */
export const wall = (tone: Tone, pts: [number, number][], thick: number, side: number, bend: [number, number] = [0, 0]) =>
  slab(tone, pts.map(([z, y]): [number, number] => [-side * z, y]), thick, bend, 0.05).rotateY((side * Math.PI) / 2);
