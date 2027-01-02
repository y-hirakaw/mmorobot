import * as THREE from 'three';
import type { Joint, LiveParts, Rig } from '../frame';
import { paint, retint, type Tint } from '../sculpt';

/** 武器の、動く部品に渡す今の様子 */
export interface Duty {
  dt: number;
  /** すぼめ散弾の閉じ具合（0〜1） */
  tight: number;
  /** 引き爪が手元に無いか、鎖の出ていく速さ（m/秒。巻くときは負） */
  out: boolean;
  feed: number;
  /** 束ね筒の蓋を開けておくか */
  open: boolean;
  /** 糸を結んでいるか */
  tied: boolean;
}
type Work = (d: Duty) => void;

/** 形を1つの部品にして、軸のまわりで動かせるようにする */
export const piece = (p: LiveParts, tint: Tint, list: THREE.BufferGeometry[]) => {
  for (const g of list) retint(g, tint);
  return paint(list, p.scheme, p.material);
};
/** 動く部品を武器に足す。布と違い、毎コマの様子は ArmsView が渡す */
export function working(r: Rig, joint: Joint, make: (p: LiveParts) => { mesh: THREE.Mesh; work: Work }) {
  r.live.push({
    joint,
    make: (p) => {
      const { mesh, work } = make(p);
      mesh.userData.work = work;
      return { mesh, root: mesh, settle() {}, step() {} };
    },
  });
}
/** 機体に付いている、動く部品の仕事を集める */
export function worksOf(root: THREE.Object3D): Work[] {
  const out: Work[] = [];
  root.traverse((o) => o.userData.work && out.push(o.userData.work as Work));
  return out;
}
/** 割合 k へ、速さ v で近づける */
export const ease = (from: number, to: number, v: number, dt: number) => from + (to - from) * (1 - Math.exp(-v * dt));
