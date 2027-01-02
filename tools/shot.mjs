/**
 * 見た目を確かめる画像を撮る。1回の撮影を1枚にまとめて shots/ に出す。
 *   npm run shot -- enemy hornet     敵を4方向から。続けて戦っている所を4枚
 *                                    後ろに with halfling 4 を付けると、その敵も4体並べて戦わせる。続けて部位を書くと、先にもいでおく
 *                                    後ろに long を付けると、攻撃がひと回りするまで長く撮り、続けて部位を2つもいでから撮る
 *   npm run shot -- tree tuner       そのタイプのスキルツリーを、PCとスマホの大きさで
 *   npm run shot -- art bulwark      そのタイプのスキルを1つずつ使った瞬間
 *   npm run shot -- loot kiln        その敵が落とす新しい装備を1つずつ着て、前と後ろから
 *                                    spoils は、精鋭、リーダー、土地の姿、強さで加わる装備
 *                                    finery は、見た目で選ぶ装い。格納庫で付ける前と後、ほかの素体、立つ、歩く、斬る、噴かす、止まる、昇る、敵が正面に居る所、縦画面。後ろに装備の名前を付けると、それだけを着る
 *                                    arms は、使い方の違う武器4つ。格納庫、構え、使っている途中、縦画面。後ろに装備の名前を付けると、それだけを撮る
 *                                    hues は、形と光の色だけを変えた武器の粗い形。番号と名前を付けた1枚を shots/hues-view/all.png に出す
 *   npm run shot -- rank valley      その土地に居る型ごとに、リーダー、精鋭、ふつうを横に並べる
 *   npm run shot -- nums all         ダメージの数字。小さい当たりから大きなクリティカルまで
 *   npm run shot -- focus tuner      そのタイプの器官と触媒を、後ろから
 *   npm run shot -- crush all        百槌と盾で敵を潰した瞬間から、残骸まで。near は敵の横に寄って写す
 *   npm run shot -- move ram        建物へ、ブーストとダッシュでぶつかる。trail は、速さが上がるスキルの残像。決まった刻みで進めるので、いつも同じ瞬間が撮れる
 *   npm run shot -- page gear        メニューの画面（bag gear arts）と、街の施設の中（forge trade depot hangar）
 *   npm run shot -- town all         コロニーを、門、通り、施設の前などから。sold は、売った部品を付けた門番と荷運びを、売る前、少し売ったあと、たくさん売ったあとで
 *   npm run shot -- land still       景色だけを試している土地。heat は、凪の原で熱に気づかれて戻っていくまで
 *   npm run shot -- dungeon all      屋内のダンジョンを、入口から奥まで。fight は主の攻撃を順に
 *                                    後ろに形の名前（a、b）を付けると、その形で撮る。省くと1つめの形
 *                                    proof は、鳴り町の口から検め台まで。主の確かめを1つずつ、もいだ後、縦の画面も
 *   npm run shot -- story tower      話を1言ずつ進めて撮る（tower rest1 rest2 rest3 valley valleyEnd same sameMid sameEnd。第4話は part partEnd rest4。戦いは fight spar rescue unpick）。後ろに tate か yoko でスマホの大きさ。partEnd は、さらに後ろに kept few bare none で、残った部位の数
 *   npm run shot -- human all        乗り手のお手本を、顔と、前と後ろの全身で。hair は髪型、wear は服をひととおり、turn は顔を水平に、eyes は目と身長をひととおり
 * dev サーバーは自分で立てて、終わると止める
 */
import { mkdirSync, rmSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { createServer } from 'vite';
import { lens, openBrowser } from './browser.mjs';
import { groupsOf, readMaps } from './maps.mjs';
import { shootArms } from './shot-arms.mjs';
import { shootHues } from './shot-hues.mjs';
import { clock } from './clock.mjs';
import { turn } from './turn.mjs';

clock('shot');
await turn('撮影');

const [mode, name, size] = process.argv.slice(2);
const read = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'));
const arts = read('arts.json');
const TYPES = Object.keys(arts.types).filter((t) => arts.types[t].ready);
const KEYS = { bag: 'i', gear: 'g', arts: 'k', atlas: 'm' };
const SHOPS = Object.keys(read('shops.json'));
/** 立つ所 [x, z, 向き, 見上げる角度, 高さ] */
const SPOTS = { gate: [0, 40, 3.14, 0.12, 0], plaza: [0, 14, 3.14, 0.3, 0], trade: [10, 28, 1.57, 0.12, 0], forge: [-10, 28, -1.57, 0.12, 0], depot: [14, -7, 1.57, 0.16, 0], hangar: [-13, -7, -1.57, 0.16, 0], back: [0, -20, 0, 0.2, 0], sky: [0, 50, 3.14, -0.35, 42],
  // 外の段。真ん中から、見晴らし台、畑、滝、待機場所、門へ向かう所、降りて歩く所（foot）
  mid: [0, 0, 2.5, 0.1, 0], deck: [87.3, 42.3, -2.02, -0.16, 20], field: [104.9, -14, 2.55, -0.12, 13], fall: [30, -70, 2.35, 0.1, 0], bay: [0, 66, 0.3, 0.14, 0], walk: [58.3, 69.5, 2.22, 0.08, 6, 'foot'], street: [84.6, -8, 2.9, 0.1, 0, 'foot'],
  // 門の脇と、坂の途中。gate のほかの3つの門、坂、2段目から街を見下ろす所
  west: [-64, 14, -1.5, 0.12, 0], south: [4, -62, 3.0, 0.12, 0], east: [64, 14, 1.5, 0.12, 0], stairs: [-63, 74.5, -2.3, 0.06, 9, 'foot'], over: [44, -93, -0.5, -0.1, 13] };
const ROOMS = { hatch: ['waste', 216, -10, 1.57, 0.05, 0], hall: ['works', 0, -48, 0, 0.1, 0], press: ['works', -13, -22, 0, 0.1, 0], deep: ['works', 17, 10, 0, 0.1, 0], gate: ['works', -7, 30, 0.28, 0.1, 0], top: ['works', 0, -5, 0, -0.5, 14], core: ['foundry', 0, -36, 0, 0.18, 0], side: ['foundry', 38, 6, -1.57, 0.15, 0] };
/** 通し場（鳴り町のダンジョン）。形ごとに見る所が違う。passage で、入った瞬間から奥までと、天井を外した全体図を撮る */
const PASSAGE = {
  a: [['lane', 0, -118, 0, 0.02, 0], ['lane', 4, -24, 0, 0.02, 0], ['weave', 0, -118, 0, 0.02, 0], ['weave', -2, -84, 0, 0.02, 0], ['weave', -4, -64, -1.57, 0.02, 0], ['weave', -38, -62, 0, 0.02, 0], ['weave', -38, 8, 0, 0.02, 0], ['weave', -42, 36, 1.57, 0.02, 0], ['weave', -2, 34, 0, 0.02, 0], ['weave', 0, 104, 0, 0.05, 0]],
  b: [['lane', 0, -118, 0, 0.02, 0], ['lane', 0, 0, 0.5, 0.02, 0], ['lane', 40, 60, 1.2, 0.02, 0], ['weave', 0, -118, 0, 0.02, 0], ['weave', 0, -52, 0, 0.02, 0], ['weave', 0, 0, 0, 0.02, 0], ['weave', -52, -10, 0, 0.02, 0], ['weave', -56, 78, -0.1, 0.02, 0], ['weave', 54, 0, 0, 0.02, 0], ['weave', 58, 128, -1.4, 0.02, 0], ['weave', 4, 108, 0, 0.05, 0]],
};
/** 階級や土地の姿で落ちる装備のうち、型の一覧に無い物 */
const loot = (id) => {
  if (id !== 'spoils') return Object.entries(read(`loot/${id}.json`).items);
  const { own, strong } = read('spoils.json');
  const every = Object.assign({}, read('items.json'), ...readdirSync(new URL('../src/data/loot/', import.meta.url)).filter((f) => f.endsWith('.json')).map((f) => read(`loot/${f}`).items));
  return [...new Set([...own, ...strong].flatMap((k) => k.items))].map((id) => [id, every[id]]).filter(([, d]) => d.gear?.includes('@'));
};
const names = { enemy: Object.values(readMaps()).flatMap((m) => groupsOf(m).map((g) => g.type)), tree: TYPES, art: TYPES, focus: TYPES, page: [...Object.keys(KEYS), ...SHOPS], loot: readdirSync(new URL('../src/data/loot/', import.meta.url)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).concat('spoils', 'finery', 'arms', 'hues'), rank: Object.entries(readMaps()).filter(([, m]) => groupsOf(m).some((g) => g.leader || g.elite)).map(([id]) => id), land: ['still', 'brine', 'yard', 'heat'], town: ['all', 'sold', ...Object.keys(SPOTS)], nums: ['all'], crush: ['all', 'near'], move: ['ram', 'trail'], dungeon: ['all', 'fight', 'boss', 'gap', 'passage', 'crate', 'proof', ...Object.keys(ROOMS)], human: ['all', 'hair', 'wear', 'turn', 'eyes'], story: [...Object.keys(read('story.json').tales), 'fight', 'spar', 'rescue', 'unpick'] }[mode];
if (!names?.includes(name)) {
  console.error(names ? `${mode} に使える名前：${[...new Set(names)].join(' ')}` : '使い方：npm run shot -- enemy|tree|art|focus|page|town|dungeon|loot|nums 名前');
  process.exit(1);
}

/** ダンジョンの形の名前。主の部屋でも、ダンジョン全体の物を返す */
const patternsOf = (map) => {
  const all = readMaps();
  const { dungeon } = all[map];
  return dungeon ? [...new Set(Object.values(all).filter((m) => m.dungeon === dungeon).flatMap((m) => Object.keys(m.patterns ?? {})))] : [];
};
/** 撮る形。指定がその土地に無ければ1つめ。入るたびに変わると、撮り比べられないため */
const patternOf = (map, want = size) => (patternsOf(map).includes(want) ? want : patternsOf(map)[0]);
/** その敵が居る形。どの形にも居れば undefined */
const formWith = (map, type) => {
  const { groups, patterns = {} } = readMaps()[map];
  return groups.some((g) => g.type === type) ? undefined : Object.keys(patterns).find((k) => patterns[k].groups?.some((g) => g.type === type));
};
if (mode === 'dungeon' && size && name !== 'proof') {
  const lands = { fight: ['foundry'], boss: ['works'], gap: ['gap'], passage: ['lane'], crate: ['works'], all: Object.values(ROOMS).map(([map]) => map) }[name] ?? [ROOMS[name][0]];
  const have = [...new Set(lands.flatMap(patternsOf))];
  if (!have.includes(size)) {
    console.error(have.length ? `${name} に使える形：${have.join(' ')}` : `${name} の土地は、形を持っていません`);
    process.exit(1);
  }
}

const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await openBrowser();
const save = readFileSync(new URL('./screens-save.json', import.meta.url), 'utf8');
const shots = [];

/**
 * 物が動かない画面だけを撮る種類。撮る瞬間だけ3Dを描くので速い。
 * 動きの途中を狙う種類（戦い、スキル、話）は、いままで通り描き続ける。描かないと、時間の進みが変わって撮れる所がずれる
 */
const CALM = ['tree', 'focus', 'page', 'loot', 'town', 'land', 'human', 'rank'].includes(mode) && name !== 'heat' && name !== 'arms' && name !== 'hues';
const takes = new Map();
async function open(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, locale: process.env.SAY ?? 'ja' });
  page.on('pageerror', (e) => console.error('エラー', e.message));
  if (CALM) {
    takes.set(page, await lens(page));
    // 長い待ちは、遅い描画のあいだにカメラや姿勢が追いつくのを待つための物。描かなければ、すぐに追いつく
    const wait = page.waitForTimeout.bind(page);
    page.waitForTimeout = (ms) => wait(Math.min(ms, 600));
  }
  await page.addInitScript((t) => localStorage.setItem('mmorobot.save', t), save);
  await page.goto(url);
  await page.waitForFunction(() => globalThis.game?.time > 0.3 || globalThis.player);
  await page.waitForTimeout(1200);
  await page.addStyleTag({ content: '.help,.keys{display:none!important}' });
  return page;
}
const snap = async (page, clip) => void shots.push(PNG.sync.read(await (takes.get(page) ?? ((o) => page.screenshot(o)))({ clip })));
/** 建物から離れた広い所へ移り、相手を1体だけ目の前に置く */
const stageUp = (page, type, map, gap, pattern = patternOf(map, mode === 'dungeon' ? size : formWith(map, type))) => page.evaluate(async ([type, map, gap, pattern]) => {
  game.leaving = { map, at: [0, 4, 0], pattern };
  await new Promise((r) => setTimeout(r, 1500));
  // 屋内の主は、その部屋の決まった場所で撮る
  if (game.world.ceiling) {
    const e = game.enemies.find((k) => k.type === type);
    for (const k of game.enemies) if (k !== e) Object.assign(k, { mode: 'dead', respawn: 9999 });
    Object.assign(player, { yaw: 0, hp: 1e7, maxHp: 1e7, energy: 999, maxEnergy: 999 });
    Object.assign(player.pos, { x: 0, z: -22 });
    game.lock.enemy = e.id;
    globalThis.foe = e;
    return;
  }
  let best = { room: -1, x: 0, z: 0 };
  const R = game.world.radius * 0.8;
  for (let x = -R; x <= R; x += 12) for (let z = -R; z <= R; z += 12) {
    // 土地の端の壁が画面に入らない所だけを探す
    if (Math.max(Math.hypot(x, z), Math.hypot(x, z + gap * 1.6)) > R) continue;
    const room = Math.min(...[0, gap / 2, gap, gap * 1.6].flatMap((d) => game.world.blocks.map((b) => Math.max(Math.abs(b.x - x) - b.hx, Math.abs(b.z - z - d) - b.hz))));
    if (room > best.room) best = { room, x, z };
  }
  const e = game.enemies.find((k) => k.type === type && !k.power.rank) ?? game.enemies.find((k) => k.type === type);
  // 熱で組み上がる敵は、呼ばれる前から立たせておき、冷えても戻さない
  if (e.mode === 'dead') Object.assign(e, { mode: 'idle', respawn: 0 });
  Object.assign(game.heat, { gap: 1e9, calm: -1e9 });
  for (const k of game.enemies) if (k !== e) Object.assign(k, { mode: 'dead', respawn: 9999 });
  Object.assign(player, { yaw: 0, hp: 1e7, maxHp: 1e7, energy: 999, maxEnergy: 999 });
  Object.assign(player.pos, { x: best.x, z: best.z });
  Object.assign(e.pos, { x: best.x, z: best.z + gap });
  Object.assign(e.home, { x: best.x, z: best.z + gap });
  game.lock.enemy = e.id;
  globalThis.foe = e;
}, [type, map, gap, pattern]);

