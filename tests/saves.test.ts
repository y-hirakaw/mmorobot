import { describe, expect, it } from 'vitest';
import { artsOf } from '../src/core/arts';
import { deserialize, serialize, type Inventory, type Part } from '../src/core/inventory';
import { rename, upgrade } from '../src/core/migrate';

/** 公開した版で作った保存。新しい版を公開したら1つ足し、ここにある物は書き換えない */
const files = Object.entries(import.meta.glob<string>('./saves/*.json', { query: '?raw', import: 'default', eager: true }));
const all = (inv: Inventory): Part[] => [...inv.parts, ...inv.cargo.parts, ...(inv.cargo.hand ? [inv.cargo.hand] : [])];

describe('昔の保存', () => {
  it.each(files)('%s を、何も失わずに読める', (_f, text) => {
    const was = JSON.parse(text).inv as Inventory;
    const now = deserialize(text)!;
    expect(now).not.toBeNull();
    expect(now.money).toBe(was.money);
    expect(all(now).map((p) => p.uid)).toEqual(all(was).map((p) => p.uid));
    expect(all(now).map((p) => [p.level, p.roll, p.chips.length])).toEqual(all(was).map((p) => [p.level, p.roll, p.chips.length]));
    expect(now.chips).toHaveLength(was.chips.length);
    const total = (m: object) => Object.values(m).reduce((a: number, b) => a + (b as number), 0);
    expect(total(now.mats)).toBe(total(was.mats));
    expect(total(now.cargo.mats)).toBe(total(was.cargo.mats));
    expect(now.equip).toMatchObject(was.equip);
    expect(now.sites).toHaveLength(was.sites.length);
    // ほかのタイプへ移したスキルは外れる。点は戻る
    const mine = artsOf(now.type) as string[];
    expect(Object.keys(now.arts.learned).sort()).toEqual(Object.keys(was.arts.learned).filter((a) => mine.includes(a)).sort());
    expect(now.guide).toBe(was.guide);
    // もう一度保存しても変わらない
    expect(deserialize(serialize(now))).toEqual(now);
  });
});

describe('保存の直し方', () => {
  const steps = { 1: (i: object) => ({ ...i, a: 1 }), 2: (i: object) => ({ ...i, b: 2 }) };
  it('古い版から、1つずつ順に直す', () => {
    expect(upgrade({ v: 1, inv: {} }, 3, steps)).toEqual({ a: 1, b: 2 });
    expect(upgrade({ v: 2, inv: {} }, 3, steps)).toEqual({ b: 2 });
  });
  it('新しすぎる版や、直し方のない版は読まない', () => {
    expect(upgrade({ v: 4, inv: {} }, 3, steps)).toBeNull();
    expect(upgrade({ v: 1, inv: {} }, 3, { 2: steps[2] })).toBeNull();
  });
  it('名前を変えた物は、持ち物、積荷、抱えた物、差したチップのどこにあっても引き継ぐ', () => {
    const inv = {
      parts: [{ item: 'old', chips: ['c'] }], chips: ['c'], mats: { 'x.0': 2, 'y.0': 1 }, sites: ['m'], place: { map: 'm' },
      cargo: { parts: [{ item: 'old' }], chips: ['c'], mats: { 'x.0': 1 }, hand: { item: 'old' } }, arts: { learned: { p: 2 }, set: ['p', null] },
    };
    const t = { items: { old: 'new' }, chips: { c: 'd' }, mats: { 'x.0': 'y.0' }, maps: { m: 'n' }, arts: { p: 'q' } };
    expect(rename(inv, t)).toMatchObject({
      parts: [{ item: 'new', chips: ['d'] }], chips: ['d'], mats: { 'y.0': 3 }, sites: ['n'], place: { map: 'n' },
      cargo: { parts: [{ item: 'new' }], chips: ['d'], mats: { 'y.0': 1 }, hand: { item: 'new' } }, arts: { learned: { q: 2 }, set: ['q', null] },
    });
  });
});
