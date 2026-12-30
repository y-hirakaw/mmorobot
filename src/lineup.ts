import './lineup.css';
import evolved from '../tools/evolved.json';
import { exhibit } from './showcase';
import { buildEvolved, type Genome, type Special } from './view/evolvedModel';

interface Card { name: string; why: string; g: Genome; special?: Special; spec?: string }
type Table = Record<string, Genome & { speed: number; name: string }>;
const lastOf = (side: string) => [...evolved.report].reverse().find((r) => r.side === side)!.designs as unknown as Table;
const M = lastOf('machine');
const H = lastOf('human');
const B = evolved.biped as unknown as Table;

const cards: Card[] = [
  { name: 'すきま', g: M.search, why: '建物の中を探す役。人の扉と廊下を通るため、胴を細くして脚だけ長い。目が10個あり、どこを壊されても見えている。' },
  { name: '見張り柱', g: M.watch, why: '見張り役。頭を作らず、独立して動く10個の区画を縦に積んだ。途中を撃たれても、残りが見張りを続ける。' },
  { name: 'つかみ', g: M.swarm, why: '数で襲う役。弾を積まず、体当たりでつかんで切る。弾切れがなく、安いので惜しくない。' },
  { name: '脚狩り', g: M.line, why: '人のロボを倒す役。人のロボより高く立ち、上からつかむ。6本脚なので、1本落とされても止まりにくい。' },
  { name: '長砲', g: M.siege, why: '遠くから撃つ役。動く速さを捨て、重さの4割を砲に回した。自分では近寄らないので、装甲も薄い。' },
  { name: '電波塔', g: M.jam, why: '通信を断つ役。電波は高い所ほど遠くへ届くので、8本脚で塔ごと歩く。' },
  { name: '運び手', g: M.haul, why: '運ぶ役。1台にまとめず、20tの車を何台も連ねる。1台失っても残りが届く。輸送隊を襲うならこれ。' },
  { name: '街食い', g: M.reap, why: '街を材料に戻す役。385tあり、4つの履帯で這って建物をちぎる。遅いが、大きいほど得をする仕事なので、これだけが巨大になった。' },
  { name: '糸引き', g: M.swarm, special: 'wire', spec: '空の応酬で2130年に登場', why: '電波妨害で無線機が落とされたあとに出た有線機。体の半分が、糸を繰り出す巻き枠。' },
  { name: '早矢', g: M.swarm, special: 'jet', spec: '空の応酬で2140年に登場', why: '遅い固定翼機が撃たれるようになり、速さで抜ける形に変わった。迎撃機が追いつくまでの間、主役になる。' },
  { name: '子連れ', g: M.swarm, special: 'mother', spec: '空の応酬で2194年に登場', why: '光線砲と迎撃機の外から子機を放つ母機。終盤の主役。腹の子機を先に落とすか、母機を狙うかで迷わせられる。' },
  { name: '待ち伏せ', g: M.swarm, special: 'sleeper', spec: '空の応酬で2222年に登場', why: '飛べば落とされるので、飛ぶのをやめた。瓦礫に紛れ、目だけを出して待つ。' },
  { name: '拾い屋', g: H.hunt, why: '狩って持ち帰る役。取り付け口が6つあり、奪った機械の部品をそのまま付ける。色が違うのはそのため。' },
  { name: '先見', g: H.scout, why: '先に見つける役。武器を持たず、軽さと速さと8つの目に回した。' },
  { name: '門番', g: H.guard, why: '街を守る役。退かなくてよいので、人の側でいちばん装甲が厚い。脚もいらない。' },
  { name: '群れ払い', g: H.sweep, why: '群れを止める役。囲まれても耐えられるよう装甲を残し、4本脚で踏ん張る。' },
  { name: '遠撃ち', g: H.snipe, why: '大物を狙う役。装甲を捨て、長い砲と、撃ってすぐ動ける脚に回した。' },
  { name: '荷狩り', g: H.raid, why: '輸送隊を襲う役。ここだけは、脚の数を決めずに計算しても2本脚になった。噴射器で飛び込み、すぐ離れる。' },
  { name: '人型・拾い屋', g: B.hunt, why: '13番の仕事を2本脚に限った場合。成績は最良の形の98%で、ほとんど落ちない。' },
  { name: '人型・遠撃ち', g: B.snipe, why: '17番の仕事を2本脚に限った場合。最良の形と並んだ。人の体に近いぶん、早く乗りこなせる。' },
];

