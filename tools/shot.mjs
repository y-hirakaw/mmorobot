/**
 * 見た目を確かめる画像を撮る。1回の撮影を1枚にまとめて shots/ に出す。
 *   npm run shot -- enemy hornet     敵を4方向から。続けて戦っている所を4枚
 *   npm run shot -- tree tuner       そのタイプのスキルツリーを、PCとスマホの大きさで
 *   npm run shot -- art bulwark      そのタイプのスキルを1つずつ使った瞬間
 *   npm run shot -- focus tuner      そのタイプの器官と触媒を、後ろから
 *   npm run shot -- page gear        メニューの画面（bag gear arts）と、街の施設の中（forge trade depot hangar）
 *   npm run shot -- town all         コロニーを、門、通り、施設の前などから
 * dev サーバーは自分で立てて、終わると止める
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { createServer } from 'vite';
import { openBrowser } from './browser.mjs';

const [mode, name] = process.argv.slice(2);
const read = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'));
const arts = read('arts.json');
const TYPES = Object.keys(arts.types).filter((t) => arts.types[t].ready);
const KEYS = { bag: 'i', gear: 'g', arts: 'k' };
const SHOPS = Object.keys(read('shops.json'));
/** 立つ所 [x, z, 向き, 見上げる角度, 高さ] */
const SPOTS = { gate: [0, 40, 3.14, 0.12, 0], plaza: [0, 14, 3.14, 0.3, 0], trade: [10, 28, 1.57, 0.12, 0], forge: [-10, 28, -1.57, 0.12, 0], depot: [14, -7, 1.57, 0.16, 0], hangar: [-13, -7, -1.57, 0.16, 0], back: [0, -20, 0, 0.2, 0], sky: [0, 50, 3.14, -0.35, 42] };
const names = { enemy: Object.values(read('maps.json')).flatMap((m) => m.groups.map((g) => g.type)), tree: TYPES, art: TYPES, focus: TYPES, page: [...Object.keys(KEYS), ...SHOPS], town: ['all', ...Object.keys(SPOTS)] }[mode];
if (!names?.includes(name)) {
  console.error(names ? `${mode} に使える名前：${[...new Set(names)].join(' ')}` : '使い方：npm run shot -- enemy|tree|art|focus|page|town 名前');
  process.exit(1);
}

const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await openBrowser();
const save = readFileSync(new URL('./screens-save.json', import.meta.url), 'utf8');
const shots = [];

async function open(width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.error('エラー', e.message));
  await page.addInitScript((t) => localStorage.setItem('mmorobot.save', t), save);
  await page.goto(url);
  await page.waitForFunction(() => globalThis.game?.time > 0.3 || globalThis.player);
  await page.waitForTimeout(1200);
  await page.addStyleTag({ content: '.help,.keys{display:none!important}' });
  return page;
}
const snap = async (page, clip) => void shots.push(PNG.sync.read(await page.screenshot({ clip })));
/** 建物から離れた広い所へ移り、相手を1体だけ目の前に置く */
const stageUp = (page, type, map, gap) => page.evaluate(async ([type, map, gap]) => {
  game.leaving = { map, at: [0, 4, 0] };
  await new Promise((r) => setTimeout(r, 1500));
  let best = { room: -1, x: 0, z: 0 };
  const R = game.world.radius * 0.8;
  for (let x = -R; x <= R; x += 12) for (let z = -R; z <= R; z += 12) {
    const room = Math.min(...[0, gap / 2, gap, gap * 1.6].flatMap((d) => game.world.blocks.map((b) => Math.max(Math.abs(b.x - x) - b.hx, Math.abs(b.z - z - d) - b.hz))));
    if (room > best.room) best = { room, x, z };
  }
  const e = game.enemies.find((k) => k.type === type);
  for (const k of game.enemies) if (k !== e) Object.assign(k, { mode: 'dead', respawn: 9999 });
  Object.assign(player, { yaw: 0, hp: 1e7, maxHp: 1e7, energy: 999, maxEnergy: 999 });
  Object.assign(player.pos, { x: best.x, z: best.z });
  Object.assign(e.pos, { x: best.x, z: best.z + gap });
  Object.assign(e.home, { x: best.x, z: best.z + gap });
  game.lock.enemy = e.id;
  globalThis.foe = e;
}, [type, map, gap]);

