import { expect, it } from 'vitest';
import { TYPES, watch } from '../tools/balance/report';
import saved from './balance.json';

/** 思わぬ所で強さが変わったら気づくための見張り。狙って変えたときは npm run balance で作り直し、差分もコミットする */
it('初期装備で敵を倒す時間と勝率が、前に測った値から大きくずれていない', () => {
  const now = watch();
  for (const t of TYPES) {
    const was = saved[t];
    const hint = `${t} の強さが変わりました（前: ${was.time}秒、勝率${was.win} / いま: ${now[t].time}秒、勝率${now[t].win}）。狙いどおりなら npm run balance を動かしてください`;
    expect(Math.abs(now[t].win - was.win), hint).toBeLessThanOrEqual(0.25);
    expect(Math.abs((now[t].time ?? 0) - (was.time ?? 0)), hint).toBeLessThanOrEqual(Math.max(0.6, (was.time ?? 0) * 0.25));
  }
}, 60000);
