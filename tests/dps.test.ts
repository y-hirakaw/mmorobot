import { expect, it } from 'vitest';
import { jobs, solve, WATCH, type Kill, type Rate } from '../tools/balance/rates';
import table from '../docs/dps.md?raw';
import data from './dps.json';

/** 毎秒のダメージの表（docs/dps.md）の見張り。狙って強さを変えたときは npm run dps で作り直し、差分もコミットする */
const saved = data as unknown as Record<string, Rate | Kill>;
const rates = Object.entries(saved).filter(([id]) => id.startsWith('rate|')) as [string, Rate][];

it('表に要る物が、すべて計算してある', () => {
  expect(Object.keys(saved).sort(), 'npm run dps を動かしてください').toEqual(jobs().sort());
  for (const [id, r] of rates) expect(table, id).toContain(r.mid.toLocaleString('ja-JP'));
});
it('毎秒のダメージが、いま測っても大きくずれていない', () => {
  for (const id of WATCH) {
    const was = saved[id] as Rate;
    const now = solve(id) as Rate;
    expect(Math.abs(now.mid / was.mid - 1), `${id} が変わりました（前: ${was.mid} / いま: ${now.mid}）。狙いどおりなら npm run dps を動かしてください`).toBeLessThanOrEqual(0.25);
  }
}, 60000);
it('桁が飛んでいない', () => {
  for (const [id, r] of rates) {
    expect(r.low, id).toBeGreaterThan(0);
    expect(r.low <= r.mid && r.mid <= r.high, id).toBe(true);
    // 1つ前の段から、18倍より大きく伸びたり、下がったりしていたら、数値の打ち間違いを疑う
    const was = saved[id.replace(/\/([b-f])\|/, (_, s: string) => `/${String.fromCharCode(s.charCodeAt(0) - 1)}|`)] as Rate | undefined;
    if (was && was !== r) {
      expect(r.mid / was.mid, id).toBeLessThan(18);
      expect(r.mid / was.mid, id).toBeGreaterThan(0.8);
    }
  }
});
