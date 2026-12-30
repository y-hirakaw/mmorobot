import { defineConfig } from 'vite';

// GitHub Pages のサブパスでも、ファイルを直接置いた場所でも動くよう相対パスにする
// PAGE=lineup を付けると、機体案のページだけを dist-lineup/ に作る
const page = process.env.PAGE;

export default defineConfig({
  base: './',
  build: page
    ? { chunkSizeWarningLimit: 1200, outDir: `dist-${page}`, rolldownOptions: { input: `${page}.html` } }
    : { chunkSizeWarningLimit: 1200 },
});
