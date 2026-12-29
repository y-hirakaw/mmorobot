import {
  chipDef, equip, equipped, insertChip, isEquipped, itemDef, power, removeChip, sell, sellPrice, SLOTS, upgrade, upgradeCost,
  type ChipId, type Inventory, type Part, type Slot,
} from '../core/inventory';
import drops from '../data/drops.json';

const SLOT_NAME: Record<Slot, string> = { armR: '右腕', armL: '左腕', legs: '脚', head: '頭部' };

/** その部品の性能を、比べやすい短い項目にする */
function facts(p: Part): [string, string][] {
  const d = itemDef(p.item);
  const k = power(p);
  if (d.weapon) {
    const w = d.weapon;
    const list: [string, string][] = [['威力', String(Math.round(w.damage * k))], ['毎秒', String(Math.round((w.damage * k) / w.interval))]];
    if (w.blast) list.push(['爆発', `${w.blast} m`]);
    return list;
  }
  if (d.legs) return [['耐久', String(Math.round((1000 + d.legs.hp) * k))], ['速さ', `${Math.round(d.legs.speed * 100)}%`], ['積載', String(d.legs.capacity)]];
  const h = d.head!;
  return [['ロック', `${Math.round(h.lock * (1 + (k - 1) * 0.4))} m`], ['ドローン', h.wired ? '有線' : '無線']];
}

const title = (p: Part) =>
  `${itemDef(p.item).name}${p.roll > 0 ? ` <em>+${Math.round(p.roll * 100)}%</em>` : ''}${p.level > 0 ? ` <em>強化${p.level}</em>` : ''}`;

/** 装備の付け替え、強化、売却、チップの差し替え */
export class Garage {
  onChange = () => {};
  onToggle = (_open: boolean) => {};
  onReset = () => {};
  isOpen = false;
  private slot: Slot = 'armR';
  private inTown = false;
  private confirmReset = false;
  private readonly root = document.createElement('section');

  constructor(app: HTMLElement, private readonly inv: Inventory) {
    this.root.className = 'garage';
    this.root.hidden = true;
    this.root.setAttribute('aria-label', '格納庫');
    app.append(this.root);
    // 移動や攻撃の操作に渡さない
    for (const t of ['pointerdown', 'pointermove', 'pointerup'] as const) this.root.addEventListener(t, (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-do]');
      if (b) this.act(b.dataset.do!, Number(b.dataset.uid), b.dataset.arg ?? '');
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

  private act(what: string, uid: number, arg: string) {
    const { inv } = this;
    if (what === 'close') return this.toggle(this.inTown);
    if (what === 'slot') {
      this.slot = arg as Slot;
      this.root.scrollTop = 0;
      return this.draw();
    }
    if (what === 'reset') {
      if (this.confirmReset) return this.onReset();
      this.confirmReset = true;
      return this.draw();
    }
    const p = inv.parts.find((k) => k.uid === uid);
    if (!p || !this.inTown) return;
    const done =
      what === 'equip' ? equip(inv, p)
      : what === 'sell' ? sell(inv, p)
      : what === 'up' ? upgrade(inv, p)
      : what === 'chip' ? insertChip(inv, p, arg as ChipId)
      : what === 'unchip' ? removeChip(inv, p, Number(arg))
      : false;
    if (done) {
      this.onChange();
      this.draw();
    }
  }

  private card(p: Part): string {
    const { inv } = this;
    const on = isEquipped(inv, p);
    const d = itemDef(p.item);
    const lock = this.inTown ? '' : 'disabled';
    const cost = upgradeCost(p);
    const now = facts(equipped(inv, this.slot));
    const stat = facts(p).map(([k, v]) => {
      const old = now.find(([n]) => n === k)?.[1] ?? '';
      const diff = parseFloat(v) - parseFloat(old);
      return `<div><dt>${k}</dt><dd class="${on || !diff ? '' : diff > 0 ? 'up' : 'down'}">${v}</dd></div>`;
    }).join('');
    const sockets = Array.from({ length: p.sockets }, (_, i) =>
      p.chips[i]
        ? `<button class="socket full" data-do="unchip" data-uid="${p.uid}" data-arg="${i}" ${lock}>${chipDef(p.chips[i]).name}<small>外す</small></button>`
        : '<span class="socket">空き枠</span>').join('');
    const kinds = [...new Set(inv.chips)];
    const insert = p.chips.length < p.sockets
      ? kinds.map((c) => `<button data-do="chip" data-uid="${p.uid}" data-arg="${c}" ${lock}>${chipDef(c).name}を差す</button>`).join('')
      : '';
    return `<article class="${on ? 'on' : ''}">
      <h3>${title(p)}${on ? '<b>装備中</b>' : ''}</h3>
      <p>${d.desc}</p>
      <dl>${stat}</dl>
      ${sockets ? `<div class="sockets">${sockets}</div>` : ''}
      <div class="acts">
        ${on ? '' : `<button class="go" data-do="equip" data-uid="${p.uid}" ${lock}>装備する</button>`}
        ${p.level < drops.level.max ? `<button data-do="up" data-uid="${p.uid}" ${lock || (inv.junk < cost ? 'disabled' : '')}>強化 ${cost}</button>` : ''}
        ${on || d.sell === 0 ? '' : `<button data-do="sell" data-uid="${p.uid}" ${lock}>売る +${sellPrice(p)}</button>`}
        ${insert}
      </div>
    </article>`;
  }

  private draw() {
    const { inv } = this;
    const list = inv.parts.filter((p) => itemDef(p.item).slot === this.slot);
    list.sort((a, b) => Number(isEquipped(inv, b)) - Number(isEquipped(inv, a)) || b.uid - a.uid);
    const kinds = [...new Set(inv.chips)];
    this.root.innerHTML = `
      <header>
        <h2>格納庫</h2>
        <span>ジャンク <b>${inv.junk}</b></span>
        <button data-do="close">閉じる</button>
      </header>
      ${this.inTown ? '' : '<p class="note">付け替えは街でできます。拾った物も、街へ戻ると倉庫に入ります。</p>'}
      <nav>${SLOTS.map((s) => `<button data-do="slot" data-arg="${s}" aria-pressed="${s === this.slot}">${SLOT_NAME[s]}<small>${itemDef(equipped(inv, s).item).name}</small></button>`).join('')}</nav>
      <div class="cards">${list.map((p) => this.card(p)).join('')}</div>
      <h3 class="sub">手持ちのICチップ</h3>
      ${kinds.length
        ? `<ul>${kinds.map((c) => `<li><b>${chipDef(c).name}</b> ×${inv.chips.filter((k) => k === c).length}<br>${chipDef(c).desc}</li>`).join('')}</ul>`
        : '<p class="none">まだありません。どの敵も、ごくまれに落とします。</p>'}
      <button class="reset" data-do="reset">${this.confirmReset ? 'もう一度押すと、装備とジャンクがすべて消えます' : '最初からやり直す'}</button>`;
  }
}
