import drops from '../data/drops.json';
import type { Enemy, EnemyType, PartId } from './enemy';
import type { GameEvent } from './events';
import { cargoWeight, rollPart, type ChipId, type Inventory, type ItemId, type Part } from './inventory';
import { distXZ, type Vec3 } from './math';
import type { Player } from './player';

export type LootContent = { kind: 'junk'; amount: number } | { kind: 'part'; part: Part } | { kind: 'chip'; chip: ChipId };
export type Loot = LootContent & { id: number; pos: Vec3; life: number };

interface DropTable {
  junk: number;
  partRate: number;
  parts: Partial<Record<PartId, ItemId>>;
  /** 倒したときにまれに落とす、体に付いていなかった装備 */
  rareRate: number;
  rare: ItemId[];
  chips: ChipId[];
}
const tables = drops.enemies as unknown as Record<EnemyType, DropTable>;

/** 部位を壊したとき。壊した部位がそのまま部品として落ちることがある */
export function dropFromPart(e: Enemy, part: PartId, inv: Inventory, rng: () => number, bonus = 0): LootContent[] {
  const t = tables[e.type];
  const out: LootContent[] = [{ kind: 'junk', amount: Math.max(1, Math.round(t.junk * 0.3)) }];
  const item = t.parts[part];
  if (item && rng() < t.partRate) out.push({ kind: 'part', part: rollPart(inv, item, rng, bonus) });
  return out;
}

export function dropFromKill(e: Enemy, inv: Inventory, rng: () => number): LootContent[] {
  const t = tables[e.type];
  const out: LootContent[] = [{ kind: 'junk', amount: t.junk }];
  if (rng() < drops.chipRate) out.push({ kind: 'chip', chip: t.chips[Math.floor(rng() * t.chips.length)] });
  if (rng() < t.rareRate) out.push({ kind: 'part', part: rollPart(inv, t.rare[Math.floor(rng() * t.rare.length)], rng) });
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
      if (l.kind === 'junk') {
        // 小数の誤差で1つ少なく数えないよう、わずかに足す
        const space = Math.floor(room / drops.junkWeight + 1e-6);
        const take = Math.min(space, l.amount);
        if (take <= 0) return l.life > 0;
        cargo.junk += take;
        l.amount -= take;
        events.push({ type: 'pickup', loot: { ...l, amount: take } });
        if (take === space) events.push({ type: 'cargoFull' });
        return l.amount > 0 && l.life > 0;
      }
      if (l.kind === 'part') {
        // 部品のほうが値打ちがあるので、足りない分はジャンクを捨てて場所を空ける
        const over = Math.ceil((drops.partWeight - room) / drops.junkWeight - 1e-6);
        if (over > cargo.junk) return l.life > 0;
        if (over > 0) cargo.junk -= over;
        cargo.parts.push(l.part);
      } else {
        cargo.chips.push(l.chip);
      }
      events.push({ type: 'pickup', loot: l });
      if (l.kind === 'part' && cargoWeight(cargo) > capacity - drops.junkWeight) events.push({ type: 'cargoFull' });
      return false;
    }
    // 積めない物は引き寄せない
    const full = l.kind === 'junk' ? cargoWeight(inv.cargo) > capacity - drops.junkWeight : false;
    if (d < drops.magnetRange && !full) {
      const k = Math.min(1, (drops.magnetSpeed * dt) / d);
      l.pos.x += (p.pos.x - l.pos.x) * k;
      l.pos.z += (p.pos.z - l.pos.z) * k;
    }
    return l.life > 0;
  });
}
