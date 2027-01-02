import { describe, expect, it } from 'vitest';
import cfg from '../src/data/streak.json';
import { act, actions, createGame, lapAgain, stepGame, type Game } from '../src/core/game';
import { createEnemy } from '../src/core/enemy';
import { emptyInput } from '../src/core/input';
import { createInventory, deserialize, serialize } from '../src/core/inventory';
import { dropFromKill } from '../src/core/loot';
import { makeRng } from '../src/core/math';
import { lapGain, lapLuck, laps, mayLap } from '../src/core/streak';
import { isLair, mapDef, type MapId } from '../src/core/world';
import maps from '../src/data/maps';

const step = (g: Game, n = 1) => { for (let i = 0; i < n; i++) stepGame(g, emptyInput(), 1 / 60); };
function lair(map: MapId = 'foundry'): Game {
  const g = createGame(5, { ...createInventory(), place: { map, at: [0, -30, 0] } });
  Object.assign(g.player, { hp: 1e6, maxHp: 1e6 });
  return g;
}
function win(g: Game) {
  const boss = g.enemies.find((e) => e.once)!;
  Object.assign(boss, { mode: 'dead', respawn: Infinity });
  g.inv.place.felled = true;
}

describe('ダンジョンの連続周回', () => {
  it('主を倒した部屋から、入口へ戻ってもう1周できる。主と敵が戻り、率が上がる', () => {
    const g = lair();
    expect(actions(g).some((a) => a.do === 'again')).toBe(false);
    win(g);
    expect(act(g, { do: 'again' })).toEqual([{ type: 'lapAsk', next: cfg.step, left: 0 }]);
    lapAgain(g);
    step(g);
    expect([g.map, laps(g.inv), g.inv.place.felled]).toEqual(['works', 1, undefined]);
    expect(lapLuck(g.inv)).toBeCloseTo(1 + cfg.step);
    g.leaving = { map: 'foundry', at: [0, -34, 0] };
    step(g);
    expect(g.enemies.find((e) => e.once)!.mode).not.toBe('dead');
    expect(laps(g.inv)).toBe(1);
  });
  it('検め台からは、鳴り町側の入口（受け口）へ戻る。形は選び直し、主と敵が戻る', () => {
    const g = lair('proof');
    win(g);
    expect(actions(g).some((a) => a.do === 'again')).toBe(true);
    lapAgain(g);
    step(g);
    expect([g.map, laps(g.inv), g.inv.place.felled]).toEqual(['lane', 1, undefined]);
    expect(['a', 'b']).toContain(g.inv.place.pattern);
    g.leaving = { map: 'proof', at: [0, -45, 0] };
    step(g);
    expect(g.enemies.find((e) => e.once)!.mode).not.toBe('dead');
  });
  it('主を倒す前は、もう1周できない', () => {
    const g = lair();
    lapAgain(g);
    step(g);
    expect([g.map, laps(g.inv)]).toEqual(['foundry', 0]);
  });
  it('外へ出るか、大破するか、街へ帰ると途切れる。開き直しても続く', () => {
    const go = (to: { map: MapId; at: number[] }) => {
      const g = lair();
      g.inv.place.laps = 3;
      g.leaving = to;
      step(g);
      return laps(g.inv);
    };
    expect(go({ map: 'works', at: [0, 43, 3.14] })).toBe(3);
    expect(go({ map: 'waste', at: [224, -10, -1.57] })).toBe(0);
    expect(go({ map: 'town', at: [0, 0, 0] })).toBe(0);
    const g = lair();
    g.inv.place.laps = 2;
    expect(laps(createGame(1, deserialize(serialize(g.inv))!).inv)).toBe(2);
    Object.assign(g.player, { hp: 0, down: 0.02 });
    step(g, 4);
    expect([g.map, laps(g.inv)]).toEqual(['town', 0]);
  });
  it('上がり方は決めた周で止まる', () => {
    const at = (n: number) => lapGain({ place: { map: 'works', at: [], laps: n } });
    expect(at(0)).toEqual({ now: 0, next: cfg.step });
    expect(at(cfg.max).now).toBeCloseTo(cfg.step * cfg.max);
    expect(at(cfg.max + 9).next).toBeCloseTo(cfg.step * cfg.max);
  });
  it('3周目で2倍、5周目で3倍になり、そこで止まる', () => {
    expect([0, 1, 2, 3, 4, 5].map((n) => lapLuck({ place: { map: 'works', at: [], laps: n } }))).toEqual([1, 1.5, 2, 2.5, 3, 3]);
  });
  it('率が3倍なら、主のレアは必ず3つ落ちる', () => {
    const inv = { ...createInventory(), place: { map: 'foundry' as const, at: [0, 0, 0], laps: cfg.max } };
    const boss = createEnemy(0, mapDef('foundry').groups.find((k) => k.once)!.type as never, 0, 0);
    for (let i = 1; i < 20; i++) expect(dropFromKill(boss, inv, makeRng(i)).filter((l) => l.kind === 'part').length).toBeGreaterThanOrEqual(3);
  });
  it('主の居るどのダンジョンでも、もう1周できる', () => {
    for (const map of (Object.keys(maps) as MapId[]).filter((id) => isLair(id) && !mapDef(id).trial)) expect(mayLap({ place: { map, at: [], felled: true } }), map).toBe(true);
  });
});
