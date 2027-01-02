import { describe, expect, it } from 'vitest';
import { deedsOf, LORDS } from '../src/core/deeds';
import { createInventory } from '../src/core/inventory';
import { draft } from '../src/ui/draft';

/** Xの数え方。全角は2、半角は1。リンクは23 */
const size = (s: string) => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 0x1100 ? 1 : 2), 23);

describe('Xに書く文', () => {
  it('始めたばかりなら、強さは書かない', () => {
    expect(draft(deedsOf(createInventory()), true)).toContain('遊んだ感想');
  });
  it('強さと、話と、倒した主が入る', () => {
    const inv = createInventory();
    inv.arts.level = 26;
    inv.story = 3;
    inv.beaten.push(`${LORDS[0]}:x`);
    const t = draft(deedsOf(inv), true);
    expect(t).toMatch(/Lv26　火力\d+/);
    expect(t).toContain('ストーリー第3話まで、ボス1体撃破（');
    expect(t).toContain('#ロボ狩り試作');
  });
  it('上位タイプになった人は、上位タイプの名前で出る', () => {
    for (const [type, upper, name, en] of [['tuner', 'kanade', 'カナデ', 'Kanade'], ['gravity', 'mikaboshi', 'ミカボシ', 'Mikaboshi']] as const) {
      const inv = createInventory(undefined, undefined, type);
      Object.assign(inv.arts, { level: 40, upper });
      expect(draft(deedsOf(inv), true)).toContain(`${name} Lv40`);
      expect(draft(deedsOf(inv), false, (s) => (s === name ? en : s))).toContain(`${en} Lv40`);
    }
  });
  it('主を全部倒していても、感想を書き足す余りが残る', () => {
    const inv = createInventory();
    Object.assign(inv, { story: 5, beaten: LORDS.map((t) => `${t}:x`) });
    inv.arts.level = 70;
    const d = { ...deedsOf(inv), arm: '十二文字くらいの長い名前', plus: 10, fire: 12345 };
    expect(size(draft(d, true))).toBeLessThan(280 - 80);
    expect(size(draft(d, false, (s) => `${s} long name`))).toBeLessThan(280);
  });
});
