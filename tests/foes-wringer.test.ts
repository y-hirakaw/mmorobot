import { describe, expect, it } from 'vitest';
import { createEnemy, damagePart, enemyDef, stepEnemy, type Enemy, type PartId } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { blades, CUT, DRAW, PLATES, PRESS, SEEK, SWIM } from '../src/core/foes/wringer';
import { applyLoadout, createGame, stepGame } from '../src/core/game';
import { emptyInput } from '../src/core/input';
import { createInventory, dressUp, startBody, startPicks, type Picks } from '../src/core/inventory';
import { makeRng, vec, type Vec3 } from '../src/core/math';
import type { World } from '../src/core/world';

const P = enemyDef({ type: 'wringer' }).special as unknown as Record<string, number>;
const open: World = { radius: 400, blocks: [] };
const pool = (): World => ({ radius: 400, blocks: [{ id: 0, kind: 'water', x: 40, z: 0, hx: 24, hz: 30, h: 60 }] });
function run(e: Enemy, seconds: number, at: (t: number) => Vec3, world = open, seed = 5, each?: (events: GameEvent[]) => void) {
  const hits: number[] = [];
  const events: GameEvent[] = [];
  const rng = makeRng(seed);
  for (let i = 0; i < seconds * 60; i++) {
    stepEnemy(e, { pos: at(i / 60), vel: vec(), height: 4.8, active: true }, 1 / 60, world, rng, () => {}, events, { hurt: (n) => hits.push(n) });
    each?.(events);
  }
  return { hits, events };
}
const tear = (e: Enemy, part: PartId) => damagePart(e, part, 99999, vec(0, 0, 1), []);
const foe = (...torn: PartId[]) => {
  const e = createEnemy(0, 'wringer', 0, 0);
  e.mode = 'fight';
  torn.forEach((p) => tear(e, p));
  return e;
};
const cutting = (...torn: PartId[]) => {
  const e = foe(...torn);
  Object.assign(e.mem, { phase: CUT, left: P.turn / P.spin, aim: 0, way: 1, again: 0, had: 4 - torn.length });
  return e;
};
const cues = (ev: GameEvent[], cue: string) => ev.filter((k) => k.type === 'foe' && k.cue === cue).length;

describe('絞りの水の刃', () => {
  it('立ち止まっていると当たり、刃の上まで跳んでいれば当たらない', () => {
    expect(run(cutting(), 3, () => vec(0, 0, 20)).hits.length).toBeGreaterThanOrEqual(2);
    expect(run(cutting(), 3, () => vec(0, P.low + 0.5, 20)).hits).toEqual([]);
    expect(run(cutting(), 3, () => vec(0, 0, P.length + 3)).hits).toEqual([]);
  });
  it('1枚もぐと両隣の刃が消え、向かい合う2枚をもぐと1本も出ない', () => {
    expect(blades(foe()).filter(Boolean)).toHaveLength(4);
    for (const p of PLATES) expect(blades(foe(p)).filter(Boolean), p).toHaveLength(2);
    expect(blades(foe('head', 'legs')).some(Boolean)).toBe(false);
    expect(blades(foe('head', 'armL')).filter(Boolean)).toHaveLength(1);
  });
  it('壁の陰には届かない', () => {
    const wall: World = { radius: 400, blocks: [{ x: 0, z: 12, hx: 14, hz: 2, h: 20 }] };
    expect(run(cutting(), 0.9, () => vec(0, 0, 20), wall).hits).toEqual([]);
  });
  it('圧している間にもぐと、水が噴き出してひるむ。吸い始めにもいでも、ひるまない', () => {
    for (const [phase, want] of [[PRESS, 1], [CUT, 1], [DRAW, 0]]) {
      const e = foe();
      Object.assign(e.mem, { phase, left: 1.3, aim: 0, way: 1, had: 4, up: 0 });
      tear(e, 'armL');
      const { events } = run(e, 0.1, () => vec(0, 0, 20));
      expect(cues(events, 'burst'), String(phase)).toBe(want);
      expect(e.stun > 1).toBe(!!want);
    }
  });
  it('刃が出せなくなると、水をかぶせに寄ってくる', () => {
    const e = foe('head', 'legs');
    const zones: number[] = [];
    const rng = makeRng(1);
    for (let i = 0; i < 9 * 60; i++) stepEnemy(e, { pos: vec(0, 0, 30), vel: vec(), height: 4.8, active: true }, 1 / 60, open, rng, () => {}, [], { zone: (_, r) => zones.push(r) });
    expect(zones).toContain(P.spill);
  });
  it('浮いたままの相手には、1本を振り上げて当てる。横へずれていれば当たらない', () => {
    const up = (at: (t: number) => Vec3) => run(foe(), 9, at).hits.length;
    expect(up(() => vec(0, 14, 22))).toBeGreaterThan(0);
    expect(up((t) => vec(Math.sin(t * 1.6) * 26, 14, Math.cos(t * 1.6) * 26))).toBe(0);
  });
  it('冷やすと水が凍り、溶けるまで縮められない', () => {
    const e = foe();
    for (const p of PLATES) e.chill[p] = 99;
    const { events } = run(e, 10, () => vec(0, 0, 20));
    expect(cues(events, 'freeze')).toBe(1);
    expect(cues(events, 'press')).toBe(0);
  });
});

