import { artDef, type ArtId } from './arts';
import type { GameEvent } from './events';

/**
 * 1回の操作で何発も当たる技の、1回ごとの番号。ダメージの知らせに付けると、画面がその1回の合計を出す（ui/sumText.ts）。
 * どの技に付けるかは、スキル（data/arts.json）と武器の `tally` で決める
 */
export const useOf = (g: { nextShot: number }, on?: boolean) => (on ? g.nextShot++ : undefined);
export const artTally = (id: ArtId) => !!(artDef(id) as { tally?: boolean }).tally;

/** events の from より後ろに出たダメージへ、番号を付ける */
export function stamp(events: GameEvent[], from: number, use?: number) {
  if (use === undefined) return;
  for (let i = from; i < events.length; i++) {
    const e = events[i];
    if (e.type === 'damage') e.use ??= use;
  }
}
