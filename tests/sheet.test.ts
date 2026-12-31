import { describe, expect, it } from 'vitest';
import { createInventory, type ItemId } from '../src/core/inventory';
import items from '../src/data/items';
import { facts, plain, sheet } from '../src/ui/itemSheet';

describe('装備の性能の表', () => {
  const inv = createInventory();
  it('拾った物は、無印より上がった分が出る。無印には出ない', () => {
    const base = Number(facts(plain('howitzerArm')).find(([k]) => k === '威力')![1]);
    const got = { ...plain('howitzerArm', 0.2), uid: 99, level: 2 };
    expect(sheet(inv, got)).toContain(`${Math.round(base * 1.2 * 1.12)}<i>+${Math.round(base * 1.2 * 1.12) - base}</i>`);
    expect(sheet(inv, got)).toContain('無印より <i>+34%</i>（個体差 +20%・強化 +12%）');
    expect(sheet(inv, plain('howitzerArm'))).not.toContain('<i>');
  });
  it('まだ持っていない物は、いちばん良い個体の値を添える', () => {
    expect(sheet(inv, plain('howitzerArm'), 0.3)).toContain('190<i>〜247</i>');
    // 個体差で変わる数値がない物には、添え書きも出さない
    expect(sheet(inv, plain('rack'), 0.3)).not.toContain('〜');
  });
  it('どの装備も、強くなっても項目の並びは変わらず、表が作れる', () => {
    for (const id of Object.keys(items) as ItemId[]) {
      const names = (roll: number) => facts(plain(id, roll)).map(([k]) => k);
      expect(names(0.3), id).toEqual(names(0));
      expect(sheet(inv, plain(id, 0.3)), id).not.toMatch(/NaN|undefined/);
    }
  });
});
