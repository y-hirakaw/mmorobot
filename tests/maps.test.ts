import { describe, expect, it } from 'vitest';
import maps from '../src/data/maps.json';
import { partMax } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { act, actions, applyLoadout, createGame, droneOn, launchDrone, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory, equip } from '../src/core/inventory';
import { vec } from '../src/core/math';
import { createWorld, floorAt, mapDef, PORTAL_RADIUS, type MapId } from '../src/core/world';

const ids = Object.keys(maps) as MapId[];
function run(g: Game, seconds: number, input: Partial<Input> = {}) {
  const events: GameEvent[] = [];
  for (let i = 0; i < seconds * 60; i++) events.push(...stepGame(g, { ...emptyInput(), ...input }, 1 / 60));
  return events;
}
const startAt = (map: MapId, x: number, z: number) => {
  const g = createGame(1, { ...createInventory(), place: { map, at: [x, z, 0] } });
  g.enemies = [];
  return g;
};

describe('マップのつながり', () => {
  it('移動先には帰りの移動ポイントがあり、着いた場所は安全に立てる', () => {
    for (const from of ids) {
      for (const p of mapDef(from).portals) {
        const back = mapDef(p.to).portals.find((k) => k.to === from)!;
        expect(back, `${p.to} から ${from}`).toBeDefined();
        const [x, z] = p.at;
        const gap = Math.hypot(x - back.x, z - back.z);
        expect(gap).toBeGreaterThan(PORTAL_RADIUS + 4);
        expect(Math.hypot(x, z)).toBeLessThan(mapDef(p.to).radius);
        expect(floorAt(createWorld(p.to), vec(x, 50, z))).toBe(0);
        // 着いた直後に襲われない
        for (const e of mapDef(p.to).groups) expect(Math.hypot(e.x - x, e.z - z), `${p.to} ${e.type}`).toBeGreaterThan(70);
      }
    }
  });
  it('街から歩いて、すべてのマップへ行ける', () => {
    const seen = new Set<MapId>(['town']);
    for (const id of seen) for (const p of mapDef(id).portals) seen.add(p.to);
    expect(seen.size).toBe(ids.length);
  });
  it('奥のマップほど敵が硬い', () => {
    const hp = (['waste', 'valley', 'graveyard'] as const).map((map) => {
      const g = createGame(1, { ...createInventory(), place: { map, at: [0, 0, 0] } });
      return partMax(g.enemies.find((e) => e.type === 'colossus')!, 'core');
    });
    expect(hp[1]).toBeGreaterThan(hp[0]);
    expect(hp[2]).toBeGreaterThan(hp[1]);
  });
});

describe('移動', () => {
  it('街の移動ポイントへ歩くと荒野に着き、そのまま立っていても戻されない', () => {
    const g = createGame();
    expect(g.map).toBe('town');
    const events = run(g, 3, { moveY: 1, boost: true });
    expect(events.filter((e) => e.type === 'travel')).toEqual([{ type: 'travel', map: 'waste' }]);
    expect(run(g, 2).some((e) => e.type === 'travel')).toBe(false);
  });
  it('街では撃てない', () => {
    expect(run(createGame(), 1, { fire: true }).some((e) => e.type === 'fire')).toBe(false);
  });
});

describe('帰還ポイント', () => {
  const site = mapDef('waste').site!;
  it('ジャンクが足りないと建たず、足りれば建って街と行き来できる', () => {
    const g = startAt('waste', site.x, site.z);
    expect(act(g, actions(g)[0])).toEqual([]);
    g.inv.cargo.junk = site.cost - 10;
    g.inv.junk = 25;
    expect(act(g, actions(g)[0])).toEqual([{ type: 'built', map: 'waste' }]);
    expect(g.inv.cargo.junk).toBe(0);
    expect(g.inv.junk).toBe(15);
    act(g, { do: 'home' });
    run(g, 0.1);
    expect(g.map).toBe('town');
    act(g, { do: 'warp', map: 'waste' });
    run(g, 0.1);
    expect(g.map).toBe('waste');
    expect(Math.hypot(g.player.pos.x - site.x, g.player.pos.z - site.z)).toBeLessThan(1);
  });
  it('建てていない場所へは街から飛べない', () => {
    const g = createGame();
    act(g, { do: 'warp', map: 'graveyard' });
    run(g, 0.1);
    expect(g.map).toBe('town');
  });
});

describe('ドローンの時間', () => {
  it('飛ばすと1機減り、時間が来ると切れ、街で補充される', () => {
    const g = startAt('waste', 0, 4);
    equip(g.inv, g.inv.parts.find((p) => p.item === 'head')!);
    applyLoadout(g);
    const { stock } = g.drone;
    expect(droneOn(g)).toBe(false);
    expect(launchDrone(g)).toBe(true);
    expect(launchDrone(g)).toBe(false);
    expect(g.drone.stock).toBe(stock - 1);
    expect(droneOn(g)).toBe(true);
    g.drone.left = 0.05;
    run(g, 0.2);
    expect(droneOn(g)).toBe(false);
    g.leaving = { map: 'town', at: [0, 0, 0] };
    run(g, 0.1);
    expect(g.drone.stock).toBe(stock);
  });
});
