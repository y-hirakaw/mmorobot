import { describe, expect, it } from 'vitest';
import type { GameEvent } from '../src/core/events';
import { createEnemy, damagePart, enemyDef, type PartId } from '../src/core/enemy';
import { createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory } from '../src/core/inventory';
import { distXZ, vec } from '../src/core/math';

const DT = 1 / 60;
const p = enemyDef({ type: 'cutter' }).special as unknown as Record<string, number>;
type Foe = Extract<GameEvent, { type: 'foe' }>;

function duel(z = 30, ...torn: PartId[]): Game {
  const g = createGame(1, { ...createInventory(), place: { map: 'waste', at: [0, 4, 0] } });
  g.world = { radius: 1000, blocks: [] };
  g.player.pos = vec();
  Object.assign(g.player, { hp: 1e7, maxHp: 1e7 });
  g.enemies = [createEnemy(0, 'cutter', 0, z, 0)];
  g.enemies[0].mode = 'fight';
  for (const t of torn) damagePart(g.enemies[0], t, 99999, vec(0, 0, 1), []);
  return g;
}
function run(g: Game, seconds: number, input: () => Partial<Input> = () => ({}), each: (c: Foe) => void = () => {}) {
  const cues: Foe[] = [];
  for (let i = 0; i < seconds * 60; i++) for (const ev of stepGame(g, { ...emptyInput(), ...input() }, DT)) if (ev.type === 'foe') {
    cues.push(ev);
    each(ev);
  }
  return cues;
}
const count = (list: Foe[], ...names: string[]) => list.filter((c) => names.includes(c.cue)).length;

describe('裁ち手', () => {
  it('刃があるうちは、踏み込んで斬るだけで、銃は畳んだまま', () => {
    const cues = run(duel(), 30);
    expect(count(cues, 'slash')).toBeGreaterThan(3);
    expect(count(cues, 'shot', 'draw', 'fade')).toBe(0);
  });
  it('踏み込む瞬間に横へ急加速すると外れる', () => {
    const g = duel();
    let dodge = 0;
    const cues = run(g, 40, () => ({ dash: dodge-- > 0, moveX: 1 }), (c) => { if (c.cue === 'rush') dodge = 2; });
    expect(count(cues, 'miss')).toBeGreaterThan(count(cues, 'slash'));
  });
  it('刃をもぐと、一度だけ銃を開き、そのあとは撃ち続ける', () => {
    const cues = run(duel(30, 'armR'), 30);
    expect(count(cues, 'rush', 'slash')).toBe(0);
    expect(count(cues, 'draw')).toBe(1);
    expect(count(cues, 'shot')).toBeGreaterThan(10);
  });
  it('刃をもがれたあと、床へもぐる。出る先は前もって示し、近くに出て、すぐには撃たない', () => {
    expect(count(run(duel(), 40), 'fade')).toBe(0);
    const g = duel(30, 'armR');
    let to: { x: number; z: number } | undefined;
    let seen = 0;
    let t = 0;
    let out = -1;
    for (let i = 0; i < 40 * 60; i++) {
      t += DT;
      for (const ev of stepGame(g, emptyInput(), DT)) if (ev.type === 'foe') {
        if (ev.cue === 'fade') {
          to = ev.to;
          expect(Math.hypot(ev.pos.x - to!.x, ev.pos.z - to!.z)).toBeLessThanOrEqual(p.most);
        }
        if (ev.cue === 'show') {
          seen++;
          out = t;
          expect(Math.hypot(ev.pos.x - to!.x, ev.pos.z - to!.z)).toBeLessThan(0.1);
        }
        if (ev.cue === 'shot' && out >= 0) {
          expect(t - out).toBeGreaterThan(p.show + 0.3);
          out = -1;
        }
      }
    }
    expect(seen).toBeGreaterThan(1);
    expect(seen).toBeLessThan(8);
  });
  it('脚をもぐと、床へもぐれない', () => {
    expect(count(run(duel(30, 'armR', 'legs'), 40), 'fade')).toBe(0);
  });
  it('両腕をもぐと、寄ってきて体当たりする', () => {
    const g = duel(30, 'armR', 'armL');
    run(g, 9);
    expect(distXZ(g.enemies[0].pos, g.player.pos)).toBeLessThan(12);
  });
});
