/**
 * 型検査とテスト。前に通ったときから、関わるファイルが1つも変わっていないテストは省く。
 *   npm run check            変わった分だけ。push の前にも自動で動く
 *   npm run check -- --all   全部
 * GitHub の上では、いつも全部を動かす（npm test）
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { clock } from './clock.mjs';
import { turn } from './turn.mjs';

const CACHE = 'node_modules/.cache/mmorobot-check.json';
// 作業場所ごとに node_modules を共にするので、途中のファイルは名前を分ける
const REPORT = `node_modules/.cache/mmorobot-report-${process.pid}.json`;
const t0 = Date.now();
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? files(join(dir, d.name)) : [join(dir, d.name)]));
const read = new Map();
const text = (f) => read.get(f) ?? read.set(f, readFileSync(f, 'utf8')).get(f);
const isFile = (f) => existsSync(f) && statSync(f).isFile();
const sha = (s) => createHash('sha1').update(s).digest('hex');

/** そのファイルが読み込む物。見つからない物があれば null（省かずに必ず動かす） */
const links = new Map();
function imports(f) {
  if (links.has(f)) return links.get(f);
  let out = [];
  if (/\.(ts|mjs)$/.test(f)) for (const [, to] of text(f).matchAll(/(?:\bfrom|\bimport|\bimport\(|\bmock\()\s*['"](\.[^'"$]+)['"]/g)) {
    const base = normalize(join(dirname(f), to.replace(/\?.*/, '')));
    const hit = [base, `${base}.ts`, `${base}.json`, `${base}/index.ts`].find(isFile);
    if (!hit) { out = null; break; }
    out.push(hit);
  }
  links.set(f, out);
  return out;
}
/** 名前を並べずにファイルを探して読むテストは、どれが変わっても動かす */
const LOOKS = /import\.meta\.glob|readdirSync|readFileSync/;
const world = ['src', 'docs', 'tests', 'tools'].flatMap(files).sort();
const common = ['package-lock.json', 'tsconfig.json', 'vite.config.ts', 'vitest.config.ts', 'tools/check.mjs'].map(text).join('\n') + process.version;
function stamp(test) {
  const seen = new Set([test]);
  for (const f of seen) {
    const next = imports(f);
    if (!next) return null;
    for (const k of next) seen.add(k);
  }
  const list = [...seen].some((f) => LOOKS.test(text(f))) ? [...new Set([...world, ...seen])] : [...seen];
  // スナップショットも、そのテストの答えの一部
  const snap = `tests/__snapshots__/${test.slice(6)}.snap`;
  if (isFile(snap)) list.push(snap);
  return sha(common + list.sort().map((f) => `${f}:${sha(text(f))}`).join('\n'));
}

const tests = readdirSync('tests').filter((f) => f.endsWith('.test.ts')).map((f) => `tests/${f}`);
const before = existsSync(CACHE) && !process.argv.includes('--all') ? JSON.parse(readFileSync(CACHE, 'utf8')) : {};
const now = Object.fromEntries(tests.map((t) => [t, stamp(t)]));
const run = tests.filter((t) => !now[t] || !before[t]?.includes(now[t]));
const go = (args, quiet) => new Promise((done) => {
  const p = spawn('npx', args, { stdio: quiet ? 'pipe' : 'inherit' });
  let out = '';
  p.stdout?.on('data', (d) => (out += d));
  p.stderr?.on('data', (d) => (out += d));
  p.on('close', (code) => done({ code, out }));
});
console.log(run.length < tests.length ? `${tests.length} 個のうち、変わった物に関わる ${run.length} 個のテストを動かします` : `${tests.length} 個のテストをすべて動かします`);
mkdirSync(dirname(CACHE), { recursive: true });
clock(run.length < tests.length * 0.6 ? 'check' : 'check-all');
if (run.length > 8) await turn('テスト');
const [types, result] = await Promise.all([
  go(['tsc', '--noEmit'], true),
  run.length ? go(['vitest', 'run', ...run, '--reporter=default', '--reporter=json', `--outputFile.json=${REPORT}`]) : { code: 0 },
]);
if (types.code) console.error(`\n型が合っていません\n${types.out}`);
// 通ったテストだけを覚える。元に戻したときも省けるよう、通った形をいくつか残す
const passed = Object.fromEntries(tests.map((t) => [t, before[t] ?? []]));
if (existsSync(REPORT)) for (const r of JSON.parse(readFileSync(REPORT, 'utf8')).testResults) {
  const t = tests.find((k) => r.name.endsWith(k));
  if (t && r.status === 'passed' && now[t]) passed[t] = [now[t], ...passed[t].filter((k) => k !== now[t])];
}
rmSync(REPORT, { force: true });
// 待っている間に、ほかの人が足した分を消さない
const late = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : {};
for (const t of tests) passed[t] = [...new Set([...passed[t], ...(late[t] ?? [])])].slice(0, 12);
writeFileSync(CACHE, JSON.stringify(passed));
console.log(`${types.code || result.code ? '落ちました' : '通りました'}（${((Date.now() - t0) / 1000).toFixed(1)}秒）`);
process.exit(types.code || result.code ? 1 : 0);
