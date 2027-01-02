/**
 * ミカボシの重さを測る。敵6体の前で、何もしない時、星6つ、圧縮、星環の1コマを比べる。
 *   node tools/mikaboshi-perf.mjs
 * 計算は frame() から描画を除いた時間。GPUの無い環境では、描画の時間は実機より長く出る
 */
import { trialPage } from './trial-page.mjs';

const { open, drive, close } = await trialPage('mikaboshi');
const page = await open(390, 844, true);
await drive(page);
const rows = await page.evaluate(() => {
  renderer.info.autoReset = false;
  const inner = painter.render;
  let paint = 0;
  const render = Object.getPrototypeOf(painter).render.bind(painter);
  void inner;
  const hang = (n) => { const m = game.mikaboshi; m.stars = Array.from({ length: n }, (_, i) => ({ id: m.next++, weight: 1 + i * 0.5, tone: '#8f7f5c' })).reverse(); };
  const out = [];
  for (const [name, run, n] of [['何もしない', () => hang(0), 60], ['星6つ', () => hang(6), 60], ['圧縮', () => { hang(6); go(1, {}, { art: 0 }); }, 80], ['星環', () => { hang(6); go(1, {}, { art: 3 }); }, 100], ['星天降し', () => { hang(6); go(1, {}, { art: 2 }); }, 110]]) {
    face('halfling', 14, 1e3);
    run();
    const think = [];
    let [calls, tris] = [0, 0];
    for (let i = 0; i < n; i++) {
      controls.read = () => ({ moveX: 0, moveY: 0, lookX: 0, lookY: 0, boost: false, dash: false, rise: false, fire: false, partX: 0, partY: 0, partStep: 0, side: 0, pick: null, lock: false, about: false, art: -1, supply: -1 });
      paint = 0;
      painter.render = (...a) => { const t = performance.now(); render(...a); paint += performance.now() - t; };
      renderer.info.reset();
      const t = performance.now();
      frame((globalThis.clockAt = (globalThis.clockAt ?? performance.now() + 1e7) + 1000 / 60));
      think.push(performance.now() - t - paint);
      calls += renderer.info.render.calls;
      tris += renderer.info.render.triangles;
    }
    think.sort((a, b) => a - b);
    out.push([name, think[n >> 1].toFixed(1), think[Math.floor(n * 0.95)].toFixed(1), Math.round(calls / n), (tris / n / 1000).toFixed(1)]);
  }
  return out;
});
console.log('| 場面 | 計算（中央、ms） | 重いコマ（上位5%） | 描く回数 | 面（千） |\n| --- | --- | --- | --- | --- |');
for (const r of rows) console.log(`| ${r.join(' | ')} |`);
await close();
process.exit(0);
