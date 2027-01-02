/**
 * 作ったページを実際に開き、画面の大きさごとに崩れていないかを確かめて、画像を残す。
 * 使い方: npm run build && npm run screens   （画像は screens/ に出る）
 * 英語の画面は SAY=en（日本語が残った所も挙げる）
 * 大きさを絞るときは npm run screens -- tate pc。別の場所の出来上がりを見るときは DIR=dist
 */
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { PNG } from 'pngjs';
import { preview } from 'vite';
import { lens, openBrowser } from './browser.mjs';
import { readMaps } from './maps.mjs';
import { clock } from './clock.mjs';
import { turn } from './turn.mjs';

clock('screens', process.argv.length - 2 || 4);
await turn('画面の確認');

const OUT = 'screens';
const only = process.argv.slice(2);
const SIZES = [
  { name: 'tate', width: 390, height: 844, touch: true },
  { name: 'tate-chiisai', width: 360, height: 640, touch: true },
  { name: 'yoko', width: 844, height: 390, touch: true },
  { name: 'pc', width: 1280, height: 720, touch: false },
].filter((s) => !only.length || only.includes(s.name));
if (!SIZES.length) throw new Error(`${only.join('、')} という大きさはありません`);
const say = process.env.SAY ?? 'ja';
const problems = [];
/** 英語の画面に残った日本語 */
const left = new Set();
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);

const server = await preview({ preview: { port: 4179, strictPort: true }, build: { outDir: process.env.DIR ?? 'dist' }, logLevel: 'error' });
const browser = await openBrowser();

/**
 * 画面の一部にある色の数。3Dが描かれていれば多く、無地なら1〜2色になる。
 * 一部だけを撮ると、重なり方が変わって不具合が隠れることがあるので、全体を撮ってから切り出す
 */
function colors(buffer, r) {
  const { data, width } = PNG.sync.read(buffer);
  const seen = new Set();
  for (let y = Math.ceil(r.y); y < r.y + r.height - 1; y += 2) {
    for (let x = Math.ceil(r.x); x < r.x + r.width - 1; x += 3) {
      const i = (y * width + x) * 4;
      seen.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
    }
  }
  return seen.size;
}

