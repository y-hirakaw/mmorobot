import { ABILITY_MAX, abilityTotal, noAbilities, raiseAbility, type AbilityId } from '../../src/core/abilities';
import { baseOf, learn, pilotType, upperDef, UPPER_IDS, type ArtId, type Kind, type PilotType, type UpperId } from '../../src/core/arts';
import { createInventory, dressUp, equipped, itemDef, SLOTS, startBody, startPicks, type ChipId, type Inventory, type ItemId, type Picks } from '../../src/core/inventory';
import type { MapId } from '../../src/core/world';
import type { EnemyType } from '../../src/core/enemy';

/**
 * 装備を整えていった乗り手。タイプ7つ × 装備の段。毎秒のダメージの表（rates.ts）と、数値を変えた時の試算に使う。
 * 装備は、その段までに行ける土地で手に入る物だけ。点の振り方は、そのタイプが自然に伸ばす順
 */
export interface Stage {
  id: string;
  name: string;
  level: number;
  forged: number;
  roll: number;
  chips: number;
  kit: 'first' | 'mid' | 'late' | 'full' | 'peak';
  /** 測る相手の攻撃の重さ。コダマは、受けた分が力になる */
  hurt: number;
  /** その段で行く土地の多数派、中くらいの敵、ボス */
  foes: [EnemyType, MapId, 'most' | 'mid' | 'boss'][];
}
const YARD: Stage['foes'] = [['halfling', 'yard', 'most'], ['graft', 'yard', 'mid'], ['gauger', 'proof', 'boss']];
const STILL: Stage['foes'] = [['cutter', 'still', 'mid'], ['leveler', 'still', 'most'], ['gauger', 'proof', 'boss']];
export const STAGES: Stage[] = [
  { id: 'a', name: 'Lv1 始めたて', level: 1, forged: 0, roll: 0, chips: 0, kit: 'first', hurt: 1, foes: [['watcher', 'waste', 'most'], ['howitzer', 'waste', 'mid'], ['kiln', 'foundry', 'boss']] },
  { id: 'b', name: 'Lv15 +5', level: 15, forged: 5, roll: 0.1, chips: 2, kit: 'mid', hurt: 1.4, foes: [['hound', 'valley', 'most'], ['howitzer', 'valley', 'mid'], ['kiln', 'foundry', 'boss']] },
  { id: 'c', name: 'Lv35 +10 15%', level: 35, forged: 10, roll: 0.15, chips: 2, kit: 'late', hurt: 2.4, foes: YARD },
  { id: 'd', name: 'Lv35 そろえた', level: 35, forged: 10, roll: 0.6, chips: 11, kit: 'full', hurt: 2.4, foes: YARD },
  { id: 'e', name: 'Lv50 そろえた', level: 50, forged: 10, roll: 0.6, chips: 11, kit: 'full', hurt: 2.4, foes: YARD },
  { id: 'f', name: 'Lv70 そろえた', level: 70, forged: 10, roll: 0.6, chips: 11, kit: 'peak', hurt: 10, foes: STILL },
];
export const WHO: Kind[] = ['gravity', 'thunder', 'thermal', 'bulwark', 'tuner', 'mikaboshi', 'kanade'];
export const nameOf = (k: Kind) => (UPPER_IDS.includes(k as UpperId) ? upperDef(k as UpperId) : pilotType(k as PilotType)).name;
export const isUpper = (k: Kind): k is UpperId => UPPER_IDS.includes(k as UpperId);
/** 元のタイプは35まで。上位タイプは、なったばかりの36から */
export const stagesOf = (k: Kind): Stage[] => (isUpper(k) ? STAGES.filter((s) => s.level >= 35).map((s) => (s.level === 35 ? { ...s, level: 36, name: s.name.replace('35', '36') } : s)) : STAGES.filter((s) => s.level <= 35));

