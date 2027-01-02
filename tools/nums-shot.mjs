/**
 * ダメージの数字を撮る。shots/nums-view/ に、番号と日本語の名前で1枚ずつ書く。
 *   node tools/nums-shot.mjs          全部
 *   node tools/nums-shot.mjs 輪舞     名前に含まれる物だけ
 * カナデの試しのページ（残像あり）と、本編（残像なし）の両方。続けて撮る所では、1コマごとに同時に出ている数字を数える
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { openBrowser } from './browser.mjs';
import { clock } from './clock.mjs';
import { drive } from './kanade-drive.mjs';
import { turn } from './turn.mjs';

clock('shot');
await turn('撮影');
const want = process.argv[2] ?? '';
const OUT = process.env.OUT ?? 'shots/nums-view';
mkdirSync(OUT, { recursive: true });
const browser = await openBrowser();
const serve = async (land) => {
  if (land) process.env.LAND = land;
  else delete process.env.LAND;
  const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' });
  await server.listen();
  return { server, url: `http://127.0.0.1:${server.httpServer.address().port}/` };
};
async function open(url, [width, height], ready, save) {
  const phone = width < 500;
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone, locale: process.env.SAY ?? 'ja' });
  page.on('pageerror', (e) => console.error('エラー', e.message));
  page.on('console', (m) => m.text().startsWith('数字') && console.log(' ', m.text()));
  if (save) await page.addInitScript((t) => localStorage.setItem('mmorobot.save', t), save);
  await page.goto(url);
  await page.waitForFunction(ready);
  await page.waitForTimeout(1200);
  await page.addStyleTag({ content: '.help,.keys{display:none!important} .boss{transition:none!important}' });
  return page;
}
/** n コマ撃ち続け、同時に出ている数字の、いちばん多い時を知らせる。until は、クリティカルが出た瞬間などで止める条件 */
const helpers = () => {
  globalThis.blind = false;
  // 数字の動き（CSS）も、手で進める1コマに合わせる。実際の時間で動かすと、撮る頃には終わっている
  const born = new WeakMap();
  const was = frame;
  let tick = 0;
  globalThis.frame = (t) => {
    was(t);
    tick++;
    for (const a of document.getAnimations()) {
      if (!a.effect.target?.closest?.('.nums, .sums')) continue;
      if (!born.has(a)) born.set(a, tick);
      const ms = ((tick - born.get(a)) * 1000) / 60;
      if (ms >= a.effect.getComputedTiming().endTime) a.finish();
      else Object.assign(a, { currentTime: ms }), a.pause();
    }
  };
  const crits = () => nums.list.filter((k) => k.crit).length;
  globalThis.most = (n, input, until = '') => {
    let [top, hot] = [0, 0];
    blind = true;
    for (let i = 0; i < n; i++) {
      go(1, input);
      const all = nums.list.filter((k) => k.node.style.visibility !== 'hidden');
      if (all.length > top) [top, hot] = [all.length, crits()];
      if (until === 'crit' && i > 50 && nums.list.some((k) => k.crit && k.age < 0.03)) break;
      if (until === 'hit' && i > 20 && nums.list.some((k) => k.age < 0.03)) break;
    }
    blind = false;
    go(until === 'crit' ? 1 : until ? 4 : 1, input);
    console.log(`数字は、合計${document.querySelectorAll('.sums b').length}、1発ごとは、いちばん多い時で${top}（うちクリティカル${hot}）、撮った時は${nums.list.length}`);
  };
};
const shoot = (page) => async (name, run) => {
  if (!name.includes(want)) return;
  await page.evaluate(run);
  writeFileSync(`${OUT}/${name}.png`, await page.screenshot());
  console.log(name);
};
const PC = [1280, 720];
const TATE = [390, 844];

