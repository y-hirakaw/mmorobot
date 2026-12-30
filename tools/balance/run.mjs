/** 強さと稼ぎの表を docs/balance.md に作り、見張る数字を tests/balance.json に残す。数値を変えたら動かして、差分を見る */
import { writeFileSync } from 'node:fs';
import { runnerImport } from 'vite';

const { module: m } = await runnerImport('./tools/balance/report.ts');
writeFileSync('docs/balance.md', m.report(15, 10));
writeFileSync('tests/balance.json', `${JSON.stringify(m.watch(), null, 1)}\n`);
console.log('docs/balance.md と tests/balance.json を作り直しました。git diff で変わった所を見てください');
