/**
 * カナデと、育ったシラベを、同じ敵で比べる。表（docs/balance.md）には載せない。
 *   node tools/balance/kanade.mjs            試しのページの敵と、検め手
 *   node tools/balance/kanade.mjs 25         1組を25回ずつ
 */
import { runnerImport } from 'vite';

const runs = Number(process.argv[2] ?? 15);
const { module: m } = await runnerImport('./tools/balance/kanade.ts');
console.log(m.compare(runs));
process.exit(0);
