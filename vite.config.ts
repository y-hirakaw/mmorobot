import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';

// GitHub Pages のサブパスでも、ファイルを直接置いた場所でも動くよう相対パスにする
// PAGE=lineup を付けると、機体案のページだけを dist-lineup/ に作る
const page = process.env.PAGE;
// SITE=1 を付けると、公開用の site/ に作る。公開の処理（pages.yml）が GitHub の上で作るので、リポジトリには入れない
const site = !!process.env.SITE;

/** どの版か見分けるための、コミットの短い番号と日時。設定の画面の下に出す */
function version() {
  try {
    const git = (c: string) => execSync(`git ${c}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    const at = new Date(git('log -1 --format=%cI')).toLocaleString('sv-SE', { timeZone: 'Asia/Tokyo' }).slice(0, 16);
    // 手元で直している途中の物には + を付ける
    return `${git('rev-parse --short=7 HEAD')}${git('status --porcelain') ? '+' : ''}（${at}）`;
  } catch {
    return '不明';
  }
}

export default defineConfig({
  define: { __LAND__: JSON.stringify(process.env.LAND ?? ''), __TALE__: JSON.stringify(process.env.TALE ?? ''), __VERSION__: JSON.stringify(version()) },
  base: './',
  // アイコンと紹介画像は、公開用のページにだけ入れる
  publicDir: site ? 'public' : false,
  build: page
    ? { chunkSizeWarningLimit: 1200, outDir: `dist-${page}`, rolldownOptions: { input: `${page}.html` } }
    : process.env.LAND
      ? { chunkSizeWarningLimit: 1200, outDir: ['kanade', 'mikaboshi', 'ascend'].includes(process.env.LAND) ? `dist-${process.env.LAND}` : 'dist-land' }
      : process.env.TALE
        ? { chunkSizeWarningLimit: 1200, outDir: 'dist-tale' }
        : { chunkSizeWarningLimit: 1200, outDir: site ? 'site' : 'dist' },
});
