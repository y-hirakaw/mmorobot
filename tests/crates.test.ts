import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import maps from '../src/data/maps';
import { crateAhead, cratesOf, crateLoot } from '../src/core/crates';
import type { GameEvent } from '../src/core/events';
import { createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory, deserialize, serialize } from '../src/core/inventory';
import { makeRng } from '../src/core/math';
import { mapDef } from '../src/core/world';

/** 無人工廠に、試しに箱を2つ置く。1つは入口の前、もう1つは奥 */
const works = maps.works as unknown as { buildings: unknown[] };
const was = works.buildings;
beforeAll(() => void (works.buildings = [...was, { kind: 'crate', x: 0, z: -30, hx: 1.8, hz: 1.8, h: 3.2 }, { kind: 'crate', x: 30, z: 40, hx: 1.8, hz: 1.8, h: 3.2 }]));
afterAll(() => void (works.buildings = was));

function start(equip: Record<string, string> = {}): Game {
  const inv = { ...createInventory(), place: { map: 'works' as const, at: [0, -42, 0] } };
  for (const [slot, item] of Object.entries(equip)) {
    inv.parts.push({ uid: inv.nextUid, item, roll: 0, level: 0, sockets: 0, chips: [] } as never);
    (inv.equip as Record<string, number>)[slot] = inv.nextUid++;
  }
  const g = createGame(5, inv);
  g.enemies = [];
  return g;
}
function run(g: Game, seconds: number, input: Partial<Input> = {}) {
  const events: GameEvent[] = [];
  for (let i = 0; i < seconds * 60; i++) events.push(...stepGame(g, { ...emptyInput(), ...input }, 1 / 60));
  return events;
}
const loot = (ev: GameEvent[]) => ev.filter((e) => e.type === 'loot').length;

describe('部品の箱', () => {
  it('狙わなくても、撃つと前の箱へ当たり、2秒ほどで壊れて中身が出る', () => {
    const g = start();
    expect(cratesOf(g)).toHaveLength(2);
    const ev = run(g, 2, { fire: true });
    expect(cratesOf(g)).toHaveLength(1);
    expect(loot(ev)).toBeGreaterThanOrEqual(1);
    expect(g.inv.place.opened).toHaveLength(1);
  });
  it('剣でも壊せる', () => {
    const g = start({ armR: 'sword' });
    Object.assign(g.player.pos, { z: -36 });
    run(g, 2.5, { fire: true });
    expect(cratesOf(g)).toHaveLength(1);
  });
  it('壁の向こうの箱は狙わない', () => {
    const g = start();
    const [box] = cratesOf(g);
    g.world.blocks.push({ x: 0, z: -36, hx: 6, hz: 1, h: 20 });
    expect(crateAhead(g)).not.toBe(box);
  });
  it('狙える敵が見えている間は、箱より敵を撃つ', () => {
    const g = createGame(5, { ...createInventory(), place: { map: 'works', at: [0, -42, 0] } });
    const e = g.enemies.find((k) => k.type === 'watcher')!;
    g.enemies = [Object.assign(e, { id: 0 })];
    Object.assign(e.pos, { x: 12, z: -28 });
    g.world.blocks = g.world.blocks.filter((b) => b.kind === 'crate');
    Object.assign(g.lock, { enemy: 0 });
    const aims = new Set<number | undefined>();
    for (let i = 0; i < 40; i++) {
      run(g, 1 / 60, { fire: true });
      for (const s of g.shots) if (s.arm) aims.add(s.aim?.enemy);
    }
    expect([...aims]).toEqual([0]);
  });
  it('壊した箱は、中を移っても開き直しても戻らず、外へ出て入り直すと戻る', () => {
    const g = start();
    run(g, 2, { fire: true });
    const go = (map: 'foundry' | 'works' | 'waste', at: number[]) => { g.leaving = { map, at }; run(g, 0.1); };
    go('foundry', [0, -34, 0]);
    go('works', [0, 43, 3.14]);
    expect(cratesOf(g)).toHaveLength(1);
    const again = createGame(9, deserialize(serialize(g.inv))!);
    expect(cratesOf(again)).toHaveLength(1);
    go('waste', [224, -10, -1.57]);
    expect(g.inv.place.opened).toBeUndefined();
    go('works', [0, -42, 0]);
    expect(cratesOf(g)).toHaveLength(2);
  });
  it('中身は素材が必ず、装備はときどき。めったに落ちない物は入らない', () => {
    const rng = makeRng(3);
    const inv = createInventory();
    const rolls = Array.from({ length: 2000 }, () => crateLoot(mapDef('yard'), inv, rng));
    expect(rolls.every((l) => l.some((c) => c.kind === 'mat'))).toBe(true);
    const parts = rolls.flatMap((l) => l.flatMap((c) => (c.kind === 'part' ? [c.part.item] : [])));
    expect(parts.length / rolls.length).toBeGreaterThan(0.3);
    expect(parts.length / rolls.length).toBeLessThan(0.45);
    expect(parts).toContain('pressMaul');
    expect(parts).not.toContain('saltShoulder');
  });
});