type Arms = [ItemId, ItemId];
const staff: Record<Stage['kit'], Arms> = { first: ['wand', 'conduit'], mid: ['wand', 'conduit'], late: ['jamWand', 'conduit'], full: ['jamWand', 'greatConduit'], peak: ['jamWand', 'greatConduit'] };
interface Plan { arms: Record<Stage['kit'], Arms>; focus: ItemId; main: AbilityId; set: ArtId[]; learn: [ArtId, number][]; chips: ChipId[] }
const blade: ChipId[] = ['edge', 'keen', 'edge', 'keen', 'edge', 'keen', 'colossus', 'colossus', 'watcher', 'watcher', 'finisher'];
const PLANS: Record<Kind, Plan> = {
  gravity: {
    arms: staff, focus: 'ringHeavy', main: 'magic', set: ['lift', 'press', 'shards', 'drop'],
    learn: [['lift', 1], ['press', 1], ['pull', 2], ['shards', 1], ['press', 2], ['drop', 1], ['lift', 4], ['press', 5], ['crushing', 2], ['starcore', 5], ['drop', 5], ['starcore', 10], ['lift', 6], ['shards', 5], ['press', 10], ['drop', 10], ['lift', 10]],
    chips: ['gravity', 'pinShot', 'gravity', 'keen', 'gravity', 'keen', 'gravity', 'keen', 'pinShot', 'airShot', 'finisher'],
  },
  thunder: {
    arms: staff, focus: 'hornStore', main: 'magic', set: ['bolt', 'bind', 'surge', 'chain'],
    learn: [['bolt', 2], ['bind', 2], ['surge', 1], ['chain', 1], ['bolt', 5], ['surge', 5], ['charge', 5], ['chain', 3], ['surge', 10], ['overload', 5], ['pinpoint', 4], ['bolt', 10], ['chain', 10]],
    chips: ['keen', 'finisher', 'keen', 'colossus', 'keen', 'colossus', 'keen', 'colossus', 'finisher', 'finisher', 'watcher'],
  },
  thermal: {
    arms: staff, focus: 'ventHeat', main: 'magic', set: ['flare', 'freeze', 'pillar', 'fireEnchant'],
    learn: [['flare', 2], ['freeze', 1], ['pillar', 1], ['fireEnchant', 1], ['flare', 5], ['pillar', 4], ['shatter', 5], ['freeze', 3], ['flare', 10], ['pillar', 10], ['fireEnchant', 5], ['freeze', 5]],
    chips: ['keen', 'finisher', 'strider', 'keen', 'strider', 'keen', 'strider', 'kiln', 'strider', 'kiln', 'colossus'],
  },
  bulwark: {
    arms: { first: ['sword', 'towerShield'], mid: ['sword', 'towerShield'], late: ['graftBlade', 'towerShield'], full: ['greatGraft', 'towerShield'], peak: ['greatGraft', 'towerShield'] },
    focus: 'slabHeavy', main: 'handling', set: ['brace', 'release', 'onrush', 'fissure'],
    learn: [['brace', 2], ['release', 1], ['onrush', 2], ['fissure', 1], ['release', 5], ['onrush', 5], ['fissure', 3], ['hoard', 5], ['release', 10], ['onrush', 10], ['brace', 5], ['fissure', 10]],
    chips: ['edge', 'keen', 'edge', 'keen', 'edge', 'keen', 'powder', 'powder', 'watcher', 'watcher', 'finisher'],
  },
  tuner: {
    arms: { first: ['sword', 'cannon'], mid: ['sword', 'cannon'], late: ['graftBlade', 'kickCannon'], full: ['greatGraft', 'kickCannon'], peak: ['shearBlade', 'kickCannon'] },
    focus: 'bitTwin', main: 'handling', set: ['rush', 'volley', 'scan', 'strip'],
    learn: [['rush', 1], ['volley', 2], ['scan', 1], ['strip', 1], ['rush', 4], ['feather', 2], ['reachOut', 5], ['volley', 5], ['rush', 6], ['reachOut', 10], ['scan', 3], ['strip', 3], ['aimed', 5], ['rush', 10], ['aimed', 10]],
    chips: blade,
  },
  mikaboshi: {
    arms: staff, focus: 'ringWide', main: 'magic', set: ['compress', 'starShot', 'starFall', 'starRing'],
    learn: [['compress', 5], ['starShot', 5], ['press', 2], ['drop', 2], ['crushing', 2], ['starcore', 10], ['starFall', 3], ['starRing', 3], ['compress', 10], ['starShot', 10], ['starFall', 10], ['starRing', 10]],
    chips: ['gravity', 'keen', 'gravity', 'keen', 'gravity', 'keen', 'gravity', 'colossus', 'colossus', 'finisher', 'finisher'],
  },
  kanade: {
    arms: { first: ['sword', 'cannon'], mid: ['sword', 'cannon'], late: ['graftBlade', 'kickCannon'], full: ['greatGraft', 'kickCannon'], peak: ['shearBlade', 'kickCannon'] },
    focus: 'bitTwin', main: 'handling', set: ['chainRush', 'rondo', 'salvo', 'finale'],
    learn: [['chainRush', 5], ['rush', 2], ['feather', 2], ['reachOut', 8], ['rondo', 3], ['salvo', 3], ['finale', 5], ['chainRush', 7], ['reachOut', 10], ['volley', 2], ['scan', 2], ['aimed', 5], ['chainRush', 10], ['finale', 10], ['rondo', 10], ['salvo', 10], ['aimed', 10]],
    chips: blade,
  },
};
const WEAR: Record<Stage['kit'], Partial<Picks>> = {
  first: {},
  mid: { head: 'helm', shoulder: 'wings', chest: 'prow', waist: 'skirt', back: 'cooler', legs: 'heavyLegs' },
  late: { head: 'helm', shoulder: 'beamShoulder', chest: 'prow', waist: 'loadSkirt', back: 'cooler', legs: 'warGreave' },
  full: { head: 'helm', shoulder: 'beamShoulder', chest: 'prow', waist: 'loadSkirt', back: 'twinCooler', legs: 'warGreave' },
  peak: { head: 'helm', shoulder: 'beamShoulder', chest: 'prow', waist: 'loadSkirt', back: 'twinCooler', legs: 'warGreave' },
};
/** 杖の人だけが着る、交易所の導具 */
const LOOM: Partial<Picks> = { shoulder: 'loomVeil', chest: 'loomRobe', back: 'loomCore' };

