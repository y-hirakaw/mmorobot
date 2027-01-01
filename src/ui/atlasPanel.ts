import { AREAS, areaOf, chances, chipsOf, dropsOf, foesIn, holders, isBeaten, LANDS, ROADS, setWant, type Drop } from '../core/atlas';
import { chipLines } from '../core/describe';
import { enemyDef, type EnemyType } from '../core/enemy';
import { chipDef, itemDef, type Inventory, type ItemId } from '../core/inventory';
import { matName, matOf, matPrice, money } from '../core/materials';
import { allParts } from '../core/storage';
import drops from '../data/drops.json';
import { createWorld, mapDef, type MapId } from '../core/world';
import { chart } from '../view/chart';
import { focusText, plain, sheet, SLOT_NAME } from './itemSheet';
import type { Icons } from '../view/icons';

/** 見ている土地（null なら全体の地図）、敵、説明を開いている装備 */
let land: MapId | null = null;
let foe: EnemyType | null = null;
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
  works: 'M3 20V11l5 3v-3l5 3V5h3v9h5v6zM7 17h2M12 17h2',
};

/** 全体の地図。印を選ぶと、その土地の地図へ進む */
function world(inv: Inventory, wanted: EnemyType[]): string {
  const now = areaOf(inv.place.map);
  const marks = AREAS.map((a) => {
    const types = [...new Set(a.lands.flatMap((id) => foesIn(id).map((f) => f.type)))];
    const got = types.filter((t) => isBeaten(inv, t)).length;
    const star1 = types.some((t) => wanted.includes(t));
    const body = `<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${EMBLEM[a.id] ?? EMBLEM.waste}"/></svg>${star1 ? star : ''}</i><b>${mapDef(a.id).name}</b><small>${a === now ? '<u>いまここ</u>' : ''}${types.length ? `記録 ${got}/${types.length}` : ''}</small>`;
    const at = `left:${a.x}%;top:${a.y}%`;
    return types.length ? `<button class="area ${a === now ? 'here' : ''} ${star1 ? 'want' : ''}" style="${at}" data-do="land" data-arg="${a.id}">${body}</button>` : `<span class="area home ${a === now ? 'here' : ''}" style="${at}">${body}</span>`;
  }).join('');
  return `<div class="world"><div><img alt="" src="${chart(AREAS, ROADS.map(([a, b]) => [[a.x, a.y], [b.x, b.y]]))}">${marks}</div></div>
    <p class="fig">印を選ぶと、その土地の地図と、敵の落とし物が見られます。</p>`;
}

const rateText = (r: number) => (r >= 0.995 ? '必ず' : r >= 0.095 ? `${Math.round(r * 100)}%` : `${(Math.round(r * 1000 + 1e-6) / 10).toFixed(1)}%`);
const star = '<svg class="star" viewBox="0 0 24 24" aria-label="ほしい物"><path d="M12 2l9 10-9 10-9-10z"/></svg>';

/** 土地の形。北（+Z）を上にする。世界では右手側が -X なので、左右を返す */
const drawn = new Map<MapId, string>();
function ground(id: MapId): string {
  if (!drawn.has(id)) {
    const { radius } = mapDef(id);
    const blocks = createWorld(id).blocks.map((b) => `M${(-b.x - b.hx).toFixed(1)} ${(-b.z - b.hz).toFixed(1)}h${(b.hx * 2).toFixed(1)}v${(b.hz * 2).toFixed(1)}h${(-b.hx * 2).toFixed(1)}z`).join('');
    drawn.set(id, `<svg viewBox="${-radius} ${-radius} ${radius * 2} ${radius * 2}" aria-hidden="true"><circle r="${radius}"/><path d="${blocks}"/></svg>`);
  }
  return drawn.get(id)!;
}

