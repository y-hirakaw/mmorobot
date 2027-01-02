import { describe, expect, it, vi } from 'vitest';
import type { Inventory } from '../src/core/inventory';
import type { MapDef, MapId } from '../src/core/world';

/**
 * ダンジョンの形（docs/memo/dungeon-patterns.md）。
 * 本番の土地に形が無くても確かめられるよう、2部屋と主の部屋の、小さな試しのダンジョンをここだけで足す
 */
const plain = (def: object) => ({
  name: '試し', seed: 1, radius: 60, clusters: 0, blocksPerCluster: [0, 0], blockHalfSize: [1, 1], blockHeight: [1, 1], ceiling: 30, dungeon: 'trialDeep',
  power: { grade: 2, hp: 1, damage: 1, roll: 0 }, look: { haze: '#000000', sky: '#000000', ground: '#000000' }, groups: [], portals: [], ...def,
});
const wall = (x: number, z: number) => ({ kind: 'wall', x, z, hx: 8, hz: 2, h: 30 });
vi.mock('../src/data/maps', async (real) => ({
  default: {
    ...(await real<{ default: object }>()).default,
    deepA: plain({
      chart: [50, 50],
      groups: [{ type: 'hound', x: 0, z: 0, count: 2 }],
      buildings: [wall(-30, 0)],
      belts: [{ x: 40, z: 0, hx: 3, hz: 10, vz: 2 }],
      portals: [{ x: 0, z: -50, to: 'waste', at: [0, 0, 0] }, { x: 0, z: 50, to: 'deepB', at: [0, -38, 0] }],
      patterns: {
        a: { buildings: [wall(20, 10)], groups: [{ type: 'mortar', x: 30, z: 20, count: 1 }], belts: [{ x: -40, z: 0, hx: 3, hz: 10, vz: 5 }] },
        b: { buildings: [wall(-20, 10), wall(20, -10)], groups: [{ type: 'mortar', x: -30, z: 20, count: 2 }, { type: 'warden', x: 30, z: 20, count: 1 }], belts: [{ x: -40, z: 0, hx: 3, hz: 10, vz: -5 }] },
      },
    }),
    deepB: plain({
      portals: [{ x: 0, z: -50, to: 'deepA', at: [0, 38, 3.14] }, { x: 0, z: 50, to: 'deepEnd', at: [0, -38, 0] }],
      patterns: { a: { groups: [{ type: 'hornet', x: 0, z: 0, count: 1 }] }, b: { groups: [{ type: 'hornet', x: 0, z: 0, count: 3 }] } },
    }),
    deepEnd: plain({ groups: [{ type: 'kiln', x: 0, z: 0, count: 1, once: true }], portals: [{ x: 0, z: -50, to: 'deepB', at: [0, 38, 3.14] }] }),
  },
}));

const { default: maps } = await import('../src/data/maps');
const { carryAt } = await import('../src/core/belts');
const { foesIn, LANDS, patternAt } = await import('../src/core/atlas');
const { act, createGame, startAt, stepGame } = await import('../src/core/game');
const { emptyInput } = await import('../src/core/input');
const { createInventory, deserialize, serialize } = await import('../src/core/inventory');
const { vec } = await import('../src/core/math');
const { collide, createWorld, floorAt, formsOf, isLair, mapDef, patternsOf } = await import('../src/core/world');
const { default: player } = await import('../src/data/player.json');

type Game = ReturnType<typeof createGame>;
const land = (id: string) => id as MapId;
const go = (g: Game, map: string, at = [0, -38, 0]) => {
  g.leaving = { map: land(map), at };
  stepGame(g, emptyInput(), 1 / 60);
  return g.inv.place.pattern;
};
/** 外から何度も入り直して、その形にする */
const until = (g: Game, want: string) => {
  for (let i = 0; i < 99; i++) {
    go(g, 'waste', [0, 0, 0]);
    if (go(g, 'deepA') === want) return;
  }
  throw new Error(`${want} が出ない`);
};
const count = (g: Game, type: string) => g.enemies.filter((e) => e.type === type).length;

