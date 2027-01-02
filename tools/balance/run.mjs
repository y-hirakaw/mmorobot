/**
 * 強さと稼ぎの表を docs/balance.md に作り、見張る数字を tests/balance.json に残す。数値を変えたら動かして、差分を見る。
 *   npm run balance                 全部。前と変わった物が関わる分だけを計算し直す
 *   npm run balance -- hornet hound その敵だけを数秒で計算して画面に出す。ファイルは書かない。調整中はこちらを使う
 *   npm run balance -- --all        前の答えを使わずに、全部を計算し直す
 * 始めた時点のファイルを読み込んで計算するので、動いている間に続きを書いてよい
 */
import { clock } from '../clock.mjs';
import { groupsOf, readMaps } from '../maps.mjs';
import { turn } from '../turn.mjs';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { runnerImport } from 'vite';

const RUNS = 15;
const MINUTES = 10;
const CACHE = 'node_modules/.cache/mmorobot-balance.json';
const load = async () => (await runnerImport('./tools/balance/report.ts')).module;

/** 戦いの結果を左右しないデータ。文、見た目、音、話だけの物。足すときは、本当に戦いに関わらないかを確かめる */
const QUIET = ['body', 'canon', 'music', 'names', 'people', 'renames', 'schemes', 'shops', 'story', 'styles', 'track'];

/**
 * 1件ずつの「前と同じか」の印。その計算に関わるファイルだけから作るので、敵を1種類足しても、ほかの敵の答えはそのまま使える。
 * 敵の計算は、共通のルール、その敵のファイル、その敵が呼ぶ仲間、戦う土地で決まる。狩りの計算は、土地にいる敵すべてと落とし物も見る
 */
function stamps() {
  const text = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : '');
  const sha = (...parts) => createHash('sha1').update(parts.join('\n')).digest('hex');
  const maps = readMaps();
  const types = readdirSync('src/data/enemies').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
  const common = sha(...[
    ...readdirSync('src/core').filter((f) => f.endsWith('.ts')).map((f) => `src/core/${f}`),
    ...readdirSync('src/data').filter((f) => /\.(json|ts)$/.test(f) && !QUIET.includes(f.replace(/\..*/, ''))).map((f) => `src/data/${f}`),
    'tools/balance/bot.ts', 'tools/balance/report.ts',
  ].sort().map((f) => f + text(f)), `${RUNS} ${MINUTES}`);
  const own = Object.fromEntries(types.map((t) => [t, text(`src/core/foes/${t}.ts`) + text(`src/data/enemies/${t}.json`)]));
  /** 連れて出る仲間と、ファイルの中で名前を呼んでいる敵。主は、その部屋にいる敵も一緒に戦う */
  const near = (t) => [...new Set([
    ...types.filter((k) => k !== t && new RegExp(`['"./]${k}['"]`).test(own[t])),
    ...Object.values(maps).flatMap((m) => groupsOf(m).filter((g) => g.type === t).flatMap((g) => [...(g.brood ? [g.brood.type] : []), ...(g.once ? m.groups.map((k) => k.type) : [])])),
  ])];
  const family = (list) => { const seen = new Set(list); for (const t of seen) for (const k of near(t)) seen.add(k); return [...seen].sort(); };
  const lairs = (t) => Object.values(maps).filter((m) => m.groups.some((g) => g.type === t && g.once));
  return (id) => {
    const [kind, , a, b] = id.split('|');
    if (kind === 'duel') return sha(common, id, ...family([a]).map((t) => own[t]), JSON.stringify([maps[b], lairs(a)]));
    const all = family(groupsOf(maps[a]).flatMap((g) => [g.type, ...(g.brood ? [g.brood.type] : [])]));
    return sha(common, id, ...all.map((t) => own[t] + text(`src/data/loot/${t}.json`)), JSON.stringify(maps[a]));
  };
}

if (!isMainThread) {
  const m = await load();
  parentPort.on('message', (id) => parentPort.postMessage({ id, value: m.solve(id, RUNS, MINUTES) }));
  parentPort.postMessage({});
} else {
  clock(process.argv.slice(2).some((t) => t !== '--all') ? 'balance' : 'balance-all');
  await turn('強さの表');
  const began = Date.now();
  const only = process.argv.slice(2).filter((t) => t !== '--all');
  const cache = existsSync(CACHE) && !process.argv.includes('--all') ? JSON.parse(readFileSync(CACHE, 'utf8')) : {};
  const stampOf = stamps();
  const m = await load();
  const unknown = only.filter((t) => !m.TYPES.includes(t));
  if (unknown.length) {
    console.error(`${unknown.join('、')} という敵はいません。使える名前：${m.TYPES.join(' ')}`);
    process.exit(1);
  }
  const all = m.jobs(only);
  const stamp = Object.fromEntries(all.map((id) => [id, stampOf(id)]));
  const done = Object.fromEntries(all.filter((id) => cache[id]?.stamp === stamp[id]).map((id) => [id, cache[id].value]));
  const rest = all.filter((id) => !(id in done));
  if (rest.length < all.length) console.log(`${all.length} 件のうち ${rest.length} 件を計算し直します`);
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
  writeFileSync(CACHE, JSON.stringify({ ...cache, ...Object.fromEntries(all.map((id) => [id, { stamp: stamp[id], value: done[id] }])) }));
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
