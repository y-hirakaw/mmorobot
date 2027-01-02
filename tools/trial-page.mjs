/**
 * 上位タイプの試しのページを撮る道具の、共通の部分。開く、止めて1コマずつ進める、敵と向き合う
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { openBrowser } from './browser.mjs';
import { clock } from './clock.mjs';
import { drive } from './kanade-drive.mjs';
import { turn } from './turn.mjs';

/** land は、kanade か mikaboshi。game の中の名前と同じ */
export async function trialPage(land) {
  process.env.LAND = land;
  clock('shot');
  await turn('撮影');
  const OUT = process.env.OUT ?? `shots/${land}-view`;
  mkdirSync(OUT, { recursive: true });
  const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' });
  await server.listen();
  const url = `http://127.0.0.1:${server.httpServer.address().port}/`;
  const browser = await openBrowser();

  async function open(width, height, touch) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, locale: process.env.SAY ?? 'ja' });
    page.on('pageerror', (e) => console.error('エラー', e.message));
    await page.goto(url + (process.env.GLARE ? '?glare' : ''));
    await page.waitForFunction((k) => globalThis.game?.[k], land);
    await page.waitForTimeout(900);
    return page;
  }
  const shot = async (page, name) => {
    writeFileSync(`${OUT}/${name}.png`, await page.screenshot({ timeout: 180000 }));
    console.log(name);
  };
  const close = async () => {
    await browser.close();
    await server.close();
  };
  return { browser, open, shot, drive, close };
}
