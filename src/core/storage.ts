import { canWear, equipped, fits, isEquipped, itemDef, power, room, sell, sellPrice, SLOTS, type Cargo, type ChipId, type Inventory, type Part } from './inventory';
import { addMat, matIds, type MatId } from './materials';
import { addSupply, supplyDef, supplyRoom, supplyIds, type SupplyId } from './supplies';
import drops from '../data/drops.json';

/** 持ち歩く所持品（bag）と、街の倉庫（store） */
export type Place = 'bag' | 'store';
export type Kind = 'supply' | 'gear' | 'mat';
/** 1マスの中身。同じ物はまとめて数で持つ。部品だけは1つずつ性能が違うので分ける */
export type Cell =
  | { kind: 'part'; key: string; part: Part; hand: boolean }
  | { kind: 'chip'; key: string; id: ChipId; n: number }
  | { kind: 'mat'; key: string; id: MatId; n: number }
  | { kind: 'supply'; key: string; id: SupplyId; n: number };

export const holder = (inv: Inventory, at: Place): Pick<Cargo, 'mats' | 'parts' | 'chips' | 'supplies'> => (at === 'bag' ? inv.cargo : inv);
export const other = (p: Place): Place => (p === 'bag' ? 'store' : 'bag');

/** マス目に並べる中身。装備中の物は倉庫の側に入れず、呼ぶ側で別に見せる */
export function cells(inv: Inventory, at: Place, kind: Kind): Cell[] {
  const h = holder(inv, at);
  if (kind === 'supply') return supplyIds(h.supplies).map((id) => ({ kind: 'supply', key: `supply:${id}`, id, n: h.supplies[id]! }));
  if (kind === 'mat') return matIds(h.mats).map((id) => ({ kind: 'mat', key: `mat:${id}`, id, n: h.mats[id]! }));
  const list = h.parts.filter((p) => !isEquipped(inv, p));
  const hand = at === 'bag' ? inv.cargo.hand : null;
  const part = (p: Part, held: boolean): Cell => ({ kind: 'part', key: `part:${p.uid}`, part: p, hand: held });
  return [
    ...(hand ? [part(hand, true)] : []),
    ...list.map((p) => part(p, false)),
    ...[...new Set(h.chips)].map((id): Cell => ({ kind: 'chip', key: `chip:${id}`, id, n: h.chips.filter((c) => c === id).length })),
  ];
}
export const countOf = (inv: Inventory, at: Place, kind: Kind) => cells(inv, at, kind).reduce((n, c) => n + (c.kind === 'part' ? 1 : c.n), 0);

/** 1マスの中身を、もう一方へ移す。所持品へは入る分だけ。移した数を返す */
export function transfer(inv: Inventory, from: Place, c: Cell, capacity: number, want = Infinity): number {
  const a = holder(inv, from);
  const b = holder(inv, other(from));
  const space = (w: number) => (from === 'bag' ? Infinity : Math.floor(room(inv.cargo, capacity) / w + 1e-6));
  if (c.kind === 'part') {
    if (from === 'store' && (isEquipped(inv, c.part) || !fits(c.part, inv.cargo, capacity))) return 0;
    if (!takePart(inv, c.part)) return 0;
    b.parts.push(c.part);
    return 1;
  }
  const n = Math.max(0, Math.min(want, c.n, c.kind === 'mat' ? space(drops.matWeight) : c.kind === 'supply' ? Math.min(space(supplyDef(c.id).weight), from === 'store' ? supplyRoom(inv.cargo.supplies, c.id) : Infinity) : Infinity));
  if (!n) return 0;
  if (c.kind === 'mat') {
    addMat(a.mats, c.id, -n);
    addMat(b.mats, c.id, n);
  } else if (c.kind === 'supply') {
    addSupply(a.supplies, c.id, -n);
    addSupply(b.supplies, c.id, n);
  } else {
    for (let i = 0; i < n; i++) b.chips.push(...a.chips.splice(a.chips.indexOf(c.id), 1));
  }
  return n;
}

/** その種類をすべて移す */
export const transferAll = (inv: Inventory, from: Place, kind: Kind, capacity: number) => cells(inv, from, kind).reduce((n, c) => n + transfer(inv, from, c, capacity), 0);

/** 部品を、いまある場所から取り出す */
export function takePart(inv: Inventory, p: Part): Place | null {
  if (inv.cargo.hand === p) {
    inv.cargo.hand = null;
    return 'bag';
  }
  for (const at of ['store', 'bag'] as const) {
    const h = holder(inv, at);
    const i = h.parts.indexOf(p);
    if (i < 0) continue;
    h.parts.splice(i, 1);
    return at;
  }
  return null;
}
/** 装備中の物も含め、持っているすべての部品 */
export const allParts = (inv: Inventory): { part: Part; at: Place }[] => [
  ...inv.parts.map((part) => ({ part, at: 'store' as const })),
  ...(inv.cargo.hand ? [{ part: inv.cargo.hand, at: 'bag' as const }] : []),
  ...inv.cargo.parts.map((part) => ({ part, at: 'bag' as const })),
];

