import { describe, expect, it } from 'vitest';
import { deal } from '../src/core/damage';
import { stepHeat } from '../src/core/heat';
import cfg from '../src/data/heat.json';
import type { GameEvent } from '../src/core/events';
import { createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory, dressUp, startBody, startPicks, type Picks } from '../src/core/inventory';
import { applyLoadout } from '../src/core/game';
import { mapDef } from '../src/core/world';

const land = (map: 'still' | 'graveyard' = 'still', picks: Partial<Picks> = {}, posts = false): Game => {
  const inv = createInventory();
  dressUp(inv, startBody(), { ...startPicks(), ...picks } as Picks);
  const g = createGame(3, { ...inv, place: { map, at: [0, -60, 0] } });
  // 熱に呼ばれる仕組みだけを見るので、持ち場の機械は除く
  if (map === 'still' && !posts) g.enemies = g.enemies.filter((e) => !mapDef(map).groups[e.group].stay);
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
  it('戦っている間は、冷えても帰らない。倒すと、代わりは降りてこない', () => {
    const g = land();
    run(g, 20, loud);
    const foe = awake(g)[0];
    for (const e of awake(g)) if (e !== foe) Object.assign(e, { mode: 'dead' });
    Object.assign(g.heat, { level: 0, gather: null });
    // 冷えきって12秒、斬り続ける
    for (let t = 0; t < 12; t += 1 / 60) {
      const events: GameEvent[] = [];
      deal(g, foe, 'core', 0.01, 'slash', { x: 0, y: 0, z: 1 }, events);
      stepHeat(g, 1 / 60, events);
    }
    expect(foe.mode).not.toBe('dead');
    Object.assign(foe, { mode: 'dead', respawn: 1 });
    run(g, 60);
    expect(awake(g)).toEqual([]);
  });
  it('大破すると、集まりかけの光も消えて、何も組み上がらない', () => {
    const g = land();
    Object.assign(g.heat, { level: 1, still: 0 });
    expect(run(g, 0.5).some((e) => e.type === 'heatGather')).toBe(true);
    g.player.down = 2;
    run(g, 1);
    expect(g.heat.gather).toBeNull();
    expect(awake(g)).toEqual([]);
  });
  it('まっすぐでも曲がりながらでも、走っている相手の後ろや足元には組み上がらない', () => {
    for (const input of [{ moveY: 1 }, { moveY: 1, boost: true }, { moveX: 1, boost: true }, { moveY: 1, boost: true, lookX: 0.03 }]) {
      const g = land();
      Object.assign(g.world, { blocks: [], radius: 1e5 });
      run(g, 2, () => input);
      Object.assign(g.heat, { level: 1, still: 0 });
      run(g, cfg.gather.time + cfg.rising, () => input);
      const foe = awake(g)[0];
      const { pos, yaw } = g.player;
      expect((foe.pos.x - pos.x) * Math.sin(yaw) + (foe.pos.z - pos.z) * Math.cos(yaw), JSON.stringify(input)).toBeGreaterThan(12);
    }
  });
  it('持ち場の機械は初めから居る。冷えていれば近くまで寄れ、熱いと遠くから気づかれる', () => {
    const near = (level: number, z: number) => {
      const g = land('still', {}, true);
      expect(awake(g).length).toBeGreaterThan(12);
      Object.assign(g.player.pos, { x: 0, z: -92 - z });
      for (let i = 0; i < 20; i++) {
        g.heat.level = level;
        stepGame(g, emptyInput(), 1 / 60);
      }
      return awake(g).some((e) => e.mode === 'fight');
    };
    expect(near(0, 40)).toBe(false);
    expect(near(0, 24)).toBe(true);
    expect(near(0.6, 60)).toBe(true);
  });
  it('持ち場の機械は、冷えると見失って戻り、倒されても離れれば床から組み直される', () => {
    const g = land('still', {}, true);
    const e = awake(g)[0];
    Object.assign(g.player.pos, { x: 0, z: e.home.z - 50 });
    Object.assign(e, { mode: 'fight' });
    run(g, cfg.calm.time + 1);
    expect(e.mode).not.toBe('fight');
    expect(e.mode).not.toBe('dead');
    Object.assign(e, { mode: 'dead', respawn: 2 });
    const ev = run(g, 2.5);
    expect(ev.some((k) => k.type === 'enemySpawn' && k.enemy === e.id)).toBe(true);
    expect(e.under).toBeGreaterThan(0);
  });
  it('ほかの土地では、熱は溜まらず、敵も初めから居る', () => {
    const g = land('graveyard');
    expect(awake(g).length).toBeGreaterThan(3);
    run(g, 3, loud);
    expect(g.heat.level).toBe(0);
  });
});
