import maps from '../data/maps';
import cfg from '../data/streak.json';
import type { Inventory } from './inventory';
import { isLair, mapDef, sameDungeon, type MapId } from './world';

/**
 * ダンジョンの連続周回。主を倒すたびに、街へ戻らず入口からもう1周できて、落ちる率が上がっていく。
 * 街へ戻る、ダンジョンの外へ出る、大破する、のどれかで途切れる（memo/streak.md）
 */
type Spot = Pick<Inventory, 'place'>;
/** いままでに続けて倒した周の数 */
export const laps = (inv: Spot) => inv.place.laps ?? 0;
const gain = (n: number) => cfg.step * Math.min(n, cfg.max);
/** いまの周で、落ちる率に掛ける数 */
export const lapLuck = (inv: Spot) => 1 + gain(laps(inv));
/** いまの周と、次の周の上がり方（0.2 なら +20%） */
export const lapGain = (inv: Spot) => ({ now: gain(laps(inv)), next: gain(laps(inv) + 1) });

/** ダンジョンの、外から入って立つ所 */
function doorway(map: MapId): { map: MapId; at: number[] } | null {
  for (const from of Object.keys(maps) as MapId[]) {
    if (sameDungeon(from, map)) continue;
    const door = mapDef(from).portals.find((p) => sameDungeon(p.to, map));
    if (door) return { map: door.to, at: door.at };
  }
  return null;
}
/** もう1周できる所か。主を倒した部屋だけ */
export const mayLap = (inv: Spot) => !!inv.place.felled && isLair(inv.place.map) && !!doorway(inv.place.map);
/** 次の周の始まり。主、敵、箱が戻り、形は選び直す */
export const nextLap = (inv: Spot): Inventory['place'] => ({ ...doorway(inv.place.map)!, felled: false, opened: [], pattern: '', laps: laps(inv) + 1 });
