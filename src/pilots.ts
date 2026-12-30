import './lineup.css';
import * as THREE from 'three';
import mechs from './data/mechs.json';
import { exhibit, type Exhibit } from './showcase';
import { buildMech } from './view/mechModel';
import { animateMech } from './view/mechMotion';
import { PILOTS } from './view/pilotModel';

function current(): THREE.Group {
  const m = buildMech(mechs.player);
  for (let i = 0; i < 40; i++) animateMech(m, { right: 0, forward: 0, walkSpeed: 16, grounded: true, boosting: false, pitch: 0 }, 1 / 30);
  return m.root;
}

const TEXT: Record<keyof typeof PILOTS, [string, string]> = {
  kasa: ['量感は頭の上', '空から来る無人機を受け流すための大きな笠。その下は細く、長い得物を背負う。顔は笠の影に隠れ、光る線だけが見える。'],
  coat: ['量感は腰から下', '重ねた板を長い上着のようにまとう。被弾すると裾が1枚ずつちぎれ、中の細い体が出てくる。壊れ方がいちばん絵になる。'],
  runner: ['量感はふくらはぎ', '小さな上半身を、噴射器を抱えた脚が運ぶ。撃ち合うより、間合いを詰めて離れるための形。'],
  bell: ['量感は胴ぜんぶ', '肩がなく、釣り鐘のような外装から手足が出る。鈍重に見えるが、板のすき間から光る目が不気味。'],
  onearm: ['量感は片腕だけ', '機械から奪った巨大な腕を、釣り合いを崩してまで付けた。色も太さも合っていない。部品を奪う遊びが、そのまま姿になる。'],
  porter: ['量感は背中', '頭より高い荷台に、奪った部品や砲をくくり付ける。積むほど大きくなる。前かがみで、頭は胸に埋まっている。'],
  longhand: ['量感は前腕', '腕が地面に届く。立って撃ち、両手をついて走る。人の形なのに、動くと獣に見える。'],
  lance: ['量感は1本の砲', '肩から尾まで貫く砲を背骨にした。体ごと狙いをつける。横から見たときの長さが目印になる。'],
};
const ids = Object.keys(PILOTS) as (keyof typeof PILOTS)[];
const list: Exhibit[] = [...ids.map((id) => ({ name: PILOTS[id].name, human: true, build: PILOTS[id].build })), { name: '今の自機', human: true, build: current }];
const root = document.getElementById('pilots')!;
const card = (i: number, name: string, spec: string, text: string) => `<article class="human" data-i="${i}">
  <canvas aria-label="${i + 1}番 ${name}"></canvas>
  <div class="text"><h3><b>${i + 1}</b>${name}</h3><div class="spec">${spec}</div><p>${text}</p><button aria-pressed="false">気に入った</button></div></article>`;
root.innerHTML = `
  <header><h1>自機の案 8体</h1>
    <p>人の形は保ったまま、体の量感をどこに置くかを1体ごとに変えました。影だけでも見分けられることを目標にしています。横になぞると回せます。</p></header>
  <section><h2>影で見分けられる人型</h2>
    <p>9番は、比べるための今の自機です。「1番の笠を7番に」のように混ぜることもできます。遊んでいる間は、ほとんど後ろ姿を見ることになります。</p>
    <button data-turn>後ろから見る</button>
    <div class="grid wide">${ids.map((id, i) => card(i, PILOTS[id].name, ...TEXT[id])).join('')}${card(ids.length, '今の自機', '量感は肩と胸', 'よくある配置。どこかが飛び抜けていないので、遠目には印象に残りにくい。')}</div></section>
  <div class="pick"><span id="picked">気に入った番号を選んでください</span><button id="copy" disabled>番号をコピー</button></div>`;
exhibit(root, list);
