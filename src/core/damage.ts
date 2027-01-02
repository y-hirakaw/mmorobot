import arts from '../data/arts.json';
import cfg from '../data/damage.json';
import { alive, damagePart, enemyDef, partPos, partRatio, type Enemy, type PartId } from './enemy';
import { CRIT_MAX } from './abilities';
import type { GameEvent, ShotKind } from './events';
import type { Vec3 } from './math';

/** ダメージの種類。wreck は、もげた部位が胴体に響く分で、倍率は乗らない */
export type Attr = keyof typeof cfg.attrs;
export type State = keyof typeof cfg.states;
/** 効果が増える条件。part は胴体以外の部位 */
export type BonusKey = Exclude<Attr, 'wreck'> | State | 'part' | 'crit';
/** 効果の増え方。crit だけは確率に足す */
export type Bonus = Partial<Record<BonusKey, number>>;
export const ATTRS = ['bullet', 'blast', 'gravity', 'slash', 'thunder', 'fire', 'ice'] as const;
export const STATES = Object.keys(cfg.states) as State[];
export const attrName = (a: Attr) => cfg.attrs[a];
export const stateDef = (s: State) => cfg.states[s];

/** 弾の属性。爆発する弾は、直撃も爆として数える */
export const shotAttr = (s: { kind: ShotKind; blast: number; attr?: Attr }): Attr => s.attr ?? (s.kind === 'blade' ? 'slash' : s.blast > 0 || s.kind === 'missile' ? 'blast' : 'bullet');

/** いまの敵の状態。glitch と broken は部位ごとに見る */
export function statesOf(e: Enemy, part: PartId): State[] {
  const out: State[] = [];
  if (e.air > 0.5) out.push('float');
  else if (e.pin > 0) out.push('pinned');
  if (e.glitch[part] > 0) out.push('glitch');
  if (e.heat[part] > 0) out.push('hot');
  else if (e.chill[part] > 0) out.push('cold');
  if (e.mark > 0) out.push('marked');
  if (e.bare > 0) out.push('bare');
  if (e.dull > 0) out.push('dull');
  if (alive(e, part) && partRatio(e, part) <= cfg.brokenAt) out.push('broken');
  return out;
}

export interface Rate {
  rate: number;
  /** 倍率に効いた状態と弱点。画面に出す */
  why: string[];
}

/**
 * 倍率。同じ種類の中では足し、種類をまたぐと掛ける。
 * 状態 × 属性 × 弱点 × 部位。違う種類をそろえるほど跳ね上がる
 */
export function rateOf(bonus: Bonus, e: Enemy, part: PartId, attr: Attr): Rate {
  if (attr === 'wreck') return { rate: 1, why: [] };
  const why: string[] = [];
  let state = 1;
  for (const s of statesOf(e, part)) {
    const add = (s === 'marked' ? e.markBy : s === 'bare' ? e.bareBy : cfg.states[s].base) + (bonus[s] ?? 0);
    if (add > 0) why.push(cfg.states[s].name);
    state += add;
  }
  const weak = enemyDef(e).weak?.[attr] ?? 0;
  if (weak > 0) why.push('弱点');
  return { rate: state * (1 + (bonus[attr] ?? 0)) * (1 + weak) * (part === 'core' ? 1 : 1 + (bonus.part ?? 0)), why };
}

/** 倍率を掛けて敵を傷つける。浮いている間に与えた分は溜まる。与えた量を返す。echo は、カナデの残像がなぞった分。元の攻撃に掛かった倍率がもう入っているので、ここでは何も掛けず、浮遊の溜めにも数えない */
export function deal(g: { stats: { bonus: Bonus; critRate?: number }; rng?: () => number }, e: Enemy, part: PartId, base: number, attr: Attr, dir: Vec3, events: GameEvent[], pos?: Vec3, echo = false): number {
  if (e.mode === 'dead' || !alive(e, part)) return 0;
  // 盾を構えた敵は、正面からの攻撃を盾で受ける。止められるか浮かされると、構えが崩れる
  const { shield } = enemyDef(e);
  const flat = Math.hypot(dir.x, dir.z);
  if (shield && !echo && part !== shield.part && attr !== 'wreck' && alive(e, shield.part) && flat > 0.3 && e.stun <= 0 && e.air <= 0.5) {
    const front = -(dir.x * Math.sin(e.yaw) + dir.z * Math.cos(e.yaw)) / flat;
    if (front > Math.cos((shield.arc * Math.PI) / 360)) {
      events.push({ type: 'foe', enemy: e.id, cue: 'block', pos: pos ?? partPos(e, shield.part) });
      return deal(g, e, shield.part, base * shield.rate, attr, dir, events, pos);
    }
  }
  const { rate, why } = echo ? { rate: 1, why: [] } : rateOf(g.stats.bonus, e, part, attr);
  const { crit } = cfg;
  const chance = attr === 'wreck' || echo ? 0 : Math.min(CRIT_MAX, crit.chance + (e.mark > 0 ? arts.list.scan.crit : 0) + (g.stats.bonus.crit ?? 0) + (partRatio(e, part) <= cfg.brokenAt ? crit.broken : 0));
  const times = crit.rate + (g.stats.critRate ?? 0);
  const lucky = !!g.rng && g.rng() < chance;
  const amount = base * rate * (lucky ? times : 1);
  if (e.air > 0.5 && !echo) {
    e.stored += amount;
    // 撃ち込むほど長く、高く浮く
    const more = Math.min(e.extend, amount / 900);
    e.extend -= more;
    if (e.float > 0) e.float += more;
  }
  damagePart(e, part, amount, dir, events, { attr, rate: rate * (lucky ? times : 1), why, pos, crit: lucky, ...(echo ? { echo } : {}) });
  return amount;
}
