import arts from '../data/arts.json';
import { createBook, type ArtBook, type PilotType } from './arts';
import type { Human } from './human';
import { mapDef } from './world';
import { cleanName, freshName } from './names';
import { createInventory, equipped, itemDef, SLOTS, type Body, type Cargo, type Inventory, type Part, type Picks, type Slot } from './inventory';

/**
 * 乗り手ごとに持つ物。倉庫、お金、帰還ポイント、案内は全員で共有する（Inventory の直下）。
 * いま乗っている1人の分は Inventory に開いてあり、ほかの人の分だけを bench にしまう
 */
export interface Pilot {
  type: PilotType;
  name: string;
  arts: ArtBook;
  body: Body;
  /** 付けている装備。倉庫には出さない */
  parts: Part[];
  equip: Record<Slot, number>;
  cargo: Cargo;
  /** 乗り手の見た目。まだ選んでいなければ無い（core/human.ts の humanOf で補う） */
  human?: Human;
}
/** 乗り手を置ける数 */
export const PILOT_SLOTS = 5;
export const emptyBench = (): (Pilot | null)[] => Array.from({ length: PILOT_SLOTS }, () => null);

/** 街で待つ場所。1人に1つずつ決まっている */
const berthAt = (slot: number) => mapDef('town').berth!.at[slot];
export interface Berth { slot: number; pilot: Pilot; x: number; z: number; yaw: number; /** いま出ている人。場所は空いている */ out: boolean }
/** 乗り手ごとの待つ場所。広場の真ん中を向く */
export const berths = (inv: Inventory): Berth[] =>
  Array.from({ length: PILOT_SLOTS }, (_, slot) => slot).flatMap((slot) => {
    const pilot = pilotAt(inv, slot);
    const [x, z] = berthAt(slot);
    return pilot ? [{ slot, pilot, x, z, yaw: Math.atan2(-x, -z), out: slot === inv.slot }] : [];
  });

const worn = (inv: Inventory) => SLOTS.flatMap((s) => equipped(inv, s) ?? []);
export const pilotAt = (inv: Inventory, slot: number): Pilot | null =>
  slot === inv.slot ? { type: inv.type, name: inv.name, arts: inv.arts, body: inv.body, parts: worn(inv), equip: inv.equip, cargo: inv.cargo, human: inv.human } : inv.bench[slot] ?? null;

function seat(inv: Inventory, slot: number, p: Pilot) {
  inv.bench[inv.slot] = pilotAt(inv, inv.slot);
  const mine = new Set(worn(inv));
  inv.parts = [...inv.parts.filter((k) => !mine.has(k)), ...p.parts];
  inv.bench[slot] = null;
  Object.assign(inv, { slot, type: p.type, name: p.name, arts: p.arts, body: p.body, equip: p.equip, cargo: p.cargo, human: p.human, place: { map: 'town', at: [...berthAt(slot), 0] } });
}

/**
 * 経験の倍率。先に育てた乗り手のレベルまでは、あとの乗り手に多く入る。
 * 後半は1人目も装備がそろっているので、装備を渡すだけでは育つ時間がほとんど縮まない
 */
export const expRate = (inv: Inventory): number => (inv.bench.some((p, i) => p && i !== inv.slot && p.arts.level > inv.arts.level) ? arts.exp.follow : 1);

/** 街で乗り手を替える */
export function swapPilot(inv: Inventory, slot: number): boolean {
  const p = slot === inv.slot ? null : inv.bench[slot];
  if (!p) return false;
  seat(inv, slot, p);
  return true;
}

export const namesOf = (inv: Inventory) => Array.from({ length: PILOT_SLOTS }, (_, i) => pilotAt(inv, i)?.name).flatMap((n) => n ?? []);
export function renamePilot(inv: Inventory, slot: number, text: string): boolean {
  const name = cleanName(text);
  const p = slot === inv.slot ? inv : inv.bench[slot];
  if (!name || !p) return false;
  p.name = name;
  return true;
}

/** 乗り手の見た目を決める */
export function setHuman(inv: Inventory, slot: number, human: Human) {
  const p = slot === inv.slot ? inv : inv.bench[slot];
  if (p) p.human = human;
}

/** 空いている所へ新しい乗り手を置き、そのまま乗り替える。選んだ装備だけを持って始まる */
export function addPilot(inv: Inventory, slot: number, type: PilotType, body: Body, picks: Picks, arts = createBook(type), name = freshName(namesOf(inv))): boolean {
  if (slot === inv.slot || slot < 0 || slot >= PILOT_SLOTS || inv.bench[slot]) return false;
  const fresh = createInventory(body, picks, type);
  const equip = { ...fresh.equip };
  const parts = SLOTS.flatMap((s) => {
    const p = equipped(fresh, s);
    if (!p) return [];
    equip[s] = inv.nextUid++;
    return [{ ...p, uid: equip[s] }];
  });
  seat(inv, slot, { type, name: cleanName(name) ?? freshName(namesOf(inv)), arts, body: fresh.body, parts, equip, cargo: fresh.cargo });
  return true;
}

/** 乗り手を消す。装備と所持品は倉庫へ戻す。乗っている人は消せない */
export function removePilot(inv: Inventory, slot: number): boolean {
  const p = inv.bench[slot];
  if (!p || slot === inv.slot) return false;
  inv.parts.push(...p.parts, ...p.cargo.parts, ...(p.cargo.hand ? [p.cargo.hand] : []));
  inv.chips.push(...p.cargo.chips);
  for (const [a, b] of [[inv.mats, p.cargo.mats], [inv.supplies, p.cargo.supplies]] as [Record<string, number>, Record<string, number>][]) for (const [k, n] of Object.entries(b)) a[k] = (a[k] ?? 0) + n;
  inv.bench[slot] = null;
  return true;
}
/** 一覧に出す、いちばん特徴の出る装備の名前 */
export const armsOf = (p: Pilot) => (['armR', 'armL'] as const).map((s) => p.parts.find((k) => k.uid === p.equip[s])).flatMap((k) => (k ? [itemDef(k.item).name] : []));