describe('ダンジョンの形を選ぶ', () => {
  it('入り直すと選び直し、どちらの形も、かたよらずに出る', () => {
    const g = createGame(7);
    const got = Array.from({ length: 200 }, () => {
      const p = go(g, 'deepA')!;
      expect(go(g, 'waste', [0, 0, 0])).toBeUndefined();
      return p;
    });
    expect(new Set(got)).toEqual(new Set(['a', 'b']));
    expect(got.filter((p) => p === 'a').length).toBeGreaterThan(70);
    expect(got.filter((p) => p === 'a').length).toBeLessThan(130);
  });
  it('選ばれた形の壁、敵、帯だけが、共通の物に足される', () => {
    const g = createGame(1);
    for (const [form, mortars, vz] of [['a', 1, 5], ['b', 2, -5]] as const) {
      until(g, form);
      expect([count(g, 'hound'), count(g, 'mortar'), count(g, 'warden')]).toEqual([2, mortars, mortars - 1]);
      expect(g.world.blocks).toHaveLength(1 + mortars);
      expect(carryAt(g.world.belts, { x: -40, y: 0, z: 0 })).toBe(vz);
      expect(carryAt(g.world.belts, { x: 40, y: 0, z: 0 })).toBe(2);
    }
  });
  it('中を行き来しても、主の部屋から戻っても、同じ形のまま', () => {
    const g = createGame(3);
    for (const form of ['a', 'b']) {
      until(g, form);
      for (const m of ['deepB', 'deepA', 'deepB', 'deepEnd', 'deepB', 'deepEnd', 'deepB', 'deepA']) expect(go(g, m), m).toBe(form);
      go(g, 'deepB');
      expect(count(g, 'hornet')).toBe(form === 'a' ? 1 : 3);
    }
  });
  it('大破して街へ戻されると、次に入った時に選び直す', () => {
    const g = createGame(5);
    const seen = new Set<string>();
    for (let n = 0; n < 12; n++) {
      seen.add(go(g, 'deepA')!);
      Object.assign(g.player, { hp: 0, down: 0.01 });
      for (let i = 0; i < 600 && g.map !== 'town'; i++) stepGame(g, emptyInput(), 1 / 60);
      expect(g.map).toBe('town');
      expect(g.inv.place.pattern).toBeUndefined();
      Object.assign(g.player, { hp: g.player.maxHp, down: 0 });
    }
    expect(seen.size).toBe(2);
  });
  it('主を倒した印と一緒に残り、外へ出ると両方消える', () => {
    const g = createGame(3);
    until(g, 'b');
    go(g, 'deepEnd');
    g.inv.place.felled = true;
    go(g, 'deepB');
    expect(g.inv.place).toMatchObject({ felled: true, pattern: 'b' });
    go(g, 'deepEnd');
    act(g, { do: 'home' });
    stepGame(g, emptyInput(), 1 / 60);
    expect(g.inv.place).toEqual({ map: 'town', at: mapDef('town').arrive });
  });
  it('形を指定して入れる（撮影の道具が使う）', () => {
    const g = createGame(1);
    for (const pattern of ['b', 'a', 'b']) {
      startAt(g, { map: land('deepA'), at: [0, -38, 0], pattern });
      expect(g.inv.place.pattern).toBe(pattern);
    }
  });
});

describe('ダンジョンの形の保存', () => {
  const reload = (inv: Inventory, seed: number) => createGame(seed, deserialize(serialize(inv))!);
  it('開き直しても同じ形。主の部屋で開き直しても、前の部屋の形を覚えている', () => {
    const g = createGame(3);
    for (const form of ['a', 'b']) for (const m of ['deepA', 'deepB', 'deepEnd']) {
      until(g, form);
      go(g, m);
      for (let seed = 1; seed < 9; seed++) {
        const again = reload(g.inv, seed);
        expect(again.inv.place).toEqual(g.inv.place);
        expect(again.enemies.map((e) => [e.type, e.home.x, e.home.z])).toEqual(g.enemies.map((e) => [e.type, e.home.x, e.home.z]));
        expect(go(again, 'deepB')).toBe(form);
      }
    }
  });
  it('形ができる前の保存と、もう無い形の保存は、選び直して読む', () => {
    for (const pattern of [undefined, 'z', 'constructor', 3, null]) {
      const seen = new Set<unknown>();
      for (let seed = 1; seed < 20; seed++) {
        const inv = Object.assign(createInventory(), { place: { map: land('deepB'), at: [0, -38, 0], felled: true, pattern } }) as Inventory;
        const g = reload(inv, seed);
        expect(g.inv.place.felled).toBe(true);
        seen.add(g.inv.place.pattern);
      }
      expect(seen, String(pattern)).toEqual(new Set(['a', 'b']));
    }
  });
});

describe('形の無い土地', () => {
  it('形の印が付かず、乱数も引かない', () => {
    for (const id of ['town', 'waste', 'still', 'yard', 'works', 'gap'].map(land).filter((m) => !patternsOf(m).length)) {
      let drawn = 0;
      const g = createGame(1);
      const { rng } = g;
      g.rng = () => (drawn++, rng());
      startAt(g, { map: id, at: [0, 0, 0], pattern: 'a' });
      expect(g.inv.place, id).toEqual({ map: id, at: [0, 0, 0] });
      expect(drawn, id).toBe(0);
      expect(formsOf(id), id).toEqual([mapDef(id)]);
    }
  });
});