export function atlasPanel(inv: Inventory, icons: Icons): string {
  const wanted = holders(inv);
  if (!land) return `${goal(inv, icons)}<div class="plan ${inv.want ? 'two' : ''}">${hunt(inv, icons)}<div>${world(inv, wanted)}</div></div>`;
  const here = land;
  const def = mapDef(here);
  const foes = foesIn(here);
  const at = (x: number, z: number) => `left:${(50 - (x / def.radius) * 50).toFixed(1)}%;top:${(50 - (z / def.radius) * 50).toFixed(1)}%`;
  // 奥の部屋があるダンジョンだけ、部屋を切り替える
  const rooms = areaOf(here)!.lands;
  const floors = rooms.length > 1 ? `<div class="floors">${rooms.map((id) => `<button data-do="land" data-arg="${id}" aria-pressed="${id === here}">${mapDef(id).name}${foesIn(id).some((f) => wanted.includes(f.type)) ? star : ''}</button>`).join('')}</div>` : `<h3>${def.name}</h3>`;
  const pins = foes.flatMap((f) => f.spots.map((s) => `<button class="pin ${isBeaten(inv, f.type) ? '' : 'dark'} ${wanted.includes(f.type) ? 'want' : ''}" style="${at(s.x, s.z)}" data-do="foe" data-arg="${f.type}" aria-pressed="${f.type === foe}" tabindex="-1" aria-label="${enemyDef(f).name}"><img alt="" src="${icons.foe(f.type)}"></button>`)).join('');
  // 出入り口の名前は、外へはみ出さないよう中央へ寄せる
  const gates = def.portals.map((p) => `<button data-do="land" data-arg="${LANDS.includes(p.to) ? p.to : ''}" class="exit ${p.x < -def.radius * 0.5 ? 'end' : p.x > def.radius * 0.5 ? 'start' : ''}" style="${at(p.x, p.z)}"><i></i>${mapDef(p.to).name}</button>`).join('');
  const list = foes.map((f) => `<button class="cell ${isBeaten(inv, f.type) ? '' : 'dark'}" data-do="foe" data-arg="${f.type}" aria-pressed="${f.type === foe}"><img alt="" src="${icons.foe(f.type)}">${wanted.includes(f.type) ? star : ''}<span>${enemyDef(f).name}</span></button>`).join('');
  return `${goal(inv, icons)}
    <div class="where"><button data-do="land" data-arg="">‹ 全体の地図</button>${floors}</div>
    <div class="atlas">
      <div class="land">${ground(here)}${gates}${pins}${inv.place.map === here ? '<em>いまここ</em>' : ''}</div>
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
  if (!inv.want || !list.length) return '';
  const rows = list.map((c) => {
    const d = enemyDef(c);
    const how = c.part ? `${d.parts[c.part]!.label}をもぐ` : '倒したとき';
    const back = c.once ? '主。ダンジョンに入り直すと戻る' : `約${Math.round(c.respawn)}秒で復活`;
    return `<li><img alt="" src="${icons.foe(c.type)}"><div><b>${d.name}</b><small>${how}・${back}</small></div>
      <em>${rateText(c.rate)}${c.top > c.rate + 0.0005 ? `<small>全部もぐと <i>${rateText(c.top)}</i></small>` : ''}</em>
      <p>${c.lands.map((l) => `<button data-do="jump" data-arg="${l.id}:${c.type}">${mapDef(l.id).name}${c.once ? '' : l.count ? `<small>${l.count}体</small>` : ''}</button>`).join('')}</p></li>`;
  }).join('');
  return `<section class="hunt"><h4>落とす敵</h4><ul>${rows}</ul><p class="fig">倒したことのある敵だけを、出やすい順に並べています。</p></section>`;
}

function page(inv: Inventory, icons: Icons, type: EnemyType, map: MapId): string {
  const f = foesIn(map).find((k) => k.type === type);
  const d = enemyDef(f ?? { type });
  const known = isBeaten(inv, type);
  const count = !f ? '' : f.once ? 'この場所の主' : f.count ? `この土地に ${f.count}体` : '母工廠などが送り出す';
  const head = `<div class="what ${known ? '' : 'dark'}"><img alt="" src="${icons.foe(type)}"><h3>${d.name}<small>${count}</small></h3></div>`;
  if (!known) return `<aside class="foe-page">${head}<p>まだ倒していません。1回倒すと、落とす物がここに載ります。</p></aside>`;
  const own = (item: ItemId) => allParts(inv).filter((k) => k.part.item === item).map((k) => k.part);
  const row = (k: Drop) => {
    const i = itemDef(k.item);
    const on = open === k.item;
    const have = own(k.item);
    const roll = Math.max(0, ...have.map((p) => p.roll));
    // もいだ部位の部品は、等級の高い土地ほど個体差が底上げされる
    const best = drops.rollMax + (k.part ? mapDef(map).power.roll : 0);
    return `<li class="${on ? 'on' : ''}"><button data-do="drop" data-arg="${k.item}" aria-expanded="${on}"><img alt="" src="${icons.item(k.item)}"><span><b>${inv.want === k.item ? star : ''}${i.name}</b><small>${k.part ? `${d.parts[k.part]!.label}をもぐ` : '倒したとき'}${have.length ? `・持っている${roll ? `（最高 +${Math.round(roll * 100)}%）` : ''}` : ''}</small></span><em>${rateText(k.rate)}${k.top > k.rate + 0.0005 ? `<small>〜${rateText(k.top)}</small>` : ''}</em></button>
      ${on ? `<div><p>${SLOT_NAME[i.slot]}に付ける。${i.desc}</p>${sheet(inv, plain(k.item), best)}${focusText(plain(k.item))}<div class="acts"><button class="${inv.want === k.item ? '' : 'go'}" data-do="want" data-arg="${k.item}">${inv.want === k.item ? '印を外す' : 'ほしい物にする'}</button></div></div>` : ''}</li>`;
  };
  const list = dropsOf(type);
  const torn = list.filter((k) => k.part);
  const rare = list.filter((k) => !k.part);
  const mat = matOf(type, mapDef(map).power.grade);
  return `<aside class="foe-page">${head}
    ${torn.length ? `<h4>もいだ部位から落ちる</h4><ul class="drops">${torn.map(row).join('')}</ul>` : ''}
    ${rare.length ? `<h4>倒すと落ちることがある</h4><ul class="drops">${rare.map(row).join('')}</ul><p class="fig">部位をもいでから倒すほど出やすくなります。〜の右は、全部もいでから倒したときの確率です。</p>` : ''}
    <h4>ほかに落とす物</h4>
    <ul class="lines"><li>${matName(mat)}（1個 ${money(matPrice(mat))}）</li>${chipsOf(type).map((c) => `<li>${chipDef(c.chip).name} ${rateText(c.rate)}　${chipLines(c.chip).join('、')}</li>`).join('')}</ul>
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
    [land, foe] = arg.split(':') as [MapId, EnemyType];
    open = inv.want;
    return 'turn';
  }
  if (what === 'foe') {
    foe = arg as EnemyType;
    open = null;
  } else if (what === 'drop') open = open === arg ? null : (arg as ItemId);
  else if (what === 'want') {
    setWant(inv, arg as ItemId);
    return 'want';
  } else return null;
  return 'look';
}