const fire = {};
{
  const { server, url } = await serve('kanade');
  const page = await open(url, PC, () => globalThis.game?.kanade);
  await drive(page);
  await page.evaluate(helpers);
  await page.evaluate(() => {
    globalThis.fire = { fire: true };
    globalThis.arm = (item) => {
      game.inv.parts.find((k) => k.uid === game.inv.equip.armR).item = item;
      refit();
    };
  });
  const act = shoot(page);
  await act('01_群れ_輪舞', () => { face('halfling', 9); fixed = 100; go(1, {}, { art: 1 }); most(20); });
  await act('02_群れ_輪舞_残像のあと', () => most(18));
  await act('03_1対1_剣', () => { face('howitzer', 15); fixed = 100; most(160, fire, 'hit'); });
  await act('04_1対1_剣_クリティカル', () => { face('howitzer', 15); fixed = 100; most(600, fire, 'crit'); });
  await act('04b_クリティカル_2コマ後', () => go(2, fire));
  await act('04c_クリティカル_落ち着いた形', () => go(7, fire));
  const finale = (n) => `face('howitzer', 24); game.kanade.tempo = 100; go(1, {}, { art: 3 }); for (let i = 0; i < 60 && game.kanade.finale?.cut !== 3; i++) go(1); go(${n});`;
  await act('05_総奏_斬り込む', finale(4));
  await act('06_総奏_合計', finale(24));
  await act('09_斉射', () => { face('howitzer', 34); fixed = 100; nums.clear(); go(1, {}, { art: 2 }); most(50); });
  await act('19_連ね縮地', () => { face('howitzer', 34); fixed = 100; nums.clear(); go(1, {}, { art: 0 }); most(50); const at = game.enemies.filter((k) => k.type === 'howitzer').map((k) => `${k.id}:${Math.round((rig.camera.position.clone().set(k.pos.x, 5, k.pos.z).project(rig.camera).x + 1) * 640)}`); console.log('数字 狙い', game.lock.enemy, at.join(' ')); });
  await act('07_群れ_機関銃', () => { panel.onArms(3); face('halfling', 14); fixed = 100; most(160, fire); });
  await act('08_群れ_散弾', () => { arm('chokeScatter'); face('halfling', 12); fixed = 100; most(200, fire, 'hit'); });
  await page.close();
  const tate = await open(url, TATE, () => globalThis.game?.kanade);
  await drive(tate);
  await tate.evaluate(helpers);
  const small = shoot(tate);
  await small('20_スマホ縦_群れ_輪舞', () => { face('halfling', 9); fixed = 100; go(1, {}, { art: 1 }); most(20); });
  await small('20b_スマホ縦_群れ_輪舞_合計', () => most(20));
  // 6桁の数字を、画面に居る敵すべてに出す。はみ出しと重なりを数える
  await small('24_スマホ縦_6桁', () => {
    face('halfling', 9);
    nums.clear();
    const hit = (e, amount, crit, k = {}) => nums.add({ type: 'damage', enemy: e.id, part: 'core', pos: { x: e.pos.x, y: 5, z: e.pos.z }, amount, crit, attr: 'slash', why: ['弱点'], rate: 1.4, ...k });
    const all = game.enemies.filter((e) => e.type === 'halfling');
    for (const e of all) hit(e, 123456, true, { use: 9e5 });
    go(6);
    for (const e of all) hit(e, 345678, false, { use: 9e5 }), hit(e, 100234, false, { echo: true });
    go(12);
    const boxes = [...document.querySelectorAll('.sums b, .nums b')].filter((n) => n.parentElement.style.visibility !== 'hidden').map((n) => n.getBoundingClientRect());
    const over = boxes.filter((r) => r.left < 2 || r.right > innerWidth - 2).length;
    const clash = boxes.filter((a, i) => boxes.some((b, j) => j > i && a.left < b.right - 3 && b.left < a.right - 3 && a.top < b.bottom - 4 && b.top < a.bottom - 4)).length;
    console.log('数字 6桁：出ている', boxes.length, 'はみ出し', over, '重なり', clash);
  });
  await small('23_スマホ縦_総奏', () => { face('howitzer', 24); game.kanade.tempo = 100; go(1, {}, { art: 3 }); for (let i = 0; i < 60 && game.kanade.finale?.cut !== 3; i++) go(1); go(24); });
  await small('21_スマホ縦_剣', () => { face('howitzer', 15); fixed = 100; most(600, { fire: true }, 'crit'); });
  await tate.close();
  // 本人の iPhone の大きさ
  const own = await open(url, [420, 722], () => globalThis.game?.kanade);
  await drive(own);
  await own.evaluate(helpers);
  const mine = shoot(own);
  await mine('30_iPhone_群れ_輪舞_合計', () => { face('halfling', 9); fixed = 100; go(1, {}, { art: 1 }); most(38); });
  const grand = (type) => `face('${type}', 24); game.kanade.tempo = 100; go(1, {}, { art: 3 }); for (let i = 0; i < 60 && game.kanade.finale?.cut !== 3; i++) go(1); go(24);`;
  await mine('31_iPhone_総奏', grand('howitzer'));
  await mine('32_iPhone_剣_クリティカル', () => { face('howitzer', 15); fixed = 100; most(600, { fire: true }, 'crit'); go(9, { fire: true }); });
  if ('33_iPhone_ボス'.includes(want) || want.includes('ボス') || !want) {
    await own.evaluate(() => panel.onFoes('boss'));
    for (let i = 0; i < 12; i++) {
      await own.evaluate(() => go(20));
      await own.waitForTimeout(150);
    }
    await own.evaluate(() => { const e = game.enemies.find((k) => k.once); globalThis.boss = e.type; e.mode = 'fight'; });
    await mine('33_iPhone_ボス_総奏', `${grand('BOSS').replace("'BOSS'", 'boss')} console.log('数字 帯', document.querySelector('.boss').className);`);
    await mine('34_iPhone_ボス_輪舞', () => { face(boss, 13); fixed = 100; go(1, {}, { art: 1 }); most(38); });
  }
  await own.close();
  await server.close();
}
// 本編。カナデではないので、残像は無い
{
  const { server, url } = await serve('');
  const save = readFileSync(new URL('./screens-save.json', import.meta.url), 'utf8');
  for (const size of [PC, TATE]) {
    const page = await open(url, size, () => globalThis.game?.time > 0.3 || globalThis.player, save);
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
          painter.render = i === n - 1 && !globalThis.blind ? render : (s, c) => (s.updateMatrixWorld(), c.updateMatrixWorld());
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
        Object.assign(player, { hp: 1e7, maxHp: 1e7, energy: player.maxEnergy, yaw: 0, pitch: 0 });
        Object.assign(player.pos, { x: e.pos.x, y: 0, z: e.pos.z - gap });
        Object.assign(game.lock, { enabled: true, enemy: e.id, chosen: e.id, part: 'core' });
        go(70);
      };
    });
    await page.evaluate(helpers);
    const act = shoot(page);
    if (size === TATE) await act('22_スマホ縦_本編_散弾', () => { wield('chokeScatter', 22); nums.clear(); most(200, { fire: true }, 'hit'); });
    else {
      await act('10_本編_機関銃', () => { wield('smg', 34); most(120, { fire: true }); });
      await act('11_本編_機関銃_クリティカル', () => { wield('smg', 34); nums.clear(); most(400, { fire: true }, 'crit'); });
      await act('11b_本編_機関銃_2コマ後', () => go(2, { fire: true }));
      await act('11c_本編_機関銃_落ち着いた形', () => go(7, { fire: true }));
      await act('12_本編_散弾', () => { wield('chokeScatter', 22); most(200, { fire: true }, 'hit'); });
      await act('13_本編_束ね筒', () => { wield('tubePack', 40); nums.clear(); for (let i = 0; i < 300 && !nums.totals.some((t) => t.n > 9); i++) { blind = true; go(1, { fire: true }); } blind = false; go(1); });
      await act('14_本編_札が反対側', () => { wield('smg', 34); game.lock.part = 'armR'; most(90, { fire: true }); });
      await act('15_本編_狙いを切る', () => { wield('smg', 26); nums.clear(); Object.assign(game.lock, { enabled: false, enemy: null, chosen: null }); player.pos.x += 2.4; most(90, { fire: true }); });
      await page.evaluate(() => { globalThis.art = (id, gap, n) => { wield('rifle', gap); nums.clear(); game.inv.arts.learned[id] = 5; game.inv.arts.set[0] = id; game.casting.wait = {}; go(1, { art: 0 }); game.inv.arts.set[0] = null; most(n); }; });
      await act('17_本編_礫弾', () => art('shards', 30, 42));
      await act('18_本編_轟雷', () => art('storm', 10, 62));
      await act('16_本編_爪', () => { wield('hookClaw', 9); most(300, { fire: true }, 'crit'); });
    }
    await page.close();
  }
  await server.close();
}
await browser.close();
process.exit(0);