describe('水の塊の中', () => {
  const dive = (seed: number) => {
    const e = foe();
    const seen: { inside: boolean; phase: number }[] = [];
    const w = pool();
    const r = run(e, 16, () => vec(0, 0, 30), w, seed, () => seen.push({ inside: Math.abs(e.pos.x - 40) < 24 && Math.abs(e.pos.z) < 30, phase: e.mem.phase }));
    return { ...r, e, seen };
  };
  it('飛び込んで別の面から出て、出る前に前ぶれがある。泳ぐ間のほかは、塊に埋もれない', () => {
    for (const seed of [1, 2, 3, 4]) {
      const { events, seen } = dive(seed);
      for (const c of ['dive', 'wake', 'bulge', 'leap']) expect(cues(events, c), c).toBeGreaterThan(0);
      expect(seen.some((s) => s.phase === SWIM && s.inside)).toBe(true);
      expect(seen.filter((s) => s.phase !== SWIM && s.inside)).toEqual([]);
    }
  });
  it('近くに水の塊が無ければ潜らない', () => {
    const phases = new Set<number>();
    const e = foe();
    run(e, 20, () => vec(0, 0, 30), open, 3, () => phases.add(e.mem.phase));
    expect(phases.has(SEEK)).toBe(false);
  });
  it('中にいるときに感電すると、外へ弾き出されて、長くひるむ', () => {
    const e = foe();
    const w = pool();
    Object.assign(e.mem, { phase: SWIM, left: 2, wet: 1, swim: 1.5, x0: 20, z0: 0, x1: 45, z1: 10, outX: 40, outZ: 30, nx: 0, nz: 1, body: 5.5, block: 0, had: 4, foam: 0 });
    Object.assign(e.pos, { x: 24, z: 0 });
    run(e, 0.3, () => vec(0, 0, 30), w);
    e.glitch.armR = 1;
    const { events } = run(e, 0.3, () => vec(0, 0, 30), w);
    expect(cues(events, 'shock')).toBe(1);
    expect(e.mem.wet).toBe(0);
    expect(PLATES.every((p) => e.glitch[p] > 1)).toBe(true);
    expect(Math.abs(e.pos.x - 40) >= 24 || Math.abs(e.pos.z) >= 30).toBe(true);
  });
});

describe('水刃銃', () => {
  it('同じ部位に当て続けるほど深く切れ、ほかの部位に替えると初めからになる', () => {
    const inv = createInventory();
    dressUp(inv, startBody(), { ...startPicks(), armR: 'waterCutter' } as Picks);
    const g = createGame(2, inv);
    applyLoadout(g);
    g.world = { radius: 400, blocks: [] };
    g.map = 'waste';
    g.enemies = [createEnemy(0, 'colossus', 0, 30)];
    Object.assign(g.player.pos, { x: 0, y: 0, z: 0 });
    Object.assign(g.player, { yaw: 0, hp: 1e7, maxHp: 1e7 });
    const e = g.enemies[0];
    Object.assign(g.lock, { enabled: true, enemy: 0, part: 'armR' });
    const shoot = (sec: number) => {
      const got: number[] = [];
      for (let i = 0; i < sec * 60; i++) {
        e.stun = 9;
        e.parts.armR = e.parts.armL = 99999;
        for (const k of stepGame(g, { ...emptyInput(), fire: true }, 1 / 60)) if (k.type === 'damage' && k.attr === 'slash' && !k.crit) got.push(k.amount);
      }
      return got;
    };
    const first = shoot(3);
    expect(Math.max(...first)).toBeGreaterThan(first[0] * 1.5);
    expect(g.bore!.deep).toBe(1);
    g.lock.part = 'armL';
    shoot(0.3);
    expect(g.bore!.deep).toBeLessThan(0.3);
  });
});
