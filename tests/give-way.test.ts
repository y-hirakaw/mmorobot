import { expect, it } from 'vitest';
import { giveWay, textWidth, type Tag } from '../src/ui/giveWay';

const tag = (left: number, top: number, d: number, first = false): Tag => ({ left, top, w: 100, h: 20, d, first });
it('重なる札は、危険の札と近い札を残し、ほかは上下へずらす', () => {
  const list = [tag(0, 100, 50), tag(40, 104, 10), tag(20, 98, 90, true), tag(400, 100, 99)];
  const out = giveWay(list, []);
  expect(out[2]).toBe(0);
  expect(out[3]).toBe(0);
  const boxes = list.flatMap((t, i) => (out[i] === null ? [] : [{ ...t, top: t.top + out[i]! }]));
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(a.left < b.left + b.w && b.left < a.left + a.w && a.top < b.top + b.h && b.top < a.top + a.h).toBe(false)));
  expect(Math.abs(out[1]!)).toBeLessThanOrEqual(Math.abs(out[0] ?? 99));
});
it('ずらす所も無ければ出さず、ボタンの裏にも出さない', () => {
  expect(giveWay([tag(0, 100, 1)], [{ left: 0, top: 0, w: 200, h: 300 }])).toEqual([null]);
  expect(giveWay([null, tag(0, 100, 1)], [])).toEqual([null, 0]);
});
it('前のコマのずらし方が空いていれば、そのまま使う', () => expect(giveWay([tag(0, 100, 1)], [], [24])).toEqual([24]));
it('幅は、日本語を1字ぶん、英数字を半分ほどで数える', () => expect(textWidth('町a')).toBeCloseTo(20.5, 1));
