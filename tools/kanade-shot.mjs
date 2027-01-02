/**
 * カナデの試しのページを撮る。shots/kanade-view/ に、番号と日本語の名前で1枚ずつ書く。
 *   node tools/kanade-shot.mjs          全部
 *   node tools/kanade-shot.mjs 輪舞     名前に含まれる物だけ
 * 1コマ 1/60 秒で進めるので、いつも同じ瞬間が撮れる
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { openBrowser } from './browser.mjs';
import { clock } from './clock.mjs';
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
/** ふだんの進み方を止め、手で1コマずつ進める。敵は動かさない */
async function drive(page) {
  await page.evaluate(() => {
    if (panel.isOpen) document.querySelector('.kanade-card .go').click();
    renderer.setAnimationLoop(null);
    const render = painter.render.bind(painter);
    const none = { moveX: 0, moveY: 0, lookX: 0, lookY: 0, boost: false, dash: false, rise: false, fire: false, partX: 0, partY: 0, partStep: 0, side: 0, pick: null, lock: false, about: false, art: -1, supply: -1 };
    let now = performance.now() + 1e5;
    globalThis.go = (n, input = {}, once = {}) => {
      for (let i = 0; i < n; i++) {
        controls.read = () => ({ ...none, ...input, ...(i ? {} : once) });
        painter.render = i === n - 1 && !globalThis.blind ? render : (s, c) => (s.updateMatrixWorld(), c.updateMatrixWorld());
        if (globalThis.fixed !== undefined) Object.assign(game.kanade, { tempo: globalThis.fixed, hold: 4 });
        frame((now += 1000 / 60));
      }
    };
    /** 敵から gap 離れて向き合う。type の1体め */
    if (new URLSearchParams(location.search).has('glare')) fx.glare = 1;
    globalThis.face = (type, gap, hp = 1e3) => {
      const e = game.enemies.find((k) => k.type === type && k.mode !== 'dead');
      Object.assign(player, { hp: player.maxHp, energy: player.maxEnergy, yaw: 0, pitch: 0 });
      Object.assign(player.pos, { x: e.pos.x, y: 0, z: e.pos.z - gap });
      player.vel.x = player.vel.y = player.vel.z = 0;
      for (const k of game.enemies) Object.assign(k, { stun: 99 });
      // 倒れないよう、上限ごと硬くする。残りだけを増やすと、傷みの計算がマイナスになって真っ白に描かれる
      for (const k of game.enemies) if (!k.power.tough) {
        k.power = { ...k.power, hp: k.power.hp * hp, tough: true };
        for (const p in k.parts) k.parts[p] *= hp;
      }
      Object.assign(game.lock, { enabled: true, enemy: e.id, chosen: e.id, part: 'armR' });
      game.casting.wait = {};
      globalThis.fixed = undefined;
      go(50);
    };
  });
}
const has = (...names) => names.some((n) => n.includes(want));

