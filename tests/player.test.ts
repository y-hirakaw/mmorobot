import { describe, expect, it } from 'vitest';
import cfg from '../src/data/player.json';
import type { GameEvent } from '../src/core/events';
import { emptyInput, type Input } from '../src/core/input';
import { createPlayer, stepPlayer } from '../src/core/player';
import { blocked, createWorld, type World } from '../src/core/world';

const open: World = { radius: 1000, blocks: [] };

function run(seconds: number, input: Partial<Input>, world = open, dt = 1 / 60, p = createPlayer()) {
  const events: GameEvent[] = [];
  const frames = Math.round(seconds / dt);
  for (let i = 0; i < frames; i++) {
    stepPlayer(p, { ...emptyInput(), ...input, dash: !!input.dash && i === 0 }, dt, world, events);
  }
  return { p, events };
}

describe('移動', () => {
  it('前に倒すと正面へ進み、右に倒すと右手側へ進む', () => {
    expect(run(1, { moveY: 1 }).p.pos.z).toBeGreaterThan(10);
    expect(run(0.3, { moveX: 1 }).p.pos.x).toBeLessThan(-1);
  });
  it('ブーストは歩きよりずっと速い', () => {
    const walk = run(1.5, { moveY: 1 }).p.vel.z;
    const boost = run(1.5, { moveY: 1, boost: true }).p.vel.z;
    expect(boost).toBeGreaterThan(walk * 2.4);
  });
  it('60fpsと30fpsで進む距離がほぼ同じ', () => {
    const a = run(2, { moveY: 1, boost: true }, open, 1 / 60).p.pos.z;
    const b = run(2, { moveY: 1, boost: true }, open, 1 / 30).p.pos.z;
    expect(Math.abs(a - b) / a).toBeLessThan(0.04);
  });
  it('上昇し続けると過熱し、降りると着地する', () => {
    const { p, events } = run(5, { rise: true });
    expect(events.some((e) => e.type === 'overheat')).toBe(true);
    const after = run(5, {}, open, 1 / 60, p);
    expect(after.p.grounded).toBe(true);
    expect(after.p.overheated).toBe(false);
    expect([...events, ...after.events].some((e) => e.type === 'land')).toBe(true);
  });
  it('ダッシュはエネルギーを使い、入力がなければ正面へ出る', () => {
    const { p, events } = run(0.1, { dash: true });
    expect(events[0].type).toBe('dash');
    expect(p.vel.z).toBeCloseTo(cfg.dash.speed);
    expect(p.energy).toBeLessThan(cfg.energy.max);
  });
});

describe('地形', () => {
  const wall: World = { radius: 1000, blocks: [{ x: 0, z: 20, hx: 10, hz: 2, h: 10 }] };
  it('ブーストしても壁を抜けない', () => {
    const { p } = run(2, { moveY: 1, boost: true }, wall);
    expect(p.pos.z).toBeLessThanOrEqual(18 - cfg.radius + 0.01);
  });
  it('高く飛べば屋上に乗れる', () => {
    const p = createPlayer();
    p.pos = { x: 0, y: 15, z: 20 };
    p.grounded = false;
    run(2, {}, wall, 1 / 60, p);
    expect(p.pos.y).toBe(10);
  });
  it('壁越しは射線が通らず、上からなら通る', () => {
    expect(blocked(wall, { x: 0, y: 5, z: 0 }, { x: 0, y: 5, z: 40 })).toBe(true);
    expect(blocked(wall, { x: 0, y: 12, z: 0 }, { x: 0, y: 12, z: 40 })).toBe(false);
  });
  it('開始地点の周りに障害物がない', () => {
    const { p } = run(1, { moveY: 1, boost: true }, createWorld('waste'));
    expect(p.pos.z).toBeGreaterThan(20);
  });
});
