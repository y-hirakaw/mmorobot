import { allParts, wear } from '../src/core/storage';
import { expect, it } from 'vitest';
import type { GameEvent } from '../src/core/events';
import { createGame, stepGame, type Game } from '../src/core/game';
import { PILOT_TYPES } from '../src/core/arts';
import { DONE, drillOf, guideItem, guidePlace, stepOf, STEPS } from '../src/core/guide';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory, deserialize, serialize } from '../src/core/inventory';

const run = (g: Game, s: number, input: Partial<Input> = {}) => {
  const out: GameEvent[] = [];
  for (let i = 0; i < s * 60; i++) out.push(...stepGame(g, { ...emptyInput(), ...input }, 1 / 60));
  return out;
};
const until = (g: Game, step: ReturnType<typeof stepOf>, input: () => Partial<Input>, max = 30) => {
  for (let t = 0; t < max && stepOf(g.inv) !== step; t += 0.1) run(g, 0.1, input());
  expect(stepOf(g.inv)).toBe(step);
};

it('案内どおりに操作すると、腕をもいで持ち帰り、自分に付けて終わる', () => {
  for (const seed of [1, 2, 3, 4]) {
    const g = createGame(seed, { ...createInventory(), guide: 0, place: guidePlace() });
    expect(stepOf(g.inv)).toBe('move');
    until(g, 'tear', () => ({ moveY: 1 }));
    until(g, 'pick', () => ({ fire: true }));
    const l = g.loot.find((k) => k.kind === 'part' && k.part.item === guideItem)!;
    expect(l).toBeDefined();
    Object.assign(g.player.pos, l.pos);
    until(g, 'home', () => ({}));
    expect(g.player.down).toBe(0);
    g.player.pos = { x: 0, y: 0, z: -20 };
    until(g, 'equip', () => ({}));
    expect(wear(g.inv, allParts(g.inv).find((k) => k.part.item === guideItem)!.part, g.stats.capacity)).toBe(true);
    until(g, 'drill1', () => ({}));
    // 付けた腕で、外へ出てすぐの練習相手に使う
    const out = createGame(seed, { ...g.inv, place: guidePlace() });
    const tap = (art: number) => {
      // 術は押したコマだけ渡す
      stepGame(out, { ...emptyInput(), art }, 1 / 60);
      return { fire: true };
    };
    const foe = out.enemies.find((e) => e.group === -1)!;
    expect(foe).toBeDefined();
    until(out, 'drill2', () => (foe.mode !== 'dead' && out.lock.enemy !== null ? tap(1) : {}));
    until(out, null, () => (foe.air > 3 ? tap(2) : out.lock.enemy !== null ? tap(1) : {}), 60);
    expect(out.inv.guide).toBe(DONE);
  }
});
it('前からある保存では案内が出ない。途中の段は保存される', () => {
  expect(stepOf(deserialize(serialize(createInventory()))!)).toBeNull();
  expect(stepOf(deserialize(serialize({ ...createInventory(), guide: 3 }))!)).toBe('home');
});
it('案内の間は、近くに練習相手しかいない', () => {
  const g = createGame(1, { ...createInventory(), guide: 0, place: guidePlace() });
  expect(g.enemies.filter((e) => Math.hypot(e.pos.x, e.pos.z) < 100)).toHaveLength(1);
  g.enemies.forEach((e, i) => expect(e.id).toBe(i));
});
it('どのタイプでも、スキルの練習が2つある。使うと次へ進み、終わる', () => {
  for (const type of PILOT_TYPES) {
    const inv = createInventory(undefined, undefined, type);
    const g = createGame(1, { ...inv, guide: STEPS.indexOf('drill1'), place: guidePlace() });
    const foe = g.enemies.find((e) => e.group === -1)!;
    expect(foe, type).toBeDefined();
    Object.assign(g.player.pos, { x: foe.pos.x, z: foe.pos.z - 14 });
    for (const next of ['drill2', null] as const) until(g, next, () => {
      const { at } = drillOf(g.inv, stepOf(g.inv))!;
      expect(at, type).toBeGreaterThanOrEqual(0);
      if (g.lock.enemy !== null && !(type === 'gravity' && next === null && foe.air < 3)) stepGame(g, { ...emptyInput(), art: at }, 1 / 60);
      else if (type === 'gravity' && g.lock.enemy !== null) stepGame(g, { ...emptyInput(), art: 1 }, 1 / 60);
      return { fire: type === 'gravity' || type === 'tuner' };
    }, 60);
  }
});
