import seats from '../data/reuse.json';
import schemeData from '../data/schemes.json';
import { PILOT_TYPES, type PilotType } from './arts';
import { itemDef, type Body, type Inventory, type ItemId, type Slot } from './inventory';
import { mapDef, type Block } from './world';

/**
 * 売った部品を、街の機体が付けて使う。見た目だけで、値段にも性能にも関わらない。
 * 1つの場所（機体と付ける所）に1つ。空きが無くなったら、いちばん古い物と入れ替わる。付いている物は動かさない
 */
export interface Used {
  item: ItemId;
  /** 街の何番目の機体か（hosts の順） */
  at: number;
  /** 売った人の配色とタイプ。どれが自分の物かを、色で見分ける */
  scheme: Body['scheme'];
  type: PilotType;
}
export type HostKind = keyof typeof seats;
export interface Host extends Block { kind: HostKind }

/** 部品を付ける街の機体。maps/town.json の buildings に置く */
let found: Host[] | null = null;
export const hosts = (): Host[] => (found ??= (mapDef('town').buildings ?? []).filter((b): b is Host => !!b.kind && b.kind in seats));
const slotOf = (item: ItemId) => itemDef(item).slot;
const fits = (at: number, slot: Slot) => !!hosts()[at] && (seats[hosts()[at].kind] as string[]).includes(slot);
const great = (item: ItemId) => !!itemDef(item).weapon?.melee?.great;
/** 同じ機体に一緒に付けられない。同じ所の物と、両手で持つ剣と左腕 */
const clash = (a: ItemId, b: ItemId) => slotOf(a) === slotOf(b) || (great(a) && slotOf(b) === 'armL') || (great(b) && slotOf(a) === 'armL');
/** 街の機体に付く物か。触媒は乗り手の器官に付く物なので、付かない */
const wearable = (item: ItemId) => !!itemDef(item).gear && hosts().some((_, at) => fits(at, slotOf(item)));

/** 売った部品を、街の機体に付ける。used は古い順に並ぶ */
export function reuse(inv: Inventory, item: ItemId) {
  if (!wearable(item)) return;
  const used = inv.used ?? [];
  const now = (at: number): Used => ({ item, at, scheme: inv.body.scheme, type: inv.type });
  // 同じ物がもう付いていれば、場所はそのままで、新しい物に替える
  const same = used.find((u) => u.item === item);
  if (same) {
    inv.used = [...used.filter((u) => u !== same), now(same.at)];
    return;
  }
  const open = hosts().flatMap((_, at) => (fits(at, slotOf(item)) ? [{ at, age: used.reduce((last, u, i) => (u.at === at && clash(u.item, item) ? i : last), -1) }] : []));
  // 空きは -1。古い物ほど前に並ぶので、小さい番号から選べばよい
  const { at } = open.reduce((a, b) => (b.age < a.age ? b : a));
  inv.used = [...used.filter((u) => u.at !== at || !clash(u.item, item)), now(at)];
}

/** 保存から読んだ物を整える。無くなった装備や機体の分は落とす。まだ何も売っていなければ、無いまま */
export function fixUsed(raw: unknown): Used[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: Used[] = [];
  for (const u of raw as (Used | null)[]) {
    // wearable より先に、装備があるかを見る
    if (!u || !itemDef(u.item) || !wearable(u.item) || !fits(u.at, slotOf(u.item)) || !(u.scheme in schemeData) || !PILOT_TYPES.includes(u.type)) continue;
    if (out.some((k) => k.item === u.item || (k.at === u.at && clash(k.item, u.item)))) continue;
    out.push({ item: u.item, at: u.at, scheme: u.scheme, type: u.type });
  }
  return out;
}
