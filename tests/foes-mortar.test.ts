import { expect, it } from 'vitest';
import { createEnemy, damagePart, stepEnemy, type Enemy } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { distXZ, makeRng, vec, type Vec3 } from '../src/core/math';

interface Drop { pos: Vec3; radius: number; time: number }
function run(e: Enemy, seconds: number, at = vec(), blocks: { x: number; z: number; hx: number; hz: number; h: number }[] = []) {
  const zones: Drop[] = [];
  const events: GameEvent[] = [];
  const rng = makeRng(3);
  const world = { radius: 400, blocks };
  for (let i = 0; i < seconds * 60; i++) stepEnemy(e, { pos: at, vel: vec(), height: 4.8, active: true }, 1 / 60, world, rng, () => {}, events, { zone: (pos, radius, time) => zones.push({ pos: { ...pos }, radius, time }) });
  return { zones, events };
}

it('遠くから2、3発ずつ放り込み、輪が出てから歩いて抜けられる', () => {
  const e = createEnemy(0, 'mortar', 0, 74);
  const { zones, events } = run(e, 12);
  const ups = events.filter((k) => k.type === 'foe' && k.cue === 'lay').length;
  expect(ups).toBeGreaterThanOrEqual(2);
  expect(zones.length).toBeGreaterThanOrEqual(4);
  expect(zones.length).toBeLessThanOrEqual(ups * 3);
  // 歩きは毎秒16m。真ん中にいても、輪の外まで出られる
  for (const z of zones) {
    expect(z.time * 16).toBeGreaterThan(z.radius * 1.8);
    expect(distXZ(z.pos, vec())).toBeLessThan(z.radius);
  }
});
it('近づかれると後ずさりする', () => {
  const e = createEnemy(0, 'mortar', 0, 30);
  run(e, 4);
  expect(distXZ(e.pos, vec())).toBeGreaterThan(48);
});
it('建物の陰にいても砲撃が届く', () => {
  const e = createEnemy(0, 'mortar', 0, 60);
  e.mode = 'fight';
  expect(run(e, 5, vec(), [{ x: 0, z: 15, hx: 12, hz: 4, h: 20 }]).zones.length).toBeGreaterThan(0);
});
it('砲塔を壊すと撃てなくなり、測距儀を壊すと散らばる', () => {
  const spread = (head: boolean) => {
    const e = createEnemy(0, 'mortar', 0, 74);
    if (head) damagePart(e, 'head', 9999, vec(0, 0, 1), []);
    const { zones } = run(e, 40);
    return zones.reduce((v, z) => v + distXZ(z.pos, vec()), 0) / zones.length;
  };
  expect(spread(true)).toBeGreaterThan(spread(false) * 2);
  const e = createEnemy(0, 'mortar', 0, 74);
  e.mode = 'fight';
  damagePart(e, 'armR', 9999, vec(0, 0, 1), []);
  expect(run(e, 10).zones).toEqual([]);
  // 撃てなくなると、体当たりに来る
  expect(distXZ(e.pos, vec())).toBeLessThan(30);
});
it('溜めている間に止めると、撃ち直しになる', () => {
  const e = createEnemy(0, 'mortar', 0, 74);
  while (e.charge <= 0) run(e, 1 / 60);
  e.stun = 0.2;
  expect(run(e, 1.2).zones).toEqual([]);
});
