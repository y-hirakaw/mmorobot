/**
 * 上位タイプになる所の試しのページを撮る。shots/ascend-view/ に、番号と日本語の名前で1枚ずつ書く。
 *   node tools/ascend-shot.mjs          全部（スマホの縦 420x722 と PC）
 *   node tools/ascend-shot.mjs 塔       名前に含まれる物だけ
 * 1コマ 1/60 秒で進めるので、いつも同じ瞬間が撮れる
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { openBrowser } from './browser.mjs';
import { clock } from './clock.mjs';
import { turn } from './turn.mjs';

process.env.LAND = 'ascend';
clock('shot');
await turn('撮影');
const want = process.argv[2] ?? '';
const OUT = process.env.OUT ?? 'shots/ascend-view';
mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const browser = await openBrowser();
/** 名前、始める保存の番号、そこから進む手順 */
const LIST = [
  ['塔_途中', 2, 'tower'], ['塔_条件を満たした', 0, 'tower'], ['塔_上位の無いタイプ', 4, 'tower'], ['問い', 0, 'ask'],
  ['カナデ_1集まる', 0, 'rite', 1.1], ['カナデ_2弾ける', 0, 'rite', 1.45], ['カナデ_3名前', 0, 'rite', 2.5],
  ['ミカボシ_1集まる', 1, 'rite', 1.1], ['ミカボシ_2弾ける', 1, 'rite', 1.45], ['ミカボシ_3名前', 1, 'rite', 2.6],
  ['ツリー_カナデ', 0, 'tree'], ['ツリー_ミカボシ', 1, 'tree'], ['狩り_カナデ', 5, 'hunt'], ['一覧', -1, ''],
  ['入れ替え', 0, 'swap'], ['後ろ姿_カナデ', 5, 'back'], ['後ろ姿_ミカボシ', 6, 'back'], ['後ろ姿_シラベ', 0, 'back'],
];
for (const [label, width, height, touch] of [['PC', 1280, 720, false], ['縦', 420, 722, true], ['小', 360, 640, true], ['横', 844, 390, true]]) {
  const mine = LIST.map(([name, ...rest], i) => [`${String(i + 1).padStart(2, '0')}_${name}_${label}`, ...rest]).filter(([n]) => n.includes(want));
  // 小さい画面と横は、名前で頼んだ時だけ撮る
  if (!mine.length || (!want && ['小', '横'].includes(label))) continue;
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, locale: process.env.SAY ?? 'ja' });
  page.on('pageerror', (e) => console.error('エラー', e.message));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
  await page.waitForFunction(() => globalThis.game && globalThis.rite);
  await page.waitForTimeout(900);
  for (const [name, sample, what, at] of mine) {
    await page.evaluate(([sample, what, at]) => {
      renderer.setAnimationLoop(null);
      globalThis.clockAt ??= performance.now() + 1e5;
      const render = (globalThis.drawOf ??= painter.render.bind(painter));
      const go = (n) => {
        for (let i = 0; i < n; i++) {
          painter.render = i === n - 1 ? render : (s, c) => (s.updateMatrixWorld(), c.updateMatrixWorld());
          frame((clockAt += 1000 / 60));
        }
      };
      // 暗転は実際の時間で明けるので、撮る間は外す
      document.querySelector('.fade').style.display = 'none';
      const click = (q) => document.querySelector(q).click();
      if (garage.isOpen) garage.close();
      if (document.querySelector('.tower:not(.samples):not([hidden])')) click('.tower:not(.samples) [data-do=close]');
      if (document.querySelector('.ask:not([hidden]) [data-no]')) click('.ask:not([hidden]) [data-no]');
      if (rite.active) document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true }));
      if (garage.isOpen) garage.close();
      if (sample < 0) return samples.show(true);
      click(`.samples [data-i="${sample}"]`);
      go(30);
      if (what === 'back') return go(90);
      if (what === 'hunt') {
        const [a, b] = ['rondo', 'chainRush'];
        Object.assign(game.inv.arts.learned, { chainRush: 5, rondo: 5, salvo: 5, finale: 5 });
        game.inv.arts.set = [b, a, 'salvo', 'finale'];
        game.leaving = { map: 'yard', at: [12, 190, 3.14] };
        go(3);
        const e = game.enemies.filter((k) => k.mode !== 'dead').sort((p, q) => Math.hypot(p.pos.x - player.pos.x, p.pos.z - player.pos.z) - Math.hypot(q.pos.x - player.pos.x, q.pos.z - player.pos.z))[0];
        Object.assign(player.pos, { x: e.pos.x, z: e.pos.z + 13 });
        Object.assign(game.lock, { enabled: true, enemy: e.id, chosen: e.id });
        game.kanade.tempo = 90;
        game.kanade.hold = 9;
        return go(40);
      }
      document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', bubbles: true, cancelable: true }));
      go(2);
      if (what === 'tower') return;
      click('.tower [data-do=rise]');
      if (what === 'ask') return go(1);
      click('.ask:not([hidden]) [data-yes]');
      go(Math.round(((at ?? 1) + 0.45) * 60));
      if (!['tree', 'swap'].includes(what)) return;
      document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true }));
      go(1);
      if (what === 'swap') click('[data-do=artLearn]');
    }, [sample, what, at]);
    if (touch) await page.evaluate(() => document.body.classList.add('uses-touch'));
    // 通り過ぎる字幕は、撮るときだけ止める
    await page.waitForTimeout(['rite', 'hunt'].includes(what) ? 1200 : 300);
    writeFileSync(`${OUT}/${name}.png`, await page.screenshot({ timeout: 180000 }));
    console.log(name);
  }
  await page.close();
}
await browser.close();
await server.close();
process.exit(0);
