/**
 * 装備を整えていくと、毎秒のダメージがどこまで伸びるかの表を docs/dps.md に作り、見張る数字を tests/dps.json に残す。
 * 測り方は rates.ts、乗り手は grown.ts。同じ名前の .ts を置くと、読み込む時にこのファイルが選ばれてしまう
 *   npm run dps               全部。前と変わった物が関わる分だけを計算し直す
 *   npm run dps -- ミカボシ   1つのタイプだけを計算して画面に出す。ファイルは書かない
 *   npm run dps -- try        数値を変えた時の試算（tools/balance/tries.ts）を画面に出す
 *   npm run dps -- --all      前の答えを使わずに、全部を計算し直す
 */
import { readdirSync, writeFileSync } from 'node:fs';
import { clock } from '../clock.mjs';
import { turn } from '../turn.mjs';
import { load, solveAll, stamps } from './pool.mjs';

const only = process.argv.slice(2).filter((t) => t !== '--all');
const trying = only[0] === 'try';
const entry = trying ? './tools/balance/tries.ts' : './tools/balance/rates.ts';
if (!trying) clock(only.length ? 'dps' : 'dps-all');
await turn('毎秒のダメージの表');
const began = Date.now();
const inside = (dir) => readdirSync(dir).filter((f) => /\.(ts|json)$/.test(f)).map((f) => `${dir}/${f}`);
const stampOf = stamps({
  tools: ['bot', 'rates', 'grown', ...(trying ? ['tries'] : [])].map((f) => `tools/balance/${f}.ts`).concat(inside('src/data/loot'), inside('src/core/arms')),
  salt: 'dps',
  // ほかの上位タイプだけの数値が変わっても、計算し直さない
  skip: (id, f) => ['kanade', 'mikaboshi'].some((u) => !id.split('|')[1].startsWith(u) && new RegExp(`/${u}(Trial)?\\.(ts|json)$`).test(f)),
});
const m = await load(entry);
const unknown = trying ? [] : only.filter((t) => !m.NAMES.includes(t));
if (unknown.length) {
  console.error(`${unknown.join('、')} というタイプはありません。使える名前：${m.NAMES.join(' ')}`);
  process.exit(1);
}
const ids = m.jobs(only);
const done = await solveAll({ ids, file: `node_modules/.cache/mmorobot-${trying ? 'tries' : 'dps'}.json`, stampOf, entry, fresh: process.argv.includes('--all') });
for (const id of ids) m.put(id, done[id]);
if (trying || only.length) console.log(m.brief(only));
else {
  writeFileSync('docs/dps.md', m.report());
  writeFileSync('tests/dps.json', `{\n${Object.entries(m.numbers()).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
  console.log('docs/dps.md と tests/dps.json を作り直しました。git diff で変わった所を見てください');
}
console.log(`${((Date.now() - began) / 1000).toFixed(1)}秒`);
process.exit(0);
