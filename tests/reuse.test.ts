import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import itemData from '../src/data/items';
import { createGame, type Game } from '../src/core/game';
import { createInventory, deserialize, itemDef, sell, sellMats, sellPrice, serialize, type Inventory, type ItemId } from '../src/core/inventory';
import { rename } from '../src/core/migrate';
import { hosts } from '../src/core/reuse';
import { sellLeftovers, sellSupply } from '../src/core/storage';
import { ReuseView } from '../src/view/reuseView';

const give = (inv: Inventory, item: ItemId) => {
  const p = { uid: inv.nextUid++, item, roll: 0, level: 0, sockets: 0, chips: [] };
  inv.parts.push(p);
  return p;
};
const trade = (inv: Inventory, ...items: ItemId[]) => items.forEach((i) => expect(sell(inv, give(inv, i)), i).toBe(true));
const where = (inv: Inventory) => Object.fromEntries((inv.used ?? []).map((u) => [u.item, u.at]));

describe('売った部品を、街の機体が付ける', () => {
  it('売った部品は空いた所から順に付き、値段は変わらない', () => {
    const inv = createInventory();
    const p = give(inv, 'houndClaw');
    const price = sellPrice(p);
    sell(inv, p);
    expect(inv.money).toBe(price);
    trade(inv, 'nodachi', 'helm', 'houndClaw');
    expect(where(inv)).toEqual({ houndClaw: 0, nodachi: 1, helm: 0 });
    // 同じ物を売り直しても、2つには増えず、値段も同じ
    const again = give(inv, 'houndClaw');
    expect(sellPrice(again)).toBe(price);
    expect(inv.used).toHaveLength(3);
  });
  it('空きが無くなると、いちばん古い物と入れ替わり、ほかは動かない', () => {
    const inv = createInventory();
    trade(inv, 'lames', 'wings', 'jetShoulder');
    expect(where(inv)).toEqual({ lames: 0, wings: 1, jetShoulder: 2 });
    trade(inv, 'sideShield');
    expect(where(inv)).toEqual({ sideShield: 0, wings: 1, jetShoulder: 2 });
    // 売り直した物は新しくなり、次に外れるのは別の物
    trade(inv, 'wings', 'wardPlate');
    expect(where(inv)).toEqual({ sideShield: 0, wings: 1, wardPlate: 2 });
  });
  it('両手で持つ剣と左腕の部品は、同じ機体に付けない', () => {
    const inv = createInventory();
    trade(inv, 'howitzerArm', 'greatBlade', 'axe', 'conduit');
    expect(where(inv)).toEqual({ conduit: 0, greatBlade: 1, axe: 2 });
    // 剣がいちばん古くなれば、左腕の部品と入れ替わる
    trade(inv, 'towerShield');
    expect(where(inv)).toEqual({ conduit: 0, towerShield: 1, axe: 2 });
  });
  it('全部の装備をまとめて売っても、付く数は決まった所の数まで', () => {
    const inv = createInventory();
    const all = (Object.keys(itemData) as ItemId[]).filter((i) => itemDef(i).sell > 0);
    trade(inv, ...all);
    const seats = inv.used!.map((u) => `${u.at}${itemDef(u.item).slot}`);
    expect(new Set(seats).size).toBe(seats.length);
    expect(seats.length).toBeLessThanOrEqual(20);
    expect(inv.used!.some((u) => itemDef(u.item).slot === 'focus')).toBe(false);
  });
  it('余りをまとめて売っても付く。素材と消耗品は数えない', () => {
    const inv = createInventory();
    inv.mats = { 'crawler.0': 5 } as Inventory['mats'];
    sellMats(inv);
    sellSupply(inv, 'bag', Object.keys(inv.cargo.supplies)[0] as never);
    expect(inv.used).toBeUndefined();
    give(inv, 'helm').roll = 0.1;
    give(inv, 'helm');
    give(inv, 'helm');
    sellLeftovers(inv, 'store');
    expect(where(inv)).toEqual({ helm: 0 });
  });
});

describe('保存', () => {
  it('開き直しても残り、売る前の保存には何も足さない', () => {
    const inv = createInventory();
    expect('used' in deserialize(serialize(inv))!).toBe(false);
    trade(inv, 'helm', 'howitzerArm');
    expect(deserialize(serialize(inv))!.used).toEqual(inv.used);
  });
  it('無くなった装備や、知らない機体の分だけを落とす', () => {
    const inv = createInventory();
    trade(inv, 'helm');
    const good = inv.used![0];
    inv.used = [null, { ...good, item: 'gone' }, { ...good, item: 'cowl', at: 9 }, { ...good, item: 'cowl', scheme: 'gone' }, good, good] as unknown as Inventory['used'];
    expect(deserialize(serialize(inv))!.used).toEqual([good]);
    Object.assign(inv, { used: 'x' });
    expect(deserialize(serialize(inv))!.used).toBeUndefined();
  });
  it('名前を変えた装備も引き継ぐ', () => {
    expect(rename({ used: [{ item: 'old', at: 0 }] }, { items: { old: 'new' }, chips: {}, arts: {}, mats: {}, maps: {} })).toMatchObject({ used: [{ item: 'new', at: 0 }] });
  });
});

describe('街に現れる', () => {
  const tris = (o: THREE.Object3D) => {
    let n = 0;
    o.traverse((m) => m instanceof THREE.Mesh && (n += m.geometry.getAttribute('position').count));
    return n;
  };
  const meshes = (o: THREE.Object3D) => {
    let n = 0;
    o.traverse((m) => m instanceof THREE.Mesh && n++);
    return n;
  };
  const enter = (g: Game, safe: boolean) => Object.assign(g.world, { safe });

  it('狩り場で売る前と、売って街へ戻ったあとで、その機体だけが変わる', () => {
    const scene = new THREE.Scene();
    const view = new ReuseView(scene);
    const g = createGame();
    enter(g, false);
    view.load(g);
    const town = scene.children[0];
    expect(town.visible).toBe(false);
    enter(g, true);
    view.load(g);
    expect(town.children).toHaveLength(hosts().length);
    const before = [...town.children];
    const size = tris(before[0]);
    trade(g.inv, 'howitzerArm');
    view.load(g);
    expect(town.children).toHaveLength(hosts().length);
    expect(before.filter((o) => !town.children.includes(o))).toEqual([before[0]]);
    expect(tris(town.children.at(-1)!)).toBeGreaterThan(size);
  });
  it('どの装備も組める。全部付いても、描く回数は少ないまま', () => {
    const scene = new THREE.Scene();
    const view = new ReuseView(scene);
    const g = createGame();
    enter(g, true);
    for (const i of Object.keys(itemData) as ItemId[]) {
      if (!itemDef(i).sell) continue;
      trade(g.inv, i);
      view.load(g);
    }
    expect(meshes(scene)).toBeLessThanOrEqual(12);
  });
});
