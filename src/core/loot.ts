import drops from '../data/drops.json';
import type { Enemy, EnemyType, PartId } from './enemy';
import type { GameEvent } from './events';
import { rollPart, type ChipId, type Inventory, type ItemId, type Part } from './inventory';
import { distXZ, type Vec3 } from './math';
import type { Player } from './player';

export type LootContent = { kind: 'junk'; amount: number } | { kind: 'part'; part: Part } | { kind: 'chip'; chip: ChipId };
export type Loot = LootContent & { id: number; pos: Vec3; life: number };

interface DropTable {
  junk: number;
  partRate: number;
  parts: Partial<Record<PartId, ItemId>>;
}
const tables = drops.enemies as unknown as Record<EnemyType, DropTable>;

/** 部位を壊したとき。壊した部位がそのまま部品として落ちることがある */
export function dropFromPart(e: Enemy, part: PartId, inv: Inventory, rng: () => number): LootContent[] {
  const t = tables[e.type];
  const out: LootContent[] = [{ kind: 'junk', amount: Math.max(1, Math.round(t.junk * 0.3)) }];
  const item = t.parts[part];
  if (item && rng() < t.partRate) out.push({ kind: 'part', part: rollPart(inv, item, rng) });
  return out;
}

export function dropFromKill(e: Enemy, rng: () => number): LootContent[] {
  const t = tables[e.type];
  const out: LootContent[] = [{ kind: 'junk', amount: t.junk }];
  if (rng() < drops.chipRate) out.push({ kind: 'chip', chip: e.type });
  return out;
}

/** 近い物を引き寄せて拾う。残っている物を返す */
export function stepLoot(list: Loot[], p: Player, inv: Inventory, dt: number, events: GameEvent[]): Loot[] {
  return list.filter((l) => {
    l.life -= dt;
    if (p.down > 0) return l.life > 0;
    const d = distXZ(l.pos, p.pos);
    if (d < drops.pickRange) {
      if (l.kind === 'junk') inv.cargo.junk += l.amount;
      else if (l.kind === 'part') inv.cargo.parts.push(l.part);
      else inv.cargo.chips.push(l.chip);
      events.push({ type: 'pickup', loot: l });
      return false;
    }
    if (d < drops.magnetRange) {
      const k = Math.min(1, (drops.magnetSpeed * dt) / d);
      l.pos.x += (p.pos.x - l.pos.x) * k;
      l.pos.z += (p.pos.z - l.pos.z) * k;
    }
    return l.life > 0;
  });
}