for (const s of SIZES) {
  const ng = (what) => problems.push(`${s.name}（${s.width}x${s.height}）: ${what}`);
  const page = await browser.newPage({ viewport: { width: s.width, height: s.height }, hasTouch: s.touch, isMobile: s.touch });
  page.on('pageerror', (e) => ng(`エラー ${e.message}`));
  const take = await lens(page);
  /** 直前に撮った絵。続けて描けているかを見るときは、撮り直さずにこれを使う */
  let fresh = null;
  const shot = async (name) => {
    fresh = await take({ path: `${OUT}/${s.name}-${name}.png` });
    if (say !== 'en') return;
    for (const t of await page.evaluate(() => {
      const ja = /[\u3041-\u3096\u30a1-\u30fa\u3400-\u9fff]/;
      const out = [];
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const e = n.nodeType === 3 ? n.parentElement : n;
        if (e.closest('[translate=no],style,script')) continue;
        const list = n.nodeType === 3 ? [n.data] : ['aria-label', 'title', 'placeholder'].map((a) => n.getAttribute(a) ?? '');
        out.push(...list.filter((t) => ja.test(t)));
      }
      return out;
    })) left.add(t.trim());
  };
  const press = (sel) => (s.touch ? page.locator(sel).first().tap({ timeout: 25000 }) : page.locator(sel).first().click({ timeout: 25000 }));
  const boxOf = (sel) => page.evaluate((q) => {
    const r = document.querySelector(q)?.getBoundingClientRect();
    return r && r.width ? { x: r.left, y: r.top, width: r.width, height: r.height } : null;
  }, sel);
  /** 3Dが描かれるのを待つ。無地のまま時間が来たら false */
  const drawn = async (clip) => {
    for (let i = 0; i < 12; i++) {
      if (colors(fresh ?? (await take()), clip) > 40) return true;
      fresh = null;
      await page.waitForTimeout(500);
    }
    return false;
  };
  /** 上にかぶさる札が、ほかの表示に重なっていないか、画面に収まっているか */
  const apart = async (top, others) => {
    const list = await page.evaluate(([q, os]) => {
      const seen = (e) => {
        const r = e.getBoundingClientRect();
        const c = getComputedStyle(e);
        return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && Number(c.opacity) > 0.1 ? r : null;
      };
      const a = document.querySelector(q);
      const r = a && seen(a);
      if (!r) return null;
      const out = [];
      if (r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push('画面の外');
      for (const o of os) for (const e of document.querySelectorAll(o)) {
        const k = seen(e);
        if (k && Math.min(r.right, k.right) - Math.max(r.left, k.left) > 1 && Math.min(r.bottom, k.bottom) - Math.max(r.top, k.top) > 1) out.push(`${o}（${e.textContent.trim().slice(0, 12)}）`);
      }
      return out;
    }, [top, others]);
    if (!list) ng(`${top} が出ていない`);
    else if (list.length) ng(`${top} が重なっている: ${list.join('、')}`);
  };
  const HUD = ['.doll.on', '.drone', '.cargo', '.menu button', '.art-bar button', '.touch button', '.aim .tag'];
  try {
    await page.goto(`http://localhost:4179/?lang=${say}`);
    await page.locator('.title').waitFor({ timeout: 20000 });
    await shot('1-title');
    // 見せ場が流れている間は枠が無く、画面いっぱいに描いている。遅い機械では、枠の中に立つ機体へ戻る
    const bay = await boxOf('.title .bay');
    if (!(await drawn(bay ?? { x: 0, y: 0, width: s.width, height: s.height * 0.4 }))) ng('最初の画面に機体が出ない');
    for (const b of ['quick', 'make']) if ((await boxOf(`[data-t=${b}]`)).y + 40 > s.height) ng(`最初の画面の「${b}」が画面の外`);

    await press('[data-t=quick]');
    await page.locator('.guide > div').waitFor({ timeout: 20000 });
    await page.waitForTimeout(1500);
    await shot('2-guide');
    if (!(await drawn({ x: 0, y: 0, width: s.width, height: s.height }))) ng('荒野が描かれない');
    await apart('.guide > div', HUD);

    await press('.guide button');
    await page.waitForTimeout(800);
    await shot('3-field');
    await apart('.help', HUD.filter((k) => k !== '.aim .tag'));

    // 野外の所持品
    await press('.cargo');
    await page.waitForTimeout(600);
    await shot('4-bag');
    const page_ = async (id, name) => {
      await press(`.rail [data-arg=${id}]`);
      await page.waitForTimeout(700);
      await shot(name);
      // 横にはみ出した画面は、スマホで揺れて使いにくい
      const over = await page.evaluate(() => { const p = document.querySelector('.menu-screen .panel'); return p.scrollWidth - p.clientWidth; });
      if (over > 1) ng(`メニューの「${id}」が横に ${over}px はみ出す`);
    };
    await page_('arts', '5-skill');
    await page_('gear', '6-gear');
    if (!(await drawn(await boxOf('.menu-screen .bay')))) ng('装備の画面に機体が出ない');
    await press('.menu-screen .close');
    if (await page.locator('.menu-screen').isVisible()) ng('メニューが閉じない');

    // 物を持って街の施設の前に立っている状態の保存を読ませて、入る
    const save = JSON.parse(readFileSync(new URL('./screens-save.json', import.meta.url), 'utf8'));
    const { shops } = readMaps().town;
    const visit = async (id, name) => {
      const { x, z, hx } = shops[id];
      const side = Math.sign(x);
      save.inv.place = { map: 'town', at: [x - side * (hx + 6), z, side * (Math.PI / 2)] };
      await page.evaluate((t) => {
        // 閉じるときの保存に負けないよう、読み直す直前に書く
        addEventListener('pagehide', () => localStorage.setItem('mmorobot.save', t));
      }, JSON.stringify(save));
      await page.reload();
      await page.locator('.acts-bar button').first().waitFor({ timeout: 25000 });
      // 街の中は、どの施設の前でも同じ画面なので、1回だけ撮る
      if (id === 'trade') {
        await page.waitForTimeout(1500);
        await shot(`${name}-town`);
      }
      await press('.acts-bar button');
      await page.waitForTimeout(900);
      await shot(name);
      const over = await page.evaluate(() => { const p = document.querySelector('.menu-screen .panel'); return p.scrollWidth - p.clientWidth; });
      if (over > 1) ng(`「${id}」が横に ${over}px はみ出す`);
    };
    await visit('trade', '7-trade');
    await press('[data-do=kind][data-arg=gear]');
    await press('.store.two [data-at=bag] .cell');
    await page.waitForTimeout(300);
    await shot('7-trade-pick');
    const acts = await boxOf('.detail .acts');
    if (!acts || acts.y + acts.height > s.height) ng('選んだ物のボタンが画面の外');
    await visit('depot', '8-depot');
    await visit('forge', '8-forge');
    await visit('hangar', '8-hangar');
    await page_('pilots', '8-pilots');
    await press('[data-do=create]');
    await page.waitForTimeout(700);
    await shot('8-new-type');
    for (let i = 0; i < 2; i++) await press('[data-do=next]');
    await page.waitForTimeout(500);
    await shot('8-new-gear');
    if (!(await drawn(await boxOf('.outfitter .bay')))) ng('機体を作る画面に機体が出ない');
    await press('.outfitter [data-do=start]');
    await page.waitForTimeout(900);
    await shot('8-new-pilot');
    if (!(await drawn(await boxOf('.mirror .bay')))) ng('乗り手を作る画面に人が出ない');
    for (const tab of ['hair', 'face', 'wear']) {
      await press(`.mirror [data-arg=${tab}]`);
      await page.waitForTimeout(500);
      await shot(`8-new-${tab}`);
    }
    await press('.mirror [data-do=done]');
    await page.waitForTimeout(1500);
    if (await page.locator('.outfitter').count()) ng('新しい乗り手で始められない');

    await press('[data-a=settings]');
    await page.waitForTimeout(300);
    await page.evaluate(() => (document.querySelector('.settings').scrollTop = 300));
    await shot('9-settings');
    await press('[data-k=close]');
    if (await page.locator('.settings').isVisible()) ng('設定が閉じない');
  } catch (e) {
    ng(e.message.split('\n')[0]);
    await shot('error').catch(() => {});
  }
  await page.close();
  console.log(`${s.name} ${s.width}x${s.height} を見た`);
}
await browser.close();
await server.close();
if (left.size) problems.push(`日本語が残っている: ${[...left].join(' / ')}`);
if (problems.length) {
  console.error(`\n崩れている所:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log('崩れている所はありません');
