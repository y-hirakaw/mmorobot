import { pilotType } from '../core/arts';
import { attrName, shotAttr } from '../core/damage';
import { focusLines } from '../core/describe';
import { armClassName, equipped, isEquipped, itemDef, power, type Inventory, type ItemId, type Part, type Slot } from '../core/inventory';
import drops from '../data/drops.json';

/** 装備の性能の見せ方。所持品、装備、工房、交易所、地図のどこでも同じ物を使う */
export const SLOT_NAME: Record<Slot, string> = { armR: '右腕', armL: '左腕', head: '頭', shoulder: '肩', chest: '胴', waist: '腰', back: '背中', legs: 'すね', focus: '触媒' };

/** 積める量を、部品の数に直す。素材は小さいので、部品1個ぶんの場所にたくさん入る */
export const roomText = (capacity: number) => `${Math.floor(capacity / drops.partWeight)}個`;

/** その部品の性能を、比べやすい短い項目にする */
export function facts(p: Part): [string, string][] {
  return [...ability(p), ['重さ', `${itemDef(p.item).weight} t`]];
}
export function ability(p: Part): [string, string][] {
  const d = itemDef(p.item);
  const k = power(p);
  if (d.guard && !d.weapon?.melee?.great) {
    const list: [string, string][] = [['砲弾・体当たり', `-${Math.round(d.guard.hit * 100)}%`], ['爆発', `-${Math.round(d.guard.blast * 100)}%`], ['威力', String(Math.round(d.weapon!.damage * k))]];
    if (d.guard.energy) list.push(['最大エネルギー', `-${d.guard.energy}`]);
    return list;
  }
  if (d.weapon) {
    const w = d.weapon;
    const list: [string, string][] = [['属性', attrName(shotAttr(w))], ['威力', `${Math.round(w.damage * k)}${w.pellets ? ` ×${w.pellets}` : ''}`], ['毎秒', String(Math.round((w.damage * k * (w.pellets ?? 1)) / w.interval))]];
    if (w.melee) {
      const { combo, reach, lunge } = w.melee;
      const mean = combo.reduce((v, c) => v + c.rate, 0) / combo.length;
      list[2][1] = String(Math.round((w.damage * k * mean) / w.interval));
      list.push(['間合い', `${reach} m`], ['踏み込み', `${lunge} m`]);
      if (w.melee.great) list.push(['両手持ち', '左腕は使えない'], ['1振り', `エネルギー ${w.melee.great.energy}`], ['正面の守り', `-${Math.round(d.guard!.hit * 100)}%`]);
    }
    if (w.blast) list.push(['爆発', `${w.blast} m`]);
    if (w.bore) list.push(['当て続け', `${w.bore.time}秒で +${Math.round(w.bore.max * 100)}%`]);
    // 爪を飛ばす武器は、踏み込みの代わりに爪の届く距離を見せる
    if (w.hook) list.splice(3, 2, ['間合い', `${w.melee!.reach}〜${w.hook.range} m`], ['飛びつき', String(Math.round(w.damage * k * w.hook.rip.rate))]);
    if (w.choke) list.push(['すぼまる', `${w.choke.time}秒`]);
    if (w.magic) {
      list[0][1] = '乗り手しだい';
      list[1][1] = `${Math.round(w.damage * k)}＋魔導力の${Math.round(w.magic * 100)}%`;
      list.splice(2, 1);
    }
    if (w.thread) list.push(['伝わる量', `${Math.round(w.thread.share * 100)}%`]);
    if (d.staff) list.push(['魔導力', `+${Math.round(d.staff.magic * k)}`], ['スキルの待ち', `${Math.round((d.staff.haste - 1) * 100)}%`]);
    return list;
  }
  if (d.legs) return [['耐久', String(Math.round((1000 + d.legs.hp) * k))], ['速さ', `${Math.round(d.legs.speed * 100)}%`], ['積載', roomText(d.legs.capacity)], ['浮揚力', `${d.legs.lift} t`]];
  const a = d.armor;
  const extra: [string, string][] = [];
  if (a?.energy) extra.push(['最大エネルギー', `+${a.energy}`]);
  if (a?.hp) extra.push(['耐久', `+${Math.round(a.hp * k)}`]);
  if (a?.speed) extra.push(['速さ', `${a.speed > 0 ? '+' : ''}${Math.round(a.speed * 100)}%`]);
  if (a?.capacity) extra.push(['積載', `+${roomText(a.capacity)}`]);
  if (a?.interval) extra.push(['撃つ間隔', `${Math.round((a.interval - 1) * 100)}%`]);
  if (a?.cannon) extra.push(['左腕の威力', `+${Math.round((a.cannon - 1) * 100)}%`]);
  if (a?.haste) extra.push(['スキルの待ち', `${Math.round((a.haste - 1) * 100)}%`]);
  if (a?.magic) extra.push(['魔導力', `+${Math.round(a.magic * k)}`]);
  if (d.focus) extra.push(['魔導力', `+${Math.round(d.focus.magic * k)}`]);
  const h = d.head;
  if (!h) return extra;
  return [['ロック', `${Math.round(h.lock * (1 + (k - 1) * 0.4))} m`], ['ドローン', h.wired ? '有線' : '無線'], ...(h.energy ? [['エネルギー', `${h.energy}`] as [string, string]] : []), ...extra];
}

