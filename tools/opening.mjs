/**
 * 最初の画面の見せ場（src/play/attract.ts）を撮る。決まった速さで1コマずつ進めるので、遅い機械でも同じ絵になる。
 *   npm run opening -- 390 844            要所の12枚を shots/opening-390.png に
 *   npm run opening -- 960 600 movie      1周ぶんの動画を shots/opening-960.mp4 に（要 ffmpeg）
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { createServer } from 'vite';
import { openBrowser } from './browser.mjs';
import { turn } from './turn.mjs';

const [w = 390, h = 844] = process.argv.slice(2, 4).map(Number);
const movie = process.argv[4] === 'movie';
await turn('最初の画面の撮影');
mkdirSync('shots', { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const browser = await openBrowser();
const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: h > w, locale: process.env.SAY ?? 'ja' });
page.on('pageerror', (e) => console.error('エラー', e.message));
await page.addInitScript(() => { window.__tool = 1; });
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`, { waitUntil: 'commit' });
await page.waitForFunction(() => !!globalThis.player, null, { timeout: 90000 });
const length = await page.evaluate(() => { renderer.setAnimationLoop(null); globalThis.now = performance.now() + 50; return attract.length; });
/** n コマ進める。描くのは最後の1コマだけ */
const step = (n, ms) => page.evaluate(([n, ms]) => {
  const { render } = painter;
  for (let i = 0; i < n; i++) {
    painter.render = i < n - 1 ? () => {} : render;
    frame((now += ms));
  }
  painter.render = render;
}, [n, ms]);
if (movie) {
  const fps = 24;
  const out = `shots/opening-${w}.mp4`;
  const enc = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < Math.round(length * fps); i++) {
    await step(1, 1000 / fps);
    enc.stdin.write(await page.screenshot({ type: 'jpeg', quality: 92 }));
  }
  enc.stdin.end();
  await new Promise((r) => enc.on('close', r));
  console.log(out);
} else {
  const shots = [];
  for (let i = 0; i < 12; i++) {
    await step(Math.round((length / 12) * 30), 1000 / 30);
    shots.push(PNG.sync.read(await page.screenshot()));
  }
  const cols = w > h ? 3 : 6;
  const sheet = new PNG({ width: w * cols, height: h * Math.ceil(shots.length / cols) });
  shots.forEach((s, i) => PNG.bitblt(s, sheet, 0, 0, w, h, (i % cols) * w, Math.floor(i / cols) * h));
  writeFileSync(`shots/opening-${w}.png`, PNG.sync.write(sheet));
  console.log(`shots/opening-${w}.png`);
}
process.exit(0);
