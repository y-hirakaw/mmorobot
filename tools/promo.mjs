/**
 * 告知とゲームのサイトに使う絵と動画を作る。shots/promo/ に出す。どれもゲームの画面そのもので、描き足さない（題字だけ重ねる）
 *   npm run promo -- cover            表紙（itch.io の 630x500、英語）
 *   npm run promo -- movie 1280 720   見せ場とボスをつないだ動画（字幕入り、音なし）。SAY=en で英語
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { openBrowser } from './browser.mjs';
import { turn } from './turn.mjs';

const OUT = 'shots/promo';
const say = process.env.SAY ?? 'ja';
const [what = 'cover', w = 1280, h = 720] = [process.argv[2], ...process.argv.slice(3, 5).map(Number)];
// 表紙は大きめに描いて、機体の周りだけを 630x500 で切り出す
const CLIP = { x: 20, y: 200, width: 630, height: 500 };
const [W, H] = what === 'cover' ? [1000, 720] : [Number(w), Number(h)];
mkdirSync(OUT, { recursive: true });
await turn('告知の撮影');
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const browser = await openBrowser();
const url = `http://127.0.0.1:${server.httpServer.address().port}/?lang=${say}`;
const CSS = `.title .front, .title .lang, .hud, .touch, .menu, .art-bar, .supply-bar, .help { display: none !important; }
  .promo { position: fixed; z-index: 99; inset: 0; pointer-events: none; color: #fff; font-family: 'Noto Sans CJK JP', sans-serif; font-weight: 900; }
  .promo b { position: absolute; left: 4.5%; bottom: 7%; font-size: ${Math.round(H * 0.085)}px; line-height: 1.15; text-shadow: 0 0 2px #000, 0 3px 14px #000c; }
  .promo b small { display: block; font-size: 0.45em; font-weight: 700; margin-top: 0.3em; }`;

async function open(save) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, locale: say });
  page.on('pageerror', (e) => console.error('エラー', e.message));
  await page.addInitScript((s) => { window.__tool = 1; if (s) localStorage.setItem('mmorobot.save', s); }, save ?? null);
  await page.goto(url, { waitUntil: 'commit' });
  await page.waitForFunction(() => !!globalThis.player, null, { timeout: 90000 });
  await page.addStyleTag({ content: CSS });
  await page.evaluate(() => {
    const d = document.createElement('div');
    d.className = 'promo';
    d.translate = false;
    document.body.append(d);
    globalThis.caption = (t) => { d.innerHTML = t ? `<b>${t}</b>` : ''; };
    renderer.setAnimationLoop(null);
    globalThis.now = performance.now() + 50;
  });
  return page;
}
/** n コマ進める。描くのは最後の1コマだけ */
const step = (page, n, ms) => page.evaluate(([n, ms]) => {
  const { render } = painter;
  for (let i = 0; i < n; i++) {
    painter.render = i < n - 1 ? () => {} : render;
    frame((now += ms));
  }
  painter.render = render;
}, [n, ms]);

if (what === 'cover') {
  const page = await open();
  // もいだ砲を付け終えて、正面を向いた所
  await page.addStyleTag({ content: `.reel { display: none !important; } .promo { inset: ${CLIP.y}px auto auto ${CLIP.x}px; width: ${CLIP.width}px; height: ${CLIP.height}px; } .promo b { left: 20px; bottom: 20px; font-size: 48px; }` });
  await page.evaluate(() => { attract.centered = true; });
  await step(page, Math.round(8 * 30), 1000 / 30);
  await page.evaluate((t) => caption(t), say === 'en' ? 'ROBO-GARI<small>Tear off their weapons.<br>Wear them.</small>' : 'ロボ狩り<small>もいだ武器は、<br>自分の武器になる。</small>');
  await page.screenshot({ path: `${OUT}/cover-${say}.png`, clip: CLIP });
  console.log(`${OUT}/cover-${say}.png`);
} else {
  const fps = 30;
  const out = `${OUT}/movie-${say}-${W}x${H}.mp4`;
  const enc = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const roll = async (page) => enc.stdin.write(await page.screenshot({ type: 'jpeg', quality: 92 }));
  const SAY = { 狩る: 'Hunt', もぐ: 'Tear off', 持ち帰る: 'Haul it home', 付け替える: 'Wear it', 鍛える: 'Train' };
  const page = await open();
  const { length, lines } = await page.evaluate(() => { attract.centered = true; return { length: attract.length, lines: attract.lines }; });
  for (let i = 0; i < Math.round(length * fps); i++) {
    await step(page, 1, 1000 / fps);
    const n = await page.evaluate(() => attract.lines.indexOf(attract.saying));
    await page.evaluate((t) => caption(t), say === 'en' ? SAY[lines[n]] : lines[n]);
    await roll(page);
  }
  await page.close();
  // 通し場の主。迫る枠の空いた所へ、横へ走り、跳んで抜ける
  const boss = await open(readFileSync(new URL('./screens-save.json', import.meta.url), 'utf8'));
  await boss.evaluate(() => void (game.leaving = { map: 'proof', at: [0, -45, 0], pattern: 'a' }));
  for (let i = 0; i < 90; i++) {
    await step(boss, 1, 33);
    await boss.evaluate(() => { const g = game.enemies.find((k) => k.type === 'gauger'); if (g) g.stun = 9; });
  }
  await boss.evaluate(() => {
    const foe = game.enemies.find((k) => k.type === 'gauger');
    const idle = { ...foe.mem, s: 0, g: 0, f: 0, run: 0, got: 0, dry: 0, a0: 0, a1: 0, a2: 0, hole: 0, last: 0, to: 0, held: 0, owns: 1 };
    Object.assign(foe.pos, { x: 0, z: 0 });
    foe.mem = { ...idle, phase: 1, left: 9 };
    Object.assign(player.pos, { x: 0, y: 0, z: -29 });
    game.lock.enabled = true;
    const blank = controls.read(0);
    globalThis.beat = 0;
    // 始める秒、空く側、立つ x と高さ
    const plan = [[0.2, 0, 12, 0], [3.1, 2, 0, 9]];
    let at = -1;
    controls.read = (dt) => {
      beat += dt;
      Object.assign(player, { hp: player.maxHp, energy: player.maxEnergy });
      if (at + 1 < plan.length && beat > plan[at + 1][0]) {
        at++;
        foe.mem = { ...idle, phase: 1, left: 9, s: 1, st: 0.01, sd: -1, sh: 0, sz: 5, hole: plan[at][1] };
        Object.assign(foe, { mode: 'fight', provoked: 99, stun: 0 });
      }
      const [, , x, y] = plan[Math.max(0, at)];
      const gap = player.pos.x - x;
      return { ...blank, moveX: Math.abs(gap) > 1.5 ? Math.sign(gap) : 0, moveY: 0, boost: Math.abs(gap) > 4, rise: player.pos.y < y, fire: true };
    };
  });
  // カメラが追いつくまでは撮らない
  for (let i = 0; i < 10; i++) await step(boss, 1, 1000 / fps);
  await boss.evaluate(() => void (beat = 0));
  for (let i = 0; i < 6.4 * fps; i++) {
    await step(boss, 1, 1000 / fps);
    await boss.evaluate((t) => caption(t), say === 'en' ? 'New dungeon' : '新しいダンジョン「通し場」');
    await roll(boss);
  }
  enc.stdin.end();
  await new Promise((r) => enc.on('close', r));
  console.log(out);
}
process.exit(0);
