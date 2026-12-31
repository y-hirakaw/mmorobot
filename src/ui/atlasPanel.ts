import { chipsOf, dropsOf, foesIn, holders, isBeaten, LANDS, setWant, type Drop } from '../core/atlas';
import { chipLines } from '../core/describe';
import { enemyDef, type EnemyType } from '../core/enemy';
import { chipDef, itemDef, type Inventory, type ItemId } from '../core/inventory';
import { matName, matOf, matPrice, money } from '../core/materials';
import { allParts } from '../core/storage';
import { createWorld, mapDef, type MapId } from '../core/world';
import type { Icons } from '../view/icons';

/** 見ている土地、敵、説明を開いている装備 */
let land: MapId | null = null;
let foe: EnemyType | null = null;
let open: ItemId | null = null;

/** 地図を開いたとき、いまいる土地を見せる */
export function openAtlas(inv: Inventory) {
  const { map } = inv.place;
  land = LANDS.includes(map) ? map : (land ?? LANDS[0]);
  if (!foesIn(land).some((f) => f.type === foe)) foe = null;
  open = null;
}

const rateText = (r: number) => (r >= 0.995 ? '必ず' : r >= 0.095 ? `${Math.round(r * 100)}%` : `${(Math.round(r * 1000) / 10).toFixed(1)}%`);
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
  const here = land ?? LANDS[0];
  const def = mapDef(here);
  const foes = foesIn(here);
  const wanted = holders(inv);
  const at = (x: number, z: number) => `left:${(50 - (x / def.radius) * 50).toFixed(1)}%;top:${(50 - (z / def.radius) * 50).toFixed(1)}%`;
  const tabs = LANDS.map((id) => `<button data-do="land" data-arg="${id}" aria-pressed="${id === here}">${mapDef(id).name}${foesIn(id).some((f) => wanted.includes(f.type)) ? star : ''}</button>`).join('');
  const pins = foes.flatMap((f) => f.spots.map((s) => `<button class="pin ${isBeaten(inv, f.type) ? '' : 'dark'} ${wanted.includes(f.type) ? 'want' : ''}" style="${at(s.x, s.z)}" data-do="foe" data-arg="${f.type}" aria-pressed="${f.type === foe}" tabindex="-1" aria-label="${enemyDef(f).name}"><img alt="" src="${icons.foe(f.type)}"></button>`)).join('');
  // 出入り口の名前は、外へはみ出さないよう中央へ寄せる
  const gates = def.portals.map((p) => `<span class="gate ${p.x < -def.radius * 0.5 ? 'end' : p.x > def.radius * 0.5 ? 'start' : ''}" style="${at(p.x, p.z)}"><i></i>${mapDef(p.to).name}</span>`).join('');
  const list = foes.map((f) => `<button class="cell ${isBeaten(inv, f.type) ? '' : 'dark'}" data-do="foe" data-arg="${f.type}" aria-pressed="${f.type === foe}"><img alt="" src="${icons.foe(f.type)}">${wanted.includes(f.type) ? star : ''}<span>${enemyDef(f).name}</span></button>`).join('');
  return `${goal(inv, icons, wanted)}
    <div class="tabs lands">${tabs}</div>
    <div class="atlas">
      <div class="land">${ground(here)}${gates}${pins}${inv.place.map === here ? '<em>いまここ</em>' : ''}</div>
      <div class="foes"><p class="fig">影の敵は、まだ倒していません。1回倒すと、落とす物が載ります。</p><div class="grid">${list}</div></div>
      ${foe ? page(inv, icons, foe, here) : '<aside class="foe-page none">敵を選ぶと、落とす物が出ます。</aside>'}
    </div>`;
}

