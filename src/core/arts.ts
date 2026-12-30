import cfg from '../data/arts.json';

/** 乗り手が使うスキル。コードの中では art と呼ぶ。装備とは別に覚え、4つまで持ち込む。生きた乗り手にしか応えない */
export type ArtId = keyof typeof cfg.list;
export const ART_IDS = Object.keys(cfg.list) as ArtId[];
export const artDef = (id: ArtId) => cfg.list[id];
/** 元になるスキルと、解放に要るそのレベル。始めから覚えられる物は null */
export const rootOf = (id: ArtId): { from: ArtId; need: number } | null => {
  const d = cfg.list[id] as { from?: ArtId; need?: number };
  return d.from ? { from: d.from, need: d.need ?? 1 } : null;
};
export const branchesOf = (id: ArtId) => ART_IDS.filter((k) => rootOf(k)?.from === id);
/** 覚えられる状態か。すでに覚えている物は、条件が変わっても取り上げない */
export const unlocked = (b: ArtBook, id: ArtId) => {
  const r = rootOf(id);
  return !r || artLevel(b, id) > 0 || artLevel(b, r.from) >= r.need;
};

export interface ArtBook {
  level: number;
  exp: number;
  /** 覚えた術と、その段階 */
  learned: Partial<Record<ArtId, number>>;
  /** 持ち込む術。空きは null */
  set: (ArtId | null)[];
}

export const createBook = (): ArtBook => ({ level: 1, exp: 0, learned: Object.fromEntries(cfg.start.map((a) => [a, 1])), set: [...cfg.start] as ArtId[] });
export const artLevel = (b: ArtBook, id: ArtId) => b.learned[id] ?? 0;
/** まだ振っていない点 */
export const freePoints = (b: ArtBook) => cfg.startPoints + b.level - 1 - ART_IDS.reduce((n, a) => n + artLevel(b, a), 0);
export const artPower = (level: number) => 1 + cfg.perLevel * (level - 1);
export const artRadius = (id: ArtId, level: number) => artDef(id).radius * (1 + cfg.radiusPerLevel * (level - 1));
export const nextExp = (level: number) => Math.round(cfg.exp.first * cfg.exp.growth ** (level - 1));

/** 経験を足す。上がった段階の数を返す */
export function gainExp(b: ArtBook, amount: number): number {
  const before = b.level;
  b.exp += amount;
  while (b.exp >= nextExp(b.level)) b.exp -= nextExp(b.level++);
  return b.level - before;
}

export function learn(b: ArtBook, id: ArtId): boolean {
  if (!unlocked(b, id) || freePoints(b) <= 0 || artLevel(b, id) >= cfg.maxLevel) return false;
  b.learned[id] = artLevel(b, id) + 1;
  // 初めて覚えたら、空いている枠へ入れる
  const open = b.set.indexOf(null);
  if (b.learned[id] === 1 && open >= 0) b.set[open] = id;
  return true;
}

export function toggleArt(b: ArtBook, id: ArtId): boolean {
  const i = b.set.indexOf(id);
  if (i >= 0) {
    b.set[i] = null;
    return true;
  }
  const open = b.set.indexOf(null);
  if (open < 0 || !artLevel(b, id)) return false;
  b.set[open] = id;
  return true;
}

/** 点をすべて戻す */
export function resetArts(b: ArtBook) {
  b.learned = {};
  b.set = b.set.map(() => null);
}

/** 保存から読んだ内容を整える。無くなった術や、振りすぎた点は取り除く */
export function fixBook(b: ArtBook | undefined): ArtBook {
  if (!b || !Number.isFinite(b.level) || !Number.isFinite(b.exp) || !b.learned || !Array.isArray(b.set)) return createBook();
  const out: ArtBook = { level: b.level, exp: b.exp, learned: {}, set: [] };
  for (const a of ART_IDS) if (artLevel(b, a) > 0) out.learned[a] = Math.min(cfg.maxLevel, artLevel(b, a));
  if (freePoints(out) < 0) return { ...createBook(), level: b.level, exp: b.exp };
  out.set = Array.from({ length: cfg.slots }, (_, i) => (b.set[i] && artLevel(out, b.set[i]) > 0 && b.set.indexOf(b.set[i]) === i ? b.set[i] : null));
  return out;
}
