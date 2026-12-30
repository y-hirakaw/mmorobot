import { describe, expect, it } from 'vitest';
import { deal, rateOf, statesOf } from '../src/core/damage';
import { artLines, chipLines, weakLines } from '../src/core/describe';
import { createEnemy, ENEMIES } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { createGame, stepGame } from '../src/core/game';
import { emptyInput } from '../src/core/input';
import { createInventory, deriveStats, equipped, giveTrial, insertChip, type ChipId } from '../src/core/inventory';
import { ART_IDS } from '../src/core/arts';
import { vec } from '../src/core/math';
import chips from '../src/data/chips.json';
import drops from '../src/data/drops.json';
import cfg from '../src/data/arts.json';

const up = vec(0, 1, 0);

describe('倍率', () => {
  it('同じ種類は足し、違う種類は掛ける', () => {
    const e = createEnemy(0, 'howitzer', 0, 0);
    expect(rateOf({}, e, 'core', 'bullet').rate).toBe(1);
    expect(rateOf({}, e, 'core', 'gravity')).toEqual({ rate: 1.5, why: ['弱点'] });
    e.air = 5;
    expect(rateOf({ float: 0.6 }, e, 'core', 'bullet').rate).toBeCloseTo(1.95);
    expect(rateOf({ float: 0.6, gravity: 0.4 }, e, 'core', 'gravity').rate).toBeCloseTo(1.95 * 1.4 * 1.5);
    expect(rateOf({ part: 0.4 }, e, 'armR', 'bullet').rate).toBeCloseTo(1.35 * 1.4);
  });
  it('損傷は部位ごとに見て、浮いている間は重圧に数えない', () => {
    const e = createEnemy(0, 'howitzer', 0, 0);
    e.parts.armR *= 0.3;
    e.pin = 1;
    expect(statesOf(e, 'armR')).toEqual(['pinned', 'broken']);
    expect(statesOf(e, 'core')).toEqual(['pinned']);
    e.air = 4;
    expect(statesOf(e, 'core')).toEqual(['float']);
  });
  it('与えたダメージが、倍率と一緒に知らされる', () => {
    const e = createEnemy(0, 'crawler', 0, 0);
    const events: GameEvent[] = [];
    deal({ stats: { bonus: {} } }, e, 'core', 40, 'blast', up, events);
    expect(events[0]).toMatchObject({ type: 'damage', amount: 60, attr: 'blast', rate: 1.5 });
  });
});

it('クリティカルで2倍になり、損傷した部位では出やすい', () => {
  const hit = (roll: number, broken: boolean) => {
    const e = createEnemy(0, 'howitzer', 0, 0);
    if (broken) e.parts.armR *= 0.3;
    const events: GameEvent[] = [];
    deal({ stats: { bonus: {} }, rng: () => roll }, e, 'armR', 10, 'bullet', up, events);
    return events[0];
  };
  expect(hit(0.01, false)).toMatchObject({ amount: 20, crit: true });
  expect(hit(0.1, false)).toMatchObject({ amount: 10, crit: false });
  expect(hit(0.1, true)).toMatchObject({ amount: 20, crit: true });
});

describe('衝天の溜め', () => {
  const run = (shots: number, press: boolean) => {
    const g = createGame(2, createInventory());
    g.world = { radius: 999, blocks: [] };
    g.rng = () => 0.9; // クリティカルを出さない
    g.enemies = [createEnemy(0, 'howitzer', 0, 40), createEnemy(1, 'howitzer', 8, 40)];
    for (const e of g.enemies) e.stun = 99;
    g.player.pos = vec();
    const events: GameEvent[] = [];
    const step = (s: number, art = -1) => {
      for (let i = 0; i < s * 60; i++) events.push(...stepGame(g, { ...emptyInput(), art: i ? -1 : art }, 1 / 60));
    };
    step(0.1);
    const [e, other] = g.enemies;
    other.pos.x = 60;
    step(0.4, 1);
    for (let i = 0; i < shots; i++) deal(g, e, 'core', 60, 'bullet', up, events);
    const { stored } = e;
    if (press) step(0.1, 2);
    other.pos = vec(8, 0, 40);
    step(5);
    const land = events.find((k) => k.type === 'enemyLand');
    return { stored, land, other: createEnemy(1, 'howitzer', 0, 0).parts.core - other.parts.core };
  };
  it('撃ち込んだ分の半分が落下で弾け、周りも巻き込む', () => {
    const r = run(6, false);
    expect(r.stored).toBeCloseTo(60 * 6 * 1.35);
    expect(r.land).toMatchObject({ hard: false, burst: r.stored * cfg.list.lift.burst });
    expect(r.other).toBeGreaterThan(50);
  });
  it('重圧で叩きつけると、溜めた分が残らず入る', () => {
    const r = run(6, true);
    expect(r.land).toMatchObject({ hard: true, burst: r.stored });
  });
  it('浮いたまま倒しても、溜めた分は周りに弾ける', () => {
    const g = createGame(2, createInventory());
    g.world = { radius: 999, blocks: [] };
    g.enemies = [createEnemy(0, 'watcher', 0, 40), createEnemy(1, 'howitzer', 6, 40)];
    for (const e of g.enemies) e.stun = 99;
    g.player.pos = vec();
    stepGame(g, emptyInput(), 1 / 60);
    const [e, other] = g.enemies;
    Object.assign(e, { air: 5, float: 2, burst: 0.5 });
    g.shots.push({ id: 9, kind: 'cannon', arm: 'art', pos: { x: 0, y: e.pos.y + 9, z: 38 }, vel: vec(0, 0, 200), life: 1, damage: 900, homing: 0, blast: 0, size: 3, aim: { enemy: 0, part: 'core' } });
    const events = [0, 1, 2].flatMap(() => stepGame(g, emptyInput(), 1 / 60));
    expect(e.mode).toBe('dead');
    expect(events.filter((k) => k.type === 'burst')).toHaveLength(1);
    expect(other.parts.core).toBeLessThan(1700 - 150);
  });
  it('撃ち込まなければ弾けない', () => {
    expect(run(0, false).land).toMatchObject({ burst: 0 });
  });
});

describe('説明', () => {
  it('すべてのチップと術に、数値つきの説明がある', () => {
    for (const c of Object.keys(chips) as ChipId[]) expect(chipLines(c).length).toBeGreaterThan(0);
    for (const a of ART_IDS) for (const t of artLines(a, 3)) expect(t).not.toMatch(/undefined|NaN/);
    expect(chipLines('airShot')).toEqual(['浮遊中の敵へのダメージ +60%']);
    expect(chipLines('finisher')).toEqual(['損傷した部位へのダメージ +60%']);
    expect(weakLines({ type: 'howitzer' })).toEqual(['弱点 重 +50%']);
  });
  it('どのチップも、どれかの敵が落とす', () => {
    const all = new Set(Object.values(ENEMIES).flatMap((d) => d.drops.chips));
    expect(all).toEqual(new Set(Object.keys(chips)));
  });
});

it('試作用のチップは一度だけ渡り、差すと効く', () => {
  const inv = createInventory();
  giveTrial(inv);
  giveTrial(inv);
  expect(inv.chips).toHaveLength(drops.trialChips.length);
  expect(insertChip(inv, equipped(inv, 'armR')!, 'airShot')).toBe(true);
  expect(deriveStats(inv).bonus).toEqual({ float: 0.6 });
});
