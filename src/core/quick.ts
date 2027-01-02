import playerCfg from '../data/player.json';
import type { ArtId } from './arts';
import type { Game } from './game';

/** これより遅い動きは、反動などで押されただけとみなす（m/s） */
const MOVING = playerCfg.walkSpeed * 0.5;

/** いま、スキルで速くなっている動き。残像はこの動きの間だけ出す。body は体ぜんたいの移動、arms は撃つ、振る腕。表は docs/memo/afterimage.md */
export function quickened(g: Pick<Game, 'casting' | 'player'>): { body: ArtId | null; arms: ArtId | null } {
  const { casting: c, player: p } = g;
  if (p.down > 0) return { body: null, arms: null };
  const moving = p.dashTime > 0 || p.boosting || p.rising || Math.hypot(p.vel.x, p.vel.z) > MOVING;
  const body = p.dashTime > 0 && p.dashFast > 0 ? 'blink' : p.dashTime > 0 && (c.rush?.art === 'rush' || c.rush?.art === 'chainRush') ? 'rush' : c.feather > 0 && moving ? 'feather' : null;
  return { body, arms: c.volley ? 'volley' : null };
}
