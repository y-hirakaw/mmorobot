import chipData from '../data/chips.json';
import drops from '../data/drops.json';
import itemData from '../data/items.json';
import playerCfg from '../data/player.json';
import type { ShotKind } from './events';
import { mapDef, type MapId } from './world';

export type Slot = 'armR' | 'armL' | 'legs' | 'head';
export const SLOTS: Slot[] = ['armR', 'armL', 'legs', 'head'];
export type ItemId = keyof typeof itemData;
export type ChipId = keyof typeof chipData;

export interface Weapon {
  kind: ShotKind;
  damage: number;
  interval: number;
  speed: number;
  spread: number;
  life: number;
  homing: number;
  /** 爆発の半径。0 なら爆発しない */
  blast: number;
  size: number;
}

export interface ItemDef {
  name: string;
  slot: Slot;
  desc: string;
  sell: number;
  weapon?: Weapon;
  legs?: { hp: number; speed: number; capacity: number };
  head?: { lock: number; droneHeight: number; wired: boolean };
  /** 機体の見た目の上書き */
  look: Record<string, unknown>;
}

interface ChipDef {
  name: string;
  desc: string;
  interval?: number;
  blast?: number;
  chain?: { radius: number; damage: number };
  antiJam?: boolean;
  partDamage?: number;
}

export const itemDef = (id: ItemId) => (itemData as unknown as Record<ItemId, ItemDef>)[id];
export const chipDef = (id: ChipId) => (chipData as Record<ChipId, ChipDef>)[id];

export interface Part {
  uid: number;
  item: ItemId;
  /** 個体差。0.12 なら性能 +12% */
  roll: number;
  level: number;
  sockets: number;
  chips: ChipId[];
}

export interface Cargo {
  junk: number;
  parts: Part[];
  chips: ChipId[];
}

export interface Inventory {
  junk: number;
  parts: Part[];
  chips: ChipId[];
  equip: Record<Slot, number>;
  /** まだ拠点へ持ち帰っていない物 */
  cargo: Cargo;
  /** 帰還ポイントを建てた場所 */
  sites: MapId[];
  /** いまいる場所と、そこへ入ったときの立ち位置 [x, z, 向き] */
  place: { map: MapId; at: number[] };
  nextUid: number;
}

export const townPlace = (): Inventory['place'] => ({ map: 'town', at: mapDef('town').arrive! });

const emptyCargo = (): Cargo => ({ junk: 0, parts: [], chips: [] });

export function createInventory(): Inventory {
  const start: ItemId[] = ['rifle', 'cannon', 'legs', 'head'];
  return {
    junk: 0,
    parts: start.map((item, i) => ({ uid: i + 1, item, roll: 0, level: 0, sockets: i < 2 ? 1 : 0, chips: [] })),
    chips: [],
    equip: { armR: 1, armL: 2, legs: 3, head: 4 },
    cargo: emptyCargo(),
    sites: [],
    place: townPlace(),
    nextUid: 5,
  };
}

export function rollPart(inv: Inventory, item: ItemId, rng: () => number, bonus = 0): Part {
  let r = rng();
  let sockets = 0;
  while (sockets < drops.socketRates.length - 1 && r >= drops.socketRates[sockets]) r -= drops.socketRates[sockets++];
  return { uid: inv.nextUid++, item, roll: Math.round((bonus + rng() ** 1.6 * drops.rollMax) * 100) / 100, level: 0, sockets, chips: [] };
}

export const equipped = (inv: Inventory, slot: Slot) => inv.parts.find((p) => p.uid === inv.equip[slot])!;
export const isEquipped = (inv: Inventory, p: Part) => inv.equip[itemDef(p.item).slot] === p.uid;
export const power = (p: Part) => (1 + p.roll) * (1 + p.level * drops.level.bonus);

export interface Stats {
  armR: Weapon;
  armL: Weapon;
  maxHp: number;
  speed: number;
  capacity: number;
  lock: number;
  droneHeight: number;
  wired: boolean;
  jamProof: boolean;
  chain: { radius: number; damage: number } | null;
  partDamage: number;
}

/** 装備とチップから、戦闘で使う数値を出す */
export function deriveStats(inv: Inventory): Stats {
  const chips = SLOTS.flatMap((s) => equipped(inv, s).chips).map(chipDef);
  const interval = chips.reduce((v, c) => v * (c.interval ?? 1), 1);
  const blast = chips.reduce((v, c) => v + (c.blast ?? 0), 0);
  const weapon = (slot: 'armR' | 'armL'): Weapon => {
    const p = equipped(inv, slot);
    const w = itemDef(p.item).weapon!;
    return { ...w, damage: w.damage * power(p), interval: w.interval * interval, blast: w.blast > 0 ? w.blast + blast : 0 };
  };
  const legs = equipped(inv, 'legs');
  const head = equipped(inv, 'head');
  const l = itemDef(legs.item).legs!;
  const h = itemDef(head.item).head!;
  const chains = chips.flatMap((c) => (c.chain ? [c.chain] : []));
  return {
    armR: weapon('armR'),
    armL: weapon('armL'),
    maxHp: Math.round((playerCfg.hp + l.hp) * power(legs)),
    speed: l.speed,
    capacity: l.capacity,
    lock: h.lock * (1 + (power(head) - 1) * 0.4),
    droneHeight: h.droneHeight,
    wired: h.wired,
    jamProof: h.wired || chips.some((c) => c.antiJam),
    chain: chains.length ? { radius: Math.max(...chains.map((c) => c.radius)), damage: chains.reduce((v, c) => v + c.damage, 0) } : null,
    partDamage: chips.reduce((v, c) => v * (c.partDamage ?? 1), 1),
  };
}

