import { describe, expect, it } from 'vitest';
import type { GameEvent } from '../src/core/events';
import { createEnemy, damagePart, enemyDef } from '../src/core/enemy';
import { applyLoadout, createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory, dressUp, startBody, startPicks, type Picks } from '../src/core/inventory';
import { distXZ, vec } from '../src/core/math';

const DT = 1 / 60;
const def = enemyDef({ type: 'hound' });
const p = def.special as unknown as Record<string, number>;

function duel(z = 30, picks: Partial<Picks> = {}): Game {
  const inv = createInventory();
  dressUp(inv, startBody(), { ...startPicks(), ...picks } as Picks);
  const g = createGame(1, { ...inv, place: { map: 'waste', at: [0, 4, 0] } });
  applyLoadout(g);
  g.world = { radius: 1000, blocks: [] };
  g.player.pos = vec();
  g.enemies = [createEnemy(0, 'hound', 0, z, 0)];
  return g;
}
function run(g: Game, seconds: number, input: (g: Game) => Partial<Input> = () => ({}), each: (g: Game, e: GameEvent[]) => void = () => {}) {
  const events: GameEvent[] = [];
  for (let i = 0; i < seconds * 60; i++) {
    const out = stepGame(g, { ...emptyInput(), ...input(g) }, DT);
    events.push(...out);
    each(g, out);
  }
  return events;
}
const cues = (list: GameEvent[], cue: string) => list.filter((e) => e.type === 'foe' && e.cue === cue).length;

describe('追い牙', () => {
  it('円を描いて走り、伏せる前触れのあとに跳ぶ', () => {
    const g = duel();
    let t = 0;
    let crouch = 0;
    let gap = Infinity;
    let top = 0;
    let around = 0;
    let was = 0;
    const events = run(g, 16, undefined, (_, out) => {
      t += DT;
      const e = g.enemies[0];
      if (cues(out, 'crouch')) crouch = t;
      if (cues(out, 'leap')) gap = Math.min(gap, t - crouch);
      top = Math.max(top, e.pos.y);
      const a = Math.atan2(e.pos.x, e.pos.z);
      around += Math.abs(Math.atan2(Math.sin(a - was), Math.cos(a - was)));
      was = a;
    });
    expect(cues(events, 'leap')).toBeGreaterThanOrEqual(2);
    expect(gap).toBeGreaterThan(0.75);
    expect(top).toBeGreaterThan(3);
    expect(around).toBeGreaterThan(Math.PI);
  });
  it('立っていると当たる。跳ぶ瞬間に横へ急加速すると外れ、しばらく動かない', () => {
    const still = duel();
    expect(cues(run(still, 10), 'bite')).toBeGreaterThan(0);
    expect(still.player.hp).toBeLessThan(still.player.maxHp);

    const g = duel();
    let dash = false;
    let stopped = 0;
    const events = run(g, 16, () => ({ moveX: 1, dash }), (_, out) => {
      dash = cues(out, 'leap') > 0;
      const e = g.enemies[0];
      if (e.mem.phase === 3 && Math.hypot(e.vel.x, e.vel.z) < 2) stopped += DT;
    });
    expect(cues(events, 'leap')).toBeGreaterThan(1);
    expect(cues(events, 'bite')).toBe(0);
    expect(stopped / cues(events, 'land')).toBeGreaterThan(1);
  });
  it('前脚を壊すと飛びかかれず、遅くなって噛みつきに来る', () => {
    const g = duel();
    run(g, 1);
    damagePart(g.enemies[0], 'legs', 9999, vec(0, 0, 1), []);
    let top = 0;
    const events = run(g, 12, undefined, () => { top = Math.max(top, Math.hypot(g.enemies[0].vel.x, g.enemies[0].vel.z)); });
    expect(cues(events, 'leap')).toBe(0);
    expect(cues(events, 'lame')).toBe(1);
    expect(events.some((k) => k.type === 'enemyRam')).toBe(true);
    // 壊れた瞬間の勢いが抜けたあとは、はう速さ
    expect(Math.hypot(g.enemies[0].vel.x, g.enemies[0].vel.z)).toBeLessThan(def.move.speedNoLegs * 1.4);
    expect(top).toBeGreaterThan(0);
  });
  it('跳んでいる途中で止められると、跳び直さずに落ちる', () => {
    const g = duel();
    run(g, 20, undefined, (_, out) => { if (cues(out, 'leap')) g.enemies[0].mem.mark = 1; if (g.enemies[0].mem.mark === 1 && g.enemies[0].alt > 2) { g.enemies[0].stun = 0.5; g.enemies[0].mem.mark = 2; } });
    expect(g.enemies[0].mem.mark).toBe(2);
    expect(g.enemies[0].pos.y).toBeLessThan(p.reachUp);
  });
  it('剣だけでも届いて倒せる', () => {
    const g = duel(30, { armR: 'sword', armL: 'axe', legs: 'legs' });
    const events = run(g, 25, () => ({ fire: true, moveY: distXZ(g.enemies[0].pos, g.player.pos) > 9 ? 1 : 0 }));
    expect(events.some((k) => k.type === 'enemyDown')).toBe(true);
  });
});
