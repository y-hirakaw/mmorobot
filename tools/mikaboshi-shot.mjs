/**
 * ミカボシの試しのページを撮る。shots/mikaboshi-view/ に、番号と日本語の名前で1枚ずつ書く。
 *   node tools/mikaboshi-shot.mjs          全部
 *   node tools/mikaboshi-shot.mjs 圧縮     名前に含まれる物だけ
 * 1コマ 1/60 秒で進めるので、いつも同じ瞬間が撮れる
 */
import { trialPage } from './trial-page.mjs';

/** 名前に含まれる言葉。「04,16」のように、いくつか並べてもよい */
const words = (process.argv[2] ?? '').split(',');
const wanted = (n) => words.some((w) => n.includes(w));
const { open, shot, drive, close } = await trialPage('mikaboshi');
const has = (...names) => names.some(wanted);

async function ready(w, h, touch) {
  const page = await open(w, h, touch);
  await drive(page);
  await page.evaluate(() => {
    /** 星を、この重さで浮かべる。元の敵の色は、試しの相手から順に借りる */
    globalThis.hang = (...weights) => {
      const m = game.mikaboshi;
      const tones = ['#8f7f5c', '#7d8a6a', '#a2654a', '#8a8f94', '#b09a55', '#6f7d88'];
      m.stars = weights.map((weight, i) => ({ id: m.next++, weight, tone: tones[i % 6] })).sort((a, b) => b.weight - a.weight);
      go(50);
    };
    /** 圧縮が詰まりきってから、n コマ進める */
    globalThis.crunch = (n = 3) => { go(1, {}, { art: 0 }); for (let i = 0; i < 160 && game.mikaboshi.press; i++) go(1); go(n); };
    /** 群れを弱らせる。4体は倒れ、2体は部位だけがもげる */
    globalThis.frail = () => game.enemies.filter((e) => e.type === 'halfling').forEach((e, i) => { for (const k in e.parts) if (e.parts[k] > 0) e.parts[k] = k === 'core' && i > 3 ? 1e6 : 900; });
    globalThis.art = (i, n) => { go(1, {}, { art: i }); if (n > 1) go(n - 1); };
  });
  return page;
}
const list = {
  '02_圧縮_群れ_始め': () => { face('halfling', 24, 30); art(0, 18); },
  '03_圧縮_群れ_途中': () => { face('halfling', 24, 30); art(0, 52); },
  '04_圧縮_群れ_詰まる': () => { face('halfling', 24, 30); crunch(); },
  '05_圧縮_大きい敵_始め': () => { face('graft', 22, 30); art(0, 18); },
  '06_圧縮_大きい敵_途中': () => { face('graft', 22, 30); art(0, 52); },
  '07_圧縮_大きい敵_詰まる': () => { face('graft', 22, 30); crunch(); },
  '10_星1つ': () => { face('howitzer', 34, 30); hang(1); },
  '11_星3つ': () => { face('howitzer', 34, 30); hang(1, 0.4, 2.2); },
  '12_星6つ': () => { face('howitzer', 34, 30); hang(1, 0.4, 2.2, 0.6, 1.4, 4); },
  '13_星が合わさる': () => { face('howitzer', 34, 30); hang(1, 0.4, 2.2, 0.6, 1.4, 4); const m = game.mikaboshi; const [a, b] = [m.stars[5], m.stars[4]]; m.stars.splice(5, 1); b.weight += a.weight; __hit({ type: 'mikaboshi', cue: 'merge', from: a.id, star: b.id, weight: b.weight, pos: player.pos }); go(15); },
  '14_星弾_投げた': () => { face('howitzer', 40, 30); hang(1, 1, 2.2); art(1, 20); },
  '15_星弾_当たる': () => { face('howitzer', 34, 30); hang(1, 1, 2.2); art(1, 1); for (let i = 0; i < 60 && game.mikaboshi.flying.length; i++) go(1); go(16); },
  '16_星天降し_上がる': () => { face('howitzer', 40, 30); hang(1, 0.4, 2.2, 0.6, 1.4, 4); art(2, 48); },
  '17_星天降し_落ちる': () => { face('howitzer', 40, 30); hang(1, 0.4, 2.2, 0.6, 1.4, 4); art(2, 1); for (let i = 0; i < 160 && game.mikaboshi.falling.length > 2; i++) go(1); go(7); },
  '18_星天降し_最後': () => { face('howitzer', 40, 30); hang(1, 0.4, 2.2, 0.6, 1.4, 4); art(2, 1); for (let i = 0; i < 160 && game.mikaboshi.falling.length; i++) go(1); go(19); },
  '19_星環_6つ': () => { face('halfling', 13, 30); hang(1, 0.4, 2.2, 0.6, 1.4, 4); art(3, 40); },
  '20_星環_2つ': () => { face('halfling', 13, 30); hang(1, 1.4); art(3, 40); },
  '21_星なし': () => { face('howitzer', 34, 30); game.mikaboshi.stars = []; go(20); },
  // ここから先は、群れを弱らせて倒すので最後に撮る
  '08_圧縮_塊になる': () => { Object.assign(game.mikaboshi, { stars: [], ring: null }); face('halfling', 24, 1); frail(); crunch(9); },
  '09_圧縮_星になった': () => { Object.assign(game.mikaboshi, { stars: [], ring: null }); face('halfling', 24, 1); frail(); crunch(46); },
  '31_圧縮_欠片が星になる': () => { Object.assign(game.mikaboshi, { stars: [], ring: null }); face('graft', 24, 30); crunch(38); },
  '30_圧縮_主_詰まる': async () => { panel.onFoes('boss'); go(30); await new Promise((r) => setTimeout(r, 2500)); face('gauger', 30, 30); game.lock.part = 'armR'; crunch(); },
};
if (has('01_はじめの説明')) {
  const page = await open(1280, 720, false);
  await shot(page, '01_はじめの説明');
  await page.close();
}
if (has(...Object.keys(list))) {
  const page = await ready(1280, 720, false);
  for (const [name, run] of Object.entries(list)) if (wanted(name)) {
    await page.evaluate(run);
    await shot(page, name);
  }
  await page.close();
}
for (const [n, label, w, h] of [[22, '縦', 420, 722], [26, '横', 844, 390]]) {
  const names = ['説明', '圧縮', '星6つ', '星環'].map((k, i) => `${n + i}_スマホ${label}_${k}`);
  if (!has(...names)) continue;
  const page = await open(w, h, true);
  await shot(page, names[0]);
  await page.close();
  const play = await ready(w, h, true);
  const acts = [list['03_圧縮_群れ_途中'], list['12_星6つ'], list['19_星環_6つ']];
  for (let i = 0; i < 3; i++) {
    if (!wanted(names[i + 1])) continue;
    await play.evaluate(acts[i]);
    await shot(play, names[i + 1]);
  }
  await play.close();
}
await close();
process.exit(0);
