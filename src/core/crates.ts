import cfg from '../data/crate.json';
import playerCfg from '../data/player.json';
import spoils from '../data/spoils.json';
import { enemyDef, type EnemyType } from './enemy';
import type { Game } from './game';
import { rollPart, type Inventory, type ItemId } from './inventory';
import type { LootContent } from './loot';
import { matOf } from './materials';
import { distXZ, vec, wrapAngle, type Vec3 } from './math';
import { lapLuck } from './streak';
import { SUPPLY_IDS } from './supplies';
import { wallBetween, type Block, type MapDef } from './world';

/** 部品の箱。壊すと中身が出る。maps/<土地>.json の buildings に kind: "crate" で置く */
export const isCrate = (b: Block) => b.kind === 'crate';
export const cratesOf = (g: Pick<Game, 'world'>) => g.world.blocks.filter(isCrate);
/** どの箱かを、置いた場所で見分ける。ダンジョンを出るまで、壊したことを覚える */
export const crateKey = (map: string, b: Block) => `${map}:${b.x},${b.z}`;
export const crateAt = (b: Block): Vec3 => vec(b.x, b.h * 0.55, b.z);

/** 撃つ先にする箱。前のほうにあって、壁に隠れていない、いちばん近い物 */
export function crateAhead(g: Game): Block | null {
  const p = g.player;
  const from = vec(p.pos.x, p.pos.y + playerCfg.eyeHeight, p.pos.z);
  const seen = (b: Block) => {
    const d = distXZ(b, p.pos);
    if (d > cfg.aim.range) return false;
    // 足元の箱は、向きを問わない
    if (d > b.hx + 6 && Math.abs(wrapAngle(Math.atan2(b.x - p.pos.x, b.z - p.pos.z) - p.yaw)) > (cfg.aim.cone * Math.PI) / 180) return false;
    return wallBetween(g.world, from, crateAt(b))?.block === b;
  };
  return cratesOf(g).sort((a, b) => distXZ(a, p.pos) - distXZ(b, p.pos)).find(seen) ?? null;
}

/** 箱の中身。その土地に居る敵の素材と部品から選ぶ。めったに落ちない物（drops.rare）は入れない */
export function crateLoot(map: MapDef, inv: Inventory, rng: () => number): LootContent[] {
  const pick = <T>(list: readonly T[]) => list[Math.floor(rng() * list.length)];
  const types = [...new Set(map.groups.map((g) => g.type as EnemyType))];
  const out: LootContent[] = [];
  if (types.length) out.push({ kind: 'mat', mat: matOf(pick(types), map.power.grade ?? 0), amount: cfg.mats[0] + Math.floor(rng() * (cfg.mats[1] - cfg.mats[0] + 1)) });
  if (rng() < cfg.supplyRate) out.push({ kind: 'supply', supply: pick(SUPPLY_IDS) });
  if (rng() < cfg.partRate * lapLuck(inv)) {
    const own = [...new Set(types.flatMap((type) => Object.values(enemyDef({ type }).drops.parts) as ItemId[]))];
    const item = own.length && rng() >= cfg.commonShare ? pick(own) : pick(spoils.common.items as ItemId[]);
    out.push({ kind: 'part', part: rollPart(inv, item, rng, map.power.roll + cfg.roll) });
  }
  // そのダンジョンの箱にだけ、まれに入っている物
  for (const s of cfg.own) if (s.dungeon === map.dungeon && rng() < s.rate * lapLuck(inv)) out.push({ kind: 'part', part: rollPart(inv, pick(s.items as ItemId[]), rng, map.power.roll + cfg.roll) });
  return out;
}