/** 付けているのと同じ装備で、%がいまより高い物か。もっと高い物をもう持っているなら数えない。良い物なら、付けている物を返す */
export function outdone(inv: Inventory, p: Part): Part | null {
  const worn = equipped(inv, itemDef(p.item).slot);
  if (worn?.item !== p.item || p.roll <= worn.roll) return null;
  return allParts(inv).some((k) => k.part !== p && k.part.item === p.item && k.part.roll >= p.roll) ? null : worn;
}

/** 所持品からでも倉庫からでも装備する。外した物は、付けた物があった側へ戻す */
export function wear(inv: Inventory, p: Part, capacity: number): boolean {
  const found = allParts(inv).find((k) => k.part === p);
  if (!found || !canWear(inv.type, p.item)) return false;
  const { slot } = itemDef(p.item);
  const old = equipped(inv, slot);
  if (found.at === 'bag') {
    takePart(inv, p);
    inv.parts.push(p);
    inv.equip[slot] = p.uid;
    // 収納に入らない物は、倉庫に残す
    if (old && fits(old, inv.cargo, capacity)) {
      takePart(inv, old);
      inv.cargo.parts.push(old);
    }
  }
  inv.equip[slot] = p.uid;
  return true;
}

export function buySupply(inv: Inventory, id: SupplyId, capacity: number): boolean {
  const d = supplyDef(id);
  if (inv.money < d.price) return false;
  inv.money -= d.price;
  // 入らなければ倉庫へ
  addSupply(room(inv.cargo, capacity) >= d.weight && supplyRoom(inv.cargo.supplies, id) > 0 ? inv.cargo.supplies : inv.supplies, id, 1);
  return true;
}
export function sellSupply(inv: Inventory, at: Place, id: SupplyId, want = Infinity): boolean {
  const s = holder(inv, at).supplies;
  const n = Math.min(want, s[id] ?? 0);
  if (!n) return false;
  addSupply(s, id, -n);
  inv.money += n * supplyDef(id).sell;
  return true;
}

/** 並べ替える。場所、種類、性能の順。溜まった順のままだと、同じ物が離れて比べにくい */
export function tidy(inv: Inventory, at: Place) {
  const h = holder(inv, at);
  const names = [...new Set(h.parts.map((p) => p.item))].sort();
  h.parts.sort((a, b) => SLOTS.indexOf(itemDef(a.item).slot) - SLOTS.indexOf(itemDef(b.item).slot) || names.indexOf(a.item) - names.indexOf(b.item) || power(b) - power(a) || b.sockets - a.sockets || a.uid - b.uid);
  h.chips.sort();
}

/**
 * 売ってよい余り。同じ種類で、性能もチップの枠も上回る（か並ぶ）物をほかに持っているとき。
 * 装備中の物、強化した物、チップを差した物は選ばない。枠が多い物は、性能が低くても残す
 */
export function leftovers(inv: Inventory, at: Place): Part[] {
  const all = allParts(inv).map((k) => k.part);
  const used = (p: Part) => isEquipped(inv, p) || p.level > 0 || p.chips.length > 0;
  const beats = (a: Part, b: Part) => {
    const d = power(a) - power(b) || a.sockets - b.sockets || Number(used(a)) - Number(used(b)) || b.uid - a.uid;
    return power(a) >= power(b) && a.sockets >= b.sockets && d > 0;
  };
  return holder(inv, at).parts.filter((p) => !used(p) && itemDef(p.item).sell > 0 && all.some((k) => k !== p && k.item === p.item && beats(k, p)));
}
/** そのマスを捨てると、収納がどれだけ空くか。手で抱えた物とチップは、収納を使っていない */
export const weightOf = (list: Cell[]) => list.reduce((v, c) => v + (c.kind === 'part' ? (c.hand ? 0 : drops.partWeight) : c.kind === 'mat' ? c.n * drops.matWeight : c.kind === 'supply' ? c.n * supplyDef(c.id).weight : 0), 0);
/** 持ち歩いている物を、その場に捨てる。同じ物をまとめたマスは、まるごと。捨てたマスの数を返す */
export function discard(inv: Inventory, kind: Kind, keys: ReadonlySet<string>): number {
  const list = cells(inv, 'bag', kind).filter((c) => keys.has(c.key));
  for (const c of list) {
    if (c.kind === 'part') takePart(inv, c.part);
    else if (c.kind === 'mat') addMat(inv.cargo.mats, c.id, -c.n);
    else if (c.kind === 'supply') addSupply(inv.cargo.supplies, c.id, -c.n);
    else inv.cargo.chips = inv.cargo.chips.filter((id) => id !== c.id);
  }
  return list.length;
}
export const leftoverPrice = (list: Part[]) => list.reduce((v, p) => v + sellPrice(p), 0);
export function sellLeftovers(inv: Inventory, at: Place): number {
  const list = leftovers(inv, at);
  list.forEach((p) => sell(inv, p));
  return list.length;
}
