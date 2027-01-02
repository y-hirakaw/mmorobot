import { carryAt } from './belts';
import type { GameEvent } from './events';
import type { Game } from './game';
import type { Input } from './input';
import cfg from '../data/ride.json';

/** 床の帯に乗って、動かずに運ばれている秒数。told は、この土地でもう知らせたか */
export interface Ride { still: number; told: string }
export const createRide = (): Ride => ({ still: 0, told: '' });

/** 帯の上で動かずにいれば、流れてくる部品と見分けがつかず、どの敵にも気づかれない（本人、2027-01-02） */
export const unseen = (g: Pick<Game, 'ride'>) => g.ride.still >= cfg.hide;

export function stepRide(g: Game, input: Input, dt: number, events: GameEvent[]) {
  const moved = Math.hypot(input.moveX, input.moveY) > cfg.slack || input.fire || input.rise || input.dash || input.boost || g.inv.arts.set[input.art];
  const on = !!g.world.belts && g.player.down <= 0 && !moved && carryAt(g.world.belts, g.player.pos) !== 0;
  const was = unseen(g);
  g.ride.still = on ? g.ride.still + dt : 0;
  const now = unseen(g);
  if (was === now) return;
  // 撃たれた覚えのある敵は、しばらく追い続ける
  events.push({ type: 'ride', on: now, first: now && g.ride.told !== g.map });
  if (now) g.ride.told = g.map;
}
