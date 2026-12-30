import {
  chipDef, deriveStats, equip, equipped, insertChip, isEquipped, itemDef, power, removeChip, sell, sellMats, sellSpares, setBody, spares, unequip, isOptional, sellPrice, SLOTS, upgrade, upgradeCost,
  type Body, type ChipId, type Inventory, type Part, type Slot,
} from '../core/inventory';
import { currency, matIds, matName, matPrice, matValue, money, type MatId } from '../core/materials';
import { loadEffect } from '../core/weight';
import { attrName, ATTRS, shotAttr, STATES, stateDef } from '../core/damage';
import { bonusLines, chipLines } from '../core/describe';
import { loadMeter } from './loadMeter';
import { artsAct, artsPanel, tabs, type Tab } from './artsPanel';
import { bodyPicker } from './bodyPicker';
import dmg from '../data/damage.json';
import drops from '../data/drops.json';

export const SLOT_NAME: Record<Slot, string> = { armR: '右腕', armL: '左腕', head: '頭', shoulder: '肩', chest: '胴', waist: '腰', back: '背中', legs: 'すね' };

/** 積める量を、部品の数に直す。素材は小さいので、部品1個ぶんの場所にたくさん入る */
export const room = (capacity: number) => `${Math.floor(capacity / drops.partWeight)}個`;

/** その部品の性能を、比べやすい短い項目にする */
function facts(p: Part): [string, string][] {
  return [...ability(p), ['重さ', `${itemDef(p.item).weight} t`]];
}
function ability(p: Part): [string, string][] {
  const d = itemDef(p.item);
  const k = power(p);
  if (d.weapon) {
    const w = d.weapon;
    const list: [string, string][] = [['属性', attrName(shotAttr(w))], ['威力', String(Math.round(w.damage * k))], ['毎秒', String(Math.round((w.damage * k) / w.interval))]];
    if (w.melee) {
      const { combo, reach, lunge } = w.melee;
      const mean = combo.reduce((v, c) => v + c.rate, 0) / combo.length;
      list[2][1] = String(Math.round((w.damage * k * mean) / w.interval));
      list.push(['間合い', `${reach} m`], ['踏み込み', `${lunge} m`]);
    }
    if (w.blast) list.push(['爆発', `${w.blast} m`]);
    return list;
  }
  if (d.legs) return [['耐久', String(Math.round((1000 + d.legs.hp) * k))], ['速さ', `${Math.round(d.legs.speed * 100)}%`], ['積載', room(d.legs.capacity)], ['浮揚力', `${d.legs.lift} t`]];
  const a = d.armor;
  const extra: [string, string][] = [];
  if (a?.hp) extra.push(['耐久', `+${Math.round(a.hp * k)}`]);
  if (a?.speed) extra.push(['速さ', `${a.speed > 0 ? '+' : ''}${Math.round(a.speed * 100)}%`]);
  if (a?.capacity) extra.push(['積載', `+${room(a.capacity)}`]);
  if (a?.interval) extra.push(['撃つ間隔', `${Math.round((a.interval - 1) * 100)}%`]);
  if (a?.cannon) extra.push(['左腕の威力', `+${Math.round((a.cannon - 1) * 100)}%`]);
  const h = d.head;
  if (!h) return extra;
  return [['ロック', `${Math.round(h.lock * (1 + (k - 1) * 0.4))} m`], ['ドローン', h.wired ? '有線' : '無線'], ...(h.energy ? [['エネルギー', `${h.energy}`] as [string, string]] : []), ...extra];
}

const title = (p: Part) =>
  `${itemDef(p.item).name}${p.roll > 0 ? ` <em>+${Math.round(p.roll * 100)}%</em>` : ''}${p.level > 0 ? ` <em>強化${p.level}</em>` : ''}`;

/** 装備の付け替え、強化、売却、チップの差し替え */
export class Garage {
  onChange = () => {};
  onSell = () => {};
  onToggle = (_open: boolean) => {};
  onReset = () => {};
  isOpen = false;
  private tab: Tab = 'gear';
  private slot: Slot = 'armR';
  /** 機体が見える窓。ここをなぞると回る */
  readonly window = document.createElement('div');
  private readonly panel = document.createElement('div');
  private inTown = false;
  private confirmReset = false;
  /** 同じ物の余りを広げて見せている種類 */
  private shown = '';
  /** チップの候補を開いている部品 */
  private picking = 0;
  private readonly root = document.createElement('section');