/** 触媒の効き目と、付けられるタイプ */
export const focusText = (p: Part) => {
  const f = itemDef(p.item).focus;
  return f ? `<p class="only" style="--c:${pilotType(f.pilot).color}">${pilotType(f.pilot).name}専用</p><ul class="lines">${focusLines(p.item).map((t) => `<li>${t}</li>`).join('')}</ul>` : '';
};
/** 武器の種類の名前。装備の名前の横に小さく添える。武器でなければ空 */
export const kindTag = (item: ItemId) => (armClassName(itemDef(item)) ? `<small class="arm-kind">${armClassName(itemDef(item))}</small>` : '');
export const title = (p: Part) =>
  `${itemDef(p.item).name}${p.roll > 0 ? ` <em>+${Math.round(p.roll * 100)}%</em>` : ''}${p.level > 0 ? ` <em>強化${p.level}</em>` : ''}`;

/** 個体差も強化もない、無印の1つ */
export const plain = (item: ItemId, roll = 0): Part => ({ uid: 0, item, roll, level: 0, sockets: 0, chips: [] });
/** 小さいほどよい数値 */
const SMALL = ['撃つ間隔', '重さ', 'スキルの待ち'];
const num = (v: string | undefined) => parseFloat(v ?? '') || 0;
const pct = (v: number) => `+${Math.round(v * 100)}%`;

/**
 * 性能の表。文字の色は、いま付けている物と比べた良し悪し。
 * 拾った物や強化した物には、無印より上がった分を添える。best を渡すと、代わりに、いちばん良い個体の値を添える（まだ持っていない物を見せるとき）
 */
export function sheet(inv: Inventory, p: Part, best?: number): string {
  const worn = equipped(inv, itemDef(p.item).slot);
  const now = worn ? facts(worn) : [];
  const on = isEquipped(inv, p);
  const base = facts(plain(p.item));
  const top = best ? facts(plain(p.item, best)) : [];
  const tiles = facts(p).map(([k, v], i) => {
    const diff = (num(v) - num(now.find(([n]) => n === k)?.[1])) * (SMALL.includes(k) ? -1 : 1);
    const up = Math.round((num(v) - num(base[i][1])) * 10) / 10;
    const more = best ? (top[i][1] !== v ? `<i>〜${num(top[i][1])}</i>` : '') : up > 0 ? `<i>+${up}</i>` : '';
    return `<div><dt>${k}</dt><dd class="${on || !diff ? '' : diff > 0 ? 'up' : 'down'}">${v}${more}</dd></div>`;
  }).join('');
  const grown = [p.roll > 0 ? `個体差 ${pct(p.roll)}` : '', p.level > 0 ? `強化 ${pct(p.level * drops.level.bonus)}` : ''].filter(Boolean);
  const note = best ? `<i>〜</i>の右は、いちばん良い個体（${pct(best)}）の値。色は、いまの装備との良し悪し` : grown.length ? `無印より <i>${pct(power(p) - 1)}</i>${grown.length > 1 ? `（${grown.join('・')}）` : `　${grown[0].split(' ')[0]}の分`}` : '';
  return `<dl class="sheet-of">${tiles}</dl>${note && (!best || top.some(([, v], i) => v !== base[i][1])) ? `<p class="grown">${note}</p>` : ''}`;
}
