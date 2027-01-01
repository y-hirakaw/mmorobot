import { describe, expect, it } from 'vitest';
import { createEnemy, damagePart, enemyDef, stepEnemy, type Enemy, type Power } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { FALL, GATHER, sideOf, STAND } from '../src/core/foes/stacker';
import { makeRng, vec, type Vec3 } from '../src/core/math';
import type { World } from '../src/core/world';

const P = enemyDef({ type: 'stacker' }).special as unknown as Record<string, number>;
const open: World = { radius: 400, blocks: [] };
const herd = (n: number, power?: Power) => Array.from({ length: n }, (_, i) => {
  const e = createEnemy(i, 'stacker', (i - n / 2) * 7, 0, 0, i ? undefined : power);
  e.mode = 'fight';
  return e;
});
function run(list: Enemy[], seconds: number, at: (t: number) => Vec3, each?: (t: number, events: GameEvent[]) => boolean | void) {
  const hits: number[] = [];
  const events: GameEvent[] = [];
  const rng = makeRng(4);
  for (let i = 0; i < seconds * 60; i++) {
    const now: GameEvent[] = [];
    for (const e of list) stepEnemy(e, { pos: at(i / 60), vel: vec(), height: 4.8, active: true }, 1 / 60, open, rng, () => {}, now, { hurt: (n) => hits.push(n), mates: () => list.filter((k) => k.mode !== 'dead') });
    events.push(...now);
    if (each?.(i / 60, now)) break;
  }
  return { hits, events };
}
const until = (list: Enemy[], phase: number) => run(list, 20, () => vec(0, 0, 17), () => list.some((e) => e.mem.phase === phase));
const cues = (ev: GameEvent[], cue: string) => ev.filter((k) => k.type === 'foe' && k.cue === cue).length;

describe('積み子の塔', () => {
  it('3体そろえば積み上がり、2体では積まない', () => {
    for (const n of [3, 4, 5]) expect(cues(until(herd(n), STAND).events, 'stand'), `${n}体`).toBe(1);
    expect(cues(run(herd(2), 20, () => vec(0, 0, 17)).events, 'call')).toBe(0);
  });
  it('塔は、下から順に1辺ずつ高くなる', () => {
    const list = herd(5);
    until(list, STAND);
    const up = list.filter((e) => e.mem.phase === STAND).sort((a, b) => a.mem.slot - b.mem.slot);
    up.forEach((e, i) => expect(e.pos.y).toBeCloseTo(i * sideOf(e), 1));
    for (const e of up) expect(Math.hypot(e.pos.x - up[0].pos.x, e.pos.z - up[0].pos.z)).toBeLessThan(0.1);
  });
  it('立ち止まっていると当たり、横へよければ当たらない', () => {
    const list = herd(5);
    until(list, STAND);
    expect(run(list, 2.2, () => vec(0, 0, 17)).hits).toHaveLength(1);
    const again = herd(5);
    until(again, STAND);
    // 向きが決まったあとに、倒れる向きの真横へよける
    const low = again.find((e) => e.mem.slot === 0)!;
    expect(run(again, 2.2, (t) => (t > P.stand - P.lock ? vec(Math.cos(low.mem.aim) * 9, 0, 17 - Math.sin(low.mem.aim) * 9) : vec(0, 0, 17))).hits).toEqual([]);
  });
  it('塔の高さより遠くには届かない', () => {
    const list = herd(3);
    until(list, STAND);
    expect(run(list, 2.2, () => vec(0, 0, 3 * sideOf(list[0]) + 8)).hits).toEqual([]);
  });
  it('下の1体を倒すと、上は全部崩れて動けなくなる', () => {
    const list = herd(5);
    until(list, STAND);
    damagePart(list.find((e) => e.mem.slot === 0)!, 'core', 99999, vec(0, 0, 1), []);
    const { hits } = run(list, 1, () => vec(0, 0, 17));
    expect(hits).toEqual([]);
    const rest = list.filter((e) => e.mode !== 'dead');
    for (const e of rest) {
      expect(e.stun, '止まっている').toBeGreaterThan(0.5);
      expect(e.pos.y, '落ちた').toBeLessThan(1);
    }
  });
  it('1体に雷が当たると、塔じゅうに回る', () => {
    const list = herd(4);
    until(list, STAND);
    list.find((e) => e.mem.slot === 2)!.glitch.core = 1;
    const { events } = run(list, 0.3, () => vec(0, 0, 17));
    expect(cues(events, 'shock')).toBe(1);
    expect(list.filter((e) => e.mem.phase === STAND || e.mem.phase === FALL)).toEqual([]);
  });
  it('大きいリーダーが、いちばん下になる', () => {
    const list = herd(5, { hp: 1, damage: 1, rank: 'leader' });
    until(list, GATHER);
    expect(list[0].mem.slot).toBe(0);
  });
  it('戦いをやめても、宙に残らない', () => {
    const list = herd(4);
    until(list, STAND);
    for (const e of list) e.mode = 'return';
    run(list, 1.5, () => vec(0, 0, 900));
    for (const e of list) expect(e.pos.y).toBeLessThan(0.5);
  });
});
