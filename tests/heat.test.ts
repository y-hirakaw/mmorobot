import { describe, expect, it } from 'vitest';
import cfg from '../src/data/heat.json';
import type { GameEvent } from '../src/core/events';
import { createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory, dressUp, startBody, startPicks, type Picks } from '../src/core/inventory';
import { applyLoadout } from '../src/core/game';

const land = (map: 'still' | 'graveyard' = 'still', picks: Partial<Picks> = {}): Game => {
  const inv = createInventory();
  dressUp(inv, startBody(), { ...startPicks(), ...picks } as Picks);
  const g = createGame(3, { ...inv, place: { map, at: [0, -60, 0] } });
  applyLoadout(g);
  Object.assign(g.player, { hp: 1e7, maxHp: 1e7 });
  return g;
};
function run(g: Game, seconds: number, input: (t: number) => Partial<Input> = () => ({})) {
  const out: GameEvent[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) out.push(...stepGame(g, { ...emptyInput(), ...input(t) }, 1 / 60));
  return out;
}
const awake = (g: Game) => g.enemies.filter((e) => e.mode !== 'dead');
/** 円を描いて走る。板に当たらないよう、向きを変え続ける */
const loud = (t: number): Partial<Input> => ({ fire: true, boost: t % 3 < 2, moveY: 1, lookX: 0.03 });

describe('熱で気づかれる', () => {
  it('歩いているだけなら、いつまでも何も来ない', () => {
    const g = land();
    expect(awake(g)).toEqual([]);
    const ev = run(g, 60, (t) => ({ moveY: 1, lookX: 0.03, moveX: Math.sin(t) }));
    expect(ev.some((e) => e.type === 'heatGather')).toBe(false);
    expect(g.heat.level).toBe(0);
  });
  it('撃って走ると気づかれ、知らせと前ぶれのあとに、板に埋もれない所へ組み上がる', () => {
    const g = land();
    const ev = run(g, 20, loud);
    const at = (type: GameEvent['type']) => ev.findIndex((e) => e.type === type);
    expect(at('heatNotice')).toBeGreaterThanOrEqual(0);
    expect(at('heatGather')).toBeGreaterThan(at('heatNotice'));
    expect(at('enemySpawn')).toBeGreaterThan(at('heatGather'));
    const e = awake(g)[0];
    expect(g.world.blocks.every((b) => Math.abs(e.home.x - b.x) > b.hx + 5 || Math.abs(e.home.z - b.z) > b.hz + 5)).toBe(true);
  });
  it('冷ますと、追ってきた機械は床へ戻る', () => {
    const g = land();
    run(g, 20, loud);
    expect(awake(g).length).toBeGreaterThan(0);
    const ev = run(g, 30);
    expect(ev.some((e) => e.type === 'enemySink')).toBe(true);
    expect(awake(g)).toEqual([]);
  });
  it('刃だけで戦えば、撃つより熱くならない', () => {
    const hot = (armR: 'sword' | 'smg') => {
      const g = land('still', { armR, armL: 'axe' } as Partial<Picks>);
      run(g, 5, () => ({ fire: true }));
      return g.heat.level;
    };
    expect(hot('smg')).toBeGreaterThan(0.3);
    expect(hot('sword')).toBe(0);
  });
  it('一度に来るのは、土地に書いた数まで。続けて来るときも間が空く', () => {
    const g = land();
    const gathers: number[] = [];
    for (let t = 0; t < 90; t += 1 / 60) for (const e of stepGame(g, { ...emptyInput(), ...loud(t) }, 1 / 60)) if (e.type === 'heatGather') gathers.push(t);
    expect(awake(g).length).toBeLessThanOrEqual(3);
    for (let i = 1; i < gathers.length; i++) expect(gathers[i] - gathers[i - 1]).toBeGreaterThan(cfg.gather.gap);
  });
  it('ほかの土地では、熱は溜まらず、敵も初めから居る', () => {
    const g = land('graveyard');
    expect(awake(g).length).toBeGreaterThan(3);
    run(g, 3, loud);
    expect(g.heat.level).toBe(0);
  });
});
