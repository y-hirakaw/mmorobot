import { ABILITY_IDS, ABILITY_MAX, abilityDef, type AbilityId } from '../core/abilities';
import { artsOf, freePoints, type ArtBook, type ArtId } from '../core/arts';
import { type ItemId, type Slot } from '../core/inventory';
import type { Icons } from '../view/icons';
import { ABILITY_COLOR } from './abilityPanel';
import { board } from './board';
import { SLOT_NAME } from './itemSheet';

/** 中身を組む幅。置く所の広さに合わせて、全体を縮める */
const WIDTH = 300;

/** 最初の画面の見せ場で、機体の横に出す画面。本物のスキルツリーと、装備の絵を使う。押せない */
export class Reel {
  private readonly root = document.createElement('section');
  private readonly card = document.createElement('div');
  private view = '';

  constructor(app: HTMLElement, private readonly icons: Icons) {
    this.root.className = 'reel';
    this.root.hidden = true;
    this.root.setAttribute('aria-hidden', 'true');
    this.card.className = 'garage reel-card';
    this.root.append(this.card);
    app.append(this.root);
  }
  /** 装備の絵は、初めて使うときに描く。流れている間に引っかからないよう、先に作っておく */
  warm(items: ItemId[]) {
    for (const k of items) this.icons.item(k);
  }
  hide() {
    this.root.hidden = true;
    this.view = '';
  }
  private show(view: string, html: string) {
    const first = this.view !== view;
    this.view = view;
    this.card.innerHTML = html;
    this.root.hidden = false;
    // 文の並ぶ所に重ねない
    const front = document.querySelector('.title .front')?.getBoundingClientRect();
    const tall = innerWidth < 760 && innerHeight > innerWidth;
    const top = tall ? 58 : 66;
    const w = tall ? innerWidth * 0.55 : Math.min(360, innerWidth * 0.3);
    const h = (tall && front ? front.top + 18 : innerHeight - 30) - top;
    Object.assign(this.root.style, { left: tall ? '10px' : '26px', top: `${top}px`, width: `${w}px`, height: `${h}px` });
    const k = Math.min(w / WIDTH, h / Math.max(1, this.card.offsetHeight));
    this.card.style.scale = `${k}`;
    if (first) this.root.animate([{ opacity: 0, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 130, easing: 'ease-out' });
  }

  /** 装備の画面。now は付け替えている欄、item はこれから付ける物、on は「装備する」を押した後か */
  gear(rows: [Slot, ItemId | null][], now: Slot, item: ItemId, name: string, on: boolean) {
    this.show('gear', `<header><h2>装備</h2></header>
      <ul class="rows">${rows.map(([s, k]) => `<li class="${s === now ? 'now' : ''} ${s === now && on ? 'lit' : ''}">${k ? `<img alt="" src="${this.icons.item(k)}">` : '<i></i>'}<small>${SLOT_NAME[s]}</small></li>`).join('')}</ul>
      <article class="${on ? 'on' : ''}"><img alt="" src="${this.icons.item(item)}"><h3>${name}</h3>
        <div class="acts"><button class="go ${on ? 'hit' : ''}" tabindex="-1">${on ? '装備中' : '装備する'}</button></div></article>`);
  }

  /** スキルツリー。root とその派生 kid が並んで見える所に寄せる。fresh は、いまレベルを上げたスキル */
  arts(b: ArtBook, [root, kid]: [ArtId, ArtId], fresh: ArtId | null) {
    this.show('grow', `<header><h2>スキル</h2></header><div class="tree">${board(b, artsOf(this.type), fresh ?? root, freePoints(b), fresh, true)}</div>`);
    const sheet = this.card.querySelector<HTMLElement>('.sheet')!;
    const x = (id: ArtId) => parseFloat(sheet.querySelector<HTMLElement>(`[data-arg="${id}"]`)!.style.left);
    sheet.style.margin = '0';
    sheet.style.transform = `translate(${WIDTH / 2 - 8 - (x(root) + x(kid)) / 2}px, -96px)`;
  }
  type: Parameters<typeof artsOf>[0] = undefined as never;

  /** 能力値。棒と数が伸びる */
  abilities(v: Record<AbilityId, number>, now: AbilityId) {
    this.show('grow', `<header><h2>能力値</h2></header>
      <div class="bars">${ABILITY_IDS.map((id) => `<article class="${id === now ? 'now' : ''}" style="--c:${ABILITY_COLOR[id]}"><h3>${abilityDef(id).name}<b>${Math.round(v[id])}</b></h3><div class="fill"><i style="scale:${v[id] / ABILITY_MAX} 1;background:var(--c)"></i></div></article>`).join('')}</div>`);
  }
}
