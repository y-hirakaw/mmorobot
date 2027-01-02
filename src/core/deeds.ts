import { pilotType } from './arts';
import { LANDS } from './atlas';
import { enemyDef, type EnemyType } from './enemy';
import { deriveStats, equipped, itemDef, type Inventory } from './inventory';
import { storyOf } from './story';
import { isLair, mapDef } from './world';

/** ダンジョンの主。並びは土地の順 */
export const LORDS: EnemyType[] = [...new Set(LANDS.filter(isLair).flatMap((id) => mapDef(id).groups.filter((g) => g.once).map((g) => g.type as EnemyType)))];

/** どんな強さで、どこまで来たか。人に見せる文に使う */
export function deedsOf(inv: Inventory) {
  const arm = equipped(inv, 'armR')!;
  return {
    type: pilotType(inv.type).name,
    level: inv.arts.level,
    fire: Math.round(deriveStats(inv).fire.any),
    arm: itemDef(arm.item).name,
    plus: arm.level,
    story: storyOf(inv),
    lords: LORDS.filter((t) => inv.beaten.some((k) => k.split(':')[0] === t)).map((type) => enemyDef({ type }).name),
  };
}
export type Deeds = ReturnType<typeof deedsOf>;
/** 始めたばかりで、まだ書くほどの物が無いか */
export const green = (d: Deeds) => d.level < 2 && !d.story && !d.lords.length;
