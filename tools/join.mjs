/**
 * 作業場所（npm run tree）で作った物を、いまの場所に合わせる。まとめる人が、1つずつ動かす。
 *   npm run join -- porter
 * 1つのコミットになる形で合わせ、自動で作るファイルを作り直し、check を通す。コミットはしない（文は .git/SQUASH_MSG に入る）。
 * 同じ所を両方が直していたら、そこで止まる。直して git add したら、もう1度 npm run join -- --finish
 */
import { execFileSync, spawnSync } from 'node:child_process';

const MADE = ['docs/balance.md', 'docs/enemies.md', 'tests/balance.json', 'docs/dps.md', 'tests/dps.json', ...['data/maps', 'data/enemies', 'data/loot', 'core/foes', 'play/foes', 'sound/foes', 'view/foes'].map((d) => `src/${d}/index.ts`)];
const git = (...a) => execFileSync('git', a, { stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();
const lines = (s) => s.split('\n').filter(Boolean);
const [name] = process.argv.slice(2);
if (!name) {
  console.error('使い方：npm run join -- 名前（または --finish）');
  process.exit(1);
}
if (name !== '--finish') {
  if (git('status', '--porcelain')) {
    console.error('いまの場所に直しかけがあります。先にコミットしてください');
    process.exit(1);
  }
  spawnSync('git', ['merge', '--squash', `work/${name}`], { stdio: 'inherit' });
}
const clash = lines(git('diff', '--name-only', '--diff-filter=U'));
// 自動で作るファイルは、どちらを取っても作り直すので同じ
for (const f of clash.filter((f) => MADE.includes(f))) {
  git('checkout', '--ours', '--', f);
  git('add', f);
}
const left = clash.filter((f) => !MADE.includes(f));
if (left.length) {
  console.error(`両方が直した所があります。直して git add してから npm run join -- --finish\n- ${left.join('\n- ')}`);
  process.exit(1);
}
for (const args of [['foes'], ['balance'], ['dps'], ['docs'], ['check', '--silent']]) {
  const { status } = spawnSync('npm', ['run', ...args], { stdio: 'inherit' });
  if (status) {
    console.error(`npm run ${args[0]} で止まりました。直したら npm run join -- --finish`);
    process.exit(1);
  }
}
git('add', '-A');
console.log('合わさりました。git diff --cached を見て、git commit してください');
