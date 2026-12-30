import { describe, expect, it } from 'vitest';
import type { GameEvent } from '../src/core/events';
import { createEnemy, damagePart, enemyDef } from '../src/core/enemy';
import { applyLoadout, createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory, dressUp, startBody, startPicks, type Picks } from '../src/core/inventory';
import { vec } from '../src/core/math';

const DT = 1 / 60;
const def = enemyDef({ type: 'hornet' });
const p = def.special as unknown as Record<string, number>;

function duel(z = 30, picks: Partial<Picks> = {}, n = 1): Game {
  const inv = createInventory();
  const all = { ...startPicks(), ...picks } as Picks;
  dressUp(inv, startBody(), all);
  const g = createGame(1, { ...inv, place: { map: 'waste', at: [0, 4, 0] } });
  applyLoadout(g);
  g.world = { radius: 1000, blocks: [] };
  g.player.pos = vec();
  g.enemies = Array.from({ length: n }, (_, i) => createEnemy(i, 'hornet', i * 5, z, 0));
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

describe('羽音', () => {
  it('高く飛んで回り、降りてきてから撃つ。前触れは0.7秒より長い', () => {
    const g = duel();
    let top = 0;
    let dropAt = -1;
    let gap = Infinity;
    let low = Infinity;
    let t = 0;
    run(g, 14, undefined, (_, out) => {
      t += DT;
      const y = g.enemies[0].pos.y;
      top = Math.max(top, y);
      if (cues(out, 'drop')) dropAt = t;
      if (cues(out, 'shot')) {
        gap = Math.min(gap, t - dropAt);
        low = Math.min(low, y);
      }
    });
    expect(top).toBeGreaterThan(8);
    expect(top).toBeLessThan(12);
    expect(gap).toBeGreaterThan(0.7);
    expect(low).toBeLessThan(4);
  });
  it('止まっていると当たり、撃ち始めに向きを変えると、ほとんど当たらない', () => {
    const still = duel();
    run(still, 14);
    const mover = duel();
    let left = 0;
    let side = 1;
    run(mover, 14, () => ({ moveX: side, dash: left > 0 && left-- > 0 }), (_, out) => {
      if (!cues(out, 'shot') || mover.enemies[0].mem.shots !== p.count - 1) return;
      side = -side;
      left = 1;
    });
    const lost = (g: Game) => g.player.maxHp - g.player.hp;
    expect(lost(still)).toBeGreaterThan(p.damage * 8);
    expect(lost(mover)).toBeLessThan(lost(still) * 0.35);
  });
  it('羽を壊すと墜ちて、しばらく動けず、もう高く飛べない', () => {
    const g = duel();
    run(g, 0.8);
    const e = g.enemies[0];
    expect(e.pos.y).toBeGreaterThan(5);
    damagePart(e, 'legs', 9999, vec(0, 0, 1), []);
    const events = run(g, 1);
    expect(events.some((k) => k.type === 'enemyLand')).toBe(true);
    let top = 0;
    run(g, 8, undefined, () => { top = Math.max(top, e.pos.y); });
    expect(top).toBeLessThan(2.5);
  });
  it('機関砲を壊すと撃てなくなり、低く飛んでぶつかりに来る', () => {
    const g = duel();
    run(g, 1);
    damagePart(g.enemies[0], 'armR', 9999, vec(0, 0, 1), []);
    const events = run(g, 8);
    expect(cues(events, 'shot')).toBe(0);
    expect(events.some((k) => k.type === 'enemyRam')).toBe(true);
    expect(g.enemies[0].pos.y).toBeLessThan(4);
  });
  it('剣と斧だけでも、群れを倒せる。跳ばなくても届く瞬間がある', () => {
    const g = duel(30, { armR: 'sword', armL: 'axe', legs: 'legs' }, 4);
    g.enemies.forEach((e) => { e.home = vec(0, 0, 30); });
    const moves = new Set<string>();
    const down = run(g, 30, () => ({ fire: true, moveY: 0.6 }), (_, out) => out.forEach((e) => e.type === 'swingHit' && e.hits && moves.add(e.move))).filter((e) => e.type === 'enemyDown');
    expect(down.length).toBeGreaterThanOrEqual(4);
    expect([...moves].some((k) => k !== 'leap')).toBe(true);
  });
  it('低い建物の上では、屋根に埋まらずに飛ぶ', () => {
    const g = duel();
    g.world = { radius: 1000, blocks: [{ x: 0, z: 13, hx: 9, hz: 9, h: 5 }] };
    run(g, 20, undefined, () => {
      const { x, y, z } = g.enemies[0].pos;
      if (Math.abs(x) < 8 && Math.abs(z - 13) < 8) expect(y).toBeGreaterThan(4);
    });
  });
});
