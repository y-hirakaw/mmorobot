/**
 * 何人かで並べて作るための作業場所。1つの作業に1つ、ブランチと一緒に作る。
 *   npm run tree -- porter          ../trees/porter に、ブランチ work/porter で作る
 *   npm run tree -- porter --done   合わせ終わった場所とブランチを片づける
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, symlinkSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';

const [name, done] = process.argv.slice(2);
if (!name || !/^[a-z0-9-]+$/.test(name)) {
  console.error('使い方：npm run tree -- 名前（英小文字、数字、-）');
  process.exit(1);
}
const git = (...a) => execFileSync('git', a, { stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();
if (resolve(git('rev-parse', '--git-common-dir')) !== resolve('.git')) throw new Error('元の作業場所（.git のある所）で動かしてください');
const dir = resolve('..', 'trees', name);
const branch = `work/${name}`;
if (done) {
  // 直しかけが残っていたら、git が止める
  if (existsSync(`${dir}/node_modules`)) unlinkSync(`${dir}/node_modules`);
  git('worktree', 'remove', dir);
  git('branch', '-D', branch);
  console.log(`${dir} と ${branch} を片づけました`);
} else {
  mkdirSync(resolve('..', 'trees'), { recursive: true });
  git('worktree', 'add', '-q', '-b', branch, dir);
  symlinkSync(resolve('node_modules'), `${dir}/node_modules`);
  console.log(`${dir}（${branch}）`);
}
