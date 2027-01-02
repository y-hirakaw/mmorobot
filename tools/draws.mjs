/**
 * 1コマに描く回数と面の数を、描く画面ごとに数える。GPU の無い所でも変わらない数なので、スマホの重さの目安にする（docs/memo/phone.md）。
 *   node tools/draws.mjs            どの土地も、敵6体を目の前に置いて数え、上限（tools/draws.json）と比べる
 *   node tools/draws.mjs valley     その土地だけ
 *   後ろに  cpu   を付けると、計算にかかる時間（塗る時間は含まない）も出す。続けて heavy で、重い関数も
 *           pc    を付けると、PC の細かい絵で数える
 *           hurt  を付けると、敵に傷を付けて腕をもいでから撮る（数は傷の前の物）
 *           save=フォルダ  を付けると、その絵も1枚ずつ残す。base=フォルダ を付けると、前に残した絵との差を画素で数え、差を重ねた絵を diff- で残す
 *   ROOT=別の作業場所 で、そこの版を測る
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { PNG } from 'pngjs';
import { openBrowser } from './browser.mjs';
import { pageCode } from './draws-page.mjs';

const args = process.argv.slice(2);
const pc = args.includes('pc');
const cpu = args.includes('cpu');
const heavy = args.includes('heavy');
const LANDS = ['valley', 'waste', 'graveyard', 'brine', 'yard', 'still', 'town', 'works', 'lane', 'weave'];
const want = args.filter((a) => LANDS.includes(a));
const opt = (k) => args.find((a) => a.startsWith(`${k}=`))?.slice(k.length + 1);
const [save, base] = [opt('save'), opt('base')];
if (save) mkdirSync(save, { recursive: true });
const limits = JSON.parse(readFileSync(new URL('./draws.json', import.meta.url), 'utf8'));

const root = process.env.ROOT;
const server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const browser = await openBrowser();
const record = readFileSync(new URL('./screens-save.json', import.meta.url), 'utf8');
const ctx = await browser.newContext(pc ? { viewport: { width: 1280, height: 720 } } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.error('エラー', e.message));
await page.addInitScript(pageCode, record);

let bad = 0;
const man = (n) => `${(n / 10000).toFixed(1)}万`;
for (const land of want.length ? want : LANDS) {
  // 前の土地で進んだ時間が残らないよう、毎回開き直す
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
  await page.waitForFunction(() => globalThis.draws?.ready(), null, { timeout: 180000 });
  const { r, who } = await page.evaluate((land) => draws.measure(land), land);
  const sum = Object.values(r).reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
  const top = limits[land];
  const over = !pc && top && (sum[0] > top[0] || sum[1] > top[1]);
  if (over) bad++;
  console.log(`${land}：${Math.round(sum[0])}回、${man(sum[1])}面${over ? `　← 上限 ${top[0]}回、${man(top[1])}面 を超えた` : ''}　（${Object.entries(r).map(([k, v]) => `${k} ${Math.round(v[0])}回 ${man(v[1])}`).join('、')}）${who.join(' ')}`);
  if (args.includes('hurt')) await page.evaluate(() => draws.hurt());
  if (save) {
    const url = await page.evaluate(() => draws.shoot());
    const png = Buffer.from(url.split(',')[1], 'base64');
    writeFileSync(`${save}/${land}.png`, png);
    if (base) {
      const [a, b] = [PNG.sync.read(readFileSync(`${base}/${land}.png`)), PNG.sync.read(png)];
      const out = new PNG({ width: b.width, height: b.height });
      let [n, far] = [0, 0];
      for (let i = 0; i < b.data.length; i += 4) {
        const d = Math.max(...[0, 1, 2].map((k) => Math.abs(a.data[i + k] - b.data[i + k])));
        if (d > 12) n++;
        if (d > 48) far++;
        out.data.set([Math.min(255, b.data[i] / 4 + d * 2), b.data[i + 1] / 4, b.data[i + 2] / 4, 255], i);
      }
      writeFileSync(`${save}/diff-${land}.png`, PNG.sync.write(out));
      const all = b.width * b.height;
      console.log(`　絵の差：${((n / all) * 100).toFixed(2)}%（はっきり違う画素 ${((far / all) * 100).toFixed(2)}%）`);
    }
  }
  if (!cpu) continue;
  const cdp = await ctx.newCDPSession(page);
  console.log(`　計算：${await page.evaluate(() => draws.time(400))}`);
  if (!heavy) continue;
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  await cdp.send('Profiler.start');
  await page.evaluate(() => draws.time(400));
  const { profile } = await cdp.send('Profiler.stop');
  const self = new Map();
  const at = new Map(profile.nodes.map((n) => [n.id, n]));
  const kids = new Map(profile.nodes.flatMap((n) => (n.children ?? []).map((c) => [c, n.id])));
  const all = new Map();
  profile.samples.forEach((s, i) => {
    const d = profile.timeDeltas[i] / 1000;
    const name = (n) => `${n.callFrame.functionName || '(名なし)'} ${n.callFrame.url.split('/').pop().split('?')[0]}:${n.callFrame.lineNumber + 1}`;
    self.set(name(at.get(s)), (self.get(name(at.get(s))) ?? 0) + d);
    const seen = new Set();
    for (let id = s; id; id = kids.get(id)) seen.add(name(at.get(id)));
    for (const k of seen) all.set(k, (all.get(k) ?? 0) + d);
  });
  const list = (m) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, v]) => `${(v / 400).toFixed(3)}ms ${k}`).join('\n　　');
  console.log(`　自分だけの時間（1コマ。遅くしない時）\n　　${list(self)}\n　呼んだ先も含めた時間\n　　${list(all)}`);
}
await browser.close();
await server.close();
process.exit(bad ? 1 : 0);
