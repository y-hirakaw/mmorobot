/**
 * 作業場所のいまの中身（コミット前の物も）を、本人の Mac mini へ渡す束にする。
 * 使い方：npm run far -- 名前   （../trees/名前 を束にする。main なら、いまのフォルダ。Mac では tools/far.sh が受け取る）
 * 作業場所の枝、索引、ファイルは変えない
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const name = process.argv[2];
if (!name) throw new Error('作業場所の名前を付けてください：npm run far -- 名前');
const at = name === 'main' ? resolve('.') : resolve('../trees', name);
const tmp = mkdtempSync(join(tmpdir(), 'far-'));
const git = (args, env = {}) => execFileSync('git', args, { cwd: at, encoding: 'utf8', env: { ...process.env, ...env } }).trim();
try {
  // 別の索引を使い、作りかけの分も1つのコミットにまとめる
  const env = { GIT_INDEX_FILE: join(tmp, 'index') };
  git(['read-tree', 'HEAD'], env);
  git(['add', '-A'], env);
  const tree = git(['write-tree'], env);
  const head = git(['commit-tree', tree, '-p', 'HEAD', '-m', `${name} の作りかけ`]);
  const out = process.env.OUT ?? '/mnt/user-data/outputs';
  mkdirSync(out, { recursive: true });
  const file = join(out, `${name}.bundle`);
  const ref = `refs/far/${name}`;
  git(['update-ref', ref, head]);
  const side = join(tmp, 'side.git');
  execFileSync('git', ['init', '-q', '--bare', side]);
  execFileSync('git', ['-C', side, 'fetch', '-q', at, `${ref}:refs/heads/far`, 'refs/remotes/origin/main:refs/heads/base']);
  execFileSync('git', ['-C', side, 'symbolic-ref', 'HEAD', 'refs/heads/far']);
  execFileSync('git', ['-C', side, 'bundle', 'create', '-q', file, 'HEAD', '^base']);
  git(['update-ref', '-d', ref]);
  console.log(`${file}（${head.slice(0, 7)}）`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
