import { describe, expect, it } from 'vitest';
import { createInventory, deriveStats, equipped, itemDef, statsWith } from '../src/core/inventory';
import { plain } from '../src/ui/itemSheet';
import { loadMeter } from '../src/ui/loadMeter';

describe('付け替えたあとの重さ', () => {
  it('持ち物を変えずに、選んだ装備との差だけ重さが変わる', () => {
    const inv = createInventory();
    const p = { ...plain('axe'), uid: 9001 };
    inv.cargo.parts.push(p);
    const was = JSON.stringify(inv);
    const now = deriveStats(inv);
    const then = statsWith(inv, p)!;
    expect(then.mass - now.mass).toBeCloseTo(itemDef('axe').weight - itemDef(equipped(inv, itemDef('axe').slot)!.item).weight);
    expect(JSON.stringify(inv)).toBe(was);
    expect(statsWith(inv, equipped(inv, 'armL')!)).toBeNull();
  });
  it('重くなる分と軽くなる分を、別の印で出す', () => {
    expect(loadMeter(25, 30, { mass: 32, lift: 30 })).toMatch(/gain.*|over/);
    expect(loadMeter(32, 30, { mass: 25, lift: 30 })).toContain('class="cut"');
    expect(loadMeter(25, 30)).not.toMatch(/gain|cut|class="to"/);
  });
});
