import { describe, expect, it } from 'vitest';
import { createEnemy, damagePart, stepEnemy, type Enemy } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { distXZ, makeRng, vec, type Vec3 } from '../src/core/math';
import { sweepSphere, type Shot } from '../src/core/shots';
import player from '../src/data/player.json';

const world = { radius: 400, blocks: [] };
const DT = 1 / 60;
/** 最初の1発を撃つまで動かし、その弾が自機に当たるかを返す。shift は向きが決まってから横へ動く速さ */
function duel(e: Enemy, shift: number, seed = 1) {
  const pos = vec();
  const events: GameEvent[] = [];
  const shots: Omit<Shot, 'id'>[] = [];
  const rng = makeRng(seed);
  let since = 0;
  let lines = 0;
  for (let i = 0; i < 900; i++) {
    const locked = events.some((k) => k.type === 'foe' && k.cue === 'lock');
    if (locked) pos.x += shift * DT;
    const n = events.length;
    if (!shots.length) stepEnemy(e, { pos, vel: vec(locked ? shift : 0), height: player.bodyHeight, active: true }, DT, world, rng, (s) => shots.push(s), events);
    lines += events.slice(n).filter((k) => k.type === 'foe' && k.cue === 'line').length;
    if (locked && !shots.length) since += DT;
    for (const s of shots) {
      const to = vec(s.pos.x + s.vel.x * DT, s.pos.y + s.vel.y * DT, s.pos.z + s.vel.z * DT);
      if (sweepSphere(s.pos, to, vec(pos.x, pos.y + player.bodyHeight, pos.z), player.hitRadius + (s.size - 1) * 0.5) !== null) return { hit: true, lines, since, shots };
      s.pos = to;
      s.life -= DT;
      if (s.life <= 0) return { hit: false, lines, since, shots };
    }
  }
  return { hit: false, lines, since, shots };
}
const make = (z = 90) => createEnemy(0, 'sniper', 0, z);

describe('狙撃', () => {
  it('照準線を1.2秒ほど当ててから撃ち、立ち止まっていると当たる', () => {
    const r = duel(make(), 0);
    expect(r.hit).toBe(true);
    expect(r.lines * DT).toBeGreaterThan(1.1);
    expect(r.shots[0].damage).toBe(260);
  });
  it('向きは最後の0.3秒で固まり、歩いて横へ動けば当たらない。近くても同じ', () => {
    for (const z of [90, 45, 30]) {
      const r = duel(make(z), player.walkSpeed);
      expect(r.since).toBeGreaterThan(0.25);
      expect(r.hit, `${z}m`).toBe(false);
    }
  });
  it('照準器を壊すと、止まっていても当たらない', () => {
    for (let seed = 1; seed < 9; seed++) {
      const e = make(60);
      damagePart(e, 'head', 9999, vec(0, 0, 1), []);
      expect(duel(e, 0, seed).hit).toBe(false);
    }
  });
  it('長銃を壊すと撃たなくなり、向かってくる', () => {
    const e = make();
    e.mode = 'fight';
    damagePart(e, 'armR', 9999, vec(0, 0, 1), []);
    expect(duel(e, 0).shots).toEqual([]);
    expect(distXZ(e.pos, vec())).toBeLessThan(20);
  });
});
it('撃つと、横へ走って場所を移す', () => {
  const e = make();
  const shots: unknown[] = [];
  const rng = makeRng(2);
  const step = () => stepEnemy(e, { pos: vec(), vel: vec(), height: 4.8, active: true }, DT, world, rng, (s) => shots.push(s), []);
  while (!shots.length) step();
  const was: Vec3 = { ...e.pos };
  for (let i = 0; i < 120; i++) step();
  expect(distXZ(was, e.pos)).toBeGreaterThan(12);
});
it('建物の陰に入ると、狙い始めない', () => {
  const e = make();
  e.mode = 'fight';
  const events: GameEvent[] = [];
  for (let i = 0; i < 20; i++) stepEnemy(e, { pos: vec(), vel: vec(), height: 4.8, active: true }, DT, { radius: 400, blocks: [{ x: 0, z: 20, hx: 40, hz: 4, h: 30 }] }, () => 0.5, () => {}, events);
  expect(events.some((k) => k.type === 'foe')).toBe(false);
});
