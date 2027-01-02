import { describe, expect, it } from 'vitest';
import { itemDef, type ItemId } from '../src/core/inventory';
import items from '../src/data/items';
import spoils from '../src/data/spoils.json';
import { hueOf } from '../src/view/arms/hue';

/** 元の武器、その種類で上に居る武器 */
const LIST: Record<string, [ItemId, ItemId]> = {
  caliper: ['sword', 'shearBlade'], anchor: ['axe', 'kilnMaul'], saws: ['houndClaw', 'alphaClaw'], boomRifle: ['longRifle', 'deepRifle'], hexRack: ['missileArm', 'rainTube'],
};
const power = (id: ItemId) => {
  const { damage, pellets = 1, interval, melee } = itemDef(id).weapon!;
  const combo = melee?.combo ?? [{ rate: 1 }];
  return (damage * pellets * combo.reduce((n, b) => n + b.rate, 0)) / combo.length / interval;
};

describe('形と光の色だけが違う武器', () => {
  it('書いた色の組が、どれも有る', () => {
    const hued = (Object.keys(items) as ItemId[]).filter((id) => itemDef(id).weapon?.hue);
    expect(hued.sort()).toEqual([...Object.keys(LIST), 'furnaceDoor'].sort());
    for (const id of hued) expect(hueOf(itemDef(id).weapon), id).toBeTruthy();
  });
  it('元の武器より強く、その種類でいちばんにはならない', () => {
    for (const [id, [from, top]] of Object.entries(LIST)) {
      expect(power(id as ItemId), id).toBeGreaterThan(power(from));
      expect(power(id as ItemId), id).toBeLessThan(power(top));
    }
    expect(itemDef('furnaceDoor').guard!.hit).toBeLessThan(itemDef('towerShield').guard!.hit);
  });
  it('振り方と弾の種類は、元の武器と同じ', () => {
    for (const [id, [from]] of Object.entries({ ...LIST, furnaceDoor: ['beamShield'] as [ItemId] })) {
      const [a, b] = [itemDef(id as ItemId), itemDef(from)];
      expect([a.slot, a.arm, a.weapon!.kind, a.weapon!.melee?.combo], id).toEqual([b.slot, b.arm, b.weapon!.kind, b.weapon!.melee?.combo]);
    }
  });
  it('どれも、落とす敵が居る', () => {
    const dropped = spoils.own.flatMap((s) => s.items);
    for (const id of [...Object.keys(LIST), 'furnaceDoor']) expect(dropped).toContain(id);
  });
});
