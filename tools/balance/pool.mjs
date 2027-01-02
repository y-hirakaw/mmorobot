/**
 * 強さを測る道具（run.mjs と dps.mjs）が使う、計算の手分けと、前の答えの使い回し。
 * 計算は1件ずつの名前（id）で表し、「種類|乗り手|敵|土地|…」の形にする。答えは entry のモジュールの solve(id, ...args) が返す
 */
import { groupsOf, readMaps } from '../maps.mjs';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { runnerImport } from 'vite';

/** 戦いの結果を左右しないデータ。文、見た目、音、話だけの物。足すときは、本当に戦いに関わらないかを確かめる */
const QUIET = ['body', 'canon', 'music', 'names', 'people', 'renames', 'schemes', 'shops', 'story', 'styles', 'track'];
const text = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : '');
const sha = (...parts) => createHash('sha1').update(parts.join('\n')).digest('hex');
export const load = async (entry) => (await runnerImport(entry)).module;

/**
 * 1件ずつの「前と同じか」の印。その計算に関わるファイルだけから作るので、敵を1種類足しても、ほかの敵の答えはそのまま使える。
 * 敵の計算は、共通のルール、その敵のファイル、その敵が呼ぶ仲間、戦う土地で決まる。狩り（hunt）の計算は、土地にいる敵すべてと落とし物も見る。
 * tools は測り方のファイル、salt は回数など、skip は、その計算に関わらないファイルを選ぶ関数
 */
export function stamps({ tools, salt, skip = () => false }) {
  const maps = readMaps();
  const types = readdirSync('src/data/enemies').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
  const files = [
    ...readdirSync('src/core').filter((f) => f.endsWith('.ts')).map((f) => `src/core/${f}`),
    ...readdirSync('src/data').filter((f) => /\.(json|ts)$/.test(f) && !QUIET.includes(f.replace(/\..*/, ''))).map((f) => `src/data/${f}`),
    ...tools,
  ].sort();
  const shared = new Map();
  const commonOf = (id) => {
    const list = files.filter((f) => !skip(id, f));
    const key = list.join();
    if (!shared.has(key)) shared.set(key, sha(...list.map((f) => f + text(f)), salt));
    return shared.get(key);
  };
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
    if (kind !== 'hunt') return sha(commonOf(id), id, ...family([a]).map((t) => own[t]), JSON.stringify([maps[b], lairs(a)]));
    const all = family(groupsOf(maps[a]).flatMap((g) => [g.type, ...(g.brood ? [g.brood.type] : [])]));
    return sha(commonOf(id), id, ...all.map((t) => own[t] + text(`src/data/loot/${t}.json`)), JSON.stringify(maps[a]));
  };
}

/** ids をすべて計算する。file に残した前の答えのうち、印が同じ物は使い回す（fresh なら使わない） */
export async function solveAll({ ids, file, stampOf, entry, args = [], fresh = false }) {
  const cache = existsSync(file) && !fresh ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const stamp = Object.fromEntries(ids.map((id) => [id, stampOf(id)]));
  const done = Object.fromEntries(ids.filter((id) => cache[id]?.stamp === stamp[id]).map((id) => [id, cache[id].value]));
  const rest = ids.filter((id) => !(id in done));
  if (rest.length < ids.length) console.log(`${ids.length} 件のうち ${rest.length} 件を計算し直します`);
  let left = rest.length;
  if (left) await new Promise((ok, ng) => {
    const pool = Array.from({ length: Math.min(availableParallelism(), left) }, () => new Worker(new URL(import.meta.url), { workerData: { entry, args } }));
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
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ ...cache, ...Object.fromEntries(ids.map((id) => [id, { stamp: stamp[id], value: done[id] }])) }));
  return done;
}

if (!isMainThread && workerData?.entry) {
  const m = await load(workerData.entry);
  parentPort.on('message', (id) => parentPort.postMessage({ id, value: m.solve(id, ...workerData.args) }));
  parentPort.postMessage({});
}
