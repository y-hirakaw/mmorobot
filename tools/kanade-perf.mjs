/**
 * カナデの残像の重さを測る。敵の前で振り続け、残像0、1、2体の1コマを比べる。
 *   node tools/kanade-perf.mjs          ふつうの速さと、CPUを5倍遅くした時（スマホ相当）
 * 計算は frame() から描画を除いた時間。描画の時間は、GPUの無い環境ではCPUで塗るので、実機より頂点と塗りを重く見積もる
 */
import { createServer } from 'vite';
import { openBrowser } from './browser.mjs';
import { turn } from './turn.mjs';

process.env.LAND = 'kanade';
await turn('カナデの重さ');
// ROOT=場所 を付けると、別の作業場所（前の版）を測る
if (process.env.ROOT) process.chdir(process.env.ROOT);
const server = await createServer({ root: process.cwd(), server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const browser = await openBrowser();
const rows = [];
for (const slow of [1, 5]) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  page.on('pageerror', (e) => console.error('エラー', e.message));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
  await page.waitForFunction(() => globalThis.game?.kanade);
  await page.waitForTimeout(800);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
  for (const r of await page.evaluate((slow) => {
    document.querySelector('.kanade-card .go').click();
    renderer.setAnimationLoop(null);
    renderer.info.autoReset = false;
    const gl = renderer.getContext();
    const none = { moveX: 0, moveY: 0, lookX: 0, lookY: 0, boost: false, dash: false, rise: false, fire: true, partX: 0, partY: 0, partStep: 0, side: 0, pick: null, lock: false, about: false, art: -1, supply: -1 };
    controls.read = () => ({ ...none });
    const e = game.enemies.find((k) => k.type === 'howitzer');
    for (const k of game.enemies) k.stun = 1e9;
    e.power = { ...e.power, hp: e.power.hp * 1e4 };
    for (const k in e.parts) e.parts[k] *= 1e4;
    const render = painter.render.bind(painter);
    /** 材質の作り直し（シェーダーの組み立て）と、GPUへ送った量 */
    let links = 0;
    let bytes = 0;
    const link = gl.linkProgram.bind(gl);
    gl.linkProgram = (p) => { links++; link(p); };
    for (const k of ['bufferData', 'bufferSubData', 'texSubImage2D', 'texImage2D']) {
      const was = gl[k].bind(gl);
      gl[k] = (...a) => { const d = a.find((q) => ArrayBuffer.isView(q)); if (d) bytes += k === 'bufferSubData' && a[4] ? a[4] * d.BYTES_PER_ELEMENT : d.byteLength; was(...a); };
    }
    const think = [];
    let paint = 0;
    painter.render = (...a) => {
      const t = performance.now();
      render(...a);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      paint += performance.now() - t;
    };
    let own = 0;
    const up = ensemble.update.bind(ensemble);
    ensemble.update = (...a) => { const t = performance.now(); up(...a); own += performance.now() - t; };
    let now = performance.now() + 1e5;
    const out = [];
    const order = [0, 1, 2, 0, 1, 2];
    const sums = [[], [], []];
    for (const n of order) {
      Object.assign(player.pos, { x: e.pos.x, y: 0, z: e.pos.z - 15 });
      player.yaw = 0;
      Object.assign(game.lock, { enabled: true, enemy: e.id, chosen: e.id, part: 'armR' });
      const N = slow > 1 ? 60 : 100;
      for (let i = 0; i < N + 30; i++) {
        Object.assign(game.kanade, { tempo: [40, 66, 95][n], hold: 9 });
        if (i === 30) { paint = own = links = bytes = 0; think.length = 0; renderer.info.reset(); globalThis.t0 = performance.now(); }
        const [t, q] = [performance.now(), paint];
        frame((now += 1000 / 60));
        think.push(performance.now() - t - (paint - q));
      }
      const all = (performance.now() - globalThis.t0) / N;
      think.sort((a, b) => a - b);
      sums[n].push({ top: think[Math.floor(think.length * 0.95)], links, kb: bytes / N / 1024, all, paint: paint / N, own: own / N, calls: renderer.info.render.calls / N, tris: renderer.info.render.triangles / N });
    }
    sums.forEach((list, n) => {
      const m = Object.fromEntries(Object.keys(list[0]).map((k) => [k, Math.min(...list.map((q) => q[k]))]));
      out.push({ slow, n, ...m });
    });
    return out;
  }, slow)) rows.push(r);
  await page.close();
}
const f = (v, d = 1) => v.toFixed(d);
console.log('| CPU | 残像 | 1コマ | 計算 | 計算の重いコマ（上位5%） | うち残像 | 描画 | 描く回数 | 三角形 | 組み立て直し | 送る量 | 0体との比 |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const r of rows) {
  const base = rows.find((k) => k.slow === r.slow && !k.n);
  console.log(`| ${r.slow === 1 ? 'そのまま' : `${r.slow}倍遅く`} | ${r.n}体 | ${f(r.all)}ms | ${f(r.all - r.paint)}ms | ${f(r.top)}ms | ${f(r.own, 2)}ms | ${f(r.paint)}ms | ${f(r.calls, 0)} | ${f(r.tris / 1000)}千 | ${f(r.links, 0)}回 | ${f(r.kb, 0)}KB | ×${f(r.all / base.all, 2)} |`);
}
await browser.close();
await server.close();
process.exit(0);
