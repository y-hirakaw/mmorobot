import {
  canWear, chipDef, deriveStats, equipped, insertChip, isEquipped, itemDef, power, removeChip, room, sell, sellMats, setBody, spares, statsWith, unequip, isOptional, sellPrice, SLOTS, upgrade, upgradeCost, upgradeRate, buyItem, SHOP_ITEMS,
  type ItemId, type Body, type ChipId, type Inventory, type Part, type Slot, type Stats,
} from '../core/inventory';
import { currency, matName, matPrice, matValue, money } from '../core/materials';
import { armsOf, pilotAt, PILOT_SLOTS, removePilot, renamePilot, swapPilot, type Pilot } from '../core/pilots';
import { abilityLeft } from '../core/abilities';
import { callOf, freePoints, pilotType, upperDef } from '../core/arts';
import { abilityAct, abilityPanel } from './abilityPanel';
import { allParts, buySupply, cells, countOf, discard, holder, leftoverPrice, leftovers, other, sellLeftovers, tidy, sellSupply, transfer, transferAll, wear, weightOf, type Cell, type Kind, type Place } from '../core/storage';
import { SUPPLY_IDS, SUPPLY_MOST, supplyDef, supplyLine, type SupplyId } from '../core/supplies';
import { loadEffect } from '../core/weight';
import { attrName, ATTRS, STATES, stateDef } from '../core/damage';
import { bonusLines, chipLines } from '../core/describe';
import { NAME_MAX } from '../core/names';
import { esc } from './escape';
import { shopDef, type ShopId } from '../core/world';
import type { Icons } from '../view/icons';
import { attrIcon } from './attrIcons';
import { loadMeter } from './loadMeter';
import { artsAct, artsPanel, pickArt, revealUpper } from './artsPanel';
import { ability, focusText, kindTag, plain, roomText, sheet, SLOT_NAME, title } from './itemSheet';
import { icon, wearSkin } from './skin';
import { tr } from '../i18n';
import { humanOf } from '../core/human';
import { atlasAct, atlasFit, atlasPanel, openAtlas } from './atlasPanel';
import { MapView } from './mapView';
import { bodyPicker } from './bodyPicker';
import dmg from '../data/damage.json';
import drops from '../data/drops.json';

/** メニューの大項目。キーは PC のショートカット */
export type Page = 'bag' | 'gear' | 'arts' | 'atlas' | 'forge' | 'trade' | 'depot' | 'body' | 'pilots';
const PAGES: { id: Page; name: string; key: string }[] = [
  { id: 'bag', name: '所持品', key: 'I' }, { id: 'gear', name: '装備', key: 'G' }, { id: 'arts', name: '育成', key: 'K' }, { id: 'atlas', name: '地図', key: 'M' }
];
/** 街の施設の中のページ。メニューからは開けない */
const ROOMS: Record<ShopId, { id: Page; name: string; key: string }[]> = {
  forge: [{ id: 'forge', name: '強化', key: '' }],
  trade: [{ id: 'trade', name: '売買', key: '' }],
  depot: [{ id: 'depot', name: '出し入れ', key: '' }],
  hangar: [{ id: 'body', name: '見た目', key: '' }, { id: 'pilots', name: '乗り手', key: '' }],
};
const KINDS: { id: Kind; name: string }[] = [{ id: 'supply', name: '消耗品' }, { id: 'gear', name: '装備' }, { id: 'mat', name: '素材' }];
const PLACE_NAME: Record<Place, string> = { bag: '所持品', store: '倉庫' };
/** 空きのマスを含めて、少なくともこれだけ並べる */
const FEWEST = 12;
const MOST = 30;
/** 強化で、1回打つ間（ミリ秒） */
const BLOW = 260;
/** 強化すると何がどれだけ変わるか */
function raise(p: Part): string {
  const now = ability(p);
  const next = ability({ ...p, level: p.level + 1 });
  const list = next.flatMap(([k, v], i) => (v !== now[i][1] ? [`${k} ${now[i][1]}→${v}`] : []));
  return list.slice(0, 2).join('、');
}

/** 機体の性能の列。then を渡すと、付け替えたあとの値を、良し悪しの色で見せる */
function figures(s: Stats, then?: Stats): string {
  const speed = (k: Stats) => Math.round(k.speed * loadEffect('speed', k.mass / k.lift) * 100);
  const row = (name: string, of: (k: Stats) => number, text: (v: number) => string = String) => {
    const v = of(then ?? s);
    const gap = v - of(s);
    return `<span>${name} <b${gap ? ` class="${gap > 0 ? 'up' : 'down'}"` : ''}>${text(v)}</b></span>`;
  };
  return row('火力', (k) => Math.round(k.fire.any)) + row('魔導力', (k) => k.magic) + row('耐久', (k) => k.maxHp) + row('速さ', speed, (v) => `${v}%`) + row('積載 <u>部品 </u>', (k) => k.capacity, roomText);
}