if (mode === 'enemy') {
  const { size } = read(`enemies/${name}.json`);
  const page = await open(720, 520);
  await stageUp(page, name, Object.entries(read('maps.json')).find(([, m]) => m.groups.some((g) => g.type === name))[0], { large: 44, tiny: 16 }[size] ?? 24);
  for (const yaw of [Math.PI, 0.8, -Math.PI / 2, 0]) {
    await page.evaluate((y) => { Object.assign(foe, { yaw: y, stun: 0.8 }); foe.vel.x = foe.vel.z = 0; }, yaw);
    await page.waitForTimeout(250);
    await snap(page);
  }
  await page.evaluate(() => Object.assign(foe, { stun: 0, mode: 'fight', provoked: 99 }));
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(700);
    await snap(page);
  }
} else if (mode === 'tree') {
  const mine = Object.entries(arts.list).filter(([, a]) => a.type === name).map(([id]) => id);
  for (const [w, h] of [[1280, 860], [390, 844]]) {
    const page = await open(w, h);
    for (const [level, lv] of [[1, 0], [35, 3]]) {
      await page.evaluate(([t, level, mine, lv, start, passive]) => {
        const learned = lv ? Object.fromEntries(mine.slice(0, 11).map((id) => [id, lv])) : { ...start };
        Object.assign(game.inv, { type: t });
        Object.assign(game.inv.arts, { level, learned, set: Object.keys(learned).filter((id) => !passive.includes(id)).slice(0, 4) });
        while (game.inv.arts.set.length < 4) game.inv.arts.set.push(null);
      }, [name, level, mine, lv, arts.types[name].start, mine.filter((id) => arts.list[id].passive)]);
      await page.keyboard.press('k');
      await page.waitForTimeout(400);
      await snap(page);
      await page.keyboard.press('k');
    }
    await page.close();
  }
} else if (mode === 'art') {
  const page = await open(720, 480);
  await stageUp(page, 'howitzer', 'waste', 22);
  for (const [id, a] of Object.entries(arts.list)) {
    if (a.type !== name || a.passive) continue;
    await page.evaluate(([t, id]) => {
      Object.assign(game.inv, { type: t });
      Object.assign(game.inv.arts, { learned: { [id]: 3 }, set: [id, null, null, null] });
      refit();
      Object.assign(player, { hp: 1e7, maxHp: 1e7, energy: 999, maxEnergy: 999 });
      Object.assign(player.pos, { x: foe.home.x, y: 0, z: foe.home.z - 22 });
      Object.assign(foe, { mode: 'fight', stun: 3 });
      for (const k in foe.parts) foe.parts[k] = 9999;
      foe.pos.x = foe.home.x;
      foe.pos.z = foe.home.z;
      game.casting.wait = {};
      game.casting.store = 400;
    }, [name, id]);
    await page.waitForTimeout(150);
    await page.keyboard.press('1');
    await page.waitForTimeout(170);
    await snap(page);
    await page.waitForTimeout(500);
  }
} else if (mode === 'focus') {
  const items = { ...read('items.json') };
  const page = await open(900, 560);
  for (const it of [null, ...Object.keys(items).filter((k) => items[k].focus?.pilot === name)]) {
    await page.evaluate(([t, it]) => {
      const { inv } = game;
      inv.type = t;
      inv.equip.focus = 0;
      if (it) {
        let p = inv.parts.find((k) => k.item === it);
        if (!p) inv.parts.push((p = { uid: inv.nextUid++, item: it, roll: 0, level: 0, sockets: 0, chips: [] }));
        inv.equip.focus = p.uid;
      }
      booth.angle = 2.5;
    }, [name, it]);
    await page.evaluate(() => garage.open('body', true));
    await page.waitForTimeout(600);
    await snap(page, { x: 104, y: 60, width: 300, height: 420 });
    await page.evaluate(() => garage.close());
  }
} else if (mode === 'town') {
  const page = await open(960, 600);
  for (const [x, z, yaw, pitch, y] of name === 'all' ? Object.values(SPOTS) : [SPOTS[name]]) {
    await page.evaluate(([x, z, yaw, pitch, y]) => {
      Object.assign(player.pos, { x, z, y });
      Object.assign(player, { yaw, pitch, energy: 999, maxEnergy: 999 });
      player.vel.x = player.vel.y = player.vel.z = 0;
    }, [x, z, yaw, pitch, y]);
    await page.waitForTimeout(y ? 120 : 900);
    await snap(page);
  }
} else {
  for (const [w, h] of [[1280, 800], [390, 844], [844, 390]]) {
    const page = await open(w, h);
    if (KEYS[name]) await page.keyboard.press(KEYS[name]);
    else await page.evaluate((id) => garage.visit(id), name);
    await page.waitForTimeout(900);
    await snap(page);
    await page.close();
  }
}
await browser.close();
await server.close();

// 1枚にまとめる。並べ方は、幅が1600ほどに収まる数
const W = Math.max(...shots.map((s) => s.width));
const H = Math.max(...shots.map((s) => s.height));
const cols = Math.min(shots.length, Math.max(2, Math.floor(1900 / W)));
const sheet = new PNG({ width: cols * W, height: Math.ceil(shots.length / cols) * H });
sheet.data.fill(255);
shots.forEach((s, i) => PNG.bitblt(s, sheet, 0, 0, s.width, s.height, (i % cols) * W, Math.floor(i / cols) * H));
mkdirSync('shots', { recursive: true });
const file = `shots/${mode}-${name}.png`;
writeFileSync(file, PNG.sync.write(sheet));
console.log(`${file}（${shots.length}枚）`);
process.exit(0);
