import { defineConfig } from 'vite';

// GitHub Pages のサブパスでも、ファイルを直接置いた場所でも動くよう相対パスにする
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 1200 },
});
