import cfg from '../data/guide.json';
import type { ArtId } from './arts';
import { createEnemy, ENEMIES, type Enemy, type EnemyType } from './enemy';
import type { GameEvent } from './events';
import type { Game } from './game';
import { rollPart, type Inventory } from './inventory';

/** 初めての人への案内。1つできたら次へ進む。もいだ腕を自分に付ける所までが先で、スキルの練習はその後（本人、2027-01-02） */
export const STEPS = ['move', 'tear', 'pick', 'home', 'equip', 'drill1', 'drill2'] as const;
export type Step = (typeof STEPS)[number];
/** 終わった、または見ないと決めた */
export const DONE = STEPS.length;
export const stepOf = (inv: Inventory): Step | null => STEPS[inv.guide ?? DONE] ?? null;
/** スキルの練習。タイプごとに2つ続けて使うと効く組を選ぶ */
export const drillOf = (inv: Inventory, step: Step | null) => (step === 'drill1' || step === 'drill2' ? { ...cfg.drill[inv.type][step === 'drill1' ? 0 : 1], at: inv.arts.set.indexOf(cfg.drill[inv.type][step === 'drill1' ? 0 : 1].art as ArtId) } : null);
export const guidePlace = () => structuredClone(cfg.place) as Inventory['place'];
export const guideItem = ENEMIES[cfg.foe.type as EnemyType].drops.parts.armR!;
const have = (inv: Inventory) => [...inv.parts, ...inv.cargo.parts, ...(inv.cargo.hand ? [inv.cargo.hand] : [])].some((p) => p.item === guideItem);

/** 案内の間だけ、出口の近くを練習相手1体にする。ほかの敵は遠ざけておく */
export function guideFoes(inv: Inventory, map: string, list: Enemy[]): Enemy[] {
  const step = stepOf(inv);
  if (map !== cfg.place.map || !step || step === 'home' || step === 'equip') return list;
  const [x, z] = cfg.place.at;
  const far = list.filter((e) => Math.hypot(e.pos.x - x, e.pos.z - z) > cfg.clear);
  const f = cfg.foe;
  const all = [createEnemy(0, f.type as EnemyType, f.x, f.z, -1, { hp: f.hp, damage: f.damage, grade: 0 }), ...far];
  all.forEach((e, i) => (e.id = i));
  return all;
}

/** できたかどうかを見て進める。give は、その場に部品を落とす */
export function stepGuide(g: Game, events: GameEvent[], give: (part: ReturnType<typeof rollPart>, near: Enemy) => void) {
  const { inv } = g;
  const step = stepOf(inv);
  if (!step) return;
  const foe = g.enemies.find((e) => e.group === -1);
  if (foe?.mode === 'dead') foe.respawn = Math.min(foe.respawn, cfg.foe.respawn);
  if (foe && step === 'home') {
    // 帰り道は静かにして、行き先の印を見せる
    if (foe.mode === 'dead') foe.respawn = 999;
    else Object.assign(foe, { mode: 'idle', stun: 1, charge: 0 });
  }
  const next = () => {
    inv.guide = inv.guide! + 1;
    // 持ち込んでいない術の段は飛ばす
    while (drillOf(inv, stepOf(inv))?.at === -1) inv.guide++;
    events.push({ type: 'guide', step: stepOf(inv) });
  };
  if (step === 'move') {
    const [x, z] = cfg.place.at;
    if (g.map !== cfg.place.map || Math.hypot(g.player.pos.x - x, g.player.pos.z - z) > cfg.walk) next();
  } else if (step === 'tear') {
    const torn = events.find((e) => e.type === 'partBreak' && e.part === 'armR' && g.enemies[e.enemy].group === -1);
    if (torn?.type === 'partBreak') {
      // 練習では、もいだ腕が必ず手に入るようにする
      const fell = events.some((e) => e.type === 'loot' && e.loot.kind === 'part' && e.loot.part.item === guideItem);
      if (!fell) give(rollPart(inv, guideItem, g.rng), g.enemies[torn.enemy]);
      next();
    }
  } else if (step === 'pick') {
    if (have(inv)) next();
  } else if (step === 'home') {
    if (g.world.safe) next();
  } else if (step === 'equip') {
    if (inv.parts.some((p) => p.item === guideItem && inv.equip.armL === p.uid)) next();
  } else {
    // 持ち込みから外したら、そこで止まらず次へ進む
    const { art, at } = drillOf(inv, step)!;
    const cast = events.some((e) => e.type === 'cast' && e.art === art);
    const done = at < 0
      || (art === 'lift' ? g.enemies.some((e) => e.mode !== 'dead' && e.air > 0.5)
        : art === 'press' ? events.some((e) => (e.type === 'enemyLand' && e.hard) || e.type === 'burst')
        : art === 'brace' ? g.casting.store > 0
        : cast);
    if (done) next();
  }
}
