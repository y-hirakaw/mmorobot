import cfg from '../data/arts.json';
import type { Bonus } from './damage';
import type { Tunes } from './inventory';
import { fixAbilities, noAbilities, type Abilities } from './abilities';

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

/** 乗り手のタイプ。1人に1つで、使えるスキルと機体の見た目が決まる */
export type PilotType = keyof typeof cfg.types;
export const PILOT_TYPES = Object.keys(cfg.types) as PilotType[];
export const pilotType = (t: PilotType) => cfg.types[t];
/** そのタイプが覚えられるスキル。any はどのタイプでも使える */
export const artsOf = (t: PilotType) => [t, 'any'].flatMap((k) => ART_IDS.filter((id) => artDef(id).type === k));

/** 剣か斧がないと使えないスキル */
export const needsBlade = (id: ArtId) => (cfg.list[id] as { needs?: string }).needs === 'melee';
/** せまい所に出す短い名前 */
export const artShort = (id: ArtId) => (cfg.list[id] as { short?: string }).short ?? cfg.list[id].name;
export const roadOf = (id: ArtId) => (cfg.list[id] as { road?: string }).road ?? null;

/** 覚えているだけで効くスキルの、1レベルごとの効き目。持ち込む枠は使わない */
export interface Passive { bonus?: Bonus; tune?: Tunes; energy?: number; hp?: number; /** スキルの待ち時間に足す割合 */ haste?: number; /** 受けるダメージを減らす割合 */ ease?: number; /** 受けた攻撃を溜める量に足す割合 */ keep?: number }
export const passiveOf = (id: ArtId) => (cfg.list[id] as { passive?: Passive }).passive ?? null;

export interface ArtBook {
  level: number;
  exp: number;
  /** 覚えた術と、その段階 */
  learned: Partial<Record<ArtId, number>>;
  /** 持ち込む術。空きは null */
  set: (ArtId | null)[];
  /** 能力値に振った点 */
  abilities: Abilities;
}

export function createBook(type: PilotType = 'gravity'): ArtBook {
  const { start } = pilotType(type);
  const ids = Object.keys(start) as ArtId[];
  return { level: 1, exp: 0, learned: { ...start }, set: Array.from({ length: cfg.slots }, (_, i) => ids[i] ?? null), abilities: noAbilities() };
}
export const artLevel = (b: ArtBook, id: ArtId) => b.learned[id] ?? 0;
/** まだ振っていない点 */
export const freePoints = (b: ArtBook) => cfg.startPoints + b.level - 1 - ART_IDS.reduce((n, a) => n + artLevel(b, a), 0);
/** そのスキルの最大レベル。書いていなければ5 */
export const maxOf = (id: ArtId) => (cfg.list[id] as { max?: number }).max ?? cfg.maxLevel;
/** 効き目を数えるときのレベル。5を過ぎると、1段の伸びがゆるくなる（10で8段分） */
export const worth = (level: number) => Math.min(level, cfg.easeAt) + Math.max(0, level - cfg.easeAt) * cfg.easeRate;
export const artPower = (level: number) => 1 + cfg.perLevel * (worth(level) - 1);
export const artRadius = (id: ArtId, level: number) => artDef(id).radius * (1 + cfg.radiusPerLevel * (worth(level) - 1));
export const nextExp = (level: number) => Math.round(cfg.exp.first * cfg.exp.growth ** (level - 1));

/** 乗り手のレベルの上限 */
export const LEVEL_CAP = cfg.levelCap;
/** 次のレベルまでの進み（0〜1）。1になると1つ上がる。上限では 1 */
export const expRatio = (b: ArtBook) => (b.level >= LEVEL_CAP ? 1 : Math.min(1, b.exp / nextExp(b.level)));
/** 経験を足す。上がった段階の数を返す。上限に着いたら、それ以上は貯めない */
export function gainExp(b: ArtBook, amount: number): number {
  const before = b.level;
  b.exp += amount;
  while (b.level < LEVEL_CAP && b.exp >= nextExp(b.level)) b.exp -= nextExp(b.level++);
  if (b.level >= LEVEL_CAP) b.exp = 0;
  return b.level - before;
}

export function learn(b: ArtBook, id: ArtId): boolean {
  if (!unlocked(b, id) || freePoints(b) <= 0 || artLevel(b, id) >= maxOf(id)) return false;
  b.learned[id] = artLevel(b, id) + 1;
  // 初めて覚えたら、空いている枠へ入れる
  const open = b.set.indexOf(null);
  if (b.learned[id] === 1 && open >= 0 && !passiveOf(id)) b.set[open] = id;
  return true;
}

export function toggleArt(b: ArtBook, id: ArtId): boolean {
  const i = b.set.indexOf(id);
  if (i >= 0) {
    b.set[i] = null;
    return true;
  }
  const open = b.set.indexOf(null);
  if (open < 0 || !artLevel(b, id) || passiveOf(id)) return false;
  b.set[open] = id;
  return true;
}

/** 点をすべて戻す */
export function resetArts(b: ArtBook) {
  b.learned = {};
  b.set = b.set.map(() => null);
}

/** 保存から読んだ内容を整える。無くなった術や、振りすぎた点は取り除く */
export function fixBook(b: ArtBook | undefined, type: PilotType = 'gravity'): ArtBook {
  if (!b || !Number.isFinite(b.level) || !Number.isFinite(b.exp) || !b.learned || !Array.isArray(b.set)) return createBook(type);
  const level = Math.max(1, Math.min(LEVEL_CAP, Math.floor(b.level)));
  const out: ArtBook = { level, exp: b.exp, learned: {}, set: [], abilities: fixAbilities(b.abilities, level) };
  for (const a of artsOf(type)) if (artLevel(b, a) > 0) out.learned[a] = Math.min(maxOf(a), artLevel(b, a));
  if (freePoints(out) < 0) return { ...createBook(type), level, exp: b.exp, abilities: out.abilities };
  out.set = Array.from({ length: cfg.slots }, (_, i) => (b.set[i] && artLevel(out, b.set[i]) > 0 && !passiveOf(b.set[i]) && b.set.indexOf(b.set[i]) === i ? b.set[i] : null));
  return out;
}

/** 覚えているパッシブの効き目を、レベルの分だけ足し合わせる */
export function passives(b: ArtBook) {
  const bonus: Bonus = {};
  const tune: Tunes = {};
  const sum = { energy: 0, hp: 0, haste: 0, ease: 0, keep: 0 };
  for (const id of ART_IDS) {
    const p = passiveOf(id);
    const lv = worth(artLevel(b, id));
    if (!p || !lv) continue;
    for (const k of ['energy', 'hp', 'haste', 'ease', 'keep'] as const) sum[k] += (p[k] ?? 0) * lv;
    addTo(bonus, p.bonus, lv);
    for (const [k, t] of Object.entries(p.tune ?? {}) as [keyof Tunes, Tunes[keyof Tunes]][]) addTo((tune[k] ??= {}), t, lv);
  }
  return { bonus, tune, ...sum };
}
/** 同じ名前の数値どうしを足す */
export function addTo<T extends Partial<Record<string, number>>>(to: T, from: T | undefined, times = 1): T {
  for (const [k, v] of Object.entries(from ?? {})) (to as Record<string, number>)[k] = ((to as Record<string, number>)[k] ?? 0) + (v as number) * times;
  return to;
}
