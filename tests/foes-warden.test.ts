import { describe, expect, it } from 'vitest';
import { deal } from '../src/core/damage';
import { createEnemy, damagePart, partMax, stepEnemy, type Enemy, type PartId } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { applyLoadout, createGame, stepGame } from '../src/core/game';
import { emptyInput } from '../src/core/input';
import { createInventory, deriveStats, startBody, startPicks } from '../src/core/inventory';
import { distXZ, makeRng, vec, type Vec3 } from '../src/core/math';
import type { Shot } from '../src/core/shots';

const world = { radius: 400, blocks: [] };
/** at は時刻から相手の位置を決める */
function run(e: Enemy, seconds: number, at: (t: number) => Vec3) {
  const shots: Omit<Shot, 'id'>[] = [];
  const hits: number[] = [];
  const events: GameEvent[] = [];
  const vel = vec();
  const rng = makeRng(5);
  for (let i = 0; i < seconds * 60; i++) stepEnemy(e, { pos: at(i / 60), vel, height: 4.8, active: true }, 1 / 60, world, rng, (s) => shots.push(s), events, { hurt: (n) => hits.push(n) });
  return { shots, hits, events, vel };
}
const g = { stats: { bonus: {} } };
/** 敵は +Z を向く。正面からの弾は -Z へ進む */
const hit = (e: Enemy, part: PartId, dir: Vec3) => {
  e.yaw = 0;
  deal(g, e, part, 100, 'bullet', dir, []);
  return { shield: partMax(e, 'armL') - e.parts.armL, body: partMax(e, part) - e.parts[part] };
};

describe('盾の向き', () => {
  it('正面からの攻撃は盾が受け、後ろと横からは体に入る', () => {
    expect(hit(createEnemy(0, 'warden', 0, 0), 'core', vec(0, 0, -1))).toMatchObject({ shield: 55, body: 0 });
    for (const dir of [vec(0, 0, 1), vec(1, 0, 0), vec(-1, 0, 0)]) expect(hit(createEnemy(0, 'warden', 0, 0), 'core', dir)).toMatchObject({ shield: 0, body: 100 });
  });
  it('止めるか浮かせると、正面からでも体に入る', () => {
    const stunned = createEnemy(0, 'warden', 0, 0);
    stunned.stun = 1;
    expect(hit(stunned, 'core', vec(0, 0, -1)).body).toBe(100);
    const lifted = createEnemy(0, 'warden', 0, 0);
    lifted.air = 5;
    expect(hit(lifted, 'core', vec(0, 0, -1)).body).toBeGreaterThanOrEqual(100);
  });
  it('盾を壊すと、正面からでも体に入る', () => {
    const e = createEnemy(0, 'warden', 0, 0);
    damagePart(e, 'armL', 9999, vec(0, 0, -1), []);
    const was = e.parts.core;
    deal(g, e, 'core', 100, 'bullet', vec(0, 0, -1), []);
    expect(was - e.parts.core).toBe(100);
  });
});

describe('盾の突き飛ばし', () => {
  const near = () => {
    const e = createEnemy(0, 'warden', 0, 9);
    e.mode = 'fight';
    return e;
  };
  it('そばに立ち続けると、溜めのあとに突き飛ばされる', () => {
    const { hits, events, vel } = run(near(), 1.3, () => vec());
    expect(events.some((k) => k.type === 'foe' && k.cue === 'brace')).toBe(true);
    expect(hits).toEqual([95]);
    expect(Math.hypot(vel.x, vel.z)).toBeGreaterThan(40);
  });
  it('溜めを見てから加速して離れれば当たらない', () => {
    const { hits, events } = run(near(), 1.3, (t) => vec(0, 0, -Math.max(0, t - 0.35) * 46));
    expect(events.some((k) => k.type === 'foe' && k.cue === 'rush')).toBe(true);
    expect(hits).toEqual([]);
  });
  it('盾が無ければ使わない', () => {
    const e = near();
    damagePart(e, 'armL', 9999, vec(0, 0, 1), []);
    expect(run(e, 3, () => vec()).events.some((k) => k.type === 'foe' && k.cue === 'brace')).toBe(false);
  });
});

it('散弾は溜めのあとに8発出て、離れるほど当たる数が減る', () => {
  const e = createEnemy(0, 'warden', 0, 17);
  e.mode = 'fight';
  const { shots } = run(e, 2.2, () => vec());
  expect(shots).toHaveLength(8);
  expect(shots.reduce((v, s) => v + s.damage, 0)).toBe(120);
  expect(shots[0].life * 95).toBeLessThan(60);
});
it('盾を失うと、間合いを詰めて速く撃つようになる', () => {
  const fight = (bare: boolean) => {
    const e = createEnemy(0, 'warden', 0, 40);
    e.mode = 'fight';
    if (bare) damagePart(e, 'armL', 9999, vec(0, 0, 1), []);
    const { shots } = run(e, 10, () => vec());
    return { n: shots.length, d: distXZ(e.pos, vec()) };
  };
  const a = fight(false);
  const b = fight(true);
  expect(b.n).toBeGreaterThan(a.n * 1.3);
  expect(b.d).toBeLessThan(a.d - 4);
});

describe('散弾の装備', () => {
  const build = () => {
    const inv = createInventory(startBody(), { ...startPicks(), armR: 'scatterArm' });
    return { inv, g: createGame(1, inv) };
  };
  it('1回で8発出て、火力には全部の弾を数える', () => {
    const { inv, g: game } = build();
    const { armR, fire } = deriveStats(inv);
    expect(fire.any).toBeCloseTo((armR.damage * 8) / armR.interval, 5);
    applyLoadout(game);
    game.world = { radius: 400, blocks: [] };
    game.enemies = [];
    game.wait.armL = 9;
    stepGame(game, { ...emptyInput(), fire: true }, 1 / 60);
    expect(game.shots.filter((s) => s.arm === 'armR')).toHaveLength(8);
  });
});
