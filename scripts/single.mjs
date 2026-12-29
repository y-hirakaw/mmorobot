// dist/ の JS と CSS を1つの HTML に埋め込み、dist/single.html を作る。
// サーバーなしで人に渡して試してもらうため。
import { readFileSync, writeFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../dist/${p}`, import.meta.url), 'utf8');
let html = read('index.html');
let js = '';
html = html.replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_, p) => {
  js += read(p);
  return '';
});
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_, p) => `<style>${read(p)}</style>`);
if (!js) throw new Error('埋め込む JS が見つかりません');
const tag = `<script type="module">${js.replace(/<\/script/g, '<\\/script')}</script>`;
html = html.replace('</body>', () => `${tag}</body>`);
writeFileSync(new URL('../dist/single.html', import.meta.url), html);
console.log(`dist/single.html ${(html.length / 1024).toFixed(0)} KB`);