/** 画面いっぱいのメニュー。所持品と倉庫、装備、スキル、素体 */
export class Menu {
  onChange = () => {};
  onSell = () => {};
  /** 狩りの途中で、物を捨てた */
  onDiscard = () => {};
  /** 強化で1回打つたび */
  onHammer = () => {};
  /** 強化した結果。機体を組み直す */
  onForge = (_r: 'up' | 'stay' | 'down') => {};
  /** ほしい物を選び直した */
  onWant = () => {};
  /** 能力値に点を振った。街の外でも起きる */
  onGrow = () => {};
  onToggle = (_open: boolean) => {};
  /** 前に開いていたページ。Tab はここを開く */
  last: Page = 'bag';
  onSettings = () => {};
  /** 乗り手を替えた、空きに新しく作る、機体の窓に見せる人を選んだ */
  onSwap = () => {};
  /** 乗り手の見た目を選ぶ */
  onMirror = (_slot: number) => {};
  onCreate = (_slot: number) => {};
  onLook = (_p: Pilot) => {};
  isOpen = false;
  page: Page = 'bag';
  private kind: Kind = 'gear';
  private grow: 'skill' | 'ability' = 'skill';
  private slot: Slot = 'armR';
  /** 選んでいるマス */
  private pick: { at: Place; key: string } | null = null;
  /** 狭い画面で見せている側 */
  private side: Place = 'bag';
  /** 機体が見える窓。ここをなぞると回る */
  readonly window = document.createElement('div');
  private readonly panel = document.createElement('div');
  private readonly rail = document.createElement('nav');
  private inTown = false;
  /** 入っている施設。メニューを開いているときは null */
  private room: ShopId | null = null;
  /** 交易所で、買う側を見ているか */
  private buying = false;
  /** 同じ物の余りを広げて見せている種類 */
  private shown = '';
  /** 装備の画面で説明を開いている物 */
  private look = 0;
  /** 縦の狭い画面で、説明を全部開いているか。ふだんは、一覧を隠さないよう低い札だけを出す */
  private full = false;
  /** いま説明を出している部品 */
  private eyed = 0;
  /** 一覧で見ている乗り手と、消してよいか確かめている所 */
  private seat = 0;
  private sure = -1;
  /** 余りを売ってよいか確かめている側 */
  private clearing: Place | null = null;
  /** 狩りの途中で、捨てる物を選んでいる間の印。選んでいなければ null */
  private trash: Set<string> | null = null;
  /** 打っている途中の部品 */
  private forging = 0;
  /** 直前の強化の結果。その部品を見ている間だけ出す */
  private forged: { uid: number; how: 'up' | 'stay' | 'down' } | null = null;
  /** チップの候補を開いている部品 */
  private picking = 0;
  private readonly root = document.createElement('section');
  private readonly map: MapView;
  /** 帯の高さは、訳や書体が後から入っても変わる */
  private readonly sizer = new ResizeObserver(() => this.measure());

