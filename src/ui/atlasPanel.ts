import { AREAS, areaOf, chances, chipsOf, dropsOf, foesIn, holders, isBeaten, LANDS, patternAt, ROADS, setWant, type Drop } from '../core/atlas';
import { ZOOMERS, type Fit } from './mapView';
import { chipLines } from '../core/describe';
import { enemyDef, foeKey, rankOf } from '../core/enemy';
import { might, type Source } from '../core/loot';
import { chipDef, itemDef, type Inventory, type ItemId } from '../core/inventory';
import { matName, matOf, matPrice, money } from '../core/materials';
import { allParts } from '../core/storage';
import drops from '../data/drops.json';
import kins from '../data/kin.json';
import spoils from '../data/spoils.json';
import { crateKey, isCrate } from '../core/crates';
import { createWorld, mapDef, type MapId, sameDungeon } from '../core/world';
import { chart } from '../view/chart';
import { focusText, kindTag, plain, sheet, SLOT_NAME } from './itemSheet';
import type { Icons } from '../view/icons';

/** 見ている土地（null なら全体の地図）、敵、説明を開いている装備 */
let land: MapId | null = null;
let foe: string | null = null;
let open: ItemId | null = null;

/** 地図を開いたとき。いつも全体の地図から見せる */
export function openAtlas() {
  land = foe = open = null;
}

/** 印の中の絵。24×24の線画 */
const EMBLEM: Partial<Record<MapId, string>> = {
  town: 'M3 18a9 9 0 0 1 18 0zM12 9V4M12 4l4 1.500-4 1.500M9 18v-4h6v4',
  waste: 'M3 20h18M5 20V9l4 2v9M12 20V4l5 3v13M14 9h1M14 13h1',
  valley: 'M2 19L8 6l4 8 3-5 7 10zM8 6l1 5-2 2',
  graveyard: 'M3 20h18M5 20l2-6h7l2 6M9 14l-1-4 12-6 1 3-10 5',
  brine: 'M4 20V8h6v12M14 20V5h6v15M2 20h20M4 12c2-1.500 4 1.500 6 0M14 9c2-1.500 4 1.500 6 0',
  gap: 'M3 3h18v18H3zM8 21V9h8v12M12 21v-8',
  still: 'M4 21V6M8 21V3M12 21V8M16 21V4M20 21V7M2 21h20',
  yard: 'M4 9V4h6v5M14 9V4h6v5M2 20h20M2 14h20M6 14l3 3-3 3M13 14l3 3-3 3',
  lane: 'M3 20V4h18v16M7 20V8h10v12M10 20v-7h4v7',
  works: 'M3 20V11l5 3v-3l5 3V5h3v9h5v6zM7 17h2M12 17h2',
};

