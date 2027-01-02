import { lapLuck } from './streak';
import drops from '../data/drops.json';
import spoils from '../data/spoils.json';
import { alive, enemyDef, ENEMIES, rankOf, type Enemy, type EnemyType, type KinId, type PartId, type Power } from './enemy';
import type { GameEvent } from './events';
import { cargoWeight, fits, rollPart, type ChipId, type Inventory, type ItemId, type Part } from './inventory';
import { addMat, matCount, matOf, type MatId } from './materials';
import { distXZ, type Vec3 } from './math';
import type { Player } from './player';
import { addSupply, SUPPLY_IDS, supplyDef, supplyRoom, type SupplyId } from './supplies';

export type LootContent = { kind: 'mat'; mat: MatId; amount: number } | { kind: 'part'; part: Part } | { kind: 'chip'; chip: ChipId } | { kind: 'supply'; supply: SupplyId };
export type Loot = LootContent & { id: number; pos: Vec3; life: number };

/** 部位を壊したとき。壊した部位がそのまま部品として落ちることがある */
export function dropFromPart(e: Enemy, part: PartId, inv: Inventory, rng: () => number, bonus = 0): LootContent[] {
  const t = enemyDef(e).drops;
  const out: LootContent[] = [{ kind: 'mat', mat: matOf(e.type, e.power.grade ?? 0), amount: 1 }];
  const item = t.parts[part];
  if (item && rng() < t.partRate * lapLuck(inv)) out.push({ kind: 'part', part: rollPart(inv, item, rng, bonus) });
  return out;
}

type Who = { type: EnemyType; power?: Power };
/** 敵の強さの段。土地の等級に、階級と体の大きさを足す */
export const might = (e: Who) => (e.power?.grade ?? 0) + (rankOf(e)?.might ?? 0) + (ENEMIES[e.type].size === 'large' ? 1 : 0);
/** 落とす物の分類。型は同じ種類の敵みな、その敵は土地の姿や階級まで同じ敵だけ、強さはある段より上、共通はどの敵も */
export type Source = 'type' | 'own' | 'strong' | 'common';
export interface Spoil { from: Source; rate: number; items: ItemId[]; /** 強さの分類で、落とし始める段 */ might?: number; /** その土地の姿をした敵なら、型によらず落とす */ kin?: KinId }
/** 倒したときに落とすことのある装備を、分類ごとに */
export function spoilsOf(e: Who): Spoil[] {
  const { rare, rareRate } = enemyDef(e).drops;
  const { kin, rank } = e.power ?? {};
  const own = (spoils.own as { type?: string; kin?: string; land?: string; rank?: string; make?: string; rate: number; items: string[] }[])
    .filter((s) => (!s.make || spoils.old.includes(e.type)) && (!s.type || s.type === e.type) && (!s.kin || (s.kin === kin && !ENEMIES[e.type].look.same)) && (!s.rank || s.rank === rank) && (!s.land || s.land === e.power?.land));
  return [
    ...(rare.length && rareRate > 0 ? [{ from: 'type' as const, rate: rareRate, items: rare }] : []),
    ...own.map((s) => ({ from: 'own' as const, rate: s.rate, items: s.items as ItemId[], ...(s.type || s.rank ? {} : { kin }) })).sort((a, b) => b.rate - a.rate),
    ...spoils.strong.filter((s) => might(e) >= s.from).map((s) => ({ from: 'strong' as const, rate: s.rate, items: s.items as ItemId[], might: s.from })),
    { from: 'common' as const, rate: spoils.common.rate, items: spoils.common.items as ItemId[] },
  ];
}

/** もいだ部位の数。胴と、まだ付いていなかった部位（no_）は数えない */
export const tornCount = (e: Enemy) => (Object.keys(enemyDef(e).parts) as PartId[]).filter((k) => k !== 'core' && !alive(e, k) && !e.mem[`no_${k}`]).length;
/** もいでから倒すほど、部品とチップが出やすくなる */
export const tornBonus = (n: number) => 1 + drops.torn * n;

export function dropFromKill(e: Enemy, inv: Inventory, rng: () => number): LootContent[] {
  const t = enemyDef(e).drops;
  const out: LootContent[] = [{ kind: 'mat', mat: matOf(e.type, e.power.grade ?? 0), amount: matCount(e.type) * (rankOf(e)?.mats ?? 1) }];
  const luck = tornBonus(tornCount(e)) * lapLuck(inv);
  if (rng() < drops.chipRate * luck) out.push({ kind: 'chip', chip: t.chips[Math.floor(rng() * t.chips.length)] });
  // 分類ごとに引く。100%を超えた分は、もう1つ出る確率になる
  for (const s of spoilsOf(e)) for (let left = s.rate * luck; left > 0; left--) if (rng() < left) out.push({ kind: 'part', part: rollPart(inv, s.items[Math.floor(rng() * s.items.length)], rng, rankOf(e)?.roll ?? 0) });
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
        if (room < supplyDef(l.supply).weight || !supplyRoom(cargo.supplies, l.supply)) return l.life > 0;
        addSupply(cargo.supplies, l.supply, 1);
      } else {
        cargo.chips.push(l.chip);
      }
      events.push({ type: 'pickup', loot: l });
      return false;
    }
    // 積めない物は引き寄せない
    const full = l.kind === 'mat' ? cargoWeight(inv.cargo) > capacity - drops.matWeight : l.kind === 'part' ? !fits(l.part, inv.cargo, capacity) : l.kind === 'supply' && !supplyRoom(inv.cargo.supplies, l.supply);
    if (d < drops.magnetRange && !full) {
      const k = Math.min(1, (drops.magnetSpeed * dt) / d);
      l.pos.x += (p.pos.x - l.pos.x) * k;
      l.pos.z += (p.pos.z - l.pos.z) * k;
    }
    return l.life > 0;
  });
}
