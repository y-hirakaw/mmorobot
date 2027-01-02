import data from '../data/supplies.json';
import drops from '../data/drops.json';
import type { GameEvent } from './events';
import type { Game } from './game';

/** 使うと無くなる物。狩りの途中で、数字キーか画面のボタンから使う */
export type SupplyId = keyof typeof data;
export type Supplies = Partial<Record<SupplyId, number>>;
export interface SupplyDef {
  name: string;
  desc: string;
  price: number;
  sell: number;
  weight: number;
  /** 続けて使えるまでの秒数 */
  cooldown: number;
  /** 直る耐久の割合 */
  heal?: number;
  /** 戻るエネルギーの割合 */
  energy?: number;
  /** ドローンが飛んでいられる秒数。数字キーではなく、ドローンの枠から使う */
  flight?: number;
}
export const SUPPLY_IDS = Object.keys(data) as SupplyId[];
export const supplyDef = (id: SupplyId): SupplyDef => (data as Record<SupplyId, SupplyDef>)[id];
/** 数字キーと画面のボタンで使う物。ドローンは映像の枠から飛ばすので入れない */
export const QUICK_IDS = SUPPLY_IDS.filter((k) => !supplyDef(k).flight);
export const supplyIds = (s: Supplies) => SUPPLY_IDS.filter((k) => (s[k] ?? 0) > 0);
export const supplyWeight = (s: Supplies) => supplyIds(s).reduce((v, k) => v + s[k]! * supplyDef(k).weight, 0);
export function addSupply(s: Supplies, id: SupplyId, n: number) {
  s[id] = (s[id] ?? 0) + n;
  if (s[id]! <= 0) delete s[id];
}
/** 所持品に、あと何個入れられるか。1種類ごとに上限がある。前から多く持っていた分は減らさない（本人、2027-01-02） */
export const SUPPLY_MOST = drops.supplyMost;
export const supplyRoom = (bag: Supplies, id: SupplyId) => Math.max(0, SUPPLY_MOST - (bag[id] ?? 0));
export const supplyLine = (id: SupplyId) => {
  const d = supplyDef(id);
  if (d.flight) return `1機で${d.flight / 60}分飛ぶ`;
  return d.heal ? `耐久が最大の${Math.round(d.heal * 100)}%戻る` : `エネルギーが${Math.round(d.energy! * 100)}%戻る`;
};

/** 所持品から1つ使う。満ちているときは減らさない */
export function useSupply(g: Game, id: SupplyId, events: GameEvent[]): boolean {
  const p = g.player;
  const d = supplyDef(id);
  if (p.down > 0 || !g.inv.cargo.supplies[id] || (g.supplyWait[id] ?? 0) > 0) return false;
  if (d.heal ? p.hp >= p.maxHp : p.energy >= p.maxEnergy) return false;
  if (d.heal) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * d.heal);
  if (d.energy) {
    p.energy = Math.min(p.maxEnergy, p.energy + p.maxEnergy * d.energy);
    if (p.overheated) {
      p.overheated = false;
      events.push({ type: 'liftBack' });
    }
  }
  addSupply(g.inv.cargo.supplies, id, -1);
  g.supplyWait[id] = d.cooldown;
  events.push({ type: 'supply', id });
  return true;
}