/** 全体の地図。印を選ぶと、その土地の地図へ進む */
function world(inv: Inventory): string {
  const now = areaOf(inv.place.map);
  const marks = AREAS.map((a) => {
    const types = [...new Map(a.lands.flatMap((id) => foesIn(id)).map((f) => [foeKey(f), f] as const)).values()];
    const got = types.filter((f) => isBeaten(inv, f)).length;
    const star1 = a.lands.some((id) => holders(inv, id).length > 0);
    const body = `<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${EMBLEM[a.id] ?? EMBLEM.waste}"/></svg>${star1 ? star : ''}</i><b>${mapDef(a.id).area ?? mapDef(a.id).name}</b><small>${a === now ? '<u>いまここ</u>' : ''}${types.length ? `記録 ${got}/${types.length}` : ''}</small>`;
    // 低い画面では名前を印の右に置く。すぐ右に別の印があれば、左へ回す
    const tight = AREAS.some((b) => b.x > a.x && b.x - a.x < 21 && Math.abs(b.y - a.y) < 7);
    const at = `left:${a.x}%;top:${a.y}%`;
    return types.length ? `<button class="area ${tight ? 'tight' : ''} ${a === now ? 'here' : ''} ${star1 ? 'want' : ''}" style="${at}" data-do="land" data-arg="${a.id}">${body}</button>` : `<span class="area home ${a === now ? 'here' : ''}" style="${at}">${body}</span>`;
  }).join('');
  return `<div class="world map-frame"><div class="sheet-map"><img alt="" src="${chart(AREAS, ROADS.map(([a, b]) => [[a.x, a.y], [b.x, b.y]]))}">${marks}</div>${ZOOMERS}</div>
    <p class="fig">印を選ぶと、その土地の地図と、敵の落とし物が見られます。地図はなぞると動き、つまむと大きくなります。</p>`;
}
const span = (list: number[]) => [Math.min(...list) / 100, Math.max(...list) / 100];
/** 地図を描き直したあとに呼ぶ。動かす範囲と、初めの大きさを渡す */
export function atlasFit(): [string, Fit] {
  const low = innerHeight <= 460 && innerWidth > 760;
  if (land) return [land, { ratio: 1, box: [0, 0, 1, 1], pad: [0, 0] }];
  const [[l, r], [t, b]] = [span(AREAS.map((a) => a.x)), span(AREAS.map((a) => a.y))];
  // 低い画面では名前が横、ほかは下に付く
  return ['', { ratio: 2, box: [l, t, r, b], pad: low ? [190, 48] : [innerWidth <= 760 ? 80 : 130, innerWidth <= 760 ? 104 : 128] }];
}

const rateText = (r: number) => (r >= 0.995 ? '必ず' : r >= 0.095 ? `${Math.round(r * 100)}%` : `${(Math.round(r * 1000 + 1e-6) / 10).toFixed(1)}%`);
const star = '<svg class="star" viewBox="0 0 24 24" aria-label="ほしい物"><path d="M12 2l9 10-9 10-9-10z"/></svg>';

/** 土地の形。北（+Z）を上にする。世界では右手側が -X なので、左右を返す */
const drawn = new Map<string, string>();
function ground(id: MapId, pattern = ''): string {
  const key = `${id}|${pattern}`;
  if (!drawn.has(key)) {
    const { radius } = mapDef(id);
    const blocks = createWorld(id, pattern).blocks.filter((b) => !isCrate(b)).map((b) => `M${(-b.x - b.hx).toFixed(1)} ${(-b.z - b.hz).toFixed(1)}h${(b.hx * 2).toFixed(1)}v${(b.hz * 2).toFixed(1)}h${(-b.hx * 2).toFixed(1)}z`).join('');
    drawn.set(key, `<svg viewBox="${-radius} ${-radius} ${radius * 2} ${radius * 2}" aria-hidden="true"><circle r="${radius}"/><path d="${blocks}"/></svg>`);
  }
  return drawn.get(key)!;
}

