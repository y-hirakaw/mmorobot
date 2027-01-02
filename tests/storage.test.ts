import { describe, expect, it } from 'vitest';
import { applyLoadout, createGame, stepGame } from '../src/core/game';
import { emptyInput } from '../src/core/input';
import { cargoWeight, createInventory, deserialize, equipped, rollPart, sell, serialize, type Part } from '../src/core/inventory';
import { makeRng } from '../src/core/math';
import { buySupply, cells, countOf, discard, leftovers, outdone, sellSupply, transfer, transferAll, wear, weightOf } from '../src/core/storage';
import { SUPPLY_MOST, supplyDef } from '../src/core/supplies';

const CAP = 30;
const bag = () => {
  const inv = createInventory();
  inv.cargo.supplies = {};
  inv.cargo.mats = { 'crawler.0': 120, 'watcher.1': 3 };
  inv.cargo.parts.push(rollPart(inv, 'smg', makeRng(1)), rollPart(inv, 'scope', makeRng(2)));
  inv.cargo.chips.push('watcher', 'watcher', 'crawler');
  return inv;
};

describe('所持品と倉庫', () => {
  it('素材とチップは同じ物をまとめ、部品は1つずつ並ぶ。装備中の物は並ばない', () => {
    const inv = bag();
    expect(cells(inv, 'bag', 'mat').map((c) => (c.kind === 'mat' ? c.n : 0)).sort()).toEqual([120, 3]);
    expect(cells(inv, 'bag', 'gear')).toHaveLength(4);
    expect(countOf(inv, 'bag', 'gear')).toBe(5);
    const worn = equipped(inv, 'armR')!;
    expect(cells(inv, 'store', 'gear').some((c) => c.kind === 'part' && c.part === worn)).toBe(false);
  });
  it('倉庫へ移しても、数は増えも減りもしない', () => {
    const inv = bag();
    const before = countOf(inv, 'store', 'gear');
    expect(transferAll(inv, 'bag', 'gear', CAP)).toBe(5);
    expect(countOf(inv, 'store', 'gear')).toBe(before + 5);
    expect(countOf(inv, 'bag', 'gear')).toBe(0);
    const [c] = cells(inv, 'bag', 'mat');
    expect(transfer(inv, 'bag', c, CAP, 1)).toBe(1);
    expect(countOf(inv, 'bag', 'mat') + countOf(inv, 'store', 'mat')).toBe(123);
  });
  it('所持品へは、収納に入る分だけ移る', () => {
    const inv = createInventory();
    inv.cargo.supplies = {};
    inv.mats = { 'crawler.0': 9999 };
    transferAll(inv, 'store', 'mat', CAP);
    expect(cargoWeight(inv.cargo)).toBeCloseTo(CAP);
    expect(countOf(inv, 'store', 'mat')).toBeGreaterThan(0);
    const smg = rollPart(inv, 'smg', makeRng(1));
    inv.parts.push(smg);
    expect(transfer(inv, 'store', cells(inv, 'store', 'gear').find((c) => c.kind === 'part' && c.part === smg)!, CAP)).toBe(0);
  });
  it('所持品から装備すると、外した物が所持品に入る。倉庫からなら倉庫に残る', () => {
    const inv = bag();
    const old = equipped(inv, 'head')!;
    const scope = inv.cargo.parts.find((p) => p.item === 'scope')!;
    expect(wear(inv, scope, CAP)).toBe(true);
    expect(equipped(inv, 'head')).toBe(scope);
    expect(inv.cargo.parts).toContain(old);
    expect(inv.cargo.parts).not.toContain(scope);
    const spare = inv.parts.find((p) => p.item === 'head')!;
    expect(wear(inv, spare, CAP)).toBe(true);
    expect(inv.parts).toContain(scope);
    expect(new Set([...inv.parts, ...inv.cargo.parts].map((p) => p.uid)).size).toBe(inv.parts.length + inv.cargo.parts.length);
  });
  it('所持品の部品もそのまま売れる', () => {
    const inv = bag();
    const smg = inv.cargo.parts[0];
    expect(sell(inv, smg)).toBe(true);
    expect(inv.cargo.parts).not.toContain(smg);
    expect(inv.money).toBeGreaterThan(0);
  });
});

