/**
 * 上位タイプになったあとの機体で、今ある土地がどれだけ楽か、凪の原に届くかを見る。表（docs/balance.md）には載せない。
 *   node tools/balance/ascend.mjs farm               土地ごとの狩り（1分の経験、大破の回数）
 *   node tools/balance/ascend.mjs face カナデ still  名前に含まれる乗り手と、その土地だけ
 *   node tools/balance/ascend.mjs career カナデ yard 180  180分狩り続けた時の、レベルと装備の伸び
 */
import { runnerImport } from 'vite';
import { turn } from '../turn.mjs';

await turn('強さ');
const { module: m } = await runnerImport('./tools/balance/ascend.ts');
const [kind = 'farm', who = '', ...lands] = process.argv.slice(2);
if (kind === 'career') {
  const { module: c } = await runnerImport('./tools/balance/career.ts');
  console.log(c.career(who, lands[0], Number(lands[1] ?? 180)));
} else console.log(m[kind](who, lands));
process.exit(0);
