import drops from '../data/drops.json';
import { alive, enemyDef, type Enemy, type PartId } from './enemy';
import type { GameEvent } from './events';
import { cargoWeight, fits, rollPart, type ChipId, type Inventory, type Part } from './inventory';
import { addMat, matCount, matOf, type MatId } from './materials';
import { distXZ, type Vec3 } from './math';
import type { Player } from './player';
import { addSupply, SUPPLY_IDS, supplyDef, type SupplyId } from './supplies';

export type LootContent = { kind: 'mat'; mat: MatId; amount: number } | { kind: 'part'; part: Part } | { kind: 'chip'; chip: ChipId } | { kind: 'supply'; supply: SupplyId };
export type Loot = LootContent & { id: number; pos: Vec3; life: number };

/** 部位を壊したとき。壊した部位がそのまま部品として落ちることがある */
export function dropFromPart(e: Enemy, part: PartId, inv: Inventory, rng: () => number, bonus = 0): LootContent[] {
  const t = enemyDef(e).drops;
  const out: LootContent[] = [{ kind: 'mat', mat: matOf(e.type, e.power.grade ?? 0), amount: 1 }];
  const item = t.parts[part];
  if (item && rng() < t.partRate) out.push({ kind: 'part', part: rollPart(inv, item, rng, bonus) });
  return out;
}

/** もいだ部位の数。胴は数えない */
export const tornCount = (e: Enemy) => (Object.keys(enemyDef(e).parts) as PartId[]).filter((k) => k !== 'core' && !alive(e, k)).length;
/** もいでから倒すほど、部品とチップが出やすくなる */
export const tornBonus = (n: number) => 1 + drops.torn * n;

export function dropFromKill(e: Enemy, inv: Inventory, rng: () => number): LootContent[] {
  const t = enemyDef(e).drops;
  const out: LootContent[] = [{ kind: 'mat', mat: matOf(e.type, e.power.grade ?? 0), amount: matCount(e.type) }];
  const luck = tornBonus(tornCount(e));
  if (rng() < drops.chipRate * luck) out.push({ kind: 'chip', chip: t.chips[Math.floor(rng() * t.chips.length)] });
  // 100%を超えた分は、もう1つ出る確率になる
  for (let left = t.rareRate * luck; left > 0; left--) if (rng() < left) out.push({ kind: 'part', part: rollPart(inv, t.rare[Math.floor(rng() * t.rare.length)], rng) });
  if (rng() < drops.supplyRate) out.push({ kind: 'supply', supply: SUPPLY_IDS[Math.floor(rng() * SUPPLY_IDS.length)] });
  return out;
}

/** 近い物を引き寄せて拾う。残っている物を返す */
export function stepLoot(list: Loot[], p: Player, inv: Inventory, capacity: number, dt: number, events: GameEvent[]): Loot[] {
  return list.filter((l) => {
    l.life -= dt;
    if (p.down > 0) return l.life > 0;
    const d = distXZ(l.pos, p.pos);
    if (d < drops.pickRange) {
      const { cargo } = inv;
      const room = capacity - cargoWeight(cargo);
      if (l.kind === 'mat') {
        // 小数の誤差で1つ少なく数えないよう、わずかに足す
        const space = Math.floor(room / drops.matWeight + 1e-6);
        const take = Math.min(space, l.amount);
        if (take <= 0) return l.life > 0;
        addMat(cargo.mats, l.mat, take);
        l.amount -= take;
        events.push({ type: 'pickup', loot: { ...l, amount: take } });
        if (take === space) events.push({ type: 'cargoFull' });
        return l.amount > 0 && l.life > 0;
      }
      if (l.kind === 'part') {
        // 収納に入らない物は、拾うかどうかを本人が決める（actions の carry）
        if (!fits(l.part, cargo, capacity)) return l.life > 0;
        cargo.parts.push(l.part);
      } else if (l.kind === 'supply') {
        if (room < supplyDef(l.supply).weight) return l.life > 0;
        addSupply(cargo.supplies, l.supply, 1);
      } else {
        cargo.chips.push(l.chip);
      }
      events.push({ type: 'pickup', loot: l });
      return false;
    }
    // 積めない物は引き寄せない
    const full = l.kind === 'mat' ? cargoWeight(inv.cargo) > capacity - drops.matWeight : l.kind === 'part' && !fits(l.part, inv.cargo, capacity);
    if (d < drops.magnetRange && !full) {
      const k = Math.min(1, (drops.magnetSpeed * dt) / d);
      l.pos.x += (p.pos.x - l.pos.x) * k;
      l.pos.z += (p.pos.z - l.pos.z) * k;
    }
    return l.life > 0;
  });
}
