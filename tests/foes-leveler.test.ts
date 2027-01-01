import { describe, expect, it } from 'vitest';
import { createEnemy, damagePart, enemyDef, partPos, stepEnemy, type Enemy, type PartId } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { LANDS } from '../src/core/atlas';
import { createGame, stepGame } from '../src/core/game';
import { emptyInput } from '../src/core/input';
import { createInventory } from '../src/core/inventory';
import { makeRng, vec, type Vec3 } from '../src/core/math';
import { mapDef } from '../src/core/world';
import type { Shot } from '../src/core/shots';

const ROWS = (enemyDef({ type: 'leveler' }).special!.arms as string).split(' ') as PartId[];
const world = { radius: 400, blocks: [] };
/** at は時刻から相手の位置を決める */
function run(e: Enemy, seconds: number, at: (t: number) => Vec3, w: Parameters<typeof stepEnemy>[3] = world) {
  const shots: Omit<Shot, 'id'>[] = [];
  const hits: number[] = [];
  const events: GameEvent[] = [];
  const rng = makeRng(5);
  for (let i = 0; i < seconds * 60; i++) stepEnemy(e, { pos: at(i / 60), vel: vec(), height: 4.8, active: true }, 1 / 60, w, rng, (s) => shots.push(s), events, { hurt: (n) => hits.push(n) });
  return { shots, hits, events };
}
const tear = (e: Enemy, part: PartId) => damagePart(e, part, 99999, vec(0, 0, 1), []);
/** 相手の正面 30m に立たせ、向きをそろえる */
const foe = (...torn: PartId[]) => {
  const e = createEnemy(0, 'leveler', 0, 0);
  e.mode = 'fight';
  torn.forEach((p) => tear(e, p));
  return e;
};
/** 最初に流すまでと、熱が届くまで */
const ONCE = 5;
const cues = (ev: GameEvent[], cue: string) => ev.filter((k) => k.type === 'foe' && k.cue === cue).length;

describe('床へ流す熱', () => {
  it('立ち止まっていると当たり、1回に1度だけ', () => {
    const { hits, events } = run(foe(), ONCE, () => vec(2, 0, 30));
    expect(cues(events, 'run')).toBe(1);
    expect(hits).toEqual([enemyDef({ type: 'leveler' }).special!.damage]);
  });
  it('前後の区別が無く、後ろに立っても振り向かずに当たる', () => {
    const e = foe();
    expect(run(e, ONCE, () => vec(2, 0, -30)).hits).toHaveLength(1);
    expect(Math.abs(e.yaw)).toBeLessThan(0.3);
  });
  it('もいだ列の前に立てば当たらない', () => {
    for (const row of ROWS) {
      const at = partPos(createEnemy(0, 'leveler', 0, 0), row).x;
      const stand = () => vec(at, 0, 30);
      // 向きを固定して、筋と立つ所の関係だけを見る
      const fixed = (...torn: PartId[]) => {
        const e = foe(...torn);
        Object.assign(e.mem, { phase: 1, left: 0.5, yaw: 0, row0: 1, row1: 1, row2: 1, row3: 1 });
        return run(e, 1.6, stand).hits.length;
      };
      expect(fixed(), row).toBe(1);
      expect(fixed(row), row).toBe(0);
    }
  });
  it('走っている途中でもいでも、その列の熱は届かない', () => {
    for (const late of [false, true]) {
      const e = foe();
      const at = partPos(e, 'armL').x;
      // 流れ始めた直後で、まだ 30m 先には届いていない
      Object.assign(e.mem, { phase: 2, left: 1.5, far: 4, hit: 0, yaw: 0, row0: 1, row1: 1, row2: 1, row3: 1 });
      if (late) tear(e, 'armL');
      expect(run(e, 1.2, () => vec(at, 0, 30)).hits).toHaveLength(late ? 0 : 1);
    }
  });
  it('跳べば避けられる', () => {
    expect(run(foe(), ONCE, () => vec(2, 4, 30)).hits).toEqual([]);
  });
  it('板の陰にいても届く', () => {
    const wall = { radius: 400, blocks: [{ x: 0, z: 15, hx: 30, hz: 1, h: 90 }] };
    // 回り込む動きは除き、流した熱が板を抜けるかだけを見る
    const e = foe();
    Object.assign(e.mem, { phase: 1, left: 0.1, yaw: 0, row0: 1, row1: 1, row2: 1, row3: 1 });
    expect(run(e, 1.5, () => vec(2, 0, 30), wall).hits).toHaveLength(1);
  });
  it('止めると、流しかけの熱は消える', () => {
    const e = foe();
    const all = run(e, 2.6, () => vec(2, 0, 30));
    expect(cues(all.events, 'warn')).toBe(1);
    e.stun = 0.5;
    const after = run(e, 2, () => vec(2, 0, 30));
    expect(after.hits).toEqual([]);
    expect(cues(after.events, 'ease')).toBe(1);
  });
});

it('浮いたままの相手には、残っている列の数だけ撃つ', () => {
  expect(run(foe(), 6, () => vec(0, 20, 30)).shots).toHaveLength(4);
  expect(run(foe('head', 'legs'), 6, () => vec(0, 20, 30)).shots).toHaveLength(2);
});
it('列をすべて失うと、梁ごと寄ってきてぶつかる', () => {
  const e = foe(...ROWS);
  const { events } = run(e, 8, () => vec(0, 0, 30));
  expect(e.mode).toBe('fight');
  expect(events.some((k) => k.type === 'enemyRam')).toBe(true);
});
it('持ち場を離れると、どちら向きでも帰り着く', () => {
  for (const z of [60, -60]) {
    const e = createEnemy(0, 'leveler', 0, 0);
    Object.assign(e, { mode: 'return', pos: vec(20, 0, z) });
    run(e, 25, () => vec(0, 0, 900));
    expect(e.mode).toBe('idle');
    expect(Math.hypot(e.pos.x, e.pos.z)).toBeLessThan(7);
  }
});
it('街の西の門から行け、入る前に確かめる。倒すと手帳に載る', () => {
  expect(LANDS).toContain('still');
  const gate = mapDef('town').portals.find((p) => p.to === 'still')!;
  const t = createGame(1, { ...createInventory(), created: true, story: 9, place: { map: 'town', at: [gate.x - 14, gate.z, Math.PI / 2] } });
  const events: GameEvent[] = [];
  for (let i = 0; i < 180; i++) events.push(...stepGame(t, { ...emptyInput(), moveY: 1 }, 1 / 60));
  expect(events.filter((e) => e.type === 'gateAsk')).toEqual([{ type: 'gateAsk', to: { map: 'still', at: gate.at }, deadly: true }]);
  expect(t.map).toBe('town');
  const g = createGame(1, { ...createInventory(), place: { map: 'still', at: [0, -150, 0] } });
  const e = g.enemies.find((k) => k.mode !== 'dead')!;
  e.parts.core = 1;
  e.mode = 'fight';
  g.shots.push({ id: 999, kind: 'rifle', arm: 'armR', blast: 0, pos: { ...partPos(e, 'core') }, vel: vec(0, 0, 1), life: 1, damage: 50, homing: 0, size: 1, aim: { enemy: e.id, part: 'core' } });
  expect(stepGame(g, emptyInput(), 1 / 60).map((e) => e.type)).toEqual(expect.arrayContaining(['enemyDown', 'foeKnown']));
});
