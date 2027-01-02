/**
 * 上位タイプの試しと、育った乗り手を、同じ敵で比べる。表（docs/balance.md）には載せない。
 *   node tools/balance/upper.mjs                 試しのページの敵と、検め手、大きい敵
 *   node tools/balance/upper.mjs 25              1組を25回ずつ
 *   node tools/balance/upper.mjs 15 ミカボシ     名前に含まれる乗り手だけ
 */
import { runnerImport } from 'vite';

const { module: m } = await runnerImport('./tools/balance/upper.ts');
console.log(m.compare(Number(process.argv[2] ?? 15), process.argv[3] ?? ''));
process.exit(0);
