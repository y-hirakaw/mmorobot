/**
 * 通信の窓を撮る。
 *   node tools/comms-shot.mjs faces              先に描いておく顔の絵を、表情ごとに全部。下に、窓の中の動きを絵が替わるたびに12枚ずつ
 *   node tools/comms-shot.mjs all small pc yoko  話の場面と戦いの声を、選んだ大きさで。ヒナノは共闘で、ふつう、強がり、乱れの強い時、第4話の置き場所。WHO=murk で片方だけ、SAY=en で英語
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { openBrowser } from './browser.mjs';
import { turn } from './turn.mjs';

const [mode = 'faces', ...sizes] = process.argv.slice(2);
const OUT = 'shots/comms';
mkdirSync(OUT, { recursive: true });
const VIEW = { tate: [390, 844], small: [420, 722], yoko: [844, 390], pc: [1280, 720] };
const save = (name, png) => writeFileSync(`${OUT}/${name}.png`, png);

await turn('通信の窓の撮影');
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const browser = await openBrowser();
const memory = readFileSync(new URL('./screens-save.json', import.meta.url), 'utf8');

async function open(tale, size) {
  const [width, height] = VIEW[size];
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: size === 'pc' ? 1 : 2, hasTouch: size !== 'pc', locale: process.env.SAY ?? 'ja' });
  page.on('pageerror', (e) => console.error('エラー', e.message));
  await page.addInitScript((t) => localStorage.setItem('mmorobot.save', t), memory);
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
  await page.waitForFunction(() => !!globalThis.player, null, { timeout: 90000 });
  await page.waitForTimeout(1500);
  await page.addStyleTag({ content: '.help,.keys,.fps,.hurt{display:none!important}' });
  await page.evaluate(([tale, touch]) => {
    if (touch) document.body.classList.add('uses-touch');
    game.inv.story = tale === 'valley' ? 1 : 2;
    game.leaving = tale === 'valley' ? { map: 'valley', at: [0, -226, 0] } : { map: 'graveyard', at: [0, -206, 0] };
  }, [tale, size !== 'pc']);
  await page.waitForFunction(() => document.body.classList.contains('in-story'), null, { timeout: 60000 });
  if (tale === 'valley') return page;
  // 手合わせを終わらせ、顔を見せる話をとばして、共闘へ。手合わせの声は、窓の無い小さい字のまま
  await page.click('[data-skip]');
  await page.waitForTimeout(2000);
  if (mode === 'all') {
    await page.evaluate(() => { game.duel.left = 46.3; });
    await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.call.voice') ?? document.body).opacity) > 0.9 && document.querySelector('.call.voice'), null, { timeout: 60000, polling: 16 });
    await page.addStyleTag({ content: '.call.voice:not(.with-comm){opacity:1!important;animation:none!important}' });
    save(`${size}-spar`, await page.screenshot());
  }
  await page.evaluate(() => { game.duel.left = 0.01; });
  await page.waitForFunction(() => document.body.classList.contains('in-story'), null, { timeout: 60000 });
  await page.waitForFunction(() => hud.comm.faces.jobs.length === 0 && !hud.comm.faces.busy, null, { timeout: 120000 });
  return page;
}

if (mode === 'faces') {
  const page = await open('same', 'tate');
  const url = await page.evaluate(() => {
    const c = hud.comm;
    const { made } = c.faces;
    const [w, h] = [49 * 3, 56 * 3];
    const faces = [...new Set([...made.keys()].map((k) => k.split(':')[1]))];
    const cv = document.createElement('canvas');
    [cv.width, cv.height] = [(w + 6) * 12, (h + 22) * 8];
    const g = cv.getContext('2d');
    g.fillStyle = '#e8e4d8';
    g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#16211f';
    g.font = '14px sans-serif';
    g.imageSmoothingEnabled = false;
    const put = (src, x, y, text) => {
      g.drawImage(src, x * (w + 6), y * (h + 22), w, h);
      g.fillText(text, x * (w + 6) + 3, y * (h + 22) + h + 15);
    };
    const one = document.createElement('canvas');
    [one.width, one.height] = [49, 56];
    const o = one.getContext('2d');
    for (const [k, rgb] of made) {
      const [, f, m] = k.split(':');
      const img = o.createImageData(49, 56);
      for (let i = 0; i < 49 * 56; i++) img.data.set([rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2], 255], i * 4);
      o.putImageData(img, 0, 0);
      put(one, faces.indexOf(f), m === 'shut' ? 3 : Number(m), `${f} ${m}`);
    }
    clearInterval(c.timer);
    c.timer = 1;
    [['hinano', 'calm', 0, '開く→ふだん'], ['hinano', 'brave', 0, '強がり'], ['hinano', 'brave', 0.8, '乱れ 0.8'], ['murk', 'calm', 0, '謎の乗り手']].forEach(([voice, face, rough, text], row) => {
      c.air = null;
      c.show({ voice, face });
      c.talk(9000);
      c.rough = rough;
      for (let i = 0; i < 12; i++) {
        c.opened = performance.now() - (row ? 999 : i * 84);
        c.draw();
        put(c.cv, i, row + 4, text);
      }
    });
    c.rough = 0;
    return cv.toDataURL();
  });
  save('faces', Buffer.from(url.split(',')[1], 'base64'));
} else for (const size of sizes) for (const who of (process.env.WHO ?? 'hinano murk').split(' ')) {
  const page = await open(who === 'murk' ? 'valley' : 'same', size);
  for (let i = 1; who === 'murk' && i < 30; i++) {
    await page.waitForTimeout(400);
    if (!(await page.evaluate(() => document.querySelector('.story').classList.contains('ready')))) await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
    const s = await page.evaluate(() => ({ on: !document.querySelector('.story .comm').hidden, ask: document.querySelector('.story').classList.contains('asking') }));
    if (i > 3 && s.on && !s.ask) break;
    await page.keyboard.press(s.ask ? '1' : 'Enter');
  }
  await page.waitForTimeout(2200);
  if (who === 'murk') save(`${size}-story-${who}`, await page.screenshot());
  await page.click('[data-skip]');
  await page.waitForTimeout(2500);
  for (const [name, face, rough, text] of who === 'murk' ? [['', 'calm', 0, 'いいぞ、もっと来い']] : [['-calm', 'oh', 0, '黄色い腕、もいで！'], ['-brave', 'brave', 0, 'もういいって！　うち置いて、逃げて！'], ['-rough', 'brave', 0.8, 'もういいって！　うち置いて、逃げて！']]) {
    await page.evaluate(([who, face, rough, text]) => {
      Object.assign(player, { hp: player.maxHp, energy: player.maxEnergy });
      hud.call(`「${text}」`, who === 'murk' ? '？？？' : 'ヒナノ', true);
      Object.assign(hud, { callTimer: 60 });
      hud.comm.air.face = face;
      hud.comm.rough = rough;
    }, [who, face, rough, text]);
    await page.waitForTimeout(1300);
    save(`${size}-fight-${who}${name}`, await page.screenshot());
  }
  if (who === 'hinano') {
    // 長い台詞の折り返しと、ほかの枠との重なりを、全部の掛け声で確かめる
    const bad = await page.evaluate(async (more) => {
      const { bouts } = (await import('/src/data/story.json?import')).default;
      const pull = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(pull) : []);
      const all = [...Object.values(bouts).flatMap((b) => pull([b.words, b.shouts, b.bare, b.captive?.calls])), ...more];
      const out = [];
      for (const captive of [false, true]) {
        document.body.classList.toggle('has-captive', captive);
        for (const t of all) {
          hud.call(`「${t}」`, 'ヒナノ', true);
          const c = document.querySelector('.call.with-comm');
          const rows = new Map();
          for (const u of c.querySelectorAll('u')) rows.set(u.offsetTop, (rows.get(u.offsetTop) ?? '') + u.textContent);
          const short = [...rows.values()].filter((l) => l.length < 4 && rows.size > 1);
          const r = c.getBoundingClientRect();
          if (short.length || rows.size > 4 || r.height > 132) out.push([captive, [...rows.values()].join('／'), Math.round(r.bottom)].join(' '));
        }
      }
      document.body.classList.remove('has-captive');
      return out;
    }, JSON.parse(process.env.MORE ?? '[]'));
    console.log(size, '直す所', bad);
    // 第4話の配置。図の代わりに、同じ大きさの枠を置く
    await page.evaluate(() => {
      document.body.classList.add('has-captive');
      hud.call('「なんで、まだいんの。逃げていいんだよ？」', 'ヒナノ', true);
      hud.callTimer = 60;
      hud.comm.air.face = 'brave';
      if (innerWidth < 760) document.querySelector('.hud').insertAdjacentHTML('beforeend', '<div style="position:fixed;top:157px;right:12px;width:104px;height:128px;background:#10151ce0;border:1px dashed #f0b632;box-sizing:border-box">図の場所</div>');
    });
    await page.waitForTimeout(1300);
    save(`${size}-captive`, await page.screenshot());
  }
  await page.close();
}
await browser.close();
await server.close();
console.log(OUT);
process.exit(0);
