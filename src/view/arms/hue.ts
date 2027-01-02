import * as THREE from 'three';
import hues from '../../data/hues.json';
import type { Weapon } from '../../core/inventory';

/**
 * 武器ごとの光の色。弾、斬撃の帯、銃口の光、当たった光に使う。items.json の weapon.hue に名前を書く。書かない武器は、いままでの色のまま。
 * deep は縁と尾、main は散る粒と壁、edge は芯と刃先、mist は煙。edge が暗い組は、黒い芯を明るい縁で囲む。
 * 意味のある色（敵の弾の赤、炎と爆発の橙、雷の黄、氷の水色、重力の紫、落とし物の桃、回復と帰還の緑）は使わない。表は docs/memo/hues.md
 */
export interface Hue { deep: string; main: string; edge: string; mist: string; /** 斬撃の刃先のすぐ内側に引く、縁の色の細い線の濃さ。暗い色は透かすと消えるので、ここだけ濃くする */ line?: number }
const TABLE: Record<string, Hue> = hues;
export const hueOf = (w: Pick<Weapon, 'hue'> | null | undefined): Hue | null => (w?.hue ? TABLE[w.hue] : null);

/** 頂点の色に直した、縁と芯 */
const seen = new Map<Hue, { deep: number[]; edge: number[]; main: number[] }>();
export function inks(h: Hue) {
  let k = seen.get(h);
  if (!k) seen.set(h, (k = { deep: new THREE.Color(h.deep).toArray(), edge: new THREE.Color(h.edge).toArray(), main: new THREE.Color(h.main).toArray() }));
  return k;
}