/** 狙っている装備と、それを落とす敵のいる所 */
function goal(inv: Inventory, icons: Icons, wanted: EnemyType[]): string {
  if (!inv.want) return '<p class="goal none">落とす物から「ほしい物」を1つ選ぶと、地図と、狩り場の敵に印が付きます。</p>';
  const where = LANDS.flatMap((id) => {
    const list = foesIn(id).filter((f) => wanted.includes(f.type)).map((f) => enemyDef(f).name);
    return list.length ? [`${mapDef(id).name}（${list.join('、')}）`] : [];
  });
  return `<div class="goal"><img alt="" src="${icons.item(inv.want)}"><p><b>${star}ほしい物　${itemDef(inv.want).name}</b><small>${where.join('　')}</small></p><button data-do="want" data-arg="${inv.want}">印を外す</button></div>`;
}

function page(inv: Inventory, icons: Icons, type: EnemyType, map: MapId): string {
  const d = enemyDef({ type });
  const f = foesIn(map).find((k) => k.type === type);
  const known = isBeaten(inv, type);
  const count = !f ? '' : f.once ? 'この場所の主' : f.count ? `この土地に ${f.count}体` : '母工廠などが送り出す';
  const head = `<div class="what ${known ? '' : 'dark'}"><img alt="" src="${icons.foe(type)}"><h3>${d.name}<small>${count}</small></h3></div>`;
  if (!known) return `<aside class="foe-page">${head}<p>まだ倒していません。1回倒すと、落とす物がここに載ります。</p></aside>`;
  const have = new Set(allParts(inv).map((k) => k.part.item));
  const row = (k: Drop) => {
    const i = itemDef(k.item);
    const on = open === k.item;
    return `<li class="${on ? 'on' : ''}"><button data-do="drop" data-arg="${k.item}" aria-expanded="${on}"><img alt="" src="${icons.item(k.item)}"><span><b>${inv.want === k.item ? star : ''}${i.name}</b><small>${k.part ? `${d.parts[k.part]!.label}をもぐ` : '倒したとき'}${have.has(k.item) ? '・持っている' : ''}</small></span><em>${rateText(k.rate)}</em></button>
      ${on ? `<div><p>${i.desc}</p><div class="acts"><button class="${inv.want === k.item ? '' : 'go'}" data-do="want" data-arg="${k.item}">${inv.want === k.item ? '印を外す' : 'ほしい物にする'}</button></div></div>` : ''}</li>`;
  };
  const list = dropsOf(type);
  const torn = list.filter((k) => k.part);
  const rare = list.filter((k) => !k.part);
  const mat = matOf(type, mapDef(map).power.grade);
  return `<aside class="foe-page">${head}
    ${torn.length ? `<h4>もいだ部位から落ちる</h4><ul class="drops">${torn.map(row).join('')}</ul>` : ''}
    ${rare.length ? `<h4>倒すと落ちることがある</h4><ul class="drops">${rare.map(row).join('')}</ul><p class="fig">部位を1つもいでから倒すごとに、確率が元の1.5倍、2倍と上がります。</p>` : ''}
    <h4>ほかに落とす物</h4>
    <ul class="lines"><li>${matName(mat)}（1個 ${money(matPrice(mat))}）</li>${chipsOf(type).map((c) => `<li>${chipDef(c.chip).name} ${rateText(c.rate)}　${chipLines(c.chip).join('、')}</li>`).join('')}</ul>
  </aside>`;
}

/** 地図のボタンを処理する。ほしい物が変わったら 'want'、見る所だけが変わったら 'look'、関係なければ null */
export function atlasAct(inv: Inventory, what: string, arg: string): 'want' | 'look' | null {
  if (what === 'land') {
    land = arg as MapId;
    if (!foesIn(land).some((f) => f.type === foe)) foe = null;
    open = null;
  } else if (what === 'foe') {
    foe = arg as EnemyType;
    open = null;
  } else if (what === 'drop') open = open === arg ? null : (arg as ItemId);
  else if (what === 'want') {
    setWant(inv, arg as ItemId);
    return 'want';
  } else return null;
  return 'look';
}
