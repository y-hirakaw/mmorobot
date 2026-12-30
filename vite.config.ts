import { defineConfig } from 'vite';

// GitHub Pages のサブパスでも、ファイルを直接置いた場所でも動くよう相対パスにする
// PAGE=lineup を付けると、機体案のページだけを dist-lineup/ に作る
const page = process.env.PAGE;
// SITE=1 を付けると、公開用の site/ に作る。公開の処理（pages.yml）が GitHub の上で作るので、リポジトリには入れない
const site = !!process.env.SITE;

export default defineConfig({
  base: './',
  // アイコンと紹介画像は、公開用のページにだけ入れる
  publicDir: site ? 'public' : false,
  build: page
    ? { chunkSizeWarningLimit: 1200, outDir: `dist-${page}`, rolldownOptions: { input: `${page}.html` } }
    : { chunkSizeWarningLimit: 1200, outDir: site ? 'site' : 'dist' },
});