if (mode === 'enemy') {
  const { size: bulk } = read(`enemies/${name}.json`);
  const page = await open(720, 520);
  await stageUp(page, name, Object.entries(readMaps()).find(([, m]) => groupsOf(m).some((g) => g.type === name))[0], { large: 44, small: 17, tiny: 16 }[bulk] ?? 24);
  for (const yaw of [Math.PI, 0.8, -Math.PI / 2, 0]) {
    await page.evaluate((y) => { Object.assign(foe, { yaw: y, stun: 0.8 }); foe.vel.x = foe.vel.z = 0; }, yaw);
    await page.waitForTimeout(250);
    await snap(page);
  }
  await page.evaluate(() => Object.assign(foe, { stun: 0, mode: 'fight', provoked: 99 }));
  // もぐところまでは、自分の銃で行う。断面や外れた形も一緒に見るため
  const tear = async (list) => {
    for (const p of list) {
      await page.keyboard.down('j');
      for (let i = 0; i < 40 && await page.evaluate((p) => { game.lock.enemy = foe.id; foe.parts[p] = Math.min(foe.parts[p], 1); game.lock.part = p; return foe.parts[p] > 0; }, p); i++) await page.waitForTimeout(100);
      await page.keyboard.up('j');
    }
  };
  if (size === 'with') {
    const [mate, n, ...torn] = process.argv.slice(5);
    await tear(torn);
    await page.evaluate(([mate, n]) => {
      foe.mem = {};
      game.enemies.filter((k) => k.type === mate).slice(0, n).forEach((h, i) => {
        Object.assign(h, { mode: 'fight', provoked: 999, respawn: 0, arrive: 0, home: { ...foe.pos } });
        Object.assign(h.pos, { x: foe.pos.x + (i - (n - 1) / 2) * 7, y: 0, z: foe.pos.z + 4 });
      });
    }, [mate, Number(n)]);
  }
  // 決まった段（core/foes の mem.phase）に入った瞬間から、短い間で撮る。後ろに部位を書くと、先にもいでおく
  //   npm run shot -- enemy cutter phase 6,7 armR
  if (size === 'phase') {
    const [want, ...torn] = process.argv.slice(5);
    await page.evaluate((list) => { player.hp = player.maxHp = 1e7; for (const p of list) foe.parts[p] = Math.min(foe.parts[p], 1); }, torn);
    await tear(torn);
    for (const k of want.split(',').map(Number)) for (let n = 0; n < 2; n++) {
      await page.waitForFunction((k) => { Object.assign(foe, { provoked: 99 }); game.heat.level = 0.9; return foe.mem.phase !== k; }, k, { timeout: 60000 });
      await page.waitForFunction((k) => { Object.assign(foe, { provoked: 99 }); game.heat.level = 0.9; return foe.mem.phase === k; }, k, { timeout: 60000, polling: 16 });
      for (let i = 0; i < 4; i++) { await snap(page); await page.waitForTimeout(60); }
    }
  }
  const long = size === 'long';
  for (let i = 0; i < (size === 'phase' ? 0 : long ? 30 : size === 'with' ? 12 : 4); i++) {
    if (long && i === 12) {
      // 部位を2つ、自分の銃でもぐ
      const torn = await page.evaluate(() => Object.keys(foe.parts).filter((k) => k !== 'core' && foe.parts[k] > 0).slice(0, 2));
      await page.keyboard.down('j');
      for (const p of torn) {
        await page.evaluate((p) => { foe.parts[p] = 1; game.lock.part = p; }, p);
        await page.waitForTimeout(700);
      }
      await page.keyboard.up('j');
    }
    await page.waitForTimeout(long ? 500 : 700);
    await snap(page);
  }
} else if (mode === 'tree') {
  const mine = Object.entries(arts.list).filter(([, a]) => a.type === name).map(([id]) => id);
  for (const [w, h] of [[1280, 860], [390, 844]]) {
    const page = await open(w, h);
    for (const [level, lv] of [[1, 0], [35, 3]]) {
      await page.evaluate(([t, level, mine, lv, start, passive, ten]) => {
        const learned = lv ? { ...Object.fromEntries(mine.slice(0, 11).map((id) => [id, lv > 1 ? 2 : lv])), [ten]: 10 } : { ...start };
        Object.assign(game.inv, { type: t });
        Object.assign(game.inv.arts, { level, learned, set: Object.keys(learned).filter((id) => !passive.includes(id)).slice(0, 4) });
        while (game.inv.arts.set.length < 4) game.inv.arts.set.push(null);
      }, [name, level, mine, lv, arts.types[name].start, mine.filter((id) => arts.list[id].passive), mine.find((id) => arts.list[id].max === 10)]);
      await page.keyboard.press('Tab');
      await page.keyboard.press('k');
      await page.waitForTimeout(400);
      await snap(page);
      // 狭い画面では、詳細を開いた形も撮る
      if (w < 900 && lv) {
        await page.click('.fold');
        await page.waitForTimeout(300);
        await snap(page);
      }
      await page.keyboard.press('Tab');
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
} else if (mode === 'human') {
  const { start, front, back, wear, eyes } = read('people.json');
  const page = await open(900, 640);
  // all はお手本、hair は前髪と後ろ髪、wear は服をひととおり
  const keys = (o) => Object.keys(o);
  const list = name === 'all' ? start : name === 'hair' ? keys(back).map((b, i) => ({ ...start[i % 2], tint: ['brown', 'gold', 'navy', 'pink'][i % 4], back: b, front: keys(front)[i % 6], extra: 'none' })) : keys(wear).flatMap((w, i) => [0, 1].map((k) => ({ ...start[k], wear: w, cloth: ['rust', 'slate', 'moss', 'mustard', 'navy'][i], accent: ['white', 'orange', 'yellow', 'mint', 'red'][i], eyes: keys(eyes)[i] })));
  await page.evaluate(() => reflect(0));
  const views = name === 'turn' ? [0, 0.4, 0.8, 1.2, 1.57].flatMap((a) => [[true, a]]) : [[true, 0.35], [false, 0.35], [false, 2.7]];
  const faces = keys(eyes).flatMap((e) => [1, 0].map((k) => ({ ...start[k], eyes: e, extra: 'none' }))).sort((a, b) => a.shape.localeCompare(b.shape));
  const sizes = [1, 0].flatMap((k) => ['low', 'mid', 'high'].map((tall) => ({ ...start[k], tall })));
  const who = name === 'turn' ? [start[0], start[1], start[2]] : list;
  const each = name === 'eyes' ? [...faces.map((h) => [[true, 0.35], h]), ...sizes.map((h) => [[false, 0.35], h]), ...sizes.map((h) => [[true, 0.35], h])] : name === 'turn' ? who.flatMap((h) => views.map((v) => [v, h])) : views.flatMap((v) => who.map((h) => [v, h]));
  for (const [[near, angle], h] of each) {
    await page.evaluate(([h, near, angle]) => {
      Object.assign(booth, { near, angle });
      booth.showPerson(new HumanView(h).root, { low: -0.1, high: 0.1 }[h.tall] ?? 0);
    }, [h, near, angle]);
    await page.waitForTimeout(700);
    await snap(page, { x: 30, y: 10, width: 330, height: 600 });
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
    await page.evaluate(() => garage.visit('hangar'));
    await page.waitForTimeout(600);
    await snap(page, { x: 104, y: 60, width: 300, height: 420 });
    await page.evaluate(() => garage.close());
  }
} else if (mode === 'loot' && name === 'arms') {
  await shootArms({ open, snap, stageUp, want: process.argv.slice(4) });
} else if (mode === 'loot' && name === 'hues') {
  // 自分で並べて書き出す
  await shootHues({ open, stageUp, want: process.argv.slice(4), browser });
  await browser.close();
  await server.close();
  process.exit(0);
} else if (mode === 'loot' && name === 'finery') {
  const every = { longCloth: 'shoulder', streamers: 'back', kintsugi: 'chest', petalSkirt: 'waist', cordCrown: 'head', silverSaber: 'armR' };
  /** 1つにつき8枚（格納庫の前と後ろ、外の前と後ろ、動いている時を4枚）で撮る物。布の3つは、揺れを見るために別の撮り方をする */
  const FORMED = ['kintsugi', 'cordCrown', 'silverSaber'];
  const want = process.argv.slice(4).filter((k) => every[k]);
  const all = want.length ? want : Object.keys(every);
  /** 飾りの場所を空けてから、書いた装備だけを着る */
  const dress = (page, items, body = {}) => page.evaluate(([items, body]) => {
    const { inv } = game;
    Object.assign(inv.body, body);
    for (const k of ['shoulder', 'back', 'chest', 'waist']) inv.equip[k] = 0;
    for (const [item, slot] of [['head', 'head'], ['sword', 'armR'], ...items]) {
      let p = inv.parts.find((k) => k.item === item);
      if (!p) inv.parts.push((p = { uid: inv.nextUid++, item, roll: 0, level: 0, sockets: 2, chips: [] }));
      inv.equip[slot] = p.uid;
    }
    refit();
  }, [items.map((k) => [k, every[k]]), body]);
  const page = await open(900, 560);
  const bay = async (angles) => {
    for (const angle of angles) {
      await page.evaluate((angle) => { booth.angle = angle; garage.visit('hangar'); }, angle);
      await page.waitForTimeout(600);
      await snap(page, { x: 104, y: 60, width: 300, height: 420 });
      await page.evaluate(() => garage.close());
    }
  };
  // 格納庫。付ける前、1つずつ、一緒に。続けて、ほかの素体
  const draped = all.filter((k) => !FORMED.includes(k) && k !== 'petalSkirt');
  const sets = draped.length ? [[], ...draped.map((k) => [k]), ...(draped.length > 1 ? [draped] : [])] : [];
  for (const set of sets) {
    await dress(page, set);
    await bay([0.5, 1.6, 2.7, 4.3]);
  }
  if (draped.length) for (const body of [{ build: 'slim', legs: 'reverse', arms: 'claw', scheme: 'ink' }, { build: 'middle', legs: 'pillar', arms: 'gauntlet', scheme: 'ash' }]) {
    await dress(page, draped, body);
    await bay([0.5, 2.7]);
  }
  // 付けた時に1度開いて見せる所
  if (draped.length) {
  await page.keyboard.press('Tab');
  await page.keyboard.press('g');
  await page.evaluate(() => { booth.angle = 2.4; booth.opened = false; garage.onLook({ body: game.inv.body, type: game.inv.type, parts: game.inv.parts, equip: game.inv.equip }); });
  for (const ms of [500, 500]) {
    await page.waitForTimeout(ms);
    await snap(page);
  }
  await page.keyboard.press('Tab');
  }
  // 外。機体に寄ったカメラと、ふだんの視点。look は [向き, 離れ]。null でふだんの視点
  const naked = { build: 'heavy', legs: 'human', arms: 'plain', scheme: 'bone' };
  const key = { down: (k) => page.keyboard.down(k), up: (k) => page.keyboard.up(k) };
  const wait = (ms) => page.waitForTimeout(ms);
  await stageUp(page, 'hound', 'valley', 20);
  await page.evaluate(() => {
    game.world.blocks = [];
    // 倒れないよう、耐久と上限を一緒に増やす
    foe.power = { ...foe.power, hp: foe.power.hp * 1000 };
    for (const k in foe.parts) foe.parts[k] *= 1000;
    globalThis.start = { ...player.pos };
    globalThis.keepRig = rig.update.bind(rig);
    rig.update = (...a) => {
      keepRig(...a);
      const v = globalThis.look;
      if (!v) return;
      const a2 = player.yaw + v[0];
      const { x, y, z } = player.pos;
      rig.camera.position.set(x + Math.sin(a2) * v[1], y + 5.5, z + Math.cos(a2) * v[1]);
      rig.camera.lookAt(x, y + 4.4, z);
      rig.camera.fov = 50;
      rig.camera.updateProjectionMatrix();
    };
  });
  /** 敵を、正面の gap メートルに立たせる。0 なら消す */
  const ahead = (gap) => page.evaluate((gap) => {
    Object.assign(foe, gap ? { mode: 'idle', respawn: 0, stun: 999 } : { mode: 'dead', respawn: 9999 });
    if (gap) Object.assign(foe.pos, { x: player.pos.x + Math.sin(player.yaw) * gap, y: 0, z: player.pos.z + Math.cos(player.yaw) * gap });
    Object.assign(game.lock, { enabled: !!gap, enemy: gap ? foe.id : null });
  }, gap);
  const back = () => page.evaluate(() => { Object.assign(player.pos, start); Object.assign(player.vel, { x: 0, y: 0, z: 0 }); player.yaw = 0; });
  const view = async (...list) => {
    for (const v of list) {
      await page.evaluate((v) => { globalThis.look = v; Object.assign(player, { energy: 999, hp: 1e7 }); }, v);
      await snap(page, { x: 90, y: 0, width: 720, height: 560 });
    }
  };
  const [LEFT, FRONT, REAR] = [[1.4, 11], [0.55, 11], [2.75, 13]];
  const AROUND = [0, 1.57, 3.14, 4.71].map((a) => [a, 13]);
  const has = (k) => all.includes(k);
  await ahead(0);
  if (has('longCloth')) {
    // 長布のそば。立ち、歩き。太い体と細い体
    for (const body of [naked, { ...naked, build: 'slim', arms: 'gauntlet', scheme: 'ash' }]) {
      await dress(page, ['longCloth'], body);
      await back();
      await wait(600);
      await view(LEFT, FRONT, REAR);
      await key.down('w');
      await wait(600);
      await view(LEFT, LEFT, FRONT);
      await key.up('w');
    }
    // 斬り。3回続けて振る間を、短い間で
    await dress(page, ['longCloth'], naked);
    await back();
    await wait(600);
    await ahead(7);
    await key.down('j');
    for (const v of [LEFT, REAR, LEFT, REAR, LEFT, REAR]) {
      await wait(70);
      await view(v);
    }
    await key.up('j');
    await ahead(0);
  }
  if (has('streamers')) {
    await dress(page, ['streamers'], naked);
    await back();
    await wait(600);
    await wait(600);
    await view(...AROUND);
    // 開く途中、開ききり、落ちる途中、昇る
    await key.down('w');
    await key.down('Shift');
    await view(REAR, REAR);
    await wait(600);
    await view(...AROUND);
    await key.up('Shift');
    await key.up('w');
    await view([2.3, 13]);
    await wait(150);
    await view([2.3, 13]);
    await wait(300);
    await view([2.3, 13]);
    await wait(600);
    await key.down(' ');
    await wait(600);
    await view([2.3, 13]);
    await key.up(' ');
  }
  for (const k of all.filter((k) => FORMED.includes(k))) {
    const body = { build: 'middle', legs: 'human', arms: 'plain', scheme: 'ink' };
    await ahead(0);
    await dress(page, [k], body);
    await bay([0.45, 2.6]);
    await back();
    await wait(600);
    await view([0.5, 9], [2.6, 10]);
    if (k === 'silverSaber') {
      await ahead(7);
      await key.down('j');
      for (const v of [[0.9, 12], [2.75, 13], [-0.8, 12], null]) {
        await wait(60);
        await view(v);
      }
      await key.up('j');
      continue;
    }
    await key.down('w');
    await key.down('Shift');
    await wait(600);
    await view([0.5, 10], [1.4, 11], [2.6, 11]);
    await key.up('Shift');
    await key.up('w');
    await wait(120);
    await view([2.2, 11]);
  }
  // 着た物をみな付けて、立つ
  await ahead(0);
  await dress(page, all, { build: 'middle', legs: 'human', arms: 'plain', scheme: 'ink' });
  await bay([0.45, 2.6]);
  await dress(page, all, naked);
  await bay([0.45, 2.6]);
  // 着た物をみな付けて、噴かす。横、後ろ、正面の7mと22mに敵が居るところ
  await dress(page, all, naked);
  await back();
  await wait(600);
  await key.down('w');
  await key.down('Shift');
  await wait(600);
  await view(LEFT, REAR);
  for (const gap of [7, 22]) {
    // 撮るまでに進む分だけ、先に置く
    await ahead(gap + 5);
    await view(null);
  }
  await key.up('w');
  await key.up('Shift');
  if (has('petalSkirt')) {
    // 腰布。後ろ、正面、斜め前、歩き、噴かし（ふだんの視点、真横、後ろの斜め）、斬る途中、格納庫、装いを6つとも付けた姿
    const ink = { build: 'middle', legs: 'human', arms: 'plain', scheme: 'ink' };
    const still = async () => { await ahead(0); await back(); await wait(900); await wait(600); };
    await dress(page, ['petalSkirt'], ink);
    await still();
    await view([-2.75, 10], [0, 10], [-0.65, 10]);
    await key.down('w');
    await wait(600);
    await view([-2.5, 10], [-1.5, 10]);
    await key.down('Shift');
    await wait(900);
    await view(null, [-1.57, 12], [-2.6, 11]);
    await key.up('Shift');
    await key.up('w');
    for (const v of [[-1.2, 10], [-2.6, 11]]) {
      await still();
      await ahead(7);
      await key.down('j');
      await wait(230);
      await view(v);
      await key.up('j');
      await wait(900);
    }
    await ahead(0);
    for (const body of [ink, naked]) {
      await dress(page, ['petalSkirt'], body);
      await bay([-0.6, -2.5]);
    }
    await dress(page, Object.keys(every), ink);
    await still();
    await view([-0.5, 11], [-2.6, 11]);
    await key.down('w');
    await key.down('Shift');
    await wait(700);
    await view([-1.9, 13]);
    await key.up('Shift');
    await key.up('w');
  }
  // 縦画面
  const p = await open(390, 844);
  await p.evaluate(() => document.body.classList.add('uses-touch'));
  await dress(p, all);
  await stageUp(p, 'hound', 'valley', 22);
  await p.evaluate(() => { Object.assign(foe, { mode: 'idle', stun: 999 }); });
  await p.waitForTimeout(600);
  await snap(p);
  await p.keyboard.down('w');
  await p.keyboard.down('Shift');
  await p.waitForTimeout(300);
  await p.evaluate(() => Object.assign(foe.pos, { x: player.pos.x + Math.sin(player.yaw) * 22, z: player.pos.z + Math.cos(player.yaw) * 22 }));
  await snap(p);
} else if (mode === 'loot') {
  const page = await open(900, 560);
  const want = process.argv.slice(4);
  for (const [it, { slot }] of loot(name).filter(([it]) => !want.length || want.includes(it))) for (const angle of [0.5, 2.5]) {
    await page.evaluate(([it, slot, angle]) => {
      const { inv } = game;
      let p = inv.parts.find((k) => k.item === it);
      if (!p) inv.parts.push((p = { uid: inv.nextUid++, item: it, roll: 0, level: 0, sockets: 0, chips: [] }));
      inv.equip[slot] = p.uid;
      booth.angle = angle;
      garage.visit('hangar');
    }, [it, slot, angle]);
    await page.waitForTimeout(600);
    await snap(page, { x: 104, y: 60, width: 300, height: 420 });
    await page.evaluate(() => garage.close());
  }
} else if (mode === 'rank') {
  const page = await open(900, 560);
  for (const type of new Set(groupsOf(readMaps()[name]).filter((g) => g.leader || g.elite).map((g) => g.type))) {
    const large = read(`enemies/${type}.json`).size === 'large';
    await stageUp(page, type, name, large ? 52 : 26);
    await page.evaluate(([type, step, gap]) => {
      // 端の膜と建物をよけて、真ん中で撮る
      Object.assign(player.pos, { x: 0, y: 0, z: 0 });
      Object.assign(player, { yaw: 0, pitch: 0 });
      const row = ['leader', 'elite', undefined].map((r) => game.enemies.find((k) => k.type === type && k.power.rank === r)).filter(Boolean);
      row.forEach((k, i) => {
        Object.assign(k, { mode: 'idle', respawn: 0, stun: 99, yaw: 3.7 });
        Object.assign(k.pos, { x: (1.05 - i) * step, z: gap });
        Object.assign(k.home, { x: k.pos.x, z: k.pos.z });
      });
      game.world.blocks = [];
    }, [type, large ? 20 : 8.5, large ? 52 : 26]);
    await page.waitForTimeout(1200);
    await snap(page);
  }
} else if (mode === 'nums') {
  const page = await open(720, 520);
  await stageUp(page, 'crawler', 'waste', 16);
  // [威力, クリティカルか, 属性, 理由, 倍率]
  for (const set of [[[34, false, 'bullet', [], 1], [62, true, 'bullet', [], 2]], [[310, true, 'slash', ['損傷'], 2.6]], [[820, false, 'blast', ['弱点'], 1.4]], [[2460, true, 'fire', ['弱点', '浮遊'], 3.4]]]) {
    await page.evaluate((set) => {
      foe.stun = 9;
      nums.clear();
      for (const [amount, crit, attr, why, rate] of set) nums.add({ type: 'damage', enemy: foe.id, part: 'core', pos: { ...foe.pos, y: 3.5 }, amount, crit, attr, why, rate });
    }, set);
    // 動きの途中（出た瞬間、開いた所）と、落ち着いた形を撮る
    for (const ms of [60, 150, 900]) {
      await page.evaluate((ms) => {
        for (const k of nums.list) k.gone = 0;
        for (const a of document.getAnimations()) if (a.effect.target.closest?.('.nums')) Object.assign(a, { currentTime: ms }), ms < 900 && a.pause();
      }, ms);
      await snap(page, { x: 230, y: 90, width: 300, height: 230 });
    }
  }
} else if (mode === 'move') {
  // ふだんの進み方を止め、1コマ 1/60 秒で進める。撮るコマだけ3Dを描く
  const drive = (page) => page.evaluate(() => {
    renderer.setAnimationLoop(null);
    const render = painter.render.bind(painter);
    const none = { moveX: 0, moveY: 0, lookX: 0, lookY: 0, boost: false, dash: false, rise: false, fire: false, partX: 0, partY: 0, partStep: 0, side: 0, pick: null, lock: false, about: false, art: -1, supply: -1 };
    let now = performance.now() + 1e5;
    /** once の操作は、初めの1コマだけ効く */
    globalThis.go = (n, input = {}, once = {}) => {
      for (let i = 0; i < n; i++) {
        controls.read = () => ({ ...none, ...input, ...(i ? {} : once) });
        painter.render = i === n - 1 ? render : (s, c) => (s.updateMatrixWorld(), c.updateMatrixWorld());
        frame((now += 1000 / 60));
      }
    };
  });
  const go = async (page, n, input, once) => {
    await page.evaluate(([n, input, once]) => go(n, input, once), [n, input, once]);
    await snap(page);
  };
  if (name === 'ram') {
    for (const [w, h] of [[960, 600], [390, 844]]) {
      const page = await open(w, h);
      const visit = async (map) => {
        await page.evaluate((map) => void (game.leaving = { map, at: [0, 0, 0] }), map);
        await page.waitForTimeout(1500);
      };
      await visit('waste');
      await drive(page);
      /** 手前に何も無い建物を、耐久の範囲から選んで、その前に立つ */
      const face = (low, high, back) => page.evaluate(([low, high, back]) => {
        const { blocks } = game.world;
        const free = (b) => blocks.every((k) => k === b || Math.abs(k.x - b.x) > k.hx + 5 || k.z - k.hz > b.z + b.hz + 14 || k.z + k.hz < b.z - b.hz - back - 4);
        const list = blocks.filter((b) => !b.kind && b.hp > low && b.hp < high && b.h > 4 && Math.hypot(b.x, b.z) < 250);
        const b = list.find(free) ?? list[0];
        for (const e of game.enemies) Object.assign(e, { mode: 'dead', respawn: 9999 });
        game.lock.enabled = false;
        Object.assign(player.pos, { x: b.x, y: 0, z: b.z - b.hz - back });
        Object.assign(player, { yaw: 0, pitch: 0, energy: 999, maxEnergy: 999 });
        player.vel.x = player.vel.y = player.vel.z = 0;
        globalThis.wall = b;
      }, [low, high, back]);
      const until = (input, far) => page.evaluate(([input, far]) => { for (let i = 0; i < 200 && wall.hp > 0 && wall.z - wall.hz - player.pos.z > far; i++) go(1, input); }, [input, far]);
      await face(1100, 1480, 24);
      await page.evaluate(() => go(20));
      await until({ moveY: 1, boost: true }, 7);
      await go(page, 1, { moveY: 1, boost: true });
      await until({ moveY: 1, boost: true }, 0);
      for (const n of [1, 5, 8, 14, 30]) await go(page, n, { moveY: 1, boost: true });
      if (w < 900) { await page.close(); continue; }
      // 中くらいの建物へダッシュする
      await face(1510, 2850, 10);
      await page.evaluate(() => go(20));
      await page.evaluate(() => go(4, {}, { dash: true }));
      for (const n of [1, 6, 14]) await go(page, n, {});
      // 大きい建物は、傷ついて残る
      await page.evaluate(() => { game.leaving = { map: 'valley', at: [0, 0, 0] }; go(2); });
      await face(2500, 9000, 20);
      await page.evaluate(() => go(20));
      await until({ moveY: 1, boost: true }, 2.3);
      for (const n of [2, 10]) await go(page, n, {});
      // 下がってもう1回ぶつかると、ひびが壁いっぱいに走る
      await page.evaluate(() => { go(75, { moveY: -1 }); });
      await until({ moveY: 1, boost: true }, 2.3);
      await go(page, 7, { moveY: 1, boost: true });
      await page.close();
    }
  } else {
    for (const [w, h] of [[960, 600], [390, 844]]) {
      const page = await open(w, h);
      await stageUp(page, 'howitzer', 'waste', 26);
      await drive(page);
      const arm = (right, left = null) => page.evaluate(([right, left]) => {
        const { inv } = game;
        Object.assign(inv, { type: 'tuner' });
        Object.assign(inv.arts, { learned: { feather: 3, volley: 3, rush: 3 }, set: ['feather', 'volley', 'rush', null] });
        for (const [slot, item] of [['armR', right], ['armL', left]]) if (item) {
          let p = inv.parts.find((k) => k.item === item);
          if (!p) inv.parts.push((p = { uid: inv.nextUid++, item, roll: 0, level: 0, sockets: 0, chips: [] }));
          inv.equip[slot] = p.uid;
        }
        refit();
      }, [right, left]);
      const stand = (gap) => page.evaluate((gap) => {
        Object.assign(player, { hp: 1e7, maxHp: 1e7, energy: 999, maxEnergy: 999, yaw: 0, pitch: 0, dashTime: 0, dashCooldown: 0 });
        Object.assign(player.pos, { x: foe.home.x, y: 0, z: foe.home.z - gap });
        player.vel.x = player.vel.y = player.vel.z = 0;
        Object.assign(foe, { mode: 'fight', stun: 99 });
        Object.assign(foe.pos, { x: foe.home.x, z: foe.home.z });
        globalThis.whole ??= { ...foe.parts };
        Object.assign(foe.parts, whole);
        Object.assign(game.casting, { wait: {}, feather: 0, volley: null });
        afterimage.clear();
        go(40);
      }, gap);
      await arm('smg');
      const wide = w > 900;
      // 軽身：止まっている、走る、噴かす、横へダッシュ、昇る
      await stand(46);
      await page.evaluate(() => go(30, {}, { art: 0 }));
      await go(page, 1, {});
      await page.evaluate(() => go(20, { moveX: 1 }));
      await go(page, 1, { moveX: 1 });
      await page.evaluate(() => go(24, { moveY: 1, boost: true }));
      await go(page, 1, { moveY: 1, boost: true });
      await page.evaluate(() => go(8, { moveX: -1 }, { dash: true }));
      await go(page, 1, { moveX: -1 });
      await page.evaluate(() => go(26, { rise: true, moveX: 1 }));
      await go(page, 1, { rise: true, moveX: 1 });
      // 早業：撃つ
      await stand(26);
      await page.evaluate(() => go(20, { fire: true }, { art: 1 }));
      await go(page, 1, { fire: true });
      await go(page, 4, { fire: true });
      // 早業：斬る
      await arm('sword');
      await stand(11);
      await page.evaluate(() => go(10, {}, { art: 1 }));
      await page.evaluate(() => { for (let i = 0; i < 60 && game.swing.armR.recover <= 0; i++) go(1, { fire: true }); });
      for (const n of [3, 3]) await go(page, n, { fire: true });
      // 縮地
      await stand(46);
      await page.evaluate(() => go(12, {}, { art: 2 }));
      await go(page, 1, {});
      // 迅雷
      if (wide) {
        await page.evaluate(() => {
          Object.assign(game.inv, { type: 'thunder' });
          Object.assign(game.inv.arts, { learned: { blink: 3 }, set: ['blink', null, null, null] });
          refit();
        });
        await stand(46);
        await page.evaluate(() => { go(1, { moveX: 1 }, { art: 0 }); for (let i = 0; i < 400 && game.casting.blink; i++) go(1, { moveX: 1 }); go(5, { moveX: 1 }); });
        await go(page, 1, { moveX: 1 });
      }
      await page.close();
    }
  }
} else if (mode === 'crush') {
  const page = await open(640, 440);
  for (const [it, type] of [['kilnMaul', 'howitzer'], ['kilnMaul', 'hound'], ['towerShield', 'howitzer']]) {
    await stageUp(page, type, type === 'hound' ? 'valley' : 'waste', 9);
    await page.evaluate((it) => {
      const { inv } = game;
      let p = inv.parts.find((k) => k.item === it);
      if (!p) inv.parts.push((p = { uid: inv.nextUid++, item: it, roll: 0, level: 0, sockets: 0, chips: [] }));
      inv.equip.armL = p.uid;
      refit();
      Object.assign(player, { hp: 1e7, maxHp: 1e7 });
      Object.assign(foe, { stun: 9 });
      foe.parts.core = 5;
      game.lock.part = 'core';
      game.wait.armR = 99;
    }, it);
    // near は、敵の斜め横に寄ったカメラで写す
    if (name === 'near') await page.evaluate(() => {
      document.querySelectorAll('.hud, .touch, .nums, .art-bar, .supply-bar').forEach((n) => (n.style.visibility = 'hidden'));
      const at = { x: foe.pos.x, z: foe.pos.z };
      globalThis.keepRig ??= rig.update.bind(rig);
      rig.update = (...a) => {
        keepRig(...a);
        rig.camera.position.set(at.x - 8.5, 7.5, at.z - 7);
        rig.camera.lookAt(at.x, 3.6, at.z);
        rig.camera.fov = 50;
        rig.camera.updateProjectionMatrix();
      };
    });
    await page.mouse.move(300, 200);
    await page.mouse.down();
    await page.waitForFunction(() => foe.mode === 'dead', null, { timeout: 15000, polling: 16 }).catch(() => console.error('倒せなかった', it));
    for (const ms of [60, 180, 450, 800]) {
      await page.waitForTimeout(ms);
      await snap(page);
    }
    await page.mouse.up();
  }
} else if (mode === 'story') {
  const [w, h] = { tate: [390, 844], yoko: [844, 390] }[size] ?? [800, 500];
  const page = await open(w, h);
  if (['tate', 'yoko'].includes(size)) await page.evaluate(() => document.body.classList.add('uses-touch'));
  /** 第4話は、その場面へ直接移る（src/play/trial.ts）。戦いは、始め、撃つ、外された瞬間、もいだ瞬間、口に着く所まで */
  const fourth = { part: 'part', unpick: 'fight', partEnd: 'end', rest4: 'tower' }[name];
  if (fourth) await page.evaluate(([to, how]) => jump(to, how), [fourth, process.argv[5] ?? (['kept', 'few', 'bare', 'none'].includes(size) ? size : 'kept')]);
  if (name === 'unpick') {
    const until = (f) => page.waitForFunction(f, null, { timeout: 60000, polling: 30 });
    await page.evaluate(() => void Object.assign(player, { hp: 1e7, maxHp: 1e7 }));
    for (const ms of [900, 1200]) {
      await page.waitForTimeout(ms);
      await snap(page);
    }
    await page.keyboard.down('j');
    await until(() => game.duel.captive.hands[0].wait > 0);
    await page.waitForTimeout(500);
    await snap(page);
    await page.keyboard.up('j');
    // 扇が外れる
    await page.evaluate(() => Object.assign(game.duel.captive.hands[0], { t: 10, wait: 0 }));
    await page.waitForTimeout(1500);
    await snap(page);
    await page.evaluate(() => void (game.duel.captive.hands[0].t = 13.8));
    await until(() => game.duel.captive.off.fan);
    for (const ms of [500, 1200]) {
      await page.waitForTimeout(ms);
      await snap(page);
    }
    // 左の槌をもぐ
    await page.evaluate(() => { const e = game.enemies[game.duel.captive.hands[0].foe]; e.parts.armR = 1; game.lock.part = 'armR'; });
    await page.keyboard.down('j');
    await until(() => game.duel.captive.hands[0].torn);
    for (const ms of [300, 1800]) {
      await page.waitForTimeout(ms);
      await snap(page);
    }
    await page.keyboard.up('j');
    // 奥の帯繰りを狙う
    await page.evaluate(() => { const c = game.duel.captive; Object.assign(c.hands[1], { t: 41 }); game.duel.left = 20; game.enemies[c.id].pos.z = -62; Object.assign(player.pos, { x: -16, z: -52 }); Object.assign(game.lock, { enemy: c.drum, chosen: c.drum, part: 'armR' }); });
    await page.waitForTimeout(2200);
    await snap(page);
    await page.evaluate(() => void (game.duel.left = 0.2));
    await until(() => game.duel.captive.bitten);
    await page.waitForTimeout(200);
    await snap(page);
  } else if (fourth) await page.waitForFunction(() => document.body.classList.contains('in-story'));
  else {  await page.evaluate((id) => {
    game.inv.story = { rest1: 1, valley: 1, valleyEnd: 1, fight: 1, rest2: 2, rest3: 3, same: 2, spar: 2, sameMid: 2, rescue: 2, sameEnd: 2 }[id] ?? 0;
    game.leaving = game.inv.story === 2 && id !== 'rest2' ? { map: 'graveyard', at: [0, -206, 0] } : ['valley', 'valleyEnd', 'fight'].includes(id) ? { map: 'valley', at: [0, -226, 0] } : { map: 'town', at: [0, -30, Math.PI] };
  }, name);
  }
  await page.waitForTimeout(2600);
  const skip = async () => {
    await page.click('[data-skip]');
    await page.waitForTimeout(400);
  };
  /** 戦いを、残り left 秒から n 枚撮る。fire なら撃ち続ける */
  const bout = async (left, n, fire) => {
    await page.evaluate((v) => { Object.assign(player, { hp: 1e7, maxHp: 1e7 }); game.duel.left = v; }, left);
    if (fire) await page.keyboard.down('j');
    for (let i = 0; i < n; i++) {
      await page.waitForTimeout(450);
      await snap(page);
    }
    if (fire) await page.keyboard.up('j');
  };
  const finish = async () => {
    await page.evaluate(() => { game.duel.left = 0.01; });
    await page.waitForFunction(() => document.body.classList.contains('in-story'), null, { timeout: 60000 });
  };
  const fights = ['fight', 'spar', 'rescue', 'unpick'].includes(name);
  if (['spar', 'sameMid', 'rescue', 'sameEnd'].includes(name)) {
    await skip();
    if (name === 'spar') {
      await bout(47, 6);
      // 掛け声が出た瞬間
      await page.evaluate(() => { game.duel.left = 30.3; });
      await page.waitForFunction(() => document.querySelector('.call.voice.show')?.textContent.startsWith('「え'), null, { timeout: 60000, polling: 30 });
      await snap(page);
      await bout(20, 9);
    }
    else {
      // 外装が無くなるまで削ってから終える
      if (size === 'worn') {
        await page.evaluate(() => { game.enemies[game.duel.foe].parts.core *= 0.345; });
        for (let i = 0; i < 14; i++) await page.evaluate(() => { const e = game.enemies[game.duel.foe]; Object.assign(e.pos, { x: player.pos.x + Math.sin(player.yaw) * 14, z: player.pos.z + Math.cos(player.yaw) * 14 }); }).then(() => bout(40, i % 7 ? 0 : 1, true)).then(() => page.waitForTimeout(250));
      }
      await finish();
      if (name !== 'sameMid') await skip();
      if (name === 'rescue') {
        await bout(60, 12);
        // 右腕をもぐ所
        await page.evaluate(() => { game.enemies[game.duel.foe].parts.armR *= 0.1; game.lock.part = 'armR'; });
        await bout(30, 3, true);
        await page.keyboard.down('j');
        await page.evaluate(() => { game.enemies[game.duel.foe].parts.armR = Math.min(1, game.enemies[game.duel.foe].parts.armR); });
        await page.waitForFunction(() => document.querySelector('.call.voice.show')?.textContent.startsWith('「もげたー'), null, { timeout: 60000, polling: 30 });
        await snap(page);
        await page.keyboard.up('j');
      } else if (name === 'sameEnd') await finish();
    }
    if (!fights) await page.waitForTimeout(900);
  } else if (name === 'valleyEnd' || name === 'fight') {
    await page.click('[data-skip]');
    await page.waitForTimeout(400);
    if (name === 'fight') {
      await page.evaluate(() => { Object.assign(player, { hp: 1e7, maxHp: 1e7 }); game.duel.left = 30; });
      for (let i = 0; i < 16; i++) {
        await page.waitForTimeout(450);
        await snap(page);
      }
    } else await page.evaluate(() => { game.duel.left = 0.01; });
    await page.waitForTimeout(900);
  } else if (!['valley', 'same'].includes(name) && !fourth) await page.click('.acts-bar button');
  for (let i = 0; !fights && i < 60; i++) {
    await page.waitForTimeout(1500);
    // 文字が出そろうまで待たず、全部出してから撮る
    if (!(await page.evaluate(() => document.querySelector('.story').classList.contains('ready')))) await page.keyboard.press('Enter');
    await page.waitForTimeout(350);
    if (!(await page.evaluate(() => document.body.classList.contains('in-story')))) break;
    await snap(page);
    const ask = await page.evaluate(() => document.querySelector('.story').classList.contains('asking'));
    await page.keyboard.press(ask ? `Digit${1 + (i % (name.startsWith('rest') ? 2 : 3))}` : 'Enter');
  }
  await page.waitForTimeout(1500);
  await snap(page);
} else if (mode === 'town' && name === 'sold') {
  const page = await open(960, 600);
  // 着いた所と広場の口。あとの2つは自機のカメラのまま撮る
  const far = [[0, 40, 3.14, 0.08], [0, 31, 3.14, 0.1]];
  // 寄り。自機を離し、カメラだけを [見る所から左右、高さ、前後] へ置く。turn は荷運びの上半身の向き
  const near = (who, from, turn = 0) => ({ who, from, turn });
  await page.evaluate(() => {
    const render = painter.render;
    painter.render = (scene, camera, ...rest) => {
      const v = window.__near;
      const top = scene.getObjectByName('hauler');
      if (v && top) {
        const host = scene.getObjectByName(`host${v.who}`);
        top.rotation.y = v.turn;
        scene.updateMatrixWorld();
        camera.position.copy(host.localToWorld(host.position.clone().set(...v.from)));
        camera.lookAt(host.position.x, 3.2, host.position.z);
        camera.updateMatrixWorld();
      }
      return render.call(painter, scene, camera, ...rest);
    };
  });
  const sell = (items) => page.evaluate(async (items) => {
    const { sell } = await import('/src/core/inventory.ts');
    for (const [item, scheme, type] of items) {
      Object.assign(game.inv.body, { scheme });
      Object.assign(game.inv, { type });
      const part = { uid: game.inv.nextUid++, item, roll: 0, level: 0, sockets: 0, chips: [] };
      game.inv.parts.push(part);
      sell(game.inv, part);
    }
    game.leaving = { map: 'town', at: [0, 40, Math.PI] };
  }, items);
  const look = async (list) => {
    await page.waitForTimeout(1500);
    for (const v of list) {
      await page.evaluate((v) => {
        const [x, z, yaw, pitch] = Array.isArray(v) ? v : [0, -24, 0, 0];
        window.__near = Array.isArray(v) ? null : v;
        Object.assign(player.pos, { x, z, y: 0 });
        Object.assign(player, { yaw, pitch });
      }, v);
      await page.waitForTimeout(900);
      await snap(page);
    }
  };
  // 売る前、2つ売ったあと、たくさん売ったあと。正面、横、荷を向いたところ
  const cart = near(2, [3, 4, 11]);
  await look([far[0], cart]);
  await sell([['howitzerArm', 'bone', 'gravity'], ['lames', 'bone', 'gravity']]);
  await look([far[0], near(0, [2, 3.5, 10])]);
  await sell([['houndClaw', 'bone', 'gravity'], ['helm', 'bone', 'gravity'], ['prow', 'bone', 'gravity'], ['skirt', 'bone', 'gravity'], ['boosters', 'bone', 'gravity'], ['heavyLegs', 'bone', 'gravity'],
    ['nodachi', 'wine', 'thermal'], ['towerShield', 'wine', 'thermal'], ['cowl', 'wine', 'thermal'], ['jetShoulder', 'wine', 'thermal'], ['harness', 'wine', 'thermal'], ['tails', 'wine', 'thermal'], ['hornetWing', 'wine', 'thermal'], ['houndGreave', 'wine', 'thermal'],
    ['longRifle', 'ink', 'bulwark'], ['mortarArm', 'ink', 'bulwark'], ['wardPlate', 'ink', 'bulwark'], ['cooler', 'ink', 'bulwark']]);
  await look([...far, cart, near(2, [-9, 4, -5], 1.4), near(2, [-9, 4, -5], 2.75), near(0, [2, 3.5, 10]), near(0, [9, 3, 2]), near(0, [-9, 3, 2]), near(1, [2, 3.5, 10])]);
} else if (mode === 'town') {
  // 後ろに tate を付けると、スマホ縦で撮る
  const page = await open(...(size === 'tate' ? [420, 722] : [960, 600]));
  if (size === 'tate') await page.evaluate(() => document.body.classList.add('uses-touch'));
  for (const [x, z, yaw, pitch, y, foot] of name === 'all' ? Object.values(SPOTS) : [SPOTS[name]]) {
    await page.evaluate(([x, z, yaw, pitch, y]) => {
      Object.assign(player.pos, { x, z, y });
      Object.assign(player, { yaw, pitch, energy: 999, maxEnergy: 999 });
      player.vel.x = player.vel.y = player.vel.z = 0;
    }, [x, z, yaw, pitch, y]);
    await page.waitForTimeout(y && y > 30 ? 120 : 900);
    if (foot) {
      await page.evaluate(async () => { const { act } = await import('/src/core/game.ts'); act(game, { do: 'getOff' }); });
      await page.waitForFunction(() => game.foot && !game.foot.hang, null, { timeout: 30000 });
      // 機体から離れて、家の前に立つ
      await page.evaluate(([x, z, yaw, y]) => { Object.assign(game.foot.mech, { x: 0, z: 0, y: 0 }); Object.assign(player.pos, { x, z, y }); Object.assign(player, { yaw, pitch: 0.06 }); game.foot.face = yaw; }, [x, z, yaw, y]);
      await page.waitForTimeout(900);
    }
    await snap(page);
    if (foot) await page.evaluate(() => { game.foot = null; });
  }
} else if (mode === 'land' && name === 'heat') {
  const page = await open(1280, 720);
  await page.evaluate(() => void (game.leaving = { map: 'still', at: [0, -60, 0] }));
  await page.waitForTimeout(2500);
  const hold = (level) => page.evaluate((v) => { Object.assign(game.heat, { level: v, still: 0 }); Object.assign(player, { hp: 1e7, maxHp: 1e7, pitch: -0.05 }); }, level);
  // 冷えている、気づかれかけ、集まる、せり上がる、戦う、戻る
  await hold(0.02);
  await page.waitForTimeout(500);
  await snap(page);
  await hold(0.75);
  await page.waitForTimeout(400);
  await snap(page);
  await hold(1);
  await page.waitForFunction(() => game.heat.gather && game.heat.gather.left < 0.7, null, { timeout: 20000, polling: 20 });
  await snap(page);
  await page.waitForFunction(() => game.enemies.some((e) => e.mode !== 'dead' && e.arrive < 0.75), null, { timeout: 20000, polling: 20 });
  await snap(page);
  await page.waitForTimeout(2500);
  await snap(page);
  await page.evaluate(() => Object.assign(game.heat, { level: 0, calm: 5.9, gap: 99 }));
  await page.waitForFunction(() => game.enemies.every((e) => e.mode === 'dead'), null, { timeout: 20000, polling: 20 });
  await page.waitForTimeout(450);
  await snap(page);
} else if (mode === 'land') {
  const page = await open(1280, 720);
  await page.evaluate((map) => void (game.leaving = { map, at: [0, -150, 0] }), name);
  await page.waitForTimeout(2500);
  // 通りの先、板のあいだ、見上げる、飛んで見渡す、炉の前、板の端
  const VIEWS = {
    still: [[0, -150, 0, 0, 0], [11, -60, 1.35, 0.06, 0], [0, -40, 0.5, 0.75, 0], [0, -100, 0.25, -0.12, 120], [0, 225, 0, 0.12, 0], [37, 20, 0.02, 0.1, 30]],
    // 通りの先、突き出た船、水の壁の前、飛んで見渡す、塩と筋、見上げる
    brine: [[0, -150, 0, 0.02, 0], [-14, -12, 0.5, 0.32, 0], [18, -62, 1.3, 0.15, 0], [0, -190, 0.15, -0.16, 130], [-10, 30, 1.9, 0.04, 0], [6, 30, 0.9, 0.5, 0]],
    // 着いた所、帯の上、棟の口と腕、吊られた体、飛んで見渡す、横の通り
    yard: [[0, 134, 3.14, -0.05, 0], [-76, 62, 0, -0.05, 0], [12, 205, 3.14, 0.02, 0], [0, 90, 3.14, 0, 0], [-10, 20, -1.1, 0.12, 0], [20, 80, 1.57, 0.35, 0], [0, 190, 3.0, -0.18, 90], [60, 0, 1.4, 0.05, 0]],
  };
  for (const [x, z, yaw, pitch, y] of VIEWS[name]) {
    await page.evaluate(([x, z, yaw, pitch, y]) => {
      Object.assign(player.pos, { x, z, y });
      Object.assign(player, { yaw, pitch, hp: 1e7, maxHp: 1e7, energy: 999, maxEnergy: 999 });
      player.vel.x = player.vel.y = player.vel.z = 0;
    }, [x, z, yaw, pitch, y]);
    await page.waitForTimeout(y ? 250 : 1500);
    await snap(page);
  }
} else if (mode === 'dungeon' && name === 'boss') {
  // 入る前の確認と、主の体力の欄を、PC、縦、横で
  for (const [w, h] of [[1280, 720], [390, 844], [844, 390]]) {
    const page = await open(w, h);
    if (w < 1000) await page.evaluate(() => document.body.classList.add('uses-touch'));
    await page.evaluate((pattern) => void (game.leaving = { map: 'works', at: [0, 43, 0], pattern }), patternOf('works'));
    await page.waitForTimeout(1500);
    await page.evaluate(() => { for (const k of game.enemies) k.stun = 99; Object.assign(player, { hp: 1e7, maxHp: 1e7 }); Object.assign(player.pos, { x: 0, z: 54 }); });
    await page.waitForTimeout(500);
    await snap(page);
    await page.click('[data-yes]');
    await page.waitForTimeout(1500);
    await page.evaluate(() => { const e = game.enemies[0]; Object.assign(e, { mode: 'fight' }); e.parts.core *= 0.62; game.lock.enemy = 0; Object.assign(player, { hp: 1e7, maxHp: 1e7 }); });
    await page.waitForTimeout(1300);
    await snap(page);
    await page.close();
  }
} else if (mode === 'dungeon' && name === 'crate') {
  // 部品の箱。近くで見た所、上空からの映像に載った所、壊れる途中、こぼれた中身
  const page = await open(960, 600);
  await page.evaluate(async () => {
    const maps = (await import('/src/data/maps/index.ts')).default;
    maps.works.buildings.push(...[[-4, -36], [10, -33], [-9, -33.5]].map(([x, z]) => ({ kind: 'crate', x, z, hx: 1.8, hz: 1.8, h: 3.2 })));
    game.leaving = { map: 'works', at: [2, -47, -0.15] };
  });
  await page.waitForTimeout(2500);
  await page.evaluate(() => { for (const e of game.enemies) Object.assign(e, { mode: 'dead', respawn: 9999 }); });
  await page.waitForTimeout(700);
  await snap(page);
  await page.keyboard.down('KeyJ');
  await page.waitForFunction(() => game.world.blocks.filter((b) => b.kind === 'crate').length < 3, null, { timeout: 20000, polling: 16 });
  await page.waitForTimeout(120);
  await snap(page);
  await page.keyboard.up('KeyJ');
  await page.waitForTimeout(900);
  await snap(page);
  await page.close();
} else if (mode === 'dungeon' && name === 'gap') {
  // 積み残しの入口、部屋、主の間。主は昇る水と、床を払う輪まで
  const page = await open(960, 600);
  const go = async (map, at) => { await page.evaluate((to) => void (game.leaving = to), { map, at, pattern: patternOf(map) }); await page.waitForTimeout(2500); };
  const keep = () => page.evaluate(() => void Object.assign(player, { hp: 1e7, maxHp: 1e7 }));
  for (const [map, at] of [['brine', [-150, 96, -1.5708]], ['gap', [-16, -68, 0]], ['gap', [-46, -40, 0.2]], ['gap', [16, 66, 0]], ['spring', [0, -34, 0]]]) {
    await go(map, at);
    await keep();
    await snap(page);
  }
  await page.evaluate(() => { const e = game.enemies.find((k) => k.type === 'bailer'); for (const k of game.enemies) if (k !== e) k.stun = 99; Object.assign(e, { mode: 'fight', provoked: 99 }); game.lock.enemy = game.enemies.indexOf(e); globalThis.foe = e; });
  for (const test of [() => foe.mem.phase === 1 && foe.mem.left < 1, () => foe.mem.phase === 2 && foe.mem.left < 2.1, () => foe.mem.tide0 > 18]) {
    await page.waitForFunction(test, null, { timeout: 60000, polling: 30 }).catch((e) => console.error('撮れなかった', String(test), e.message.split('\n')[0]));
    await keep();
    await snap(page);
  }
  await page.close();
} else if (mode === 'dungeon' && name === 'proof') {
  // 検め手。段を直に始めさせ、狙った瞬間に止めて撮る
  const ready = async (page) => {
    await page.evaluate(() => void (game.leaving = { map: 'proof', at: [0, -45, 0], pattern: 'a' }));
    await page.waitForFunction(() => game.map === 'proof');
    await page.waitForTimeout(2200);
    await page.evaluate(() => {
      const e = (globalThis.foe = game.enemies.find((k) => k.type === 'gauger'));
      const { special: p } = window.gaugerData;
      const idle = { s: 0, g: 0, f: 0, run: 0, got: 0, dry: 0, a0: 0, a1: 0, a2: 0, hole: 0, last: 0, to: 0, held: 0, owns: 1 };
      /** at に立ち、m の段から始め、when になった瞬間に止める */
      globalThis.pose = (at, m, when, z = 0) => new Promise((ok) => {
        Object.assign(player, { hp: 1e7, maxHp: 1e7, energy: 999, maxEnergy: 999 });
        // 4つめを書くと、つかむ腕が止まったあとで、そこまで下がる
        const put = () => { Object.assign(player.pos, { x: at[0], y: at[1], z: at[3] && e.mem.gt > 0.6 ? at[3] : at[2] }); Object.assign(player.vel, { x: 0, y: 0, z: 0 }); };
        put();
        Object.assign(e, { mode: 'fight', provoked: 99, stun: 0 });
        const { owns } = e.mem;
        e.mem = { ...idle, owns, phase: 1, left: 9, ...m };
        Object.assign(e.pos, { x: 0, z });
        game.lock.enemy = e.id;
        if (scene.enemies[e.id]) scene.enemies[e.id].mech.root.userData.gauge.mem = e.mem;
        Object.assign(scene.enemies[e.id].mech.root.userData.gauge, { me: player.pos, camera: rig.camera });
        const begin = game.time;
        const id = setInterval(() => {
          put();
          if (!new Function('m', 'p', `return ${when}`)(e.mem, p) && performance.now() - t0 < 15000) return;
          clearInterval(id);
          e.stun = 99;
          for (let i = 1; i < 12; i++) setTimeout(put, i * 40);
          ok(begin);
        }, 8);
        const t0 = performance.now();
      });
    });
  };
  const SIZES = (hole, more = {}) => ({ s: 1, st: 0.01, sd: -1, sh: 0, sz: 5, hole, ...more });
  const PULLS = { g: 1, gt: 0.01, gz: -27, gy: 0 };
  const FLOWS = { f: 1, ft: 0.01, fd: -1, fh: 0 };
  const shoot = async (page, at, m, when, z) => {
    await page.evaluate(([at, m, when, z]) => pose(at, m, when, z), [at, m, when, z]);
    await page.waitForTimeout(260);
    await snap(page);
  };
  /** 3つの確かめ。合図、動き出し、当たる直前、抜けた後 */
  const proofs = async (page) => {
    for (const hole of [0, 1, 2, 3]) {
      await shoot(page, [0, 0, -27], SIZES(hole), 'm.st > 0.55');
      await shoot(page, [[12, 0, -27], [-12, 0, -27], [0, 9, -27], [0, 0, -27]][hole], SIZES(hole), 'm.sz < -14');
    }
    await shoot(page, [12, 0, -27], SIZES(0), 'm.sh && m.sz < -31');
    await shoot(page, [0, 9, -27], SIZES(2), 'm.sh && m.sz < -36');
    await shoot(page, [4, 0, -27], PULLS, 'm.gt > 0.4');
    await shoot(page, [4, 0, -27], PULLS, 'm.gt > 1.15');
    await shoot(page, [4, 0, -27, -36], PULLS, 'm.gt > 1.42');
    await shoot(page, [3, 0, -27], FLOWS, 'm.ft > 0.6');
    await shoot(page, [3, 0, -27], FLOWS, 'm.ft > 1.6');
    await shoot(page, [12, 0, -27], FLOWS, 'm.ft > 2');
  };
  const only = process.argv[4];
  const arm = (page) => page.evaluate(async () => { window.gaugerData = (await import('/src/data/enemies/gauger.json')).default; });
  if (!only || only === 'yard' || only === 'a') {
    const page = await open(960, 600);
    await page.evaluate(() => void (game.leaving = { map: 'yard', at: [76, 112, 2.3] }));
    await page.waitForTimeout(3500);
    for (const [x, z, yaw, pitch] of [[96, 104, 2.5, 0.1], [114, 96, 3.14, 0.12], [90, 80, 1.57, 0.06]]) {
      await page.evaluate(([x, z, yaw, pitch]) => { for (const k of game.enemies) k.stun = 9; game.lock.enabled = false; Object.assign(player.pos, { x, z, y: 0 }); Object.assign(player, { yaw, pitch, hp: 1e7, maxHp: 1e7 }); }, [x, z, yaw, pitch]);
      await page.waitForTimeout(700);
      await snap(page);
    }
    await page.evaluate(() => void (game.leaving = { map: 'weave', at: [0, 112, 0], pattern: 'a' }));
    await page.waitForTimeout(3000);
    await page.evaluate(() => { for (const k of game.enemies) k.stun = 99; game.lock.enabled = false; Object.assign(player, { yaw: 0, pitch: 0.05 }); });
    await page.waitForTimeout(500);
    await snap(page);
    await page.close();
  }
  if (!only || only === 'look' || only === 'a') {
    const page = await open(960, 600);
    await arm(page);
    await ready(page);
    // 入った瞬間
    await page.evaluate(() => { game.lock.enabled = false; foe.stun = 99; Object.assign(player, { yaw: 0, pitch: 0.02 }); });
    await page.waitForTimeout(700);
    await snap(page);
    await page.evaluate(() => { game.lock.enabled = true; });
    // 4方向。絵のカメラだけを動かす
    await page.evaluate(() => pose([0, 0, -27], { phase: 2, left: 9 }, 'm.left < 8.5', 0));
    await page.evaluate(() => {
      globalThis.eye = [0, 9, -42];
      const draw = painter.render;
      globalThis.undo = () => void (painter.render = draw);
      painter.render = (sc, camera) => {
        const c = camera.clone();
        Object.assign(c, { fov: 50 });
        c.position.set(...globalThis.eye);
        c.up.set(0, 1, 0);
        c.lookAt(0, 11, 0);
        c.updateProjectionMatrix();
        draw.call(painter, sc, c);
      };
      document.querySelectorAll('.hud, .touch, .nums, .art-bar, .supply-bar').forEach((n) => (n.style.visibility = 'hidden'));
    });
    for (const eye of [[0, 9, -42], [20, 9, -32], [20.5, 12, 24], [-20, 7, 32]]) {
      await page.evaluate((e) => void (globalThis.eye = e), eye);
      await page.waitForTimeout(300);
      await snap(page);
    }
    await page.evaluate(() => { undo(); document.querySelectorAll('.hud, .touch, .nums, .art-bar, .supply-bar').forEach((n) => (n.style.visibility = '')); });
    await proofs(page);
    // 2つ重ねる所
    await shoot(page, [-12, 0, -27], { ...SIZES(1), ...FLOWS }, 'm.sz < -8');
    await shoot(page, [4, 0, -27], { ...PULLS, ...FLOWS }, 'm.gt > 1');
    // 止まっている攻めどき
    await shoot(page, [6, 0, -16], { phase: 2, left: 2.6 }, 'm.left < 2');
    // 部位を1つずつ、自分の銃でもぐ
    for (const [part, x] of [['armR', 4], ['armL', -6], ['legs', 8]]) {
      await page.evaluate(([part, x]) => { foe.stun = 30; game.lock.part = part; game.lock.enemy = foe.id; foe.parts[part] = 1; Object.assign(player.pos, { x, y: 0, z: -24 }); }, [part, x]);
      await page.keyboard.down('j');
      await page.waitForFunction((p) => { game.lock.part = foe.parts[p] > 0 ? p : 'core'; return foe.parts[p] <= 0; }, part, { timeout: 15000, polling: 16 }).catch(() => console.error('もげなかった', part));
      await page.keyboard.up('j');
      await page.waitForTimeout(350);
      await snap(page);
      await page.waitForTimeout(2200);
      await snap(page);
    }
    await page.close();
  }
  if (!only || only === 'tall' || only === 'a') {
    const page = await open(390, 844);
    await page.evaluate(() => document.body.classList.add('uses-touch'));
    await arm(page);
    await ready(page);
    await proofs(page);
    await page.close();
  }
} else if (mode === 'dungeon' && name === 'passage') {
  const page = await open(960, 600);
  const pattern = patternOf('lane');
  let here = '';
  for (const [map, x, z, yaw, pitch, y] of PASSAGE[pattern]) {
    if (map !== here) {
      await page.evaluate((to) => void (game.leaving = to), { map, at: [0, -118, 0], pattern });
      await page.waitForTimeout(3500);
      here = map;
    }
    await page.evaluate(([x, z, yaw, pitch, y]) => {
      for (const k of game.enemies) k.stun = 4;
      game.lock.enabled = false;
      Object.assign(player.pos, { x, z, y });
      Object.assign(player, { yaw, pitch, hp: 1e7, maxHp: 1e7 });
      player.vel.x = player.vel.y = player.vel.z = 0;
    }, [x, z, yaw, pitch, y]);
    await page.waitForTimeout(500);
    await snap(page);
  }
  // 部品を外している所と、外し終えた所
  if (pattern === 'b') {
    await page.evaluate((to) => void (game.leaving = to), { map: 'lane', at: [0, -118, 0], pattern });
    await page.waitForTimeout(2500);
    await page.evaluate(() => {
      const e = (globalThis.foe = game.enemies.find((k) => k.type === 'halfling'));
      for (const k of game.enemies) if (k !== e) k.stun = 99;
      for (const k of game.enemies) if (k !== e && k.group === e.group) Object.assign(k, { mode: 'dead', respawn: 999 });
      Object.assign(e, { mode: 'fight', provoked: 99 });
      e.mem.loose = 0.3;
      Object.assign(player.pos, { x: e.pos.x + 5, z: e.pos.z - 13 });
      Object.assign(player, { yaw: 0, hp: 1e7, maxHp: 1e7 });
    });
    for (const test of [() => foe.mem.off > 0 && foe.mem.off < 1.35, () => foe.mem.off > 0 && foe.mem.off < 0.8, () => !foe.mem.off]) {
      await page.waitForFunction(test, null, { timeout: 30000, polling: 16 });
      await page.evaluate(() => Object.assign(player.pos, { x: foe.pos.x + 5, z: foe.pos.z - 13 }));
      await snap(page);
    }
  }
  // 全体図。絵のカメラとは別に、天井より上から見下ろす
  for (const map of ['lane', 'weave']) {
    await page.evaluate((to) => void (game.leaving = to), { map, at: [0, -118, 0], pattern });
    await page.waitForTimeout(2500);
    await page.evaluate(() => {
      const draw = painter.render;
      globalThis.undo = () => void (painter.render = draw);
      painter.render = (scene, camera) => {
        const eye = camera.clone();
        Object.assign(eye, { fov: 60, far: 900 });
        eye.position.set(0, 305, 0);
        eye.up.set(1, 0, 0);
        eye.lookAt(0, 0, 0);
        eye.updateProjectionMatrix();
        Object.assign(scene.fog, { near: 800, far: 899 });
        draw.call(painter, scene, eye);
      };
    });
    await page.waitForTimeout(700);
    await snap(page);
    await page.evaluate(() => undo());
  }
  await page.close();
} else if (mode === 'dungeon' && name === 'fight') {
  const page = await open(960, 600);
  await stageUp(page, 'kiln', 'foundry', 0);
  // 1コマずつ進めて、狙った瞬間を撮る。最後に索を切り、倒す
  const wait = (test) => page.waitForFunction(test, null, { timeout: 20000, polling: 30 }).catch(() => console.error('撮れなかった', String(test)));
  await page.evaluate(() => { Object.assign(foe, { mode: 'fight', stun: 0, yaw: Math.PI }); foe.mem.pour = 30; });
  await wait(() => game.zones.some((z) => z.radius === 7 && z.left < 0.25));
  await snap(page);
  await page.waitForTimeout(350);
  await snap(page);
  await page.evaluate(() => Object.assign(foe.mem, { pour: 0, hammer: 30 }));
  await wait(() => game.zones.some((z) => z.radius === 5 && z.left < 0.7));
  await snap(page);
  await page.evaluate(() => { foe.parts.core *= 0.35; Object.assign(foe.mem, { burst: 0.01, hammer: 30, pour: 30 }); });
  await page.waitForTimeout(1300);
  await snap(page);
  await wait(() => !game.zones.some((z) => z.radius > 10));
  await snap(page);
  await page.evaluate(() => { foe.parts.legs = 1; game.lock.part = 'legs'; });
  await page.mouse.down();
  await wait(() => foe.parts.legs <= 0);
  await page.mouse.up();
  await page.waitForTimeout(1300);
  await snap(page);
  await page.evaluate(() => { foe.parts.core = 1; game.lock.part = 'core'; });
  await page.mouse.down();
  await wait(() => foe.mode === 'dead');
  await page.mouse.up();
  await snap(page);
  await page.waitForFunction(() => document.body.textContent.includes('制圧'), null, { timeout: 45000 }).catch(() => console.error('制圧の知らせが出ない'));
  await page.waitForTimeout(200);
  await snap(page);
} else if (mode === 'dungeon') {
  const page = await open(960, 600);
  let here = '';
  for (const [map, x, z, yaw, pitch, y] of name === 'all' ? Object.values(ROOMS) : [ROOMS[name]]) {
    if (map !== here) {
      await page.evaluate((to) => void (game.leaving = to), { map, at: [0, -30, 0], pattern: patternOf(map) });
      await page.waitForTimeout(1800);
      here = map;
    }
    await page.evaluate(([x, z, yaw, pitch, y]) => {
      for (const k of game.enemies) k.stun = 9;
      game.lock.enabled = false;
      Object.assign(player.pos, { x, z, y });
      Object.assign(player, { yaw, pitch, hp: 1e7, maxHp: 1e7, energy: 999, maxEnergy: 999 });
      player.vel.x = player.vel.y = player.vel.z = 0;
    }, [x, z, yaw, pitch, y]);
    await page.waitForTimeout(y ? 120 : 900);
    await snap(page);
  }
} else {
  for (const [w, h] of [[1280, 800], [390, 844], [844, 390]]) {
    const page = await open(w, h);
    if (KEYS[name]) {
      await page.keyboard.press('Tab');
      await page.keyboard.press(KEYS[name]);
    }
    else await page.evaluate((id) => garage.visit(id), name);
    await page.waitForTimeout(900);
    await snap(page);
    // 地図は、土地と、そこの敵1体を選んだ形も撮る
    if (name === 'atlas') {
      await page.evaluate(() => game.inv.beaten.push('hound', 'hound::elite', 'hound::leader', 'hornet', 'warden', 'mortar'));
      // 敵の絵を作る間は重いので、場所ではなくボタンへじかに送る
      const push = (q) => page.evaluate((q) => document.querySelector(q).click(), q);
      await push('[data-do=land][data-arg=valley]');
      await page.waitForTimeout(900);
      await push('.cell[data-arg="hound::leader"]');
      await page.waitForTimeout(600);
      await snap(page);
      if (w < 900) {
        await page.evaluate(() => document.querySelector('.foe-page').scrollIntoView());
        await page.waitForTimeout(200);
        await snap(page);
      }
    }
    // 装備は、種類が増えたときの並びと、別の物を選んだ形も撮る
    if (name === 'gear') {
      await page.evaluate((ids) => {
        for (const item of ids) for (const roll of [0.1, 0.34]) game.inv.parts.push({ uid: game.inv.nextUid++, item, roll, level: 0, sockets: 2, chips: [] });
      }, Object.entries(Object.assign({}, read('items.json'), ...readdirSync(new URL('../src/data/loot/', import.meta.url)).filter((f) => f.endsWith('.json')).map((f) => read(`loot/${f}`).items))).filter(([, d]) => d.slot === 'armR').map(([id]) => id));
      await page.click('.slots [data-arg=armR]');
      await page.waitForTimeout(1200);
      await page.click('.fit .cell:nth-child(9)');
      await page.waitForTimeout(300);
      await snap(page);
    }
    await page.close();
  }
}
await browser.close();
await server.close();

// 並べ方は、幅が1600ほどに収まる数。1枚にまとめた物と、見直す役が縮めずに読める大きさに切り分けた物を書く
const W = Math.max(...shots.map((s) => s.width));
const H = Math.max(...shots.map((s) => s.height));
const cols = Math.min(shots.length, Math.max(2, Math.floor(1900 / W)));
const rows = Math.max(1, Math.floor(1500 / H));
const lay = (file, list) => {
  const sheet = new PNG({ width: cols * W, height: Math.ceil(list.length / cols) * H });
  sheet.data.fill(255);
  list.forEach((s, i) => PNG.bitblt(s, sheet, 0, 0, s.width, s.height, (i % cols) * W, Math.floor(i / cols) * H));
  writeFileSync(file, PNG.sync.write(sheet));
};
const base = `shots/${mode}-${name}${['dungeon', 'town'].includes(mode) && size ? `-${size}` : ''}`;
rmSync(base, { recursive: true, force: true });
mkdirSync(base, { recursive: true });
lay(`${base}.png`, shots);
const pages = Math.ceil(shots.length / (cols * rows));
for (let i = 0; i < pages; i++) lay(`${base}/${i + 1}.png`, shots.slice(i * cols * rows, (i + 1) * cols * rows));
console.log(`${base}.png（${shots.length}枚）。分けた物は ${base}/1〜${pages}.png`);
process.exit(0);