const WHY: Record<string, string> = {
  wire: '電波妨害で無線機が届かなくなった', jet: '固定翼機が迎撃され始めた', auto: '有線機も網と迎撃機に止められ始めた', mother: '光線砲の外から攻める必要が出た',
  mesh: '1機ずつでは母機の子機も落とされる', sleeper: '飛んでいる限り落とされる', prop: '機銃と網だけでは防ぎきれなくなった', trick: '迎撃機だけでは数が足りない', laser: '安い機を安く落とす手段が要る', sweep: '地面に潜む機への備え',
};
const NAMES = evolved.names as Record<string, Record<string, { name: string }>>;

const root = document.getElementById('lineup')!;
const spec = (c: Card) => {
  if (c.spec) return c.spec;
  const g = c.g as Genome & { speed: number };
  const mass = g.mass < 1 ? `${Math.round(g.mass * 1000)} kg` : `${Math.round(g.mass * 10) / 10} t`;
  const t = g.size[1] + g.size[3];
  return `${mass}・${g.loco === 'fly' ? '幅' : '背の高さ'} ${(g.loco === 'fly' ? g.size[0] * 3 : t).toFixed(1)} m・時速 ${Math.round(g.speed * 3.6)} km`;
};
const card = (c: Card, i: number) => `<article class="${c.g.human ? 'human' : 'machine'}" data-i="${i}">
  <canvas aria-label="${i + 1}番 ${c.name}"></canvas>
  <div class="text"><h3><b>${i + 1}</b>${c.name}</h3><p>${c.why}</p><div class="spec">${spec(c)}</div><button aria-pressed="false">気に入った</button></div></article>`;
const split = cards.findIndex((c) => c.g.human);
root.innerHTML = `
  <header><h1>機体案 20体</h1>
    <p>AIの工場と人が、100年かけて互いに対抗しながら形を変え続けたらどうなるかを計算し、最後に残った形を起こしました。横になぞると回せます。足元の小さな人は、大きさの目安です。</p></header>
  <section><h2>機械の側</h2>
    <p>前も後ろも、頭もありません。乗る人がいないので守る中心がなく、同じ区画をくり返し、目を全身に散らします。空から狙われるため、装甲は上に集まりました。</p>
    <div class="grid">${cards.slice(0, split).map((c, i) => card(c, i)).join('')}</div></section>
  <section><h2>人の側</h2>
    <p>人を連れて帰ることが前提なので、数で押せません。装甲より脚の長さと速さを取り、奪った部品を付ける口を増やしました。上の格子は、空からの攻撃を手前で止めるためのものです。</p>
    <div class="grid">${cards.slice(split).map((c, i) => card(c, i + split)).join('')}</div></section>
  <section><h2>空の応酬</h2>
    <p>いまの手段が通じなくなった側が、次の手段を開発します。相手の技術は、残骸を調べて遅れて真似します。いつ、どちらが、どれに乗り換えたかは計算の結果です。</p>
    <ol class="race">${evolved.race.news.map((n) => `<li class="${n.side === 'machine' ? 'm' : 'h'}"><time>${n.year}年</time><span>${n.side === 'machine' ? '機械' : '人'}が${n.how === 'made' ? '開発' : '真似る'}</span><div><b>${NAMES[n.kind][n.id].name}</b><span>${n.how === 'copied' ? '相手の残骸から' : n.kind === 'defend' && n.id === 'jet' ? 'プロペラの迎撃機ではジェット機に追いつけない' : WHY[n.id]}</span></div></li>`).join('')}</ol></section>
  <details><summary>計算のしかたと、置いた仮定</summary><ul>
    <li>重さ、胴の形、脚、装甲、武器、目の数など16の要素を持つ設計を、役割ごとに260体ずつ、130世代かけて選び抜きます。これを機械と人で交互に14回くり返しました。</li>
    <li>地形の通りやすさ、大きいほど骨組みが重くなること、装甲と弾の強さ、同じ費用でぶつかったときの勝ち目を、簡単な式で表しています。</li>
    <li>係数は、向きがおかしくならないように私が置いた仮定です。実際の兵器の性能を予測するものではありません。</li>
    <li>人の側には「体の形が人に近いほど、早く乗りこなせる」という仮定を入れました。外して計算すると、2本脚の成績は最良の形の9割前後になります。</li>
    <li>空の応酬では、何が何に強いかと、どの技術の次に何を作れるかを先に決めてあります。</li>
    <li>9〜12番の空の機体は、応酬の計算からは登場する順番だけを取り、形はその役割に合わせて描きました。</li>
  </ul></details>
  <div class="pick"><span id="picked">気に入った番号を選んでください</span><button id="copy" disabled>番号をコピー</button></div>`;

exhibit(root, cards.map((c) => ({ name: c.name, human: c.g.human, build: () => buildEvolved(c.g, c.special ?? null) })));