/** 数値を変えた時の試算。本編の数値には触らない */
export interface Change { forged?: number; roll?: number; /** 装備の組とチップの枚数を、別の段の物にする */ kit?: Stage['kit']; chips?: number; /** チップをすべてこの1種類にする */ chip?: ChipId; /** 両腕の武器の威力と、杖の魔導力に掛ける。1つ上の段の武器が出た時 */ arm?: number; /** 同じチップの2枚めからの効き目 */ again?: number; /** 持ち込むスキル */ set?: ArtId[] }

export function picksOf(k: Kind, s: Pick<Stage, 'kit'>): Picks {
  const plan = PLANS[k];
  const [armR, armL] = plan.arms[s.kit];
  return { ...startPicks(), ...WEAR[s.kit], ...(isCaster(k) && (s.kit === 'full' || s.kit === 'peak') ? LOOM : {}), armR, armL, focus: s.kit === 'first' ? null : plan.focus } as Picks;
}
export const isCaster = (k: Kind) => PLANS[k].main === 'magic';
/** その段で差しているチップ。種類ごとの枚数 */
export const chipsOf = (k: Kind, s: Stage) => PLANS[k].chips.slice(0, s.chips).reduce((m, c) => m.set(c, (m.get(c) ?? 0) + 1), new Map<ChipId, number>());

/** その段まで育った持ち物 */
export function grownUp(k: Kind, stage: Stage, change: Change = {}): Inventory {
  const plan = PLANS[k];
  const s: Stage = { ...stage, kit: change.kit ?? stage.kit, chips: change.chips ?? stage.chips };
  const picks = picksOf(k, s);
  const inv = createInventory(startBody(), picks, baseOf(k));
  dressUp(inv, inv.body, picks);
  inv.created = true;
  const list = change.chip ? plan.chips.map(() => change.chip!) : plan.chips;
  let n = 0;
  const arms = s.chips > 2 ? 2 : 1;
  for (const slot of SLOTS) {
    const p = equipped(inv, slot);
    if (!p) continue;
    // 店の物には当たり値が無い
    Object.assign(p, { level: change.forged ?? s.forged, roll: itemDef(p.item).price ? 0 : (change.roll ?? s.roll), chips: [] });
    const room = slot === 'armR' || slot === 'armL' ? arms : 1;
    while (p.chips.length < room && n < s.chips) p.chips.push(list[n++]);
    p.sockets = Math.max(p.sockets, p.chips.length);
  }
  const { arts } = inv;
  Object.assign(arts, { level: s.level, learned: {}, set: [null, null, null, null], abilities: noAbilities(), ...(isUpper(k) ? { upper: k } : {}) });
  for (const [id, want] of plan.learn) while ((arts.learned[id] ?? 0) < want && learn(arts, id));
  for (const id of change.set ?? []) while ((arts.learned[id] ?? 0) < 3 && learn(arts, id));
  arts.set = (change.set ?? plan.set).map((id) => (arts.learned[id] ? id : null));
  const share: [AbilityId, number][] = [[plan.main, 46 / 108], ['sense', 30 / 108], ['tough', 32 / 108]];
  const total = abilityTotal(s.level);
  for (const [id, of] of share) raiseAbility(arts.abilities, s.level, id, Math.min(ABILITY_MAX, Math.round(total * of)));
  for (const [id] of share) raiseAbility(arts.abilities, s.level, id, ABILITY_MAX);
  raiseAbility(arts.abilities, s.level, plan.main === 'magic' ? 'handling' : 'magic', ABILITY_MAX);
  return inv;
}
