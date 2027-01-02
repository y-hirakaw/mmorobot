import { describe, expect, it } from 'vitest';
import cfg from '../src/data/player.json';
import type { GameEvent } from '../src/core/events';
import { emptyInput, type Input } from '../src/core/input';
import { createPlayer, stepPlayer } from '../src/core/player';
import { breakable } from '../src/core/ram';
import ruins from '../src/data/ruins.json';
import { blocked, createWorld, type Block, type World } from '../src/core/world';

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

describe('建物への体当たり', () => {
  const small = () => ({ x: 0, z: 30, hx: 4, hz: 4, h: 6, hp: 550 });
  const land = (b: Block): World => ({ radius: 1000, blocks: [b] });
  const count = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).length;

  it('小さい建物は、ブーストでもダッシュでも1回で崩れ、ほとんど減速せずに突き抜ける', () => {
    const { p, events } = run(1.5, { moveY: 1, boost: true }, land(small()));
    expect(count(events, 'blockDown')).toBe(1);
    const free = run(1.5, { moveY: 1, boost: true }).p;
    expect(p.pos.z).toBeGreaterThan(free.pos.z - 4);
    expect(p.hp).toBe(p.maxHp);
    const q = createPlayer();
    q.pos.z = 20;
    expect(count(run(0.3, { dash: true }, land(small()), 1 / 60, q).events, 'blockDown')).toBe(1);
  });
  it('重い機体のブーストでも、小さい建物は崩れる', () => {
    const p = createPlayer();
    p.mass = p.lift * 1.5;
    expect(count(run(3, { moveY: 1, boost: true }, land(small()), 1 / 60, p).events, 'blockDown')).toBe(1);
  });
  it('歩いて触れても、噴かしたまま押し付けても、建物は傷つかない', () => {
    const b = small();
    run(4, { moveY: 1 }, land(b));
    expect(b.hp).toBe(550);
    const p = createPlayer();
    p.pos.z = b.z - b.hz - cfg.radius;
    run(1, { moveY: 1, boost: true }, land(b), 1 / 60, p);
    expect(b.hp).toBe(550);
  });
  it('大きい建物は止められるが傷つき、1回のダッシュで何度も当たらない', () => {
    const b = { ...small(), hx: 11, hz: 11, h: 38, hp: 3500 };
    const p = createPlayer();
    p.pos.z = 12;
    const { events } = run(0.3, { dash: true }, land(b), 1 / 60, p);
    expect(count(events, 'through')).toBe(1);
    expect(b.hp).toBeLessThan(3500);
    expect(b.hp).toBeGreaterThan(0);
    expect(p.pos.z).toBeLessThan(b.z - b.hz);
  });
  it.each([['耐久の無い建物', { hp: undefined }], ['部品の箱', { kind: 'crate', hp: 110 }], ['屋内の壁', { kind: 'wall', hp: undefined }], ['敷き手の板', { plate: {} as Block['plate'] }]])('%s には効かない', (_, more) => {
    const b: Block = { ...small(), ...more };
    const was = b.hp;
    const { events } = run(2, { moveY: 1, boost: true }, land(b));
    expect(events.some((e) => e.type === 'through' || e.type === 'blockHit')).toBe(false);
    expect(b.hp).toBe(was);
  });
  it('荒野の廃墟は半分がブースト1回で、どの土地の廃墟も、ほとんどがダッシュ2回までに崩れる', () => {
    for (const id of ['waste', 'valley', 'graveyard'] as const) {
      const hp = createWorld(id).blocks.filter(breakable).map((b) => b.hp!);
      const hit = (ruins.through.damage * cfg.dash.speed) / cfg.boostSpeed;
      expect(hp.filter((h) => h <= hit * 2).length / hp.length, id).toBeGreaterThan(0.9);
      if (id === 'waste') expect(hp.filter((h) => h <= ruins.through.damage).length / hp.length).toBeGreaterThan(0.5);
    }
  });
});
