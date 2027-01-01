import { describe, expect, it } from 'vitest';
import { createEnemy, damagePart, enemyDef, stepEnemy, type Enemy, type PartId } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { FLOW, TIDES, WAIT, WARN } from '../src/core/foes/bailer';
import { createGame, stepGame } from '../src/core/game';
import { emptyInput } from '../src/core/input';
import { makeRng, vec, type Vec3 } from '../src/core/math';

const P = enemyDef({ type: 'bailer' }).special as unknown as Record<string, number>;
const room = { radius: 62, blocks: [] };
function run(e: Enemy, seconds: number, at: (t: number) => Vec3, seed = 5) {
  const hits: number[] = [];
  const pushes: Vec3[] = [];
  const shots: number[] = [];
  const events: GameEvent[] = [];
  const rng = makeRng(seed);
  for (let i = 0; i < seconds * 60; i++) {
    stepEnemy(e, { pos: at(i / 60), vel: vec(), height: 4.8, active: true }, 1 / 60, room, rng, () => shots.push(i / 60), events, { hurt: (n) => hits.push(n), shove: (v) => pushes.push(v) });
  }
  return { hits, pushes, shots, cues: (c: string) => events.filter((k) => k.type === 'foe' && k.cue === c).length };
}
const foe = (...torn: PartId[]) => {
  const e = createEnemy(0, 'bailer', 0, 0);
  e.mode = 'fight';
  torn.forEach((p) => damagePart(e, p, 99999, vec(0, 0, 1), []));
  return e;
};
/** 相手の足元に1本だけ印を出した所 */
const warned = (...torn: PartId[]) => {
  const e = foe(...torn);
  Object.assign(e.mem, { phase: WARN, left: 0.2, n: 1, x0: 0, z0: 20, more: 0, loose: 1 });
  return e;
};

describe('釣瓶の、昇る水', () => {
  it('昇り始めに中に居ると1回だけ当たって突き上げられ、そのあとは運ばれるだけ', () => {
    const r = run(warned(), 1.5, () => vec(0, 0, 20));
    expect(r.hits).toHaveLength(1);
    expect(r.pushes[0].y).toBe(P.toss);
    expect(r.pushes.length).toBeGreaterThan(30);
  });
  it('印から出ていれば当たらず、昇りきってから入ると、痛くないまま持ち上がる', () => {
    expect(run(warned(), 1.5, () => vec(0, 0, 20 + P.well + 1))).toMatchObject({ hits: [], pushes: [] });
    const late = run(warned(), 1.5, (t) => vec(0, 0, t < 0.5 ? 30 : 20));
    expect(late.hits).toEqual([]);
    expect(late.pushes.every((v) => v.y === P.lift)).toBe(true);
    expect(late.pushes.length).toBeGreaterThan(20);
  });
  it('機体は本当に宙へ上がり、飛べる高さより上では止まる', () => {
    const g = createGame(3);
    g.leaving = { map: 'spring', at: [0, -20, 0] };
    stepGame(g, emptyInput(), 1 / 60);
    const e = g.enemies.find((k) => k.type === 'bailer')!;
    for (const k of g.enemies) if (k !== e) k.stun = 99;
    Object.assign(g.player, { hp: 1e9, maxHp: 1e9 });
    Object.assign(e, { mode: 'fight', provoked: 99 });
    Object.assign(e.mem, { phase: FLOW, left: 2.4, n: 1, x0: 0, z0: -20 });
    let high = 0;
    for (let i = 0; i < 150; i++) {
      stepGame(g, emptyInput(), 1 / 60);
      high = Math.max(high, g.player.pos.y);
    }
    expect(high).toBeGreaterThan(P.top - 3);
    expect(high).toBeLessThan(P.top + 12);
  });
  it('昇っている間の雷は枠を全部止め、待っている間の雷は止めない', () => {
    const zap = (phase: number) => {
      const e = foe();
      Object.assign(e.mem, { phase, left: 1, n: phase === FLOW ? 1 : 0, x0: 0, z0: 40 });
      const ev = [{ type: 'damage', enemy: e.id, attr: 'thunder' }] as unknown as GameEvent[];
      stepEnemy(e, { pos: vec(0, 0, 20), vel: vec(), height: 4.8, active: true }, 1 / 60, room, makeRng(1), () => {}, ev, { hurt: () => {} });
      return e.stun;
    };
    expect(zap(FLOW)).toBeGreaterThan(2);
    expect(zap(WAIT)).toBe(0);
  });
});

describe('釣瓶の、床を払う輪と枠', () => {
  const tide = () => {
    const e = foe();
    Object.assign(e.mem, { phase: WAIT, left: 99, tide0: P.base, hit0: 0 });
    return e;
  };
  it('立っていると1回当たり、跳んでいれば当たらない', () => {
    expect(run(tide(), 2, () => vec(0, 0, 25)).hits).toHaveLength(1);
    expect(run(tide(), 1, () => vec(0, P.low + 0.3, 25)).hits).toEqual([]);
  });
  it('もいだ枠の攻撃だけが止まる', () => {
    const ground = (...t: PartId[]) => run(foe(...t), 14, () => vec(0, 0, 25));
    expect(ground().cues('gush')).toBeGreaterThan(0);
    expect(ground().cues('tide')).toBeGreaterThan(0);
    expect(ground('legs').cues('gush')).toBe(0);
    expect(ground('legs').cues('tide')).toBeGreaterThan(0);
    expect(ground('armL').cues('tide')).toBe(0);
    expect(ground('armL').cues('gush')).toBeGreaterThan(0);
  });
  it('飛び続けると上の枠が撃つ。すぐ下りるか、枠をもげば撃たない', () => {
    const sky = (t: number) => vec(0, 12, 30 + (t % 1));
    expect(run(foe(), 6, sky).shots.length).toBeGreaterThanOrEqual(P.volley);
    expect(run(foe('armR'), 6, sky).shots).toEqual([]);
    expect(run(foe(), 6, (t) => vec(0, t % 2 < 1 ? 12 : 0, 30)).shots).toEqual([]);
  });
  it('受け皿をもぐとしばらく止まり、追い詰めると輪が増える', () => {
    const e = foe('head');
    expect(run(e, 0.1, () => vec(0, 0, 25)).cues('loose')).toBe(1);
    expect(e.stun).toBeGreaterThan(P.daze - 1);
    const w = foe();
    w.parts.core *= P.wild * 0.9;
    run(w, P.first + 0.1, () => vec(0, 0, 25));
    expect(w.mem.more).toBe(TIDES);
    expect(w.mem.n).toBe(P.wells + 2);
  });
});
