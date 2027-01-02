/**
 * 強さと稼ぎの表を docs/balance.md に作り、見張る数字を tests/balance.json に残す。数値を変えたら動かして、差分を見る。
 *   npm run balance                 全部。前と変わった物が関わる分だけを計算し直す
 *   npm run balance -- hornet hound その敵だけを数秒で計算して画面に出す。ファイルは書かない。調整中はこちらを使う
 *   npm run balance -- --all        前の答えを使わずに、全部を計算し直す
 * 始めた時点のファイルを読み込んで計算するので、動いている間に続きを書いてよい
 */
import { clock } from '../clock.mjs';
import { turn } from '../turn.mjs';
import { writeFileSync } from 'node:fs';
import { load, solveAll, stamps } from './pool.mjs';

const RUNS = 15;
const MINUTES = 10;
const ENTRY = './tools/balance/report.ts';
const only = process.argv.slice(2).filter((t) => t !== '--all');

clock(only.length ? 'balance' : 'balance-all');
await turn('強さの表');
const began = Date.now();
const stampOf = stamps({ tools: ['tools/balance/bot.ts', 'tools/balance/report.ts'], salt: `${RUNS} ${MINUTES}` });
const m = await load(ENTRY);
const unknown = only.filter((t) => !m.TYPES.includes(t));
if (unknown.length) {
  console.error(`${unknown.join('、')} という敵はいません。使える名前：${m.TYPES.join(' ')}`);
  process.exit(1);
}
const all = m.jobs(only);
const done = await solveAll({ ids: all, file: 'node_modules/.cache/mmorobot-balance.json', stampOf, entry: ENTRY, args: [RUNS, MINUTES], fresh: process.argv.includes('--all') });
for (const id of all) m.put(id, done[id]);
if (only.length) console.log(m.brief(only));
else {
  writeFileSync('docs/balance.md', m.report(MINUTES));
  writeFileSync('tests/balance.json', `${JSON.stringify(m.watched(), null, 1)}\n`);
  console.log('docs/balance.md と tests/balance.json を作り直しました。git diff で変わった所を見てください');
}
console.log(`${((Date.now() - began) / 1000).toFixed(1)}秒`);
process.exit(0);