export function atlasPanel(inv: Inventory, icons: Icons): string {
  if (!land) return `${goal(inv, icons)}<div class="plan ${inv.want ? 'two' : ''}">${hunt(inv, icons)}<div>${world(inv)}</div></div>`;
  const here = land;
  const wanted = holders(inv, here);
  const def = mapDef(here);
  const foes = foesIn(here);
  // 中に居る間は、いまの形の壁と居場所だけを描く。外からは、どの形にも共通の壁と、すべての居場所
  const pattern = patternAt(inv, here);
  const at = (x: number, z: number) => `left:${(50 - (x / def.radius) * 50).toFixed(1)}%;top:${(50 - (z / def.radius) * 50).toFixed(1)}%`;
  // 奥の部屋があるダンジョンだけ、部屋を切り替える
  const rooms = areaOf(here)!.lands;
  const floors = rooms.length > 1 ? `<div class="floors">${rooms.map((id) => `<button data-do="land" data-arg="${id}" aria-pressed="${id === here}">${mapDef(id).name}${holders(inv, id).length ? star : ''}</button>`).join('')}</div>` : `<h3>${def.name}</h3>`;
  // 群れごとに印は1つ。いちばん上の階級の絵を出し、押すたびに次の階級へ進む
  const herds = new Map<string, typeof foes>();
  for (const f of foesIn(here, pattern)) for (const s of f.spots) herds.set(`${f.type},${s.x},${s.z}`, [f, ...(herds.get(`${f.type},${s.x},${s.z}`) ?? [])]);
  // 近い印どうしは、押し分けられるよう、少しずつ離す
  const gap = def.radius * 0.27;
  const pinned = [...herds].map(([id, list]) => ({ list, x: Number(id.split(',')[1]), z: Number(id.split(',')[2]) }));
  for (let n = 0; n < 30; n++) for (const a of pinned) for (const b of pinned) {
    const d = Math.hypot(a.x - b.x, a.z - b.z);
    if (a === b || d >= gap) continue;
    const push = (gap - d) / 4 / (d || 1);
    const [x, z] = d ? [(a.x - b.x) * push, (a.z - b.z) * push] : [gap / 8, 0];
    a.x += x; a.z += z; b.x -= x; b.z -= z;
  }
  const pins = pinned.map(({ list, x, z }) => {
    const now = list.findIndex((f) => foeKey(f) === foe);
    const [f] = now < 0 ? list : [list[now]];
    const next = list[(now + 1) % list.length];
    return `<button class="pin ${f.power.rank ?? ''} ${isBeaten(inv, f) ? '' : 'dark'} ${list.some((k) => wanted.includes(foeKey(k))) ? 'want' : ''}" style="${at(x, z)}" data-do="foe" data-arg="${foeKey(next)}" aria-pressed="${now >= 0}" tabindex="-1" aria-label="${enemyDef(f).name}"><img alt="" src="${icons.foe(f)}"></button>`;
  }).join('');
  // 出入り口の名前は、外へはみ出さないよう中央へ寄せる
  const gates = def.portals.map((p) => `<button data-do="land" data-arg="${LANDS.includes(p.to) ? p.to : ''}" class="exit ${p.x < -def.radius * 0.5 ? 'end' : p.x > def.radius * 0.5 ? 'start' : ''}" style="${at(p.x, p.z)}"><i></i>${mapDef(p.to).name}</button>`).join('');
  // 中に居る間だけ、まだ壊していない箱を出す
  const crates = sameDungeon(here, inv.place.map) ? createWorld(here, pattern).blocks.filter((b) => isCrate(b) && !inv.place.opened?.includes(crateKey(here, b))).map((b) => `<i class="crate" style="${at(b.x, b.z)}"></i>`).join('') : '';
  const list = foes.map((f) => `<button class="cell ${isBeaten(inv, f) ? '' : 'dark'}" data-do="foe" data-arg="${foeKey(f)}" aria-pressed="${foeKey(f) === foe}"><img alt="" src="${icons.foe(f)}">${wanted.includes(foeKey(f)) ? star : ''}<span>${enemyDef(f).name.replace(' ', '<br>')}</span></button>`).join('');
  return `${goal(inv, icons)}
    <div class="where"><button data-do="land" data-arg="">‹ 全体の地図</button>${floors}</div>
    <div class="atlas">
      <div class="land map-frame"><div class="sheet-map">${ground(here, pattern)}${crates}${gates}${pins}</div>${inv.place.map === here ? '<em>いまここ</em>' : ''}${ZOOMERS}</div>
      <div class="foes"><p class="fig">影の敵は、まだ倒していません。1回倒すと、落とす物が載ります。</p><div class="grid">${list}</div></div>
      ${foe ? page(inv, icons, foe, here) : '<aside class="foe-page none">敵を選ぶと、落とす物が出ます。</aside>'}
    </div>`;
}

