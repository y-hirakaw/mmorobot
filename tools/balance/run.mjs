/**
 * 強さと稼ぎの表を docs/balance.md に作り、見張る数字を tests/balance.json に残す。数値を変えたら動かして、差分を見る。
 *   npm run balance                 全部。ルールとデータが前と同じなら計算しない
 *   npm run balance -- hornet hound その敵だけを数秒で計算して画面に出す。ファイルは書かない。調整中はこちらを使う
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { runnerImport } from 'vite';

const RUNS = 15;
const MINUTES = 10;
const CACHE = 'node_modules/.cache/mmorobot-balance.json';
const load = async () => (await runnerImport('./tools/balance/report.ts')).module;

if (!isMainThread) {
  const m = await load();
  parentPort.on('message', (id) => parentPort.postMessage({ id, value: m.solve(id, RUNS, MINUTES) }));
  parentPort.postMessage({});
} else {
  const began = Date.now();
  const only = process.argv.slice(2);
  // 答えを左右するファイルの中身から、前と同じかどうかを見分ける
  const files = ['src/core', 'src/data', 'tools/balance'].flatMap((d) => readdirSync(d, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${f.parentPath}/${f.name}`)).sort();
  const hash = createHash('sha1');
  for (const f of files) hash.update(f).update(readFileSync(f));
  const stamp = hash.digest('hex');
  const cache = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : {};
  const done = cache.stamp === stamp ? cache.done : {};
  const m = await load();
  const unknown = only.filter((t) => !m.TYPES.includes(t));
  if (unknown.length) {
    console.error(`${unknown.join('、')} という敵はいません。使える名前：${m.TYPES.join(' ')}`);
    process.exit(1);
  }
  const all = m.jobs(only);
  const rest = all.filter((id) => !(id in done));
  let left = rest.length;
  if (left) await new Promise((ok, ng) => {
    const pool = Array.from({ length: Math.min(availableParallelism(), left) }, () => new Worker(new URL(import.meta.url)));
    for (const w of pool) {
      w.on('error', ng);
      w.on('message', ({ id, value }) => {
        if (id) {
          done[id] = value;
          if (--left % 50 === 0 && left) console.log(`あと ${left} 件`);
          if (!left) {
            pool.forEach((k) => k.terminate());
            return ok();
          }
        }
        const next = rest.shift();
        if (next) w.postMessage(next);
      });
    }
  });
  mkdirSync('node_modules/.cache', { recursive: true });
  writeFileSync(CACHE, JSON.stringify({ stamp, done }));
  for (const id of all) m.put(id, done[id]);
  if (only.length) console.log(m.brief(only));
  else {
    writeFileSync('docs/balance.md', m.report(MINUTES));
    writeFileSync('tests/balance.json', `${JSON.stringify(m.watched(), null, 1)}\n`);
    console.log('docs/balance.md と tests/balance.json を作り直しました。git diff で変わった所を見てください');
  }
  console.log(`${((Date.now() - began) / 1000).toFixed(1)}秒`);
  process.exit(0);
}