if (has('01_はじめの説明')) {
  const page = await open(1280, 720, false);
  await shot(page, '01_はじめの説明');
  await page.close();
}
const list = ['02_調子なし', '03_調子1段', '04_調子2段_残像1体', '05_調子3段_残像2体', '06_連ね縮地_踏み込み', '07_連ね縮地_斬り抜け', '08_輪舞_自分の輪', '09_輪舞_残像の輪', '10_斉射_剣と砲', '11_斉射_機関銃と砲', '12_総奏_四方で構える', '13_総奏_斬り込む', '14_噴進大剣_調子3段'];
if (has(...list, '32_総奏_合計', '21_数字_剣の連続', '22_数字_クリティカル', '23_数字_機関銃_1対1', '24_数字_機関銃_群れ', '33_数字_散弾_群れ', '34_数字_輪舞_群れ', '35_数字_輪舞_群れ_残像')) {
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
  /** 射撃を続け、1コマごとに、出ている数字と、数字の出ている敵を数える。多すぎた時は知らせる */
  await page.evaluate(() => {
    globalThis.blind = false;
    globalThis.most = (n, input) => {
      let top = 0;
      for (let i = 0; i < n; i++) {
        // 3Dは最後の1コマだけ描く
        globalThis.blind = i < n - 1;
        go(1, input);
        const all = [...document.querySelectorAll('.sums b, .sums i, .nums > div')].length;
        top = Math.max(top, all);
        const foes = nums.foes.size;
        if (all > foes + 1) console.log(`数字が多い：${all}（敵${foes}）`);
      }
      console.log(`同時に出た数字は、いちばん多い時で${top}`);
    };
    globalThis.arm = (item) => {
      const p = game.inv.parts.find((k) => k.uid === game.inv.equip.armR);
      p.item = item;
      refit();
    };
  });
  page.on('console', (m) => m.text().includes('数字') && console.log(' ', m.text()));
  await act('21_数字_剣の連続', () => { panel.onArms(0); face('howitzer', 15); fixed = 100; most(110, { fire: true }); });
  await act('22_数字_クリティカル', () => { blind = true; for (let i = 0; i < 400 && !(nums.foes.get(game.lock.enemy)?.run.plus?.crit); i++) go(1, { fire: true }); blind = false; go(5, { fire: true }); });
  await act('23_数字_機関銃_1対1', () => { panel.onArms(3); face('howitzer', 34); fixed = 100; most(110, { fire: true }); });
  await act('24_数字_機関銃_群れ', () => { panel.onArms(3); face('halfling', 14); fixed = 100; most(110, { fire: true }); });
  await act('33_数字_散弾_群れ', () => { arm('chokeScatter'); face('halfling', 12); fixed = 100; most(75, { fire: true }); blind = true; for (let i = 0; i < 90 && !nums.foes.get(game.lock.enemy)?.run.plus; i++) go(1, { fire: true }); blind = false; go(3); });
  await act('34_数字_輪舞_群れ', () => { panel.onArms(0); face('halfling', 9); fixed = 100; go(1, {}, { art: 1 }); most(24); });
  await act('35_数字_輪舞_群れ_残像', () => most(20));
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
  if (n === 15) {
    await page.evaluate(() => { panel.onArms(3); face('howitzer', 30); fixed = 100; go(110, { fire: true }); });
    await shot(page, '25_スマホ縦_数字_機関銃');
    await page.evaluate(() => { panel.onArms(0); face('halfling', 9); fixed = 100; go(1, {}, { art: 1 }); go(40); });
    await shot(page, '36_スマホ縦_数字_輪舞');
  }
  await page.close();
}
// 本編に入れた時の見え方。カナデではないので、残像は無い
if (has('本編')) {
  delete process.env.LAND;
  const main = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' });
  await main.listen();
  for (const [n, label, w, h] of [[26, '', 1280, 720], [29, 'スマホ縦_', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: w < 500, isMobile: w < 500, locale: 'ja' });
    page.on('pageerror', (e) => console.error('エラー', e.message));
    await page.addInitScript((t) => localStorage.setItem('mmorobot.save', t), readFileSync(new URL('./screens-save.json', import.meta.url), 'utf8'));
    await page.goto(`http://127.0.0.1:${main.httpServer.address().port}/`);
    await page.waitForFunction(() => globalThis.game?.time > 0.3 || globalThis.player);
    await page.waitForTimeout(1200);
    await page.addStyleTag({ content: '.help,.keys{display:none!important}' });
    await page.evaluate(async () => {
      game.leaving = { map: 'waste', at: [0, 4, 0] };
      await new Promise((r) => setTimeout(r, 1500));
      renderer.setAnimationLoop(null);
      const render = painter.render.bind(painter);
      const none = { moveX: 0, moveY: 0, lookX: 0, lookY: 0, boost: false, dash: false, rise: false, fire: false, partX: 0, partY: 0, partStep: 0, side: 0, pick: null, lock: false, about: false, art: -1, supply: -1 };
      let now = performance.now() + 1e5;
      globalThis.go = (n, input = {}) => {
        for (let i = 0; i < n; i++) {
          controls.read = () => ({ ...none, ...input });
          painter.render = i === n - 1 ? render : (s, c) => (s.updateMatrixWorld(), c.updateMatrixWorld());
          frame((now += 1000 / 60));
        }
      };
      globalThis.wield = (item, gap) => {
        const { inv } = game;
        let p = inv.parts.find((k) => k.item === item);
        if (!p) inv.parts.push((p = { uid: inv.nextUid++, item, roll: 0.5, level: 5, sockets: 1, chips: [] }));
        inv.equip.armR = p.uid;
        refit();
        const e = (globalThis.foe ??= game.enemies.find((k) => k.type === 'howitzer' && !k.power.rank));
        for (const k of game.enemies) if (k !== e) Object.assign(k, { mode: 'dead', respawn: 9999 });
        Object.assign(e, { mode: 'fight', stun: 999, respawn: 0, arrive: 0, yaw: Math.PI });
        if (!e.power.tough) {
          e.power = { ...e.power, hp: e.power.hp * 1000, tough: true };
          for (const k in e.parts) e.parts[k] *= 1000;
        }
        Object.assign(player, { hp: 1e7, maxHp: 1e7, energy: 999, maxEnergy: 999, yaw: 0, pitch: 0 });
        Object.assign(player.pos, { x: e.pos.x, y: 0, z: e.pos.z - gap });
        Object.assign(game.lock, { enabled: true, enemy: e.id, chosen: e.id, part: 'core' });
        go(70);
      };
    });
    await page.evaluate(() => { wield('smg', 34); go(80, { fire: true }); });
    await shot(page, `${n}_${label}本編_機関銃`);
    await page.evaluate(() => { wield('tubePack', 40); for (let i = 0; i < 200 && !(nums.foes.get(foe.id)?.run.n > 8); i++) go(1, { fire: true }); go(1); });
    await shot(page, `${n + 1}_${label}本編_束ね筒`);
    await page.evaluate(() => { wield('sword', 15); for (let i = 0; i < 90 && !(game.swing.armR.recover > 0.1); i++) go(1, { fire: true }); go(6); });
    await shot(page, `${n + 2}_${label}本編_剣の1発`);
    if (w > 500) {
      await page.evaluate(() => { wield('hookClaw', 9); for (let i = 0; i < 200 && !(nums.foes.get(foe.id)?.run.n > 2 && nums.foes.get(foe.id).run.plus); i++) go(1, { fire: true }); go(2); });
      await shot(page, '37_本編_爪');
    }
    await page.close();
  }
  await main.close();
}
await browser.close();
await server.close();
process.exit(0);
