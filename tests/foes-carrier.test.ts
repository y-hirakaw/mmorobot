import { describe, expect, it } from 'vitest';
import { damagePart, type Enemy } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput } from '../src/core/input';
import { createInventory } from '../src/core/inventory';
import { distXZ, vec } from '../src/core/math';

const DT = 1 / 60;
/** 灰の谷に置いた母工廠と、その連れだけを残す */
function meet(): { g: Game; e: Enemy; brood: Enemy[] } {
  const g = createGame(1, { ...createInventory(), place: { map: 'valley', at: [0, 0, 0] } });
  g.world = { radius: 400, blocks: [] };
  const e = g.enemies.find((k) => k.type === 'carrier')!;
  const brood = g.enemies.filter((k) => k.nest === e.id);
  for (const k of g.enemies) if (k !== e && !brood.includes(k)) Object.assign(k, { mode: 'dead', respawn: 1e9 });
  g.lock.enabled = false;
  g.player.maxHp = g.player.hp = 1e9;
  g.player.pos = vec(e.pos.x + 45, 0, e.pos.z);
  e.mode = 'fight';
  return { g, e, brood };
}
function run(g: Game, sec: number) {
  const seen: GameEvent[] = [];
  for (let t = 0; t < sec; t += DT) {
    g.enemies.forEach((k) => (k.provoked = 9));
    seen.push(...stepGame(g, emptyInput(), DT));
  }
  return seen;
}
const kill = (list: Enemy[]) => list.forEach((k) => damagePart(k, 'core', 1e6, vec(0, 0, 1), []));
const live = (list: Enemy[]) => list.filter((k) => k.mode !== 'dead').length;

describe('母工廠', () => {
  it('同じ群れの連れが、母機の周りに出る', () => {
    const { e, brood } = meet();
    expect(brood.length).toBeGreaterThan(3);
    for (const k of brood) {
      expect(k.type).toBe('crawler');
      expect(k.group).toBe(e.group);
      expect(distXZ(k.pos, e.pos)).toBeLessThan(25);
    }
  });
  it('倒された連れを、扉を開けてから3体ずつ送り出す', () => {
    const { g, e, brood } = meet();
    kill(brood);
    const seen = run(g, 6);
    const cues = seen.flatMap((k) => (k.type === 'foe' ? [k.cue] : []));
    expect(cues.indexOf('open')).toBeGreaterThanOrEqual(0);
    expect(cues.indexOf('open')).toBeLessThan(cues.indexOf('leap'));
    expect(live(brood)).toBe(3);
    // 甲板の高さから飛び降り、着くまでは襲ってこない
    const at = seen.find((k) => k.type === 'foe' && k.cue === 'leap');
    expect(at?.type === 'foe' && at.pos.y).toBeGreaterThan(5);
    for (const k of brood.filter((b) => b.mode !== 'dead')) expect(distXZ(k.pos, e.pos)).toBeLessThan(60);
    run(g, 9);
    expect(live(brood)).toBe(brood.length);
  });
  it('連れが揃っている間は、扉を開けない', () => {
    const { g } = meet();
    expect(run(g, 6).some((k) => k.type === 'foe' && k.cue === 'open')).toBe(false);
  });
  it('背の扉を壊すと送り出せない。開いている途中でも止まる', () => {
    const { g, e, brood } = meet();
    kill(brood);
    run(g, 3.4);
    expect(e.mem.open).toBeGreaterThan(0);
    damagePart(e, 'armL', 1e6, vec(0, 0, 1), []);
    run(g, 40);
    expect(live(brood)).toBe(0);
  });
  it('母機が倒れると連れの出直しも止まり、出直した母機がまた送り出す', () => {
    const { g, e, brood } = meet();
    kill([...brood, e]);
    run(g, 50);
    expect(live(brood)).toBe(0);
    // 近くに居る間は出直しを待つので、いったん離れたことにする
    e.slain = false;
    run(g, 14);
    expect(e.mode).not.toBe('dead');
    e.mode = 'fight';
    run(g, 6);
    expect(live(brood)).toBeGreaterThan(0);
  });
  it('砲と扉を失うと、速さを上げて轢きに来る', () => {
    const { g, e, brood } = meet();
    kill(brood);
    for (const p of ['armR', 'armL'] as const) damagePart(e, p, 1e6, vec(0, 0, 1), []);
    const from = distXZ(e.pos, g.player.pos);
    const seen = run(g, 3.5);
    expect(from - distXZ(e.pos, g.player.pos)).toBeGreaterThan(28);
    expect(seen.some((k) => k.type === 'enemyFire')).toBe(false);
  });
});
