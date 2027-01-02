import { describe, expect, it } from 'vitest';
import maps from '../src/data/maps';
import { partMax } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { act, actions, applyLoadout, createGame, droneOn, dronesLeft, launchDrone, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory, equip } from '../src/core/inventory';
import { vec } from '../src/core/math';
import { createWorld, doorOf, floorAt, formsOf, mapDef, PORTAL_RADIUS, roofAt, SHOP_IDS, type MapId } from '../src/core/world';

const ids = (Object.keys(maps) as MapId[]).filter((id) => !mapDef(id).trial);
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

describe('フィールドの広さ', () => {
  it('どのフィールドも十分に広く、端の壁より先へは進めない（本人）', () => {
    for (const id of ids.filter((k) => !mapDef(k).safe && !mapDef(k).ceiling)) {
      const { radius } = mapDef(id);
      expect(radius, id).toBeGreaterThanOrEqual(240);
      const g = startAt(id, 0, radius - 6);
      // 東西南北のどちらへ押しても、外へ出ない
      for (const yaw of [0, 1.57, 3.14, 4.71]) {
        const at = vec(Math.sin(yaw) * (radius - 6), 0, Math.cos(yaw) * (radius - 6));
        Object.assign(g.player, { yaw, vel: vec() });
        Object.assign(g.player.pos, at);
        run(g, 2, { moveY: 1 });
        expect(Math.hypot(g.player.pos.x, g.player.pos.z), `${id} の向き ${yaw}`).toBeLessThanOrEqual(radius + 0.01);
      }
    }
  });
});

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
        // 着いた直後に襲われない。狭い屋内では、構える間だけ取る
        const far = mapDef(p.to).ceiling ? 22 : 70;
        for (const e of formsOf(p.to).flatMap((d) => d.groups)) expect(Math.hypot(e.x - x, e.z - z), `${p.to} ${e.type}`).toBeGreaterThan(far);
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
    const g = startAt('town', 0, -6);
    const events = run(g, 3, { moveY: 1, boost: true });
    expect(events.filter((e) => e.type === 'travel')).toEqual([{ type: 'travel', map: 'waste' }]);
    expect(run(g, 2).some((e) => e.type === 'travel')).toBe(false);
  });
  it('施設の扉の前でだけ入れて、待っている機体や壁に重ならない', () => {
    for (const id of SHOP_IDS) {
      const d = doorOf(id);
      const g = startAt('town', d.x, d.z);
      run(g, 0.3);
      expect(Math.hypot(g.player.pos.x - d.x, g.player.pos.z - d.z), id).toBeLessThan(1.5);
      expect(act(g, actions(g)[0])).toEqual([{ type: 'enterShop', shop: id }]);
      for (const [x, z] of mapDef('town').berth!.at) expect(Math.hypot(x - d.x, z - d.z), id).toBeGreaterThan(5);
    }
    // 通りの真ん中では、何も出ない
    expect(actions(startAt('town', 0, 34)).filter((a) => a.do === 'enter')).toEqual([]);
  });
  it('街の建物は重ならず、幕の外へは飛び出せない', () => {
    const { blocks } = createWorld('town');
    blocks.forEach((a, i) => blocks.slice(i + 1).forEach((b) => expect(Math.abs(a.x - b.x) >= a.hx + b.hx || Math.abs(a.z - b.z) >= a.hz + b.hz, `${a.kind} ${a.x},${a.z} と ${b.kind} ${b.x},${b.z}`).toBe(true)));
    const g = startAt('town', 0, 20);
    g.player.pos.y = 90;
    run(g, 0.1);
    expect(g.player.pos.y).toBeLessThan(roofAt(g.world, 20));
  });
  it('街では撃てない', () => {
    expect(run(createGame(), 1, { fire: true }).some((e) => e.type === 'fire')).toBe(false);
  });
});

describe('帰還ポイント', () => {
  const site = mapDef('waste').site!;
  it('通貨が足りないと建たず、足りれば建って街と行き来できる', () => {
    const g = startAt('waste', site.x, site.z);
    expect(act(g, actions(g)[0])).toEqual([]);
    g.inv.money = site.cost + 15;
    expect(act(g, actions(g)[0])).toEqual([{ type: 'built', map: 'waste' }]);
    expect(g.inv.money).toBe(15);
    act(g, { do: 'home' });
    run(g, 0.1);
    expect(g.map).toBe('town');
    // 着いた所では行き先を出さず、飛ぶ場所に入ると出る
    expect(actions(g).some((a) => a.do === 'warp')).toBe(false);
    Object.assign(g.player.pos, mapDef('town').hub);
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
  it('所持品から1機使い、切れると次へ替わり、無くなると消える。街に居る間は減らない', () => {
    const g = startAt('waste', 0, 4);
    equip(g.inv, g.inv.parts.find((p) => p.item === 'head')!);
    applyLoadout(g);
    g.inv.cargo.supplies.drone = 2;
    expect(droneOn(g)).toBe(false);
    expect(launchDrone(g)).toBe(true);
    expect(launchDrone(g)).toBe(false);
    expect(dronesLeft(g)).toBe(1);
    expect(g.drone.left).toBe(180);
    g.drone.left = 0.05;
    run(g, 0.2);
    expect(droneOn(g)).toBe(true);
    expect(dronesLeft(g)).toBe(0);
    g.drone.left = 0.05;
    run(g, 0.2);
    expect(droneOn(g)).toBe(false);
    expect(launchDrone(g)).toBe(false);
    g.drone.left = 50;
    g.leaving = { map: 'town', at: [0, 0, 0] };
    run(g, 1);
    expect(g.drone.left).toBeGreaterThan(49);
  });
});