// 格納庫での操作。できないときは何も変えずに false を返す

export function equip(inv: Inventory, p: Part): boolean {
  if (!inv.parts.includes(p)) return false;
  inv.equip[itemDef(p.item).slot] = p.uid;
  return true;
}

export const sellPrice = (p: Part) => Math.round(itemDef(p.item).sell * (1 + p.roll * 2) + p.level * 8);

export function sell(inv: Inventory, p: Part): boolean {
  if (isEquipped(inv, p) || !inv.parts.includes(p) || itemDef(p.item).sell === 0) return false;
  inv.junk += sellPrice(p);
  inv.chips.push(...p.chips);
  inv.parts = inv.parts.filter((k) => k !== p);
  return true;
}

export const upgradeCost = (p: Part) => Math.round(drops.level.cost * drops.level.growth ** p.level);

export function upgrade(inv: Inventory, p: Part): boolean {
  const cost = upgradeCost(p);
  if (p.level >= drops.level.max || inv.junk < cost) return false;
  inv.junk -= cost;
  p.level++;
  return true;
}

export function insertChip(inv: Inventory, p: Part, chip: ChipId): boolean {
  const i = inv.chips.indexOf(chip);
  if (i < 0 || p.chips.length >= p.sockets) return false;
  inv.chips.splice(i, 1);
  p.chips.push(chip);
  return true;
}

export function removeChip(inv: Inventory, p: Part, index: number): boolean {
  const [chip] = p.chips.splice(index, 1);
  if (!chip) return false;
  inv.chips.push(chip);
  return true;
}

/** 積荷の重さ。ジャンクは1つ1、部品は1つ partWeight、チップは0 */
export const cargoWeight = (c: Cargo) => c.junk + c.parts.length * drops.partWeight;

export const cargoCount = (c: Cargo) => c.junk + c.parts.length + c.chips.length;

/** 積荷を拠点の倉庫へ移す */
export function bank(inv: Inventory): Cargo {
  const c = inv.cargo;
  inv.junk += c.junk;
  inv.parts.push(...c.parts);
  inv.chips.push(...c.chips);
  inv.cargo = emptyCargo();
  return c;
}

/** 大破したときに積荷の一部を失う。装備と倉庫の中身は減らない */
export function loseCargo(inv: Inventory, rng: () => number): Cargo {
  const c = inv.cargo;
  const lost = emptyCargo();
  lost.junk = Math.ceil(c.junk * drops.lostRate);
  c.junk -= lost.junk;
  const keep = <T>(list: T[], out: T[]) => list.filter((x) => rng() >= drops.lostRate || !out.push(x));
  c.parts = keep(c.parts, lost.parts);
  c.chips = keep(c.chips, lost.chips);
  return lost;
}

const VERSION = 1;
export const serialize = (inv: Inventory) => JSON.stringify({ v: VERSION, inv });

/** 保存した内容を読む。形が合わなければ null。消えた種類の部品やチップは取り除く */
export function deserialize(text: string | null): Inventory | null {
  if (!text) return null;
  try {
    const d = JSON.parse(text) as { v: number; inv: Inventory };
    if (d.v !== VERSION) return null;
    const { inv } = d;
    const base = createInventory();
    // 場所の仕組みができる前の保存も読めるようにする
    inv.sites = (inv.sites ?? []).filter((m) => mapDef(m)?.site);
    if (!inv.place || !mapDef(inv.place.map) || inv.place.at?.length !== 3) inv.place = townPlace();
    const okChip = (c: ChipId) => c in chipData;
    const okPart = (p: Part) => p.item in itemData && Number.isFinite(p.roll) && Number.isFinite(p.level);
    for (const c of [inv, inv.cargo]) {
      if (!Number.isFinite(c.junk)) return null;
      c.parts = c.parts.filter(okPart);
      c.chips = c.chips.filter(okChip);
      for (const p of c.parts) p.chips = p.chips.filter(okChip);
    }
    for (const s of SLOTS) {
      const p = equipped(inv, s);
      if (p && itemDef(p.item).slot === s) continue;
      const first = { ...equipped(base, s), uid: inv.nextUid++ };
      inv.parts.push(first);
      inv.equip[s] = first.uid;
    }
    return inv;
  } catch {
    return null;
  }
}