describe('手帳', () => {
  it('すべての形の敵を載せ、数はいちばん多い形の数にする', () => {
    expect(LANDS).toEqual(expect.arrayContaining(['deepA', 'deepB', 'deepEnd']));
    const of = (pattern?: string) => Object.fromEntries(foesIn(land('deepA'), pattern).map((f) => [f.type, [f.count, f.spots.length]]));
    expect(of()).toEqual({ hound: [2, 1], mortar: [2, 2], warden: [1, 1] });
    expect(of('a')).toEqual({ hound: [2, 1], mortar: [1, 1] });
    expect(of('b')).toEqual({ hound: [2, 1], mortar: [2, 1], warden: [1, 1] });
  });
  it('地図は、中に居る間だけ、いまの形を描く', () => {
    const g = createGame(1);
    until(g, 'b');
    expect(patternAt(g.inv, land('deepB'))).toBe('b');
    expect(patternAt(g.inv, land('works'))).toBeUndefined();
    go(g, 'waste', [0, 0, 0]);
    expect(patternAt(g.inv, land('deepB'))).toBeUndefined();
  });
});

/** 形の書き方の決まり。破っている所を文で返す */
function faults(all: Record<string, MapDef>): string[] {
  const out: string[] = [];
  const lair = (m: MapDef) => m.groups.some((g) => g.once);
  for (const [id, m] of Object.entries(all)) {
    const names = Object.keys(m.patterns ?? {});
    if (m.patterns && !m.dungeon) out.push(`${id}：ダンジョンでないのに形がある`);
    if (m.patterns && lair(m)) out.push(`${id}：主の部屋に形がある`);
    if (m.patterns && (names.length < 2 || names.length > 3)) out.push(`${id}：形は2つか3つ`);
    if (Object.values(m.patterns ?? {}).some((p) => p.groups?.some((g) => g.once))) out.push(`${id}：主を形の中に書いている`);
    for (const [other, k] of Object.entries(all)) {
      if (!m.dungeon || other <= id || k.dungeon !== m.dungeon || lair(m) || lair(k)) continue;
      if (names.sort().join() !== Object.keys(k.patterns ?? {}).sort().join()) out.push(`${id} と ${other}：形の名前がそろっていない`);
    }
  }
  return out;
}

describe('形の書き方', () => {
  const real = maps as unknown as Record<string, MapDef>;
  it('同じダンジョンの土地は、主の部屋を除いて同じ名前の形を持つ', () => expect(faults(real)).toEqual([]));
  it('決まりを破ると見つかる', () => {
    const { deepA, deepB, deepEnd, waste } = real;
    const { a, b } = deepB.patterns!;
    const bad = (m: Record<string, MapDef>) => faults({ deepA, deepB, deepEnd, ...m });
    expect(bad({ deepB: { ...deepB, patterns: { a, c: b } } })).toHaveLength(1);
    expect(bad({ deepB: { ...deepB, patterns: undefined } })).toHaveLength(1);
    expect(bad({ deepEnd: { ...deepEnd, patterns: { a, b } } })).toHaveLength(1);
    expect(bad({ waste: { ...waste, patterns: { a, b } } })).toHaveLength(1);
    expect(faults({ deepA: { ...deepA, patterns: { a } } })).toHaveLength(1);
    expect(faults({ deepA: { ...deepA, patterns: { a, b: { groups: [{ type: 'kiln', x: 0, z: 0, count: 1, once: true }] } } } })).toHaveLength(1);
  });

  const rooms = (Object.keys(maps) as MapId[]).filter((id) => mapDef(id).dungeon);
  const each = rooms.flatMap((id) => (Object.keys(mapDef(id).patterns ?? {}).length ? Object.keys(mapDef(id).patterns!) : [undefined]).map((p) => [id, p] as const));
  it.each(each)('%s の形 %s：着く所、敵、出口が壁に埋もれず、入口からすべての出口まで歩ける', (id, pattern) => {
    const w = createWorld(id, pattern);
    const { groups, portals, radius } = mapDef(id, pattern);
    const spots = rooms.concat(land('waste'), land('brine')).flatMap((m) => mapDef(m).portals.filter((p) => p.to === id).map((p) => ({ x: p.at[0], z: p.at[1] })));
    for (const p of [...groups, ...portals, ...spots]) expect(floorAt(w, vec(p.x, 50, p.z)), `${p.x},${p.z}`).toBe(0);
    // 1mのマス目で、機体の太さのまま押し戻されずに立てる所をたどる
    const free = (x: number, z: number) => {
      const at = vec(x, 0, z);
      collide(w, at, vec(), player.radius);
      return Math.hypot(at.x - x, at.z - z) < 1e-6;
    };
    const [from] = spots.length ? spots : portals;
    const seen = new Set([`${Math.round(from.x)},${Math.round(from.z)}`]);
    for (const key of seen) {
      const [x, z] = key.split(',').map(Number);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (Math.hypot(x + dx, z + dz) <= radius && !seen.has(`${x + dx},${z + dz}`) && free(x + dx, z + dz)) seen.add(`${x + dx},${z + dz}`);
    }
    for (const p of portals) expect(seen.has(`${Math.round(p.x)},${Math.round(p.z)}`), `${p.to} への出口`).toBe(true);
  });
  it('主の部屋は、どの形から来ても同じ', () => {
    for (const id of rooms.filter(isLair)) for (const p of patternsOf(id)) expect(mapDef(id, p)).toBe(mapDef(id));
  });
});