  constructor(app: HTMLElement, private readonly inv: Inventory) {
    this.root.className = 'garage';
    this.root.hidden = true;
    this.root.setAttribute('aria-label', '格納庫');
    this.window.className = 'bay';
    this.window.setAttribute('aria-label', '機体。横になぞると回る');
    this.panel.className = 'panel';
    // 中身をどこまで送っても押せるよう、送る部分の外に置く
    const close = document.createElement('button');
    close.className = 'close';
    close.dataset.do = 'close';
    close.textContent = '閉じる';
    this.root.append(this.window, this.panel, close);
    app.append(this.root);
    // 移動や攻撃の操作に渡さない
    for (const t of ['pointerdown', 'pointermove', 'pointerup'] as const) this.root.addEventListener(t, (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-do]');
      if (b) this.act(b.dataset.do!, Number(b.dataset.uid), b.dataset.arg ?? '', b.dataset.body ?? '');
    });
  }

  toggle(inTown: boolean) {
    this.isOpen = !this.isOpen;
    this.inTown = inTown;
    this.confirmReset = false;
    this.root.hidden = !this.isOpen;
    if (this.isOpen) this.draw();
    this.onToggle(this.isOpen);
  }

  private act(what: string, uid: number, arg: string, key: string) {
    const { inv } = this;
    if (what === 'close') return this.toggle(this.inTown);
    if (what === 'slot') {
      this.slot = arg as Slot;
      this.panel.scrollTop = 0;
      return this.draw();
    }
    if (what === 'tab') {
      this.tab = arg as Tab;
      this.panel.scrollTop = 0;
      return this.draw();
    }
    if (what.startsWith('art')) {
      if (this.inTown && artsAct(inv.arts, what, arg)) {
        this.onChange();
        this.draw();
      }
      return;
    }
    if (what === 'sellMat') {
      if (this.inTown && sellMats(inv, (arg || undefined) as MatId | undefined)) {
        this.onSell();
        this.draw();
      }
      return;
    }
    if (what === 'reset') {
      if (this.confirmReset) return this.onReset();
      this.confirmReset = true;
      return this.draw();
    }
    if (what === 'body') {
      if (this.inTown && setBody(inv, key as keyof Body, arg)) {
        this.onChange();
        this.draw();
      }
      return;
    }
    if (what === 'pickChip') {
      this.picking = this.picking === uid ? 0 : uid;
      return this.draw();
    }
    if (what === 'more') {
      this.shown = this.shown === arg ? '' : arg;
      return this.draw();
    }
    const p = inv.parts.find((k) => k.uid === uid);
    if (!p || !this.inTown) return;
    const done =
      what === 'equip' ? equip(inv, p)
      : what === 'off' ? unequip(inv, p)
      : what === 'sell' ? sell(inv, p)
      : what === 'spares' ? sellSpares(inv, p)
      : what === 'up' ? upgrade(inv, p)
      : what === 'chip' ? insertChip(inv, p, arg as ChipId)
      : what === 'unchip' ? removeChip(inv, p, Number(arg))
      : false;
    if (done) {
      this.onChange();
      this.draw();
    }
  }

  /** 同じ物の余りは、いちばん良い1つの下にまとめる */
  private stacks(list: Part[]): string {
    const { inv } = this;
    const hidden = new Set<Part>();
    const best = new Set<Part>();
    for (const p of [...list].sort((a, b) => Number(isEquipped(inv, b)) - Number(isEquipped(inv, a)) || power(b) - power(a))) {
      if (hidden.has(p)) continue;
      const rest = spares(inv, p);
      if (rest.length) best.add(p);
      rest.forEach((k) => hidden.add(k));
    }
    return list.map((p) => {
      if (hidden.has(p)) return this.shown === p.item ? this.card(p) : '';
      if (!best.has(p)) return this.card(p);
      const rest = spares(inv, p);
      const sum = rest.reduce((v, k) => v + sellPrice(k), 0);
      return this.card(p, `<p class="stack">同じ物の余り ${rest.length}個
        <button data-do="more" data-arg="${p.item}">${this.shown === p.item ? 'たたむ' : '見る'}</button>
        <button data-do="spares" data-uid="${p.uid}" ${this.inTown ? '' : 'disabled'}>まとめて売る +${sum}</button></p>`);
    }).join('');
  }

  private card(p: Part, foot = ''): string {
    const { inv } = this;
    const on = isEquipped(inv, p);
    const d = itemDef(p.item);
    const lock = this.inTown ? '' : 'disabled';
    const cost = upgradeCost(p);
    const worn = equipped(inv, d.slot);
    const now = worn ? facts(worn) : [];
    const stat = facts(p).map(([k, v]) => {
      const old = now.find(([n]) => n === k)?.[1] ?? '';
      // 撃つ間隔と重さは小さいほどよい
      const diff = (parseFloat(v) - (parseFloat(old) || 0)) * (k === '撃つ間隔' || k === '重さ' ? -1 : 1);
      return `<div><dt>${k}</dt><dd class="${on || !diff ? '' : diff > 0 ? 'up' : 'down'}">${v}</dd></div>`;
    }).join('');
    const sockets = Array.from({ length: p.sockets }, (_, i) =>
      p.chips[i]
        ? `<button class="socket full" data-do="unchip" data-uid="${p.uid}" data-arg="${i}" ${lock}>${chipDef(p.chips[i]).name}<small>${chipLines(p.chips[i]).join('、')}</small><small>押すと外す</small></button>`
        : `<button class="socket" data-do="pickChip" data-uid="${p.uid}" aria-expanded="${this.picking === p.uid}" ${lock || (inv.chips.length ? '' : 'disabled')}>空き枠<small>${inv.chips.length ? 'チップを選ぶ' : 'チップがない'}</small></button>`).join('');
    const kinds = [...new Set(inv.chips)];
    const insert = this.picking === p.uid && p.chips.length < p.sockets
      ? kinds.map((c) => `<button data-do="chip" data-uid="${p.uid}" data-arg="${c}" ${lock}>${chipDef(c).name}を差す<small>${chipLines(c).join('、')}</small></button>`).join('')
      : '';
    return `<article class="${on ? 'on' : ''}">
      <h3>${title(p)}${on ? '<b>装備中</b>' : ''}</h3>
      <p>${d.desc}</p>
      <dl>${stat}</dl>
      ${sockets ? `<div class="sockets">${sockets}</div>` : ''}
      <div class="acts">
        ${on && isOptional(d.slot) ? `<button data-do="off" data-uid="${p.uid}" ${lock}>外す</button>` : ''}
        ${on ? '' : `<button class="go" data-do="equip" data-uid="${p.uid}" ${lock}>装備する</button>`}
        ${p.level < drops.level.max ? `<button data-do="up" data-uid="${p.uid}" ${lock || (inv.money < cost ? 'disabled' : '')}>強化 ${cost.toLocaleString('ja-JP')} ${currency}</button>` : ''}
        ${on || d.sell === 0 ? '' : `<button data-do="sell" data-uid="${p.uid}" ${lock}>売る +${sellPrice(p)}</button>`}
      </div>
      ${foot}
      ${insert ? `<div class="acts pick">${insert}</div>` : ''}
    </article>`;
  }

  private draw() {
    const { inv } = this;
    const list = inv.parts.filter((p) => itemDef(p.item).slot === this.slot);
    list.sort((a, b) => Number(isEquipped(inv, b)) - Number(isEquipped(inv, a)) || b.uid - a.uid);
    const { tab } = this;
    const s = deriveStats(inv);
    this.panel.innerHTML = `
      <header>
        <h2>格納庫</h2>
        <span><b>${inv.money.toLocaleString('ja-JP')}</b> ${currency}</span>
        
      </header>
      ${this.inTown ? '' : '<p class="note">付け替えは街でできます。拾った物も、街へ戻ると倉庫に入ります。</p>'}
      ${tabs(tab, ['body', 'gear', 'arts', 'mats'])}
      ${tab !== 'gear' ? '' : `<nav>${SLOTS.map((s) => `<button data-do="slot" data-arg="${s}" aria-pressed="${s === this.slot}">${SLOT_NAME[s]}<small>${equipped(inv, s) ? itemDef(equipped(inv, s)!.item).name : 'なし'}</small></button>`).join('')}</nav>`}
      ${tab === 'mats' ? this.mats() : tab === 'arts' ? artsPanel(inv.arts, this.inTown ? '' : 'disabled') : tab === 'body' ? `<p>素体は見た目だけを決めます。性能は変わりません。</p>${bodyPicker(inv.body, this.inTown ? '' : 'disabled')}` : this.shelf(list)}
      <button class="reset" data-do="reset">${this.confirmReset ? 'もう一度押すと、装備と素材がすべて消えます' : '最初からやり直す'}</button>
      ${tab === 'arts' || tab === 'mats' ? '' : `<footer>${loadMeter(s.mass, s.lift)}<span>耐久 <b>${s.maxHp}</b></span><span>速さ <b>${Math.round(s.speed * loadEffect('speed', s.mass / s.lift) * 100)}%</b></span><span>積載 部品 <b>${room(s.capacity)}</b></span></footer>`}`;
  }

  /** 敵ごとの素材。売ると通貨になる */
  private mats(): string {
    const { inv } = this;
    const lock = this.inTown ? '' : 'disabled';
    const list = matIds(inv.mats);
    if (!list.length) return '<p class="none">まだありません。敵を倒すと、敵ごとの素材を落とします。強い土地の敵ほど高く売れる物を落とします。</p>';
    return `<button class="go all" data-do="sellMat" ${lock}>すべて売る +${money(matValue(inv.mats))}</button>
      <ul class="mats">${list.map((k) => `<li><b>${matName(k)}</b><span>${inv.mats[k]}個</span><small>1個 ${matPrice(k)}</small><button data-do="sellMat" data-arg="${k}" ${lock}>売る +${(inv.mats[k]! * matPrice(k)).toLocaleString('ja-JP')}</button></li>`).join('')}</ul>`;
  }

  private shelf(list: Part[]): string {
    const { inv } = this;
    const kinds = [...new Set(inv.chips)];
    const total = bonusLines(deriveStats(inv).bonus);
    return `${list.length ? '' : '<p class="none">ここに付ける装備はまだありません。敵がまれに落とします。</p>'}
      <div class="cards">${this.stacks(list)}</div>
      <h3 class="sub">いま効いている効果</h3>
      ${total.length ? `<ul class="lines total">${total.map((t) => `<li>${t}</li>`).join('')}</ul>` : '<p class="none">まだありません。両腕などの空き枠にチップを差すと増えます。</p>'}
      <details class="rules"><summary>属性と状態のしくみ</summary>
        <p>属性は${ATTRS.map((a) => `「${attrName(a)}」`).join('')}の4つ。敵ごとに弱点があり、狙うと画面の上に出ます。</p>
        <ul>${STATES.map((k) => `<li><b>${stateDef(k).name}</b> ${stateDef(k).desc}${stateDef(k).base ? `。チップがなくてもダメージ +${Math.round(stateDef(k).base * 100)}%` : ''}</li>`).join('')}</ul>
        <p>状態どうしの効果は足し算です。状態、属性、弱点、部位の4つは、互いに掛け算になります。違う種類をそろえるほど大きく伸びます。</p>
        <p>クリティカルは${Math.round(dmg.crit.chance * 100)}%の確率で出て、ダメージが${dmg.crit.rate}倍になります。損傷した部位では、確率が${Math.round(dmg.crit.broken * 100)}%上がります。</p>
      </details>
      <h3 class="sub">手持ちのICチップ</h3>
      ${kinds.length
        ? `<ul>${kinds.map((c) => `<li><b>${chipDef(c).name}</b> ×${inv.chips.filter((k) => k === c).length}<br>${chipLines(c).join('<br>')}</li>`).join('')}</ul>`
        : '<p class="none">まだありません。どの敵も、ごくまれに落とします。</p>'}`;
  }
}