/** 狙っている装備 */
function goal(inv: Inventory, icons: Icons): string {
  if (!inv.want) return '<p class="goal none">落とす物から「ほしい物」を1つ選ぶと、地図と、狩り場の敵に印が付きます。落とす敵の比べ方も、ここに出ます。</p>';
  return `<div class="goal"><img alt="" src="${icons.item(inv.want)}"><p><b>${star}ほしい物　${itemDef(inv.want).name}</b><small>${itemDef(inv.want).desc}</small></p><button data-do="want" data-arg="${inv.want}">印を外す</button></div>`;
}

/** ほしい物を落とす敵を、出やすい順に並べて比べる。場所を押すと、その敵のページへ移る */
function hunt(inv: Inventory, icons: Icons): string {
  const list = chances(inv);
  if (inv.want && (spoils.common.items as string[]).includes(inv.want)) return `<section class="hunt"><h4>落とす敵</h4><p class="fig">どの敵も、まれに落とします（1体につき ${rateText(spoils.common.rate / spoils.common.items.length)}）。</p></section>`;
  if (!inv.want || !list.length) return '';
  const rows = list.map((c) => {
    const d = enemyDef(c);
    const how = c.part ? `${d.parts[c.part]!.label}をもぐ` : '倒したとき';
    const back = c.once ? 'ボス。ダンジョンに入り直すと戻る' : `約${Math.round(c.respawn)}秒で復活`;
    return `<li><img alt="" src="${icons.foe(c)}"><div><b>${d.name}</b><small>${how}・${back}</small></div>
      <em>${rateText(c.rate)}${c.top > c.rate + 0.0005 ? `<small>全部もぐと <i>${rateText(c.top)}</i></small>` : ''}</em>
      <p>${c.lands.map((l) => `<button data-do="jump" data-arg="${l.id}|${foeKey(c)}">${mapDef(l.id).name}${c.once ? '' : l.count ? `<small>${l.count}体</small>` : ''}</button>`).join('')}</p></li>`;
  }).join('');
  return `<section class="hunt"><h4>落とす敵</h4><ul>${rows}</ul><p class="fig">倒したことのある敵だけを、出やすい順に並べています。</p></section>`;
}

/** 落とす物の分類の見出し */
const FROM: Record<Source, (k?: Drop) => string> = {
  type: () => 'この型の敵が落とす',
  own: (k) => (k?.kin ? `${kins[k.kin].name}敵が落とす` : 'この敵が落とす'),
  strong: (k) => `強さ ${k?.might} 以上の敵が落とす`,
  common: () => 'どの敵も、まれに落とす',
};

