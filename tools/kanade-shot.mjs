/**
 * カナデの試しのページを撮る。shots/kanade-view/ に、番号と日本語の名前で1枚ずつ書く。
 *   node tools/kanade-shot.mjs          全部
 *   node tools/kanade-shot.mjs 輪舞     名前に含まれる物だけ
 * 1コマ 1/60 秒で進めるので、いつも同じ瞬間が撮れる
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { openBrowser } from './browser.mjs';
import { clock } from './clock.mjs';
import { drive } from './kanade-drive.mjs';
import { turn } from './turn.mjs';

process.env.LAND = 'kanade';
clock('shot');
await turn('撮影');
const want = process.argv[2] ?? '';
const OUT = process.env.OUT ?? 'shots/kanade-view';
mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await openBrowser();

async function open(width, height, touch) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, locale: process.env.SAY ?? 'ja' });
  page.on('pageerror', (e) => console.error('エラー', e.message));
  await page.goto(url + (process.env.GLARE ? '?glare' : ''));
  await page.waitForFunction(() => globalThis.game?.kanade);
  await page.waitForTimeout(900);
  return page;
}
const shot = async (page, name) => {
  writeFileSync(`${OUT}/${name}.png`, await page.screenshot());
  console.log(name);
};
const has = (...names) => names.some((n) => n.includes(want));

if (has('01_はじめの説明')) {
  const page = await open(1280, 720, false);
  await shot(page, '01_はじめの説明');
  await page.close();
}
const list = ['02_調子なし', '03_調子1段', '04_調子2段_残像1体', '05_調子3段_残像2体', '06_連ね縮地_踏み込み', '07_連ね縮地_斬り抜け', '08_輪舞_自分の輪', '09_輪舞_残像の輪', '10_斉射_剣と砲', '11_斉射_機関銃と砲', '12_総奏_四方で構える', '13_総奏_斬り込む', '14_噴進大剣_調子3段'];
if (has(...list, '32_総奏_合計')) {
  const page = await open(1280, 720, false);
  await drive(page);
  const act = async (name, run) => {
    if (!name.includes(want)) return;
    await page.evaluate(run);
    await shot(page, name);
  };
  for (const [name, tempo] of [[list[0], 6], [list[1], 36], [list[2], 66], [list[3], 100]]) if (name.includes(want)) {
    await page.evaluate((t) => { face('howitzer', 15); fixed = t; go(70, { fire: true }); for (let i = 0; i < 40 && !(game.swing.armR.recover > 0.12); i++) go(1, { fire: true }); go(6, { fire: true }); }, tempo);
    await shot(page, name);
  }
  await act(list[4], () => { face('howitzer', 34); fixed = 100; go(1, {}, { art: 0 }); go(15); });
  await act(list[5], () => { face('howitzer', 34); fixed = 100; go(1, {}, { art: 0 }); for (let i = 0; i < 60 && game.casting.rush; i++) go(1); go(8); });
  await act(list[6], () => { face('halfling', 9); fixed = 100; go(1, {}, { art: 1 }); go(20); });
  await act(list[7], () => { face('halfling', 9); fixed = 100; go(1, {}, { art: 1 }); go(38); });
  await act(list[8], () => { face('howitzer', 34); fixed = 100; go(1, {}, { art: 2 }); for (let i = 0; i < 120 && !game.shots.some((k) => k.salvo); i++) go(1); go(2); });
  await act(list[10], () => { face('howitzer', 24); game.kanade.tempo = 100; go(1, {}, { art: 3 }); go(23); });
  await act(list[11], () => { face('howitzer', 24); game.kanade.tempo = 100; go(1, {}, { art: 3 }); for (let i = 0; i < 60 && game.kanade.finale?.cut !== 3; i++) go(1); go(1); });
  await act('32_総奏_合計', () => { face('howitzer', 24); game.kanade.tempo = 100; go(1, {}, { art: 3 }); for (let i = 0; i < 60 && game.kanade.finale?.cut !== 3; i++) go(1); go(20); });
  await act(list[9], () => { panel.onArms(3); go(120); face('howitzer', 34); fixed = 100; go(1, {}, { art: 2 }); for (let i = 0; i < 120 && !game.shots.some((k) => k.salvo); i++) go(1); go(2); });
  await act(list[12], () => { panel.onArms(2); face('howitzer', 17); fixed = 100; go(70, { fire: true }); for (let i = 0; i < 80 && !(game.swing.armR.recover > 0.2); i++) go(1, { fire: true }); go(5, { fire: true }); });
  await page.close();
}
for (const [n, label, w, h] of [[15, '縦', 390, 844], [18, '横', 844, 390]]) {
  const names = [`${n}_スマホ${label}_説明`, `${n + 1}_スマホ${label}_調子3段`, `${n + 2}_スマホ${label}_輪舞`];
  if (!has(...names)) continue;
  const page = await open(w, h, true);
  await shot(page, names[0]);
  await drive(page);
  await page.evaluate(() => { face('howitzer', 15); fixed = 100; go(70, { fire: true }); for (let i = 0; i < 40 && !(game.swing.armR.recover > 0.12); i++) go(1, { fire: true }); go(6, { fire: true }); });
  await shot(page, names[1]);
  await page.evaluate(() => { face('halfling', 9); fixed = 84; go(1, {}, { art: 1 }); go(24); });
  await shot(page, names[2]);
  await page.close();
}
await browser.close();
await server.close();
process.exit(0);