describe('いまの装備より良い物', () => {
  it('付けているのと同じ装備で、%が高いときだけ。もっと高い物を持っていれば数えない', () => {
    const inv = createInventory();
    const worn = equipped(inv, 'armR')!;
    worn.roll = 0.05;
    const found = (item: typeof worn.item, roll: number) => ({ ...rollPart(inv, item, makeRng(1)), roll });
    expect(outdone(inv, found(worn.item, 0.13))).toBe(worn);
    expect(outdone(inv, found(worn.item, 0.05))).toBeNull();
    expect(outdone(inv, found(worn.item === 'smg' ? 'rifle' : 'smg', 0.2))).toBeNull();
    inv.cargo.parts.push(found(worn.item, 0.15));
    expect(outdone(inv, found(worn.item, 0.13))).toBeNull();
    expect(outdone(inv, found(worn.item, 0.16))).toBe(worn);
  });
});

describe('消耗品', () => {
  it('街で買えて売れる。お金が足りなければ買えない', () => {
    const inv = createInventory();
    expect(buySupply(inv, 'patch', CAP)).toBe(false);
    inv.money = supplyDef('patch').price;
    const n = inv.cargo.supplies.patch!;
    expect(buySupply(inv, 'patch', CAP)).toBe(true);
    expect(inv.cargo.supplies.patch).toBe(n + 1);
    expect(sellSupply(inv, 'bag', 'patch', 1)).toBe(true);
    expect(inv.money).toBe(supplyDef('patch').sell);
  });
  it('消耗品は1種類10個まで持てる。超えた分は倉庫へ入り、倉庫からも入る分だけ移る', () => {
    const inv = createInventory();
    inv.money = 99999;
    for (let i = 0; i < 12; i++) buySupply(inv, 'patch', CAP);
    expect(inv.cargo.supplies.patch).toBe(SUPPLY_MOST);
    const store = inv.supplies.patch!;
    expect(store).toBeGreaterThan(0);
    transferAll(inv, 'store', 'supply', CAP);
    expect(inv.supplies.patch).toBe(store);
    sellSupply(inv, 'bag', 'patch', 1);
    transferAll(inv, 'store', 'supply', CAP);
    expect(inv.cargo.supplies.patch).toBe(SUPPLY_MOST);
    expect(inv.supplies.patch).toBe(store - 1);
  });
  it('使うと耐久が戻って1つ減る。続けては使えず、満ちているときは減らない', () => {
    const g = createGame(1, { ...createInventory(), place: { map: 'waste', at: [0, 4, 0] } });
    g.world = { radius: 999, blocks: [] };
    g.enemies = [];
    applyLoadout(g);
    const use = () => stepGame(g, { ...emptyInput(), supply: 0 }, 1 / 60);
    const n = g.inv.cargo.supplies.patch!;
    use();
    expect(g.inv.cargo.supplies.patch).toBe(n);
    g.player.hp = 100;
    expect(use().some((e) => e.type === 'supply')).toBe(true);
    expect(g.player.hp).toBeCloseTo(100 + g.player.maxHp * supplyDef('patch').heal!);
    use();
    expect(g.inv.cargo.supplies.patch).toBe(n - 1);
  });
  it('消耗品が無かったころの保存も読める', () => {
    const inv = JSON.parse(serialize(createInventory()));
    delete inv.inv.supplies;
    delete inv.inv.cargo.supplies;
    expect(deserialize(JSON.stringify(inv))!.cargo.supplies).toEqual({});
  });
});

describe('狩りの途中で捨てる', () => {
  it('選んだ物だけが無くなり、その分だけ収納が空く。装備中の物は並ばない', () => {
    const inv = createInventory();
    const add = (item: string, roll: number) => { const p = { uid: inv.nextUid++, item, roll, level: 0, sockets: 1, chips: [] } as never as Part; inv.cargo.parts.push(p); return p; };
    const [weak, good] = [add('helm', 0.05), add('helm', 0.2)];
    inv.cargo.mats = { 'hound.0': 30 } as never;
    expect(leftovers(inv, 'bag')).toEqual([weak]);
    const before = cargoWeight(inv.cargo);
    const list = cells(inv, 'bag', 'gear').filter((c) => c.key === `part:${weak.uid}`);
    expect(discard(inv, 'gear', new Set(list.map((c) => c.key)))).toBe(1);
    expect(inv.cargo.parts).toEqual([good]);
    expect(before - cargoWeight(inv.cargo)).toBeCloseTo(weightOf(list));
    expect(discard(inv, 'mat', new Set(['mat:hound.0']))).toBe(1);
    expect(Object.values(inv.cargo.mats).every((n) => !n)).toBe(true);
    expect(cells(inv, 'bag', 'gear').some((c) => c.kind === 'part' && Object.values(inv.equip).includes(c.part.uid))).toBe(false);
  });
});