function page(inv: Inventory, icons: Icons, key: string, map: MapId): string {
  const f = [...foesIn(map, patternAt(inv, map)), ...foesIn(map)].find((k) => foeKey(k) === key);
  if (!f) return '';
  const d = enemyDef(f);
  const known = isBeaten(inv, f);
  const count = f.once ? 'この場所のボス' : f.count ? `この土地に ${f.count}体` : '母工廠などが送り出す';
  const head = `<div class="what ${known ? '' : 'dark'}"><img alt="" src="${icons.foe(f)}"><h3>${d.name}<small>${count}・強さ ${might(f)}</small></h3></div>`;
  if (!known) return `<aside class="foe-page">${head}<p>まだ倒していません。1回倒すと、落とす物がここに載ります。</p></aside>`;
  const own = (item: ItemId) => allParts(inv).filter((k) => k.part.item === item).map((k) => k.part);
  const row = (k: Drop) => {
    const i = itemDef(k.item);
    const on = open === k.item;
    const have = own(k.item);
    const roll = Math.max(0, ...have.map((p) => p.roll));
    // もいだ部位の部品は、等級の高い土地ほど個体差が底上げされる
    const best = drops.rollMax + (k.part ? mapDef(map).power.roll : 0) + (rankOf(f)?.roll ?? 0);
    return `<li class="${on ? 'on' : ''}"><button data-do="drop" data-arg="${k.item}" aria-expanded="${on}"><img alt="" src="${icons.item(k.item)}"><span><b>${inv.want === k.item ? star : ''}${i.name}</b><small>${k.part ? `${d.parts[k.part]!.label}をもぐ` : '倒したとき'}${have.length ? `・持っている${roll ? `（最高 +${Math.round(roll * 100)}%）` : ''}` : ''}</small></span><em>${rateText(k.rate)}${k.top > k.rate + 0.0005 ? `<small>〜${rateText(k.top)}</small>` : ''}</em></button>
      ${on ? `<div><p>${SLOT_NAME[i.slot]}に付ける。${kindTag(k.item)}</p><p>${i.desc}</p>${sheet(inv, plain(k.item), best)}${focusText(plain(k.item))}<div class="acts"><button class="${inv.want === k.item ? '' : 'go'}" data-do="want" data-arg="${k.item}">${inv.want === k.item ? '印を外す' : 'ほしい物にする'}</button></div></div>` : ''}</li>`;
  };
  const list = dropsOf(f);
  const torn = list.filter((k) => k.part);
  const mat = matOf(f.type, mapDef(map).power.grade);
  // この敵だけの物を先に見せる
  const rest = list.filter((k) => !k.part && k.from !== 'common');
  const kinds = (['own', 'type', 'strong'] as Source[]).flatMap((from) => {
    const mine = rest.filter((k) => k.from === from);
    return [...new Set(mine.map((k) => FROM[from](k)))].map((title) => ({ from, title, items: mine.filter((k) => FROM[from](k) === title) }));
  });
  const shared = list.filter((k) => k.from === 'common');
  const every = rateText(shared.reduce((n, k) => n + k.rate, 0));
  return `<aside class="foe-page">${head}
    ${kinds.filter((k) => k.from === 'own').map((k) => `<h4 class="from ${k.from}">${k.title}</h4><ul class="drops">${k.items.map(row).join('')}</ul>`).join('')}
    ${torn.length ? `<h4>もいだ部位から落ちる</h4><ul class="drops">${torn.map(row).join('')}</ul>` : ''}
    ${kinds.filter((k) => k.from !== 'own').map((k) => `<h4 class="from ${k.from}">${k.title}</h4><ul class="drops">${k.items.map(row).join('')}</ul>`).join('')}
    <h4 class="from">${FROM.common()}</h4><p class="fig">どれか1つが ${every}。</p><ul class="drops">${shared.map(row).join('')}</ul>
    <p class="fig">部位をもいでから倒すほど出やすくなります。〜の右は、全部もいでから倒したときの確率です。</p>
    <h4>ほかに落とす物</h4>
    <ul class="lines"><li>${matName(mat)}（1個 ${money(matPrice(mat))}）</li>${chipsOf(f.type).map((c) => `<li>${chipDef(c.chip).name} ${rateText(c.rate)}　${chipLines(c.chip).join('、')}</li>`).join('')}</ul>
  </aside>`;
}

/** 地図のボタンを処理する。ほしい物が変わったら 'want'、別の地図へ移ったら 'turn'、見る所だけが変わったら 'look'、関係なければ null */
export function atlasAct(inv: Inventory, what: string, arg: string): 'want' | 'look' | 'turn' | null {
  if (what === 'land') {
    land = (arg as MapId) || null;
    foe = open = null;
    return 'turn';
  }
  if (what === 'jump') {
    [land, foe] = arg.split('|') as [MapId, string];
    open = inv.want;
    return 'turn';
  }
  if (what === 'foe') {
    foe = arg;
    open = null;
  } else if (what === 'drop') open = open === arg ? null : (arg as ItemId);
  else if (what === 'want') {
    setWant(inv, arg as ItemId);
    return 'want';
  } else return null;
  return 'look';
}
