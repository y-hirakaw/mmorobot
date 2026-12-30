import cfg from '../data/abilities.json';

/** 乗り手の能力値。レベルが上がるともらえる点を、好きに振る */
export type AbilityId = keyof typeof cfg.list;
export type Abilities = Record<AbilityId, number>;
export const ABILITY_IDS = Object.keys(cfg.list) as AbilityId[];
export const abilityDef = (id: AbilityId) => cfg.list[id];
export const ABILITY_MAX = cfg.max;
export const noAbilities = (): Abilities => ({ magic: 0, handling: 0, sense: 0, tough: 0 });

export const abilityTotal = (level: number) => cfg.start + cfg.perLevel * (level - 1);
export const abilityLeft = (a: Abilities, level: number) => abilityTotal(level) - ABILITY_IDS.reduce((n, k) => n + a[k], 0);
export function raiseAbility(a: Abilities, level: number, id: AbilityId, want = 1): boolean {
  const n = Math.min(want, abilityLeft(a, level), cfg.max - (a[id] ?? cfg.max));
  if (!(n > 0)) return false;
  a[id] += n;
  return true;
}
/** 保存から読んだ値を整える。振りすぎていたら、すべて戻す */
export function fixAbilities(a: Partial<Abilities> | undefined, level: number): Abilities {
  const out = noAbilities();
  for (const k of ABILITY_IDS) out[k] = Math.max(0, Math.min(cfg.max, Math.floor(Number(a?.[k]) || 0)));
  return abilityLeft(out, level) < 0 ? noAbilities() : out;
}
/** 能力値の効き目 */
export function abilityEffects(a: Abilities) {
  const l = cfg.list;
  return {
    magic: a.magic * l.magic.magic,
    damage: 1 + a.handling * l.handling.damage,
    /** 撃つ・振る間隔に掛ける */
    interval: 1 / (1 + a.handling * l.handling.speed),
    crit: a.sense * l.sense.crit,
    critRate: a.sense * l.sense.critRate,
    hp: a.tough * l.tough.hp,
    energy: a.tough * l.tough.energy,
    lift: a.tough * l.tough.lift,
  };
}
export const CRIT_MAX = cfg.critMax;
