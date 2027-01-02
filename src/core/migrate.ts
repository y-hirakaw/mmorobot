import renames from '../data/renames.json';

/**
 * 昔の保存を、いまの形へ直す。
 * 形を変えるときは VERSION を1つ上げ、STEPS に「その版から次の版へ」の直し方を足す。古い直し方は消さない。
 * 名前だけを変えるときは、VERSION はそのままで renames.json に「前の名前: 新しい名前」を書く。
 */
export const VERSION = 4;
type Raw = Record<string, unknown>;
const HAIR: Record<string, [string, string]> = { short: ['messy', 'short'], crop: ['up', 'crop'], curl: ['messy', 'curl'], bob: ['even', 'bob'], long: ['mid', 'long'], tail: ['side', 'tail'] };
/** 番号は直す前の版。例: 1 は、版1の保存を版2の形にする */
const STEPS: Record<number, (inv: Raw) => Raw> = {
  // 乗り手を何人も持てるようにした。それまでの人は、1人目の重力タイプになる
  1: (inv) => ({ ...inv, type: 'gravity', name: 'ナギ', slot: 0, bench: [null, null, null, null, null] }),
  // 髪型を、前髪と後ろ髪に分けた。目の色、差し色、小物は、お手本の物で補われる
  2: (inv) => {
    const human = (p: Raw | null) => {
      const h = p?.human as Raw | undefined;
      if (!p || !h) return p;
      const [front, back] = HAIR[h.hair as string] ?? [];
      const skin = { light: 's2', fair: 's3', tan: 's4', deep: 's5' }[h.skin as string];
      return { ...p, human: { ...h, front, back, skin, hair: undefined } };
    };
    return { ...(human(inv) as Raw), bench: ((inv.bench ?? []) as (Raw | null)[]).map(human) };
  },
  // 街で勝手に補充されていた無線ドローンを、買って持つ消耗品にした。始めの3機を、どの乗り手にも渡す
  3: (inv) => {
    const give = (p: Raw | null) => {
      if (!p) return p;
      const cargo = (p.cargo ?? {}) as Raw;
      return { ...p, cargo: { ...cargo, supplies: { ...((cargo.supplies ?? {}) as Raw), drone: 3 } } };
    };
    return { ...(give(inv) as Raw), bench: ((inv.bench ?? []) as (Raw | null)[]).map(give) };
  },
};

/** 続けて直す。いまの版より新しい保存や、直し方の分からない保存は null */
export function upgrade(data: { v: number; inv: Raw }, to = VERSION, steps = STEPS): Raw | null {
  let { v, inv } = data;
  if (!Number.isInteger(v) || v < 1 || v > to || !inv) return null;
  for (; v < to; v++) {
    if (!steps[v]) return null;
    inv = steps[v](inv);
  }
  return inv;
}

type Table = Partial<Record<string, string>>;
type Renames = Record<'items' | 'chips' | 'arts' | 'mats' | 'maps', Table>;
/** 変えた名前を置き換える */
export function rename(inv: Raw, table: Renames = renames): Raw {
  const to = (t: Table, k: string) => t[k] ?? k;
  interface Part { item: string; chips?: string[] }
  interface Bag { parts?: Part[]; chips?: string[]; mats?: Record<string, number>; hand?: Part | null }
  const part = (p: Part) => {
    p.item = to(table.items, p.item);
    p.chips = p.chips?.map((c) => to(table.chips, c));
  };
  const others = ((inv.bench ?? []) as (Raw | null)[]).filter((p): p is Raw => !!p);
  for (const bag of [inv, ...others].flatMap((p) => [p, p.cargo]) as (Bag | undefined)[]) {
    if (!bag) continue;
    bag.parts?.forEach(part);
    if (bag.hand) part(bag.hand);
    if (bag.chips) bag.chips = bag.chips.map((c) => to(table.chips, c));
    if (bag.mats) {
      const out: Record<string, number> = {};
      for (const [k, n] of Object.entries(bag.mats)) out[to(table.mats, k)] = (out[to(table.mats, k)] ?? 0) + n;
      bag.mats = out;
    }
  }
  if (Array.isArray(inv.used)) inv.used.forEach((u: Part | null) => u && part(u));
  const place = inv.place as { map: string } | undefined;
  if (place) place.map = to(table.maps, place.map);
  if (Array.isArray(inv.sites)) inv.sites = inv.sites.map((m: string) => to(table.maps, m));
  for (const p of [inv, ...others]) {
    const arts = p.arts as { learned?: Record<string, number>; set?: (string | null)[] } | undefined;
    if (arts?.learned) arts.learned = Object.fromEntries(Object.entries(arts.learned).map(([k, n]) => [to(table.arts, k), n]));
    if (arts?.set) arts.set = arts.set.map((k) => k && to(table.arts, k));
  }
  return inv;
}
