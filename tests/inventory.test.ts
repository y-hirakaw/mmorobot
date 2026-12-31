import { describe, expect, it } from 'vitest';
import drops from '../src/data/drops.json';
import playerCfg from '../src/data/player.json';
import { createEnemy, ENEMIES, type EnemyType } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { act, actions, applyLoadout, createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import {
  cargoWeight, chipDef, createInventory, deriveStats, deserialize, equip, insertChip, itemDef, loseCargo, removeChip, rollPart, sell, sellMats, sellSpares, serialize, upgrade,
  type ChipId, type ItemId,
} from '../src/core/inventory';
import { dropFromKill, dropFromPart, type LootContent } from '../src/core/loot';
import { wear } from '../src/core/storage';
import { matPrice, matTotal } from '../src/core/materials';
import { makeRng, vec } from '../src/core/math';

function run(g: Game, seconds: number, input: Partial<Input> = {}) {
  const events: GameEvent[] = [];
  for (let i = 0; i < seconds * 60; i++) events.push(...stepGame(g, { ...emptyInput(), ...input }, 1 / 60));
  return events;
}
const give = (g: Game, item: ItemId, chips: ChipId[] = []) => {
  const p = { ...rollPart(g.inv, item, makeRng(1)), roll: 0, sockets: 2, chips };
  g.inv.parts.push(p);
  equip(g.inv, p);
  applyLoadout(g);
  return p;
};
/** 障害物も拠点もない場所 */
const arena = (...list: [EnemyType, number, number][]) => {
  const g = createGame(1, { ...createInventory(), place: { map: 'waste', at: [0, 0, 0] } });
  g.world = { radius: 1000, blocks: [] };
  g.inv.cargo.supplies = {};
  g.enemies = list.map(([t, x, z], i) => createEnemy(i, t, x, z));
  return g;
};

describe('データの整合', () => {
  it('落ちる部品は、敵が実際に持つ部位とつながっている', () => {
    for (const [type, def] of Object.entries(ENEMIES)) {
      for (const [part, item] of Object.entries(def.drops.parts)) {
        expect(def.parts, `${type} の ${part}`).toHaveProperty(part);
        expect(itemDef(item as ItemId), item as string).toBeDefined();
      }
      // 話の相手は倒しきれないので、チップを持たない
      if (!ENEMIES[type as keyof typeof ENEMIES].story) expect(chipDef(type as ChipId)).toBeDefined();
    }
  });
});

describe('ドロップ', () => {
  it('素材は毎回、部品はたまに、壊した部位のものが落ちる', () => {
    const rng = makeRng(5);
    const inv = createInventory();
    const e = createEnemy(0, 'howitzer', 0, 0);
    let parts = 0;
    for (let i = 0; i < 2000; i++) {
      const list = dropFromPart(e, 'armR', inv, rng);
      expect(list[0].kind).toBe('mat');
      const p = list[1];
      if (p?.kind === 'part') {
        expect(p.part.item).toBe('howitzerArm');
        parts++;
      }
    }
    expect(parts / 2000).toBeCloseTo(ENEMIES.howitzer.drops.partRate, 1);
  });
  it('チップは設定した確率で落ちる', () => {
    const rng = makeRng(3);
    const inv = createInventory();
    const e = createEnemy(0, 'crawler', 0, 0);
    let n = 0;
    for (let i = 0; i < 20000; i++) n += dropFromKill(e, inv, rng).filter((l) => l.kind === 'chip').length;
    expect(Math.abs(n / 20000 - drops.chipRate)).toBeLessThan(0.004);
  });
  it('部位をもいでから倒すほど、レアが出やすい', () => {
    const rare = (torn: boolean) => {
      const rng = makeRng(5);
      const e = createEnemy(0, 'howitzer', 0, 0);
      if (torn) for (const k of ['armR', 'head'] as const) e.parts[k] = 0;
      let n = 0;
      for (let i = 0; i < 6000; i++) n += dropFromKill(e, createInventory(), rng).filter((l) => l.kind === 'part').length;
      return n / 6000;
    };
    expect(rare(false)).toBeCloseTo(ENEMIES.howitzer.drops.rareRate, 1);
    expect(rare(true) / rare(false)).toBeCloseTo(2, 0);
  });
  it('倒すと落ち、近づくと所持品に入り、街に戻っても所持品のまま売れる', () => {
    const g = arena(['watcher', 0, 30]);
    const events = run(g, 4, { fire: true });
    expect(events.some((e) => e.type === 'enemyDown')).toBe(true);
    expect(g.loot.length).toBeGreaterThan(0);
    run(g, 3, { moveY: 1 });
    expect(matTotal(g.inv.cargo.mats)).toBeGreaterThan(0);
    expect(matTotal(g.inv.mats)).toBe(0);
    g.world.safe = true;
    const got = matTotal(g.inv.cargo.mats);
    run(g, 0.1);
    expect(matTotal(g.inv.cargo.mats)).toBeGreaterThanOrEqual(got);
    expect(sellMats(g.inv, undefined, g.inv.cargo)).toBe(true);
    expect(g.inv.money).toBeGreaterThanOrEqual(got * matPrice('watcher.0'));
    expect(matTotal(g.inv.cargo.mats)).toBe(0);
  });
  it('大破すると積荷の一部を失うが、装備と倉庫は減らない', () => {
    const inv = createInventory();
    inv.money = 50;
    inv.cargo.mats = { 'crawler.0': 21 };
    inv.cargo.hand = rollPart(inv, 'colossusArm', makeRng(1));
    const lost = loseCargo(inv, makeRng(1));
    expect(lost.mats['crawler.0']! + inv.cargo.mats['crawler.0']!).toBe(21);
    expect(lost.mats['crawler.0']).toBeGreaterThan(0);
    expect(inv.cargo.hand).toBeNull();
    expect(inv.money).toBe(50);
    expect(inv.parts).toHaveLength(createInventory().parts.length);
  });
});

describe('積載', () => {
  const drop = (g: Game, l: LootContent) => g.loot.push({ ...l, id: 99 + g.loot.length, pos: vec(), life: 50 });
  it('上限までしか拾えず、残りは地面に残る', () => {
    const g = arena();
    drop(g, { kind: 'mat', mat: 'crawler.0', amount: g.stats.capacity / drops.matWeight + 30 });
    const events = run(g, 0.2);
    expect(matTotal(g.inv.cargo.mats)).toBe(g.stats.capacity / drops.matWeight);
    expect(g.loot[0]).toMatchObject({ amount: 30 });
    expect(events.filter((e) => e.type === 'cargoFull')).toHaveLength(1);
  });
  it('収納に入らない部品は、自分で選んだときだけ手に持ち、左腕が使えず重くなる', () => {
    const g = arena(['howitzer', 0, 40]);
    g.inv.cargo.mats = { 'crawler.0': g.stats.capacity / drops.matWeight };
    drop(g, { kind: 'part', part: rollPart(g.inv, 'smg', makeRng(1)) });
    run(g, 0.2);
    expect(g.inv.cargo.parts).toHaveLength(0);
    expect(g.inv.cargo.hand).toBeNull();
    const [a] = actions(g);
    expect(a).toMatchObject({ do: 'carry', item: 'smg', big: false });
    const before = g.player.mass;
    act(g, a);
    const fired = run(g, 1, { fire: true }).filter((e) => e.type === 'fire');
    expect(fired.some((e) => e.arm === 'armR')).toBe(true);
    expect(fired.some((e) => e.arm === 'armL')).toBe(false);
    expect(g.player.mass).toBeGreaterThan(before);
    act(g, actions(g).find((k) => k.do === 'putDown')!);
    expect(g.inv.cargo.hand).toBeNull();
    expect(g.loot.some((l) => l.kind === 'part')).toBe(true);
  });
  it('巨砲は収納が空でも畳めず、本来の重さで担いで帰る', () => {
    const g = arena();
    run(g, 0.05);
    const before = g.player.mass;
    drop(g, { kind: 'part', part: rollPart(g.inv, 'colossusArm', makeRng(1)) });
    run(g, 0.2);
    expect(actions(g)[0]).toMatchObject({ do: 'carry', big: true });
    act(g, actions(g)[0]);
    run(g, 0.05);
    expect(g.player.mass).toBeCloseTo(before + itemDef('colossusArm').weight);
    g.world.safe = true;
    run(g, 0.05);
    // 街では、手に持ったまま装備できる
    expect(wear(g.inv, g.inv.cargo.hand!, g.stats.capacity)).toBe(true);
    expect(g.inv.cargo.hand).toBeNull();
    expect(deriveStats(g.inv).armL.kind).toBe(itemDef('colossusArm').weapon!.kind);
  });
  it('強い土地の敵ほど、高く売れる素材を落とす', () => {
    const price = (grade: number) => {
      const [l] = dropFromKill(createEnemy(0, 'crawler', 0, 0, 0, { hp: 1, damage: 1, grade }), createInventory(), makeRng(1));
      return l.kind === 'mat' ? matPrice(l.mat) * l.amount : 0;
    };
    expect(price(1)).toBeGreaterThan(price(0) * 2);
    expect(price(2)).toBeGreaterThan(price(1) * 2);
  });
  it('30分こもれるよう、部品25個と素材2000個を一度に積める', () => {
    const s = deriveStats(createInventory());
    const parts = Array.from({ length: 25 }, () => rollPart(createInventory(), 'smg', makeRng(1)));
    expect(cargoWeight({ mats: { 'crawler.0': 2000 }, parts, chips: [], supplies: {}, hand: null })).toBeLessThanOrEqual(s.capacity);
  });
  it('同じ物の余りはまとめて売れ、良い物と手を入れた物は残る', () => {
    const inv = createInventory();
    const add = (roll: number, more = {}) => inv.parts.push({ uid: inv.nextUid++, item: 'missileArm', roll, level: 0, sockets: 0, chips: [], ...more });
    add(0.2); add(0.05); add(0.1); add(0, { level: 2 });
    const best = inv.parts.find((p) => p.roll === 0.2)!;
    expect(sellSpares(inv, best)).toBe(true);
    expect(inv.parts.filter((p) => p.item === 'missileArm').map((p) => p.roll)).toEqual([0.2, 0]);
  });
});

describe('格納庫', () => {
  it('強化はジャンクを使い、足りなければ何も起きない', () => {
    const inv = createInventory();
    const p = inv.parts[0];
    const before = deriveStats(inv).armR.damage;
    expect(upgrade(inv, p, () => 0)).toBeNull();
    inv.money = drops.level.cost;
    expect(upgrade(inv, p, () => 0)).toBe('up');
    expect(inv.money).toBe(0);
    expect(deriveStats(inv).armR.damage).toBeGreaterThan(before);
  });
  it('装備中と標準の部品は売れない。売るとチップは手元に戻る', () => {
    const inv = createInventory();
    expect(sell(inv, inv.parts[0])).toBe(false);
    const p = { ...rollPart(inv, 'smg', makeRng(1)), sockets: 1, chips: ['watcher' as ChipId] };
    inv.parts.push(p);
    equip(inv, p);
    expect(sell(inv, p)).toBe(false);
    equip(inv, inv.parts[0]);
    expect(sell(inv, p)).toBe(true);
    expect(inv.money).toBeGreaterThan(0);
    expect(inv.chips).toEqual(['watcher']);
  });
  it('チップは空き枠の数だけ差せて、外せば戻る', () => {
    const inv = createInventory();
    const p = inv.parts[0];
    inv.chips = ['watcher', 'watcher'];
    const slow = deriveStats(inv).armR.interval;
    expect(insertChip(inv, p, 'watcher')).toBe(true);
    expect(insertChip(inv, p, 'watcher')).toBe(false);
    expect(deriveStats(inv).armR.interval).toBeLessThan(slow);
    expect(removeChip(inv, p, 0)).toBe(true);
    expect(inv.chips).toHaveLength(2);
  });
  it('重い脚は、硬くなる代わりに遅くなる', () => {
    const g = arena();
    give(g, 'heavyLegs');
    expect(g.player.maxHp).toBeGreaterThan(playerCfg.hp);
    expect(g.player.speed).toBeLessThan(1);
  });
});

describe('装備の効果', () => {
  it('群れのチップがあると、1体の撃破から連鎖して複数を倒せる', () => {
    const kills = (chips: ChipId[]) => {
      const g = arena(['crawler', 0, 30], ['crawler', 4, 32], ['crawler', -4, 32], ['crawler', 0, 35], ['crawler', 4, 36]);
      g.rng = () => 0.9; // クリティカルを出さない
      give(g, 'howitzerArm', chips);
      let n = 0;
      for (let i = 0; i < 40; i++) n += stepGame(g, { ...emptyInput(), fire: true }, 1 / 60).filter((e) => e.type === 'enemyDown').length;
      return n;
    };
    expect(kills(['crawler'])).toBeGreaterThan(kills([]));
    expect(kills(['crawler'])).toBeGreaterThanOrEqual(4);
  });
  it('ミサイル腕の弾は敵を追いかけて当たり、自分には当たらない', () => {
    const g = arena(['watcher', 20, 45]);
    give(g, 'missileArm');
    const events = run(g, 3, { fire: true });
    expect(events.some((e) => e.type === 'hit' && e.heavy)).toBe(true);
    expect(events.some((e) => e.type === 'blast')).toBe(true);
  });
  it('巨砲の脚なら、巨砲の一撃に耐える', () => {
    const g = arena();
    give(g, 'colossusLegs');
    expect(g.player.maxHp).toBeGreaterThan(ENEMIES.colossus.attacks.shell!.damage);
  });
});

describe('保存', () => {
  it('書き出して読み戻すと同じになる', () => {
    const inv = createInventory();
    inv.money = 12;
    inv.cargo.parts.push(rollPart(inv, 'smg', makeRng(2)));
    expect(deserialize(serialize(inv))).toEqual(inv);
  });
  it('場所の仕組みができる前の保存も、持ち物を残して街から始まる', () => {
    const old = createInventory() as Partial<ReturnType<typeof createInventory>>;
    old.money = 33;
    delete old.sites;
    delete old.place;
    const back = deserialize(JSON.stringify({ v: 1, inv: old }))!;
    expect(back.money).toBe(33);
    expect(back.place.map).toBe('town');
  });
  it('壊れた内容は読まず、無くなった部品だけのときは標準の装備で補う', () => {
    expect(deserialize('{')).toBeNull();
    expect(deserialize(null)).toBeNull();
    const inv = createInventory();
    inv.money = 7;
    (inv.parts[0] as { item: string }).item = 'removed';
    const back = deserialize(serialize(inv))!;
    expect(back.money).toBe(7);
    expect(deriveStats(back).armR.damage).toBeGreaterThan(0);
  });
});
