// ゲームのサイトへ上げる zip を作る。dist-portal/game.zip
// index.html を小さいまま、JS と CSS を別のファイルで入れる（PLiCy は index.html を 500KB 未満にする決まり）。itch.io などでも同じ物が使える。
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, statSync } from 'node:fs';

const at = (p) => new URL(`../${p}`, import.meta.url).pathname;
rmSync(at('dist-portal'), { recursive: true, force: true });
mkdirSync(at('dist-portal/game'), { recursive: true });
for (const p of ['index.html', 'assets']) cpSync(at(`dist/${p}`), at(`dist-portal/game/${p}`), { recursive: true });
execFileSync('zip', ['-qr', '../game.zip', '.'], { cwd: at('dist-portal/game') });
const kb = (p) => Math.round(statSync(at(p)).size / 1024);
if (kb('dist-portal/game/index.html') >= 500) throw new Error('index.html が 500KB を超えた');
console.log(`dist-portal/game.zip ${kb('dist-portal/game.zip')} KB`);
