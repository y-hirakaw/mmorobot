import { expect, it } from 'vitest';
import { Clock } from '../src/play/clock';

const slowFor = (c: Clock) => {
  let t = 0;
  while (c.scale(0.01) < 1) t += 0.01;
  return t;
};
it('ゆっくりになる時間は、まだ敵と戦っている間だけ短い', () => {
  const c = new Clock();
  c.slow(0.4);
  const full = slowFor(c);
  c.busy = () => true;
  c.slow(0.4);
  expect(slowFor(c)).toBeLessThan(full * 0.6);
});