  constructor(app: HTMLElement, private readonly inv: Inventory, private readonly icons: Icons) {
    this.root.className = 'garage menu-screen';
    this.root.hidden = true;
    this.root.setAttribute('aria-label', 'メニュー');
    this.window.className = 'bay';
    this.window.setAttribute('aria-label', '機体。横になぞると回る');
    this.panel.className = 'panel';
    this.rail.className = 'rail';
    // 中身をどこまで送っても押せるよう、送る部分の外に置く
    const close = document.createElement('button');
    close.className = 'close';
    close.dataset.do = 'close';
    close.textContent = '閉じる';
    this.root.append(this.rail, this.window, this.panel, close);
    this.root.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing && (e.target as HTMLInputElement).name === 'pilot') this.panel.querySelector<HTMLButtonElement>('[data-do=rename]')?.click();
    });
    app.append(this.root);
    this.map = new MapView(this.panel);
    // 移動や攻撃の操作に渡さない
    for (const t of ['pointerdown', 'pointermove', 'pointerup'] as const) this.root.addEventListener(t, (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-do]');
      if (b) this.act(b.dataset.do!, Number(b.dataset.uid), b.dataset.arg ?? '', b.dataset.body ?? '');
    });
  }

  /** 機体を見せているページか */
  get showsMech() {
    return ['gear', 'forge', 'body', 'pilots'].includes(this.page);
  }

  /** 上位タイプになったあと。育成を開き、現れた技を見える所まで送る */
  showArt(id: string) {
    pickArt(id);
    revealUpper();
    this.grow = 'skill';
    if (!this.isOpen || this.page !== 'arts') this.open('arts', true);
    // 縦の画面では、新しい基板をいちばん上に置く。途中で止めると、右上の「閉じる」が持ち込みの札に重なる
    const deck = this.panel.querySelector('.upper');
    if (innerWidth <= 760 && deck) this.panel.scrollTop += deck.getBoundingClientRect().top - this.panel.getBoundingClientRect().top - 8;
  }
  /** 街の施設に入る */
  visit(room: ShopId) {
    this.close();
    if (room === 'trade') {
      // 売る物がある欄から見せる
      const { cargo } = this.inv;
      this.buying = false;
      this.kind = !Object.keys(cargo.mats).length && cargo.parts.length ? 'gear' : 'mat';
    }
    this.open(ROOMS[room][0].id, true, undefined, room);
  }
  /** メニューの中で、キーでページを替える。施設の中では替えない */
  turn(page: Page) {
    if (!this.room && page !== this.page) this.open(page, this.inTown);
  }
  /** そのページを開く。もう開いていれば閉じる */
  open(page: Page, inTown: boolean, slot?: Slot, room: ShopId | null = null) {
    if (this.isOpen && this.page === page) return this.close();
    this.room = room;
    const first = !this.isOpen;
    this.isOpen = true;
    this.inTown = inTown;
    this.page = page;
    if (!room) this.last = page;
    this.look = 0;
    this.forged = null;
    if (page === 'atlas') openAtlas();
    if (slot) {
      this.slot = slot;
      // 案内から開いたときは、拾ってきたばかりの物を選んでおく
      this.look = Math.max(0, ...allParts(this.inv).filter((k) => itemDef(k.part.item).slot === slot && !isEquipped(this.inv, k.part)).map((k) => k.part.uid));
    }
    this.pick = this.clearing = this.trash = null;
    this.sure = -1;
    this.seat = this.inv.slot;
    this.root.hidden = false;
    this.draw(true);
    if (first) this.onToggle(true);
    else if (this.showsMech) this.onLook(pilotAt(this.inv, this.seat)!);
  }
  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.hidden = true;
    this.onToggle(false);
  }

  private get capacity() {
    return deriveStats(this.inv).capacity;
  }

  private act(what: string, uid: number, arg: string, key: string) {
    const { inv } = this;
    if (what === 'close') return this.close();
    if (what === 'settings') {
      this.close();
      return this.onSettings();
    }
    if (what === 'page') return void (this.page !== arg && this.open(arg as Page, this.inTown, undefined, this.room));
    if (what === 'slot') {
      this.slot = arg as Slot;
      this.look = 0;
      this.full = false;
      this.shown = '';
      return this.draw(true);
    }
    if (what === 'grow') {
      this.grow = arg as 'skill' | 'ability';
      return this.draw(true);
    }
    if (what === 'kind') {
      this.buying = arg === 'buy';
      if (!this.buying) this.kind = arg as Kind;
      this.pick = this.clearing = this.trash = null;
      return this.draw(true);
    }
    if (what === 'side') {
      this.side = arg as Place;
      this.pick = this.clearing = this.trash = null;
      return this.draw();
    }
    if (what === 'cell' && this.trash) {
      if (!this.trash.delete(arg)) this.trash.add(arg);
      return this.draw();
    }
    if (what === 'sift') {
      // 性能で負けている余りは、初めから選んでおく
      this.pick = null;
      this.trash = this.trash ? null : new Set(this.kind === 'gear' ? leftovers(inv, 'bag').map((p) => `part:${p.uid}`) : []);
      if (this.trash) tidy(inv, 'bag');
      return this.draw();
    }
    if (what === 'discard') {
      const n = this.trash ? discard(inv, this.kind, this.trash) : 0;
      this.trash = null;
      if (n) this.onDiscard();
      return this.draw();
    }
    if (what === 'cell') {
      const at = key as Place;
      this.pick = this.pick?.key === arg && this.pick.at === at ? null : { at, key: arg };
      return this.draw();
    }
    if (what === 'tidy') {
      tidy(inv, arg as Place);
      this.pick = null;
      this.clearing = leftovers(inv, arg as Place).length && this.page === 'trade' ? (arg as Place) : null;
      this.onSell();
      return this.draw();
    }
    if (what === 'keep') {
      this.clearing = null;
      return this.draw();
    }
    if (what === 'rename') {
      const input = this.panel.querySelector<HTMLInputElement>('input[name=pilot]');
      if (input && renamePilot(inv, Number(arg), input.value)) this.onSell();
      return this.draw();
    }
    if (what === 'seat') {
      this.seat = Number(arg);
      this.sure = -1;
      const p = pilotAt(inv, this.seat);
      if (p) this.onLook(p);
      return this.draw();
    }
    if (what === 'artPick') {
      pickArt(arg);
      this.draw();
      return this.panel.querySelector('.stone[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    if (what === 'pickChip') {
      this.picking = this.picking === uid ? 0 : uid;
      return this.draw();
    }
    if (what === 'look') {
      this.look = uid;
      this.picking = 0;
      this.full = false;
      this.draw();
      return this.reveal();
    }
    if (what === 'full') {
      this.full = !this.full;
      return this.draw();
    }
    if (what === 'more') {
      this.shown = this.shown === arg ? '' : arg;
      return this.draw();
    }
    if (this.page === 'atlas') {
      const did = atlasAct(inv, what, arg);
      if (did === 'want') this.onWant();
      if (did) this.draw(did === 'turn');
      if ((what === 'foe' || what === 'jump') && innerWidth <= 760) this.panel.querySelector('.foe-page')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    }
    if (what === 'abUp' || what === 'abUp5') {
      if (abilityAct(inv.arts, what, arg)) this.onGrow();
      return this.draw();
    }
    // ここから先は、持ち物が変わる操作。街だけでできる
    if (!this.inTown) return;
    if (what === 'mirror') return this.onMirror(Number(arg));
    if (what === 'create') return this.onCreate(Number(arg));
    if (what === 'swap') {
      if (!swapPilot(inv, Number(arg))) return;
      this.seat = inv.slot;
      this.onSwap();
      return this.draw(true);
    }
    if (what === 'retire') {
      if (this.sure !== Number(arg)) {
        this.sure = Number(arg);
        return this.draw();
      }
      this.sure = -1;
      this.seat = inv.slot;
      if (removePilot(inv, Number(arg))) this.onChange();
      return this.draw();
    }
    if (what === 'clear') {
      this.clearing = null;
      if (sellLeftovers(inv, arg as Place)) this.onSell();
      return this.draw();
    }
    const cap = this.capacity;
    const c = this.chosen();
    const p = allParts(inv).find((k) => k.part.uid === uid)?.part ?? (c?.kind === 'part' ? c.part : undefined);
    const at = this.pick?.at ?? 'bag';
    if (what === 'up') {
      if (p) this.forge(p);
      return;
    }
    const done =
      what.startsWith('ab') ? abilityAct(inv.arts, what, arg)
      : what.startsWith('art') ? artsAct(inv.arts, what, arg)
      : what === 'body' ? setBody(inv, key as keyof Body, arg)
      : what === 'move' ? !!c && transfer(inv, at, c, cap, arg === '1' ? 1 : Infinity) > 0
      : what === 'moveAll' ? transferAll(inv, arg as Place, this.kind, cap) > 0
      : what === 'sellAll' ? sellMats(inv, undefined, holder(inv, arg as Place))
      : what === 'sellCell' ? !!c && (c.kind === 'mat' ? sellMats(inv, c.id, holder(inv, at)) : c.kind === 'supply' ? sellSupply(inv, at, c.id, 1) : false)
      : what === 'buyItem' ? buyItem(inv, arg as ItemId)
      : what === 'buy' ? buySupply(inv, arg as SupplyId, cap)
      : !p ? false
      : what === 'equip' ? wear(inv, p, cap)
      : what === 'off' ? unequip(inv, p)
      : what === 'sell' ? sell(inv, p)
      : what === 'chip' ? insertChip(inv, p, arg as ChipId)
      : what === 'unchip' ? removeChip(inv, p, Number(arg))
      : false;
    // 振り直しの1回目は、確かめの文に替えるだけ
    if (!done) return what === 'artReset' || what === 'artMore' ? this.draw() : undefined;
    // 見た目や性能が変わるときだけ、機体を組み直す
    if (['sellAll', 'sellCell', 'buy', 'buyItem'].includes(what)) this.onSell();
    else this.onChange();
    this.draw();
  }

  /** 選んでいるマスの、いまの中身。移し切ったら消える */
  private chosen(): Cell | null {
    if (!this.pick) return null;
    return cells(this.inv, this.pick.at, this.kind).find((c) => c.key === this.pick!.key) ?? null;
  }

  /** 付けられる物をマス目に並べ、選んだ1つだけ説明を出す。同じ物の余りは、いちばん良い1つのマスにまとめる。余りは性能が違うので、同じ物が n 個あるようには書かない */
  private fit(list: Part[], where: Map<Part, Place>): string {
    this.eyed = 0;
    if (!list.length) return '';
    const { inv } = this;
    const on = (p: Part) => isEquipped(inv, p);
    const rest = new Map<Part, Part[]>();
    const hidden = new Set<Part>();
    for (const p of [...list].sort((a, b) => Number(on(b)) - Number(on(a)) || power(b) - power(a))) {
      if (hidden.has(p)) continue;
      rest.set(p, spares(inv, p));
      rest.get(p)!.forEach((k) => hidden.add(k));
    }
    // 選んでいた物が売れたり、まとめられたりしたら、付けている物に戻す
    const seen = list.filter((p) => !hidden.has(p) || this.shown === p.item);
    const now = seen.find((p) => p.uid === this.look) ?? seen[0];
    this.eyed = now.uid;
    const n = rest.get(now)?.length ?? 0;
    const cells = seen.map((p) => {
      const more = this.shown === p.item ? 0 : (rest.get(p)?.length ?? 0);
      const tag = on(p) ? '装備中' : p.level ? `強化${p.level}` : '';
      return `<button class="cell ${on(p) ? 'worn' : ''} ${canWear(inv.type, p.item) ? '' : 'unfit'}" data-do="look" data-uid="${p.uid}" aria-pressed="${p === now}" aria-label="${itemDef(p.item).name}${p.roll > 0 ? ` +${Math.round(p.roll * 100)}%` : ''}${on(p) ? '、装備中' : ''}${more ? `、ほかに余り${more}個` : ''}"><img alt="" src="${this.icons.item(p.item)}">${tag ? `<small>${tag}</small>` : ''}${more ? `<u>ほか${more}</u>` : ''}<b>${p.roll > 0 ? `+${Math.round(p.roll * 100)}%` : ''}</b></button>`;
    }).join('');
    const foot = n ? `<p class="stack">性能が同じか低い余りが、ほかに${n}個 <button data-do="more" data-arg="${now.item}">${this.shown === now.item ? 'たたむ' : '見る'}</button></p>` : '';
    return `<div class="fit"><div class="grid">${cells}</div>${this.card(now, where, foot)}</div>`;
  }

  private card(p: Part, where: Map<Part, Place>, foot = ''): string {
    const { inv } = this;
    const on = isEquipped(inv, p);
    const d = itemDef(p.item);
    const lock = this.inTown ? '' : 'disabled';
    const forge = this.page === 'forge';
    const chips = [...inv.cargo.chips, ...inv.chips];
    const cost = upgradeCost(p);
    const sockets = Array.from({ length: p.sockets }, (_, i) =>
      p.chips[i]
        ? `<button class="socket full" data-do="unchip" data-uid="${p.uid}" data-arg="${i}" ${lock}>${chipDef(p.chips[i]).name}<small>${chipLines(p.chips[i]).join('、')}</small><small>押すと外す</small></button>`
        : `<button class="socket" data-do="pickChip" data-uid="${p.uid}" aria-expanded="${this.picking === p.uid}" ${lock || (chips.length ? '' : 'disabled')}>空き枠<small>${chips.length ? 'チップを選ぶ' : 'チップがない'}</small></button>`).join('');
    const kinds = [...new Set(chips)];
    const insert = this.picking === p.uid && p.chips.length < p.sockets
      ? kinds.map((c) => `<button data-do="chip" data-uid="${p.uid}" data-arg="${c}" ${lock}>${chipDef(c).name}を差す<small>${chipLines(c).join('、')}</small></button>`).join('')
      : '';
    return `<article class="${on ? 'on' : ''} ${this.full ? 'full' : ''}">
      <img alt="" src="${this.icons.item(p.item)}"><h3>${title(p)}${kindTag(p.item)}${on ? '<b>装備中</b>' : `<b class="at">${PLACE_NAME[where.get(p)!]}</b>`}</h3>
      <button class="fold" data-do="full" aria-expanded="${this.full}">${this.full ? 'たたむ' : p.sockets && !forge ? '説明とチップ' : 'くわしく'}</button>
      ${sheet(inv, p)}
      <div class="say"><p>${d.desc}</p>${focusText(p)}</div>
      ${sockets && !forge ? `<div class="sockets">${sockets}</div>` : ''}
      ${forge ? this.raising(p, cost) : `<div class="acts">
        ${on && isOptional(d.slot) ? `<button data-do="off" data-uid="${p.uid}" ${lock}>外す</button>` : ''}
        ${on ? '' : `<button class="go" data-do="equip" data-uid="${p.uid}" ${lock || (canWear(inv.type, p.item) ? '' : 'disabled')}>装備する</button>`}
      </div>`}
      ${foot}
      ${insert ? `<div class="acts pick">${insert}</div>` : ''}
    </article>`;
  }

  /** 打って、少し間を置いてから結果を出す。失敗のある段では3回打って間を長くする */
  private forge(p: Part) {
    if (this.forging || p.level >= drops.level.max || this.inv.money < upgradeCost(p)) return;
    const blows = upgradeRate(p) < 1 ? 3 : 1;
    this.forging = p.uid;
    this.forged = null;
    this.draw();
    for (let i = 0; i < blows; i++) setTimeout(() => this.isOpen && this.onHammer(), i * BLOW);
    setTimeout(() => {
      this.forging = 0;
      // 途中で画面を閉じたら、打たなかったことにする
      const how = this.isOpen && this.page === 'forge' ? upgrade(this.inv, p, Math.random) : null;
      if (!how) return;
      this.forged = { uid: p.uid, how };
      this.onForge(how);
      this.draw();
    }, blows * BLOW);
  }

  /** 工房の強化の欄。いまと、上げたあとを並べる */
  private raising(p: Part, cost: number): string {
    const { money: have } = this.inv;
    const { max } = drops.level;
    const pips = `<span class="pips" aria-label="強化 ${p.level} / ${max}">${Array.from({ length: max }, (_, i) => `<s class="${i < p.level ? 'lit' : i === p.level ? 'next' : ''}"></s>`).join('')}</span>`;
    const { forged } = this;
    const say = forged?.uid === p.uid ? `<p class="forged ${forged.how}" role="status">${forged.how === 'up' ? `成功。強化${p.level}になった` : forged.how === 'down' ? `失敗。強化${p.level}に下がった` : `失敗。強化${p.level}のまま`}</p>` : '';
    if (!raise(p)) return `${pips}<p class="fig">強化しても変わる性能がありません。</p>`;
    if (p.level >= max) return `${pips}${say}<p class="fig">最大まで強化しました。</p>`;
    const rate = upgradeRate(p);
    const risk = rate < 1 ? `<p class="fig">成功率 <b>${Math.round(rate * 100)}%</b>　失敗すると${p.level > drops.level.safe ? `、${Math.round(drops.level.slip * 100)}%の確率で強化${p.level - 1}に下がります。` : 'お金だけ減ります。強化は下がりません。'}</p>` : '';
    return `${pips}${say}${risk}<div class="acts"><button class="go" data-do="up" data-uid="${p.uid}" ${have < cost || this.forging ? 'disabled' : ''}>${this.forging === p.uid ? '打っている…' : '強化する'}　${cost.toLocaleString('ja-JP')} ${currency}<small>${raise(p)}</small></button></div>${have < cost ? `<p class="why">あと ${(cost - have).toLocaleString('ja-JP')} ${currency} 足りません</p>` : ''}`;
  }

  /** 乗り手の見た目を変えたあと、機体の姿に戻す */
  refresh() {
    this.draw();
    if (this.showsMech) this.onLook(pilotAt(this.inv, this.seat)!);
  }

  /** 選んだマスが札の下に隠れないよう、見える所まで送る */
  private reveal() {
    const cell = this.panel.querySelector('.fit .cell[aria-pressed="true"]')?.getBoundingClientRect();
    const card = this.panel.querySelector('.fit article');
    if (!cell || !card || getComputedStyle(card).position !== 'sticky') return;
    const over = cell.bottom + 6 - card.getBoundingClientRect().top;
    if (over > 0) this.panel.scrollTop += over;
  }

  private measure() {
    this.panel.style.setProperty('--foot', `${Math.max(0, (this.panel.querySelector('footer')?.offsetHeight ?? 24) - 14)}px`);
  }

  private draw(top = false) {
    const { inv, page } = this;
    const { room } = this;
    wearSkin(inv.type, pilotType(inv.type).color, room ? shopDef(room).color : '');
    this.icons.glow = pilotType(inv.type).glow;
    const pages = room ? ROOMS[room] : PAGES;
    this.root.dataset.page = page;
    this.root.dataset.room = room ?? '';
    this.root.style.setProperty('--room', room ? shopDef(room).color : '');
    this.root.querySelector('.close')!.textContent = room ? '外へ出る' : '閉じる';
    this.root.classList.toggle('wide', !this.showsMech);
    this.rail.innerHTML = `<div class="soul"><i></i><b>Lv ${inv.arts.level}</b><small>${callOf(inv)}</small></div>` + pages.map((k) => `<button data-do="page" data-arg="${k.id}" aria-pressed="${k.id === page}">${icon(k.id)}<b>${k.name}</b>${k.key ? `<kbd>${k.key}</kbd>` : ''}</button>`).join('') + `<button data-do="settings">${icon('settings')}<b>設定</b><kbd>O</kbd></button>`;
    const s = deriveStats(inv);
    const lock = this.inTown ? '' : 'disabled';
    // キーボードで続けて押せるよう、描き直しても同じボタンに戻す
    const on = document.activeElement instanceof HTMLElement && this.panel.contains(document.activeElement) ? { ...document.activeElement.dataset } : null;
    // 基板を横に送っているときは、描き直してもその位置を保つ
    const slid = this.panel.querySelector('.pcb')?.scrollLeft ?? 0;
    const main = page === 'bag' || page === 'trade' || page === 'depot' ? this.bag() : page === 'gear' || page === 'forge' ? this.gear() : '';
    // 装備の画面で、まだ付けていない物を選んでいる間は、付け替えたあとの重さも見せる
    const eyed = page === 'gear' ? allParts(inv).find((k) => k.part.uid === this.eyed)?.part : undefined;
    const then = eyed ? statsWith(inv, eyed) ?? undefined : undefined;
    this.panel.innerHTML = `
      <header>
        <h2>${room ? shopDef(room).name : PAGES.find((k) => k.id === page)!.name}</h2>
        <span><b>${inv.money.toLocaleString('ja-JP')}</b> ${currency}</span>
      </header>
      ${this.inTown || page === 'atlas' ? '' : `<p class="note">${page === 'bag' ? '売るのは交易所、預けるのは倉庫です。どちらもコロニーにあります。' : '変えられるのはコロニーだけです。'}</p>`}
      ${room ? `<p class="lead">${shopDef(room).lead}</p>` : ''}
      ${main ? main : page === 'pilots' ? this.pilots() : page === 'arts' ? this.growth(s, lock) : page === 'atlas' ? atlasPanel(inv, this.icons) : `<p>素体は見た目だけを決めます。性能は変わりません。</p>${bodyPicker(inv.body, lock)}<h3 class="sub">乗る人</h3><div class="acts"><button data-do="mirror" data-arg="${inv.slot}" ${lock}>乗り手の見た目を変える</button></div>`}
      ${this.showsMech ? `<footer>${loadMeter(s.mass, s.lift, then)}${figures(s, then)}</footer>` : ''}`;
    // 説明の札は、下の帯の上に置く。帯は折り返しで高さが変わる
    this.measure();
    const band = this.panel.querySelector('footer');
    this.sizer.disconnect();
    if (band) this.sizer.observe(band);
    const [id, fit] = atlasFit();
    this.map.attach(id, page === 'atlas' ? this.panel.querySelector('.map-frame') : null, fit);
    if (top) this.panel.scrollTop = 0;
    else if (slid) this.panel.querySelector('.pcb')?.scrollTo({ left: slid });
    if (on?.do) {
      const same = [...this.panel.querySelectorAll<HTMLButtonElement>(`[data-do="${on.do}"]`)].find((k) => k.dataset.arg === on.arg && k.dataset.uid === on.uid && k.dataset.key === on.key && !k.disabled);
      (same ?? (page === 'arts' ? this.panel.querySelector<HTMLElement>('.stone[aria-pressed="true"]') : null))?.focus({ preventScroll: true });
    }
  }

  /** 倉庫の中身も並べて見せるか。施設の中だけ */
  private get both() {
    return this.page === 'trade' || this.page === 'depot';
  }

  /** 所持品。交易所と倉庫では、預けてある物も並べる */
  private bag(): string {
    const { inv, kind, both, page } = this;
    const buying = page === 'trade' && this.buying;
    const sum = (k: Kind) => countOf(inv, 'bag', k) + (page === 'trade' ? countOf(inv, 'store', k) : 0);
    const order = page === 'trade' ? [KINDS[2], KINDS[1], KINDS[0]] : KINDS;
    const tabs = order.map((k) => `<button data-do="kind" data-arg="${k.id}" aria-pressed="${!buying && k.id === kind}">${k.name}${page === 'trade' ? '<span class="for-sale">を売る</span>' : ''}<small>${sum(k.id).toLocaleString('ja-JP')}</small></button>`).join('')
      + (page === 'trade' ? `<button data-do="kind" data-arg="buy" aria-pressed="${buying}">買う</button>` : '');
    if (buying) return `<div class="tabs">${tabs}</div>${this.shop()}`;
    const sides = both ? `<div class="sides">${(['bag', 'store'] as const).map((p) => `<button data-do="side" data-arg="${p}" aria-pressed="${p === this.side}">${PLACE_NAME[p]}<small>${countOf(inv, p, kind).toLocaleString('ja-JP')}</small></button>`).join('')}</div>` : '';
    return `<div class="tabs">${tabs}</div>${sides}
      <div class="store ${both ? 'two' : ''}" data-side="${both ? this.side : 'bag'}">
        ${this.pane('bag')}${both ? this.pane('store') : ''}${this.trash ? '' : this.detail()}
      </div>`;
  }

  /** 交易所で買える物 */
  private shop(): string {
    const { inv } = this;
    const worn = (s: Slot) => {
      const p = equipped(inv, s);
      return p ? itemDef(p.item).name : 'なし';
    };
    const gear = SHOP_ITEMS.map((id) => {
      const d = itemDef(id);
      const price = d.price!;
      const n = allParts(inv).filter((k) => k.part.item === id).length;
      const short = price - inv.money;
      return `<article><img alt="" src="${this.icons.item(id)}"><h3>${d.name}${kindTag(id)}</h3><p>${d.desc}</p>
        ${sheet(inv, plain(id))}${focusText(plain(id))}
        <p class="fig">${SLOT_NAME[d.slot]}（いま ${worn(d.slot)}）・チップの枠 1${n ? `・${n}個持っている` : ''}</p>
        ${short > 0 ? `<div class="saving" aria-hidden="true"><i style="scale:${Math.max(0, inv.money / price).toFixed(3)} 1"></i></div>` : ''}
        <div class="acts"><button class="go" data-do="buyItem" data-arg="${id}" ${short > 0 ? 'disabled' : ''}>買う　${money(price)}</button></div>${short > 0 ? `<p class="why">あと ${money(short)}</p>` : ''}</article>`;
    }).join('');
    return `<h3 class="sub">カスミの織り物</h3><p>乗り手の魔導力を高める装備です。人の手で作る物なので、狩り場では手に入りません。買うと倉庫に届きます。</p><div class="wares">${gear}</div>
      <h3 class="sub">消耗品</h3><p>買った物は所持品に入ります。1種類${SUPPLY_MOST}個まで持てます。超えた分は倉庫へ入ります。</p><div class="shop">${SUPPLY_IDS.map((id) => `<button data-do="buy" data-arg="${id}" ${inv.money < supplyDef(id).price ? 'disabled' : ''}><img alt="" src="${this.icons.of({ kind: 'supply', id, n: 1, key: id })}"><b>${supplyDef(id).name}</b><small>${supplyLine(id)}</small><small>持っている数 ${inv.cargo.supplies[id] ?? 0} / ${SUPPLY_MOST}</small><em>${money(supplyDef(id).price)}</em></button>`).join('')}</div>`;
  }

  private pane(at: Place): string {
    const { inv, kind } = this;
    const list = cells(inv, at, kind);
    const cap = this.capacity;
    const left = room(inv.cargo, cap);
    const full = Math.min(100, Math.floor((1 - left / cap) * 100 + 0.01));
    // 装備は1つで1マス使うので、あと何個入るかを空きのマスの数で見せる
    const free = at === 'bag' && kind === 'gear' ? Math.floor(left / drops.partWeight + 1e-6) : 0;
    const blank = Math.max(Math.min(free, MOST - list.length), FEWEST - list.length);
    const value = kind === 'mat' ? matValue(holder(inv, at).mats) : 0;
    const rest = this.clearing === at && kind === 'gear' ? leftovers(inv, at) : [];
    const names = [...new Set(rest.map((p) => p.item))].map((i) => `${itemDef(i).name}${rest.filter((p) => p.item === i).length > 1 ? ` ×${rest.filter((p) => p.item === i).length}` : ''}`);
    // 整理のついでに、性能で負けている余りをまとめて売るか聞く
    const ask = rest.length ? `<div class="clear"><p>同じ装備でもっと良い物があります。余り<b>${rest.length}個</b>を売りますか？</p><p class="fig">${names.join('、')}</p><p class="fig">強化した物、チップを差した物、チップの枠が多い物は残します。</p>
      <div class="acts"><button class="go" data-do="clear" data-arg="${at}">売る +${money(leftoverPrice(rest))}</button><button data-do="keep">売らない</button></div></div>` : '';
    const { trash } = this;
    const bin = trash ? list.filter((c) => trash.has(c.key)) : [];
    const proud = bin.filter((c) => c.kind === 'part' && (c.part.level > 0 || c.part.chips.length > 0)).length;
    const after = trash ? Math.max(0, weightOf(bin)) : 0;
    const sift = trash ? `<div class="clear sift"><p>${bin.length ? `${bin.length}つを捨てると、収納は${Math.max(0, Math.round((1 - (left + after) / cap) * 100))}%になります。` : '捨てる物を選んでください。'}</p>${kind === 'gear' ? '<p class="fig">もっと良い同じ装備がある物は、初めから選んであります。</p>' : ''}${proud ? `<p class="fig">強化したか、チップを差した物が${proud}つ入っています。</p>` : ''}
      <div class="acts"><button class="go" data-do="discard" ${bin.length ? '' : 'disabled'}>捨てる</button><button data-do="sift">やめる</button></div></div>` : '';
    const field = !this.inTown && at === 'bag' && list.length > 0 && !trash ? '<button data-do="sift">不要な物を捨てる</button>' : '';
    const sort = !trash && kind === 'gear' && list.length > 1 ? `<button data-do="tidy" data-arg="${at}">整理する</button>` : '';
    const acts = `<div class="acts">
      ${field}${sort}${list.length && this.page === 'depot' ? `<button data-do="moveAll" data-arg="${at}">${at === 'bag' ? 'すべて倉庫へ' : '入るだけ所持品へ'}</button>` : ''}
      ${value && this.page === 'trade' ? `<button class="go" data-do="sellAll" data-arg="${at}">すべて売る +${money(value)}</button>` : ''}</div>`;
    return `<section class="pane" data-at="${at}">
      <h3>${PLACE_NAME[at]}${at === 'bag' ? `<span>${kind === 'gear' ? `あと ${free}個　` : ''}収納 <b>${full}%</b></span>` : ''}</h3>
      ${at === 'bag' ? `<div class="fill ${full >= 100 ? 'over' : full >= 80 ? 'near' : ''}"><i style="scale:${full / 100} 1"></i></div>` : ''}
      ${acts}${ask}${sift}
      <div class="grid">${list.map((c) => this.cell(c, at, trash ? trash.has(c.key) : c.kind === 'part' && rest.includes(c.part))).join('')}${Array.from({ length: blank }, (_, i) => `<i class="blank ${at === 'bag' && kind === 'gear' && i >= free ? 'none' : ''}"></i>`).join('')}</div>
    </section>`;
  }

  private nameOf = (c: Cell) => (c.kind === 'part' ? itemDef(c.part.item).name : c.kind === 'chip' ? chipDef(c.id).name : c.kind === 'mat' ? matName(c.id) : supplyDef(c.id).name);

  private cell(c: Cell, at: Place, going = false): string {
    const on = this.trash ? going : this.pick?.key === c.key && this.pick.at === at;
    const num = c.kind === 'part' ? (c.part.roll > 0 ? `+${Math.round(c.part.roll * 100)}%` : '') : c.n.toLocaleString('ja-JP');
    const tag = c.kind !== 'part' ? '' : c.hand ? '抱え' : c.part.level ? `強${c.part.level}` : '';
    return `<button class="cell ${c.kind} ${going ? 'going' : ''}" data-do="cell" data-body="${at}" data-arg="${c.key}" aria-pressed="${on}" aria-label="${this.nameOf(c)} ${num}"><img alt="" src="${this.icons.of(c)}">${tag ? `<small>${tag}</small>` : ''}${num ? `<b>${num}</b>` : ''}</button>`;
  }

  /** 選んだマスの説明と、できること */
  private detail(): string {
    const c = this.chosen();
    const { inv, inTown } = this;
    if (!c) return `<aside class="detail none">マスを選ぶと、ここに説明が出ます。</aside>`;
    const { at } = this.pick!;
    const to = PLACE_NAME[other(at)];
    const cap = this.capacity;
    const trade = this.page === 'trade';
    const depot = this.page === 'depot';
    let body = '';
    let acts = '';
    if (c.kind === 'part') {
      const d = itemDef(c.part.item);
      body = `<p>${SLOT_NAME[d.slot]}に付ける。${d.desc}</p>${sheet(inv, c.part)}${focusText(c.part)}
        ${c.part.sockets ? `<p>チップの枠 ${c.part.chips.length} / ${c.part.sockets}</p>` : ''}`;
      const big = at === 'store' && (d.weight >= drops.bulky || room(inv.cargo, cap) < drops.partWeight);
      acts = `${trade ? '' : `<button class="go" data-do="equip" data-uid="${c.part.uid}" ${canWear(inv.type, c.part.item) ? '' : 'disabled'}>装備する</button>`}
        ${depot ? `<button data-do="move" ${big ? 'disabled' : ''}>${to}へ${big ? '（入らない）' : ''}</button>` : ''}
        ${trade && d.sell ? `<button class="go" data-do="sell" data-uid="${c.part.uid}">売る +${sellPrice(c.part)}</button>` : ''}`;
    } else {
      const move = !depot ? '' : `<button data-do="move">${c.n > 1 ? 'すべて' : ''}${to}へ</button>${c.n > 1 ? `<button data-do="move" data-arg="1">1つ${to}へ</button>` : ''}`;
      if (c.kind === 'chip') body = `<ul class="lines">${chipLines(c.id).map((t) => `<li>${t}</li>`).join('')}</ul><p>「装備」の画面で、武器などの空き枠に差します。</p>`;
      if (c.kind === 'mat') body = `<p>1個 ${money(matPrice(c.id))}</p>`;
      if (c.kind === 'supply') body = `<p>${supplyDef(c.id).desc}。${supplyLine(c.id)}</p><p>所持品にある分だけ、狩りの途中で使えます。持てるのは1種類${SUPPLY_MOST}個までです。</p>`;
      acts = move + (!trade ? '' : c.kind === 'mat' ? `<button class="go" data-do="sellCell">売る +${(c.n * matPrice(c.id)).toLocaleString('ja-JP')}</button>` : c.kind === 'supply' ? `<button data-do="sellCell">1つ売る +${supplyDef(c.id).sell}</button>` : '');
    }
    return `<aside class="detail"><button class="shut" data-do="cell" data-body="${at}" data-arg="${c.key}" aria-label="説明を閉じる">×</button>
      <div class="what"><img alt="" src="${this.icons.of(c)}"><h3>${c.kind === 'part' ? title(c.part) + kindTag(c.part.item) : this.nameOf(c)}<small>${PLACE_NAME[at]}${c.kind === 'part' ? '' : `に ${c.n.toLocaleString('ja-JP')}`}</small></h3></div>
      ${body}${inTown ? `<div class="acts">${acts}</div>` : ''}</aside>`;
  }

  /** スキルと能力値。どちらもレベルが上がると点がもらえる */
  private growth(s: Stats, lock: string): string {
    const { arts, type } = this.inv;
    const left = { skill: freePoints(arts), ability: abilityLeft(arts.abilities, arts.level) };
    return `<div class="tabs">${(['skill', 'ability'] as const).map((k) => `<button data-do="grow" data-arg="${k}" aria-pressed="${k === this.grow}">${k === 'skill' ? 'スキル' : '能力値'}${left[k] ? `<small>残り ${left[k]}</small>` : ''}</button>`).join('')}</div>${this.grow === 'skill' ? artsPanel(arts, type, lock, s) : abilityPanel(arts, s, lock)}`;
  }

  /** 乗り手の一覧。倉庫とお金は共有し、ほかは1人ずつ持つ */
  private pilots(): string {
    const { inv, inTown } = this;
    const lock = inTown ? '' : 'disabled';
    const cards = Array.from({ length: PILOT_SLOTS }, (_, i) => {
      const p = pilotAt(inv, i);
      if (!p) return `<article class="pilot free"><h3>空き</h3><div class="acts"><button data-do="create" data-arg="${i}" ${lock}>新しい乗り手を作る</button></div></article>`;
      const t = pilotType(p.type);
      const on = i === inv.slot;
      return `<article class="pilot ${i === this.seat ? 'on' : ''}" style="--c:${t.color}">
        <button class="who" data-do="seat" data-arg="${i}"><i><img src="${this.icons.face(humanOf(p, i))}" alt=""></i><span><b>${esc(p.name)}</b><em>${callOf(p)} Lv ${p.arts.level}</em>${on ? `<u>搭乗中</u>` : ''}<small>${armsOf(p).join('・')}</small></span></button>
        ${i === this.seat ? `<p>${p.arts.upper ? upperDef(p.arts.upper).desc : t.desc}</p><div class="naming"><input name="pilot" type="text" value="${esc(tr(p.name))}" maxlength="${NAME_MAX}" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="乗り手の名前"><button data-do="rename" data-arg="${i}">名前を変える</button></div><div class="acts"><button data-do="mirror" data-arg="${i}" ${lock}>見た目を変える</button></div>${on ? '' : `<div class="acts"><button class="go" data-do="swap" data-arg="${i}" ${lock}>この人に替える</button><button data-do="retire" data-arg="${i}" ${lock}>${this.sure === i ? 'もう一度押すと消えます' : '引退させる'}</button></div>`}` : ''}
      </article>`;
    }).join('');
    return `<p>倉庫、お金、帰還ポイントは全員で共有します。レベル、スキル、付けている装備、所持品は1人ずつ持ちます。引退した人の装備と所持品は倉庫に戻ります。</p><div class="pilots">${cards}</div>`;
  }

  private gear(): string {
    const { inv } = this;
    const all = allParts(inv).filter((k) => itemDef(k.part.item).slot === this.slot);
    const where = new Map(all.map((k) => [k.part, k.at]));
    const list = all.map((k) => k.part).sort((a, b) => Number(isEquipped(inv, b)) - Number(isEquipped(inv, a)) || b.uid - a.uid);
    const slots = SLOTS.map((s) => {
      const p = equipped(inv, s);
      return `<button data-do="slot" data-arg="${s}" aria-pressed="${s === this.slot}" aria-label="${SLOT_NAME[s]}、${p ? itemDef(p.item).name : 'なし'}">${p ? `<img alt="" src="${this.icons.item(p.item)}">` : '<i></i>'}<span>${SLOT_NAME[s]}</span></button>`;
    }).join('');
    return `<nav class="slots">${slots}</nav>${this.shelf(list, where)}`;
  }

  private shelf(list: Part[], where: Map<Part, Place>): string {
    const { inv } = this;
    const total = bonusLines(deriveStats(inv).bonus);
    return `${list.length ? '' : `<p class="none">ここに付ける装備はまだありません。敵がまれに落とします。どの敵が落とすかは「地図」で見られます。${this.slot === 'focus' ? '触媒はタイプごとに専用で、スキルの効き方を変えます。' : ''}</p>`}
      ${this.fit(list, where)}
      <h3 class="sub">いま効いている効果</h3>
      ${total.length ? `<ul class="lines total">${total.map((t) => `<li>${t}</li>`).join('')}</ul>` : '<p class="none">まだありません。両腕などの空き枠にチップを差すと増えます。</p>'}
      <details class="rules"><summary>属性と状態のしくみ</summary>
        <p>属性は${ATTRS.map((a) => `${attrIcon(a)}${attrName(a)}`).join('')}　の${ATTRS.length}つ。敵ごとに弱点があり、1回でも突くと、狙ったときに敵の名前の下に印が出ます。見つけた弱点は、乗り手全員で共有します。</p>
        <ul>${STATES.map((k) => `<li><b>${stateDef(k).name}</b> ${stateDef(k).desc}${stateDef(k).base ? `。チップがなくてもダメージ +${Math.round(stateDef(k).base * 100)}%` : ''}</li>`).join('')}</ul>
        <p>状態どうしの効果は足し算です。状態、属性、弱点、部位の4つは、互いに掛け算になります。違う種類をそろえるほど大きく伸びます。</p>
        <p>クリティカルは${Math.round(dmg.crit.chance * 100)}%の確率で出て、ダメージが${dmg.crit.rate}倍になります。損傷した部位では、確率が${Math.round(dmg.crit.broken * 100)}%上がります。</p>
      </details>
`;
  }
}
