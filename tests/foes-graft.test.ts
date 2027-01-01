import { describe, expect, it } from 'vitest';
import type { GameEvent } from '../src/core/events';
import { createEnemy, damagePart, enemyDef, type PartId } from '../src/core/enemy';
import { createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory } from '../src/core/inventory';
import { distXZ, vec } from '../src/core/math';

const DT = 1 / 60;
const p = enemyDef({ type: 'graft' }).special as unknown as Record<string, number>;

function duel(z = 30, ...torn: PartId[]): Game {
  const g = createGame(1, { ...createInventory(), place: { map: 'waste', at: [0, 4, 0] } });
  g.world = { radius: 1000, blocks: [] };
  g.player.pos = vec();
  Object.assign(g.player, { hp: 1e7, maxHp: 1e7 });
  g.enemies = [createEnemy(0, 'graft', 0, z, 0)];
  g.enemies[0].mode = 'fight';
  for (const t of torn) damagePart(g.enemies[0], t, 99999, vec(0, 0, 1), []);
  return g;
}
type Foe = Extract<GameEvent, { type: 'foe' }>;
function run(g: Game, seconds: number, input: (g: Game) => Partial<Input> = () => ({}), each: (g: Game, c: Foe) => void = () => {}) {
  const cues: Foe[] = [];
  for (let i = 0; i < seconds * 60; i++) {
    for (const ev of stepGame(g, { ...emptyInput(), ...input(g) }, DT)) if (ev.type === 'foe') {
      cues.push(ev);
      each(g, ev);
    }
  }
  return cues;
}
const count = (list: Foe[], ...names: string[]) => list.filter((c) => names.includes(c.cue)).length;

describe('継ぎ武者', () => {
  it('砲を後ろへ回す前ぶれのあと、反動で飛び込んで斬る', () => {
    const g = duel();
    let t = 0;
    let wind = 0;
    let gap = Infinity;
    let top = 0;
    const cues: string[] = [];
    for (let i = 0; i < 20 * 60; i++) {
      t += DT;
      for (const ev of stepGame(g, emptyInput(), DT)) if (ev.type === 'foe') {
        cues.push(ev.cue);
        if (ev.cue === 'wind') wind = t;
        if (ev.cue === 'blow') gap = Math.min(gap, t - wind);
      }
      top = Math.max(top, Math.hypot(g.enemies[0].vel.x, g.enemies[0].vel.z));
    }
    expect(cues).toContain('slash');
    expect(gap).toBeGreaterThan(p.wind - 0.05);
    expect(top).toBeGreaterThan(90);
  });
  it('撃つのも飛び込むのも同じ弾を使い、3発で装填に入って止まる', () => {
    const g = duel();
    let used = 0;
    let loads = 0;
    run(g, 40, undefined, (_, c) => {
      if (c.cue === 'shot' || c.cue === 'blow') used++;
      if (c.cue === 'load') {
        expect(used).toBe(p.shells);
        used = 0;
        loads++;
      }
    });
    expect(loads).toBeGreaterThan(1);
  });
  it('飛び込む瞬間に横へ急加速すると外れる', () => {
    const g = duel();
    let dodge = 0;
    const cues = run(g, 40, () => ({ dash: dodge-- > 0, moveX: 1 }), (_, c) => { if (c.cue === 'blow') dodge = 2; });
    expect(count(cues, 'miss')).toBeGreaterThan(count(cues, 'slash'));
  });
  it('砲をもぐと、撃たず、反動の踏み込みも装填も無くなり、遅い踏み込みだけになる', () => {
    const cues = run(duel(20, 'armL'), 25);
    expect(count(cues, 'shot', 'blow', 'load')).toBe(0);
    expect(count(cues, 'dash')).toBeGreaterThan(0);
  });
  it('剣をもぐと、踏み込まずに撃つだけになる', () => {
    const cues = run(duel(20, 'armR'), 25);
    expect(count(cues, 'blow', 'slash', 'dash')).toBe(0);
    expect(count(cues, 'shot')).toBeGreaterThan(1);
  });
  it('溜めている間に砲をもぐと、飛び込みが止まる', () => {
    const g = duel();
    let torn = 0;
    const cues = run(g, 12, undefined, (k, c) => {
      if (c.cue !== 'wind' || torn++) return;
      damagePart(k.enemies[0], 'armL', 99999, vec(0, 0, 1), []);
    });
    expect(torn).toBeGreaterThan(0);
    expect(count(cues, 'blow')).toBe(0);
    expect(count(cues, 'ease')).toBeGreaterThan(0);
  });
  it('両腕を失っても、寄ってきて体当たりする', () => {
    const g = duel(30, 'armR', 'armL');
    run(g, 9);
    expect(distXZ(g.enemies[0].pos, g.player.pos)).toBeLessThan(12);
  });
});
