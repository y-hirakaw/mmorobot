import { describe, expect, it } from 'vitest';
import { BEAT, clash, count, createRun, HOLD, JOIN, pass, type Run, SLIDE, spot } from '../src/ui/tally';

const hit = (amount: number, k: { crit?: boolean; echo?: boolean } = {}) => ({ amount, crit: !!k.crit, echo: !!k.echo, color: k.echo ? 'green' : 'white' });
const run = (r: Run, sec: number) => { let n = 0; for (let t = 0; t < sec; t += 1 / 60) n += Number(pass(r, 1 / 60)); return n; };

describe('続けて当たったダメージの合計', () => {
  it('1発だけなら、ふつうの数字に任せる。続いたら「+」が合計へ吸い込まれて追いつく', () => {
    const r = createRun();
    expect(count(r, hit(100), true)).toBe(true);
    expect([r.shown, r.plus, r.next]).toEqual([100, null, null]);
    run(r, 0.2);
    expect(count(r, hit(40, { crit: true }), true)).toBe(false);
    pass(r, 0);
    expect([r.shown, r.total, r.plus?.amount, r.plus?.crit, r.crit]).toEqual([100, 140, 40, true, true]);
    expect(run(r, HOLD + SLIDE + 0.03)).toBe(1);
    expect([r.shown, r.plus]).toEqual([140, null]);
    run(r, JOIN);
    expect(count(r, hit(7), true)).toBe(true);
    expect([r.n, r.total]).toEqual([1, 7]);
  });
  it('速い連射は0.1秒ごとにまとめ、どの分も落とさない。自分の分が混ざれば、残像の色にしない', () => {
    const r = createRun();
    let swaps = 0;
    for (let i = 0; i < 60; i++) {
      if (i % 2 === 0) count(r, hit(10, { echo: i % 4 === 0 }), true);
      swaps += Number(pass(r, 1 / 60));
      expect(r.shown + (r.plus?.amount ?? 0) + (r.next?.amount ?? 0)).toBeCloseTo(r.total);
      if (r.next && r.next.amount > 10) expect(r.next.color).toBe('white');
    }
    const c = createRun();
    for (const k of [{ crit: false }, { crit: false }, { crit: true }]) count(c, { ...hit(5, k), color: k.crit ? 'gold' : 'white' }, true);
    expect([c.next?.color, c.next?.amount]).toEqual(['gold', 10]);
    expect(swaps).toBeLessThanOrEqual(Math.ceil(1 / BEAT));
    run(r, 0.5);
    expect(r.shown).toBe(300);
  });
  it('狙っていない敵には「+」を出さず、合計だけが増える。残像の分だけで始まった時も、ふつうの数字にしない', () => {
    const r = createRun();
    expect(count(r, hit(30, { echo: true }), false)).toBe(false);
    count(r, hit(30), false);
    expect([r.shown, r.plus, r.next]).toEqual([60, null, null]);
  });
  it('置き場所は、ふさがっていない初めの所。空いている間は動かさず、どこも無ければ出さない', () => {
    const box = (x: number) => ({ x, y: 50, w: 20, h: 10 });
    const spots = [box(50), box(100), box(150)];
    expect(spot(spots, [], -1, 300, 300)).toBe(0);
    expect(spot(spots, [box(55)], -1, 300, 300)).toBe(1);
    expect(spot(spots, [], 2, 300, 300)).toBe(2);
    expect(spot(spots, spots, 1, 300, 300)).toBe(-1);
    expect(clash(box(50), box(70))).toBe(false);
  });
});
