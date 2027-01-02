import up from '../data/uppers.json';
import { gainExp, nextExp, upperFor, type ArtBook, type UpperId } from './arts';
import type { EnemyType } from './enemy';
import type { Game } from './game';
import type { Inventory } from './inventory';
import { createKanade } from './kanade';
import { createMikaboshi } from './mikaboshi';
import { formsOf, mapDef, type MapId } from './world';
import maps from '../data/maps';

/**
 * 上位タイプになる所（docs/memo/ascend.md）。条件は、レベルと、3つの方角の主。順番は無く、先に倒してあれば済み。
 * 主を倒したかは手帳の記録（inv.beaten）を見るので、乗り手どうしで共有し、前の保存でも数えられる
 */
export const LORDS = up.lords as EnemyType[];
export const ASCEND_LEVEL = up.level;

/** その主のいる部屋 */
const lairOf = (type: EnemyType) => (Object.keys(maps) as MapId[]).find((id) => formsOf(id).some((d) => d.groups.some((g) => g.once && g.type === type)))!;
export const lordDown = (inv: Pick<Inventory, 'beaten'>, type: EnemyType) => inv.beaten.some((k) => k.split(':')[0] === type);

export type Gate = 'north' | 'east' | 'west' | 'south';
export interface Road { /** 街のどの門から出るか */ gate: Gate; /** 通る土地の名前。同じダンジョンの部屋は1つにまとめる */ lands: string[] }
const roads = new Map<EnemyType, Road>();
/** 街からその主までの、いちばん短い行き方 */
export function roadTo(type: EnemyType): Road {
  const known = roads.get(type);
  if (known) return known;
  const goal = lairOf(type);
  const from = new Map<MapId, MapId | null>([['town', null]]);
  for (const id of from.keys()) for (const p of mapDef(id).portals) if (!from.has(p.to)) from.set(p.to, id);
  const path: MapId[] = [];
  for (let id: MapId | null = goal; id && id !== 'town'; id = from.get(id) ?? null) path.unshift(id);
  const gate = mapDef('town').portals.find((p) => p.to === path[0])!;
  const side: Gate = Math.abs(gate.z) > Math.abs(gate.x) ? (gate.z > 0 ? 'north' : 'south') : gate.x < 0 ? 'east' : 'west';
  // ダンジョンは、地図に載っている入口の名前で呼ぶ
  const name = (id: MapId) => {
    const { dungeon } = mapDef(id);
    const door = dungeon ? (Object.keys(maps) as MapId[]).find((k) => mapDef(k).dungeon === dungeon && mapDef(k).chart) ?? id : id;
    return mapDef(door).area ?? mapDef(door).name;
  };
  const road = { gate: side, lands: [...new Set(path.map(name))] };
  roads.set(type, road);
  return road;
}

type Who = Pick<Inventory, 'type' | 'arts' | 'beaten'>;
/** なれるか。上位タイプが無いか、もうなっていれば false */
export const mayAscend = (inv: Who) => !inv.arts.upper && !!upperFor(inv.type) && inv.arts.level >= ASCEND_LEVEL && LORDS.every((t) => lordDown(inv, t));
/** いまなると、貯めた経験でどのレベルから始まるか */
export function levelAfter(b: Pick<ArtBook, 'level' | 'exp'>): number {
  let { level, exp } = b;
  while (level < up.cap && exp >= nextExp(level)) exp -= nextExp(level++);
  return level;
}
/** 上位タイプになる。貯めた経験もここで入る */
export function ascend(inv: Who): UpperId | null {
  if (!mayAscend(inv)) return null;
  inv.arts.upper = upperFor(inv.type)!;
  gainExp(inv.arts, 0);
  return inv.arts.upper;
}

/** いま乗っている人の上位タイプに、戦いの中の仕組みを合わせる。土地に入った時と、なった時に呼ぶ */
export function attune(g: Pick<Game, 'inv' | 'kanade' | 'mikaboshi'>) {
  const { upper } = g.inv.arts;
  // 前の土地の敵を覚えたままにしない。調子だけは持ち越す
  g.kanade = upper === 'kanade' ? { ...createKanade(), tempo: g.kanade?.tempo ?? 0, hold: g.kanade?.hold ?? 0 } : null;
  if (upper !== 'mikaboshi') g.mikaboshi = null;
  else g.mikaboshi ??= createMikaboshi();
}
