import {
  BODY_KEYS, BODY_OPTIONS, createInventory, deriveStats, isOptional, itemDef, SLOTS,
  type Body, type ItemId, type Picks, type Slot,
} from '../core/inventory';
import { artsOf, passiveOf, artDef, createBook, PILOT_TYPES, pilotType, type ArtBook, type PilotType } from '../core/arts';
import { TAB_NAME, tabs, type Tab } from './artsPanel';
import { cleanName, freshName, NAME_MAX } from '../core/names';
import { esc } from './escape';
import { bodyPicker } from './bodyPicker';
import { loadEffect } from '../core/weight';
import { loadMeter } from './loadMeter';
import { roomText, SLOT_NAME } from './menu';

interface Options {
  title: string;
  lead: string;
  /** その場所で選べる装備 */
  pool: (s: Slot) => ItemId[];
  /** 決定のボタン。コピー用なら copy、ゲーム開始なら start */
  finish: 'copy' | 'start';
}
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** 作る順番。「次へ」でこの順に進む */
const STEPS: Tab[] = ['type', 'body', 'gear', 'name'];

/** 素体と装備を選んで1体を作る画面。ゲームの最初と、試着ページで使う */
export class Outfitter {
  onDress = () => {};
  onStart = () => {};
  aim = false;
  /** 機体が見える窓 */
  readonly window = document.createElement('div');
  readonly root = document.createElement('section');
  private readonly panel = document.createElement('div');
  arts: ArtBook = createBook();
  type: PilotType = 'gravity';
  name = freshName([]);
  /** 作るのをやめて戻る。無ければボタンを出さない */
  onCancel: (() => void) | null = null;
  private tab: Tab = 'body';
  private slot: Slot = 'armR';
  private note = '';

  constructor(app: HTMLElement, public body: Body, public picks: Picks, private readonly opt: Options) {
    this.root.className = 'garage outfitter';
    this.root.setAttribute('aria-label', opt.title);
    this.window.className = 'bay';
    this.window.setAttribute('aria-label', '機体。横になぞると回る');
    this.panel.className = 'panel';
    this.root.append(this.window, this.panel);
    if (opt.finish === 'start') this.tab = 'type';
    app.append(this.root);
    for (const t of ['pointerdown', 'pointermove', 'pointerup'] as const) this.root.addEventListener(t, (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-do]');
      if (b) this.act(b.dataset.do!, b.dataset.arg ?? '', b.dataset.body as keyof Body);
    });
    // 打っている途中で描き直すと入力が途切れるので、値だけ受け取る
    this.root.addEventListener('input', (e) => {
      const t = e.target as HTMLInputElement;
      if (t.name === 'pilot') this.name = t.value;
    });
    this.root.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing && (e.target as HTMLInputElement).name === 'pilot') (e.target as HTMLInputElement).blur();
    });
    this.draw();
  }
  /** 決まった名前。空のままなら候補から付ける */
  get called() {
    return cleanName(this.name) ?? freshName([]);
  }

  private act(what: string, arg: string, key: keyof Body) {
    this.note = '';
    if (what === 'start') return this.onStart();
    if (what === 'next') {
      this.tab = STEPS[STEPS.indexOf(this.tab) + 1] ?? 'name';
      this.panel.scrollTop = 0;
      return this.draw();
    }
    if (what === 'reroll') {
      this.name = freshName([this.name]);
      return this.draw();
    }
    if (what === 'cancel') return this.onCancel?.();
    if (what === 'type') {
      if (!pilotType(arg as PilotType)?.ready) return;
      this.type = arg as PilotType;
      this.arts = createBook(this.type);
    }
    if (what === 'copy') return this.copy();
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
    if (what === 'body') this.body = { ...this.body, [key]: arg };
    if (what === 'wear') this.picks = { ...this.picks, [this.slot]: arg || null };
    if (what === 'aim') this.aim = !this.aim;
    if (what === 'random') {
      this.body = Object.fromEntries(BODY_KEYS.map((k) => [k, pick(Object.keys(BODY_OPTIONS[k]))])) as unknown as Body;
      this.picks = Object.fromEntries(SLOTS.map((s) => [s, pick(this.choices(s))])) as Picks;
    }
    this.draw();
    this.onDress();
  }

  private choices = (s: Slot): (ItemId | null)[] => [...(isOptional(s) ? [null] : []), ...this.opt.pool(s)];
  private nameOf = (s: Slot) => (this.picks[s] ? itemDef(this.picks[s]!).name : 'なし');

  private copy() {
    const text = `素体: ${BODY_KEYS.map((k) => BODY_OPTIONS[k][this.body[k]]).join('・')}\n装備: ${SLOTS.map((s) => `${SLOT_NAME[s]}=${this.nameOf(s)}`).join('、')}`;
    navigator.clipboard.writeText(text).then(() => (this.note = 'コピーしました'), () => (this.note = 'コピーできませんでした')).then(() => this.draw());
  }

  /** 描き直す。やめるボタンの有無など、外から変えたあとに呼ぶ */
  refresh() {
    this.draw();
  }

  private naming() {
    return `<p>この機体に乗る人の名前です。あとから変えられます。${NAME_MAX}文字まで。</p><div class="naming"><input name="pilot" type="text" value="${esc(this.name)}" maxlength="${NAME_MAX}" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="乗り手の名前"><button data-do="reroll">別の名前</button></div>`;
  }

  private types() {
    return `<p>使えるスキルと、機体に付く器官が変わります。あとから街で、別のタイプの乗り手を足せます。スキルは街でいつでも振り直せます。</p><div class="pilots">${PILOT_TYPES.map((t) => {
      const d = pilotType(t);
      return `<article class="pilot ${t === this.type ? 'on' : ''} ${d.ready ? '' : 'later'}" style="--c:${d.color}"><button class="who" data-do="type" data-arg="${t}" aria-pressed="${t === this.type}" ${d.ready ? '' : 'disabled'}><i></i><span><b>${d.name}<em>${d.kind}</em></b>${d.ready ? '' : '<u>準備中</u>'}<small class="lore">${d.lore}</small><small>${d.desc}</small>${d.ready ? `<small>${artsOf(t).filter((a) => artDef(a).type === t && !passiveOf(a)).map((a) => artDef(a).name).join('・')}</small>` : ''}</span></button></article>`;
    }).join('')}</div>`;
  }

  private draw() {
    const { slot, tab, opt, panel } = this;
    const s = deriveStats(createInventory(this.body, this.picks));
    const card = (id: ItemId | null) => {
      const on = this.picks[slot] === id;
      return `<button data-do="wear" data-arg="${id ?? ''}" aria-pressed="${on}"><b>${id ? itemDef(id).name : 'なし'}</b><small>${id ? itemDef(id).desc : '素体のまま'}</small>${id ? `<small class="t">${itemDef(id).weight} t${itemDef(id).legs ? `・浮揚力 ${itemDef(id).legs!.lift} t` : ''}</small>` : ''}</button>`;
    };
    const last = opt.finish === 'start'
      ? tab === 'name' ? '<button class="go" data-do="start">この機体で始める</button>' : `<button class="go" data-do="next">次へ：${TAB_NAME[STEPS[STEPS.indexOf(tab) + 1]]}を決める</button>`
      : `<button data-do="copy">${this.note || 'この組み合わせをコピー'}</button>`;
    panel.innerHTML = `
      <header><h2>${opt.title}</h2>${this.onCancel ? '<button data-do="cancel">やめる</button>' : ''}<button data-do="aim" aria-pressed="${this.aim}">${this.aim ? '下ろす' : '構える'}</button><button data-do="random">おまかせ</button></header>
      ${opt.lead ? `<p>${opt.lead}</p>` : ''}
      ${tabs(tab, opt.finish === 'start' ? STEPS : ['body', 'gear'])}
      ${tab !== 'gear' ? '' : `<nav>${SLOTS.filter((k) => opt.pool(k).length).map((k) => `<button data-do="slot" data-arg="${k}" aria-pressed="${k === slot}">${SLOT_NAME[k]}<small>${this.nameOf(k)}</small></button>`).join('')}</nav>`}
      ${tab === 'name' ? this.naming() : tab === 'type' ? this.types() : tab === 'body' ? bodyPicker(this.body) : `<div class="wear">${this.choices(slot).map(card).join('')}</div>`}
      <footer>${tab === 'type' || tab === 'name' ? '' : `${loadMeter(s.mass, s.lift)}<span>火力 <b>${Math.round(s.fire.any)}</b></span><span>魔導力 <b>${s.magic}</b></span><span>耐久 <b>${s.maxHp}</b></span><span>速さ <b>${Math.round(s.speed * loadEffect('speed', s.mass / s.lift) * 100)}%</b></span><span>積載 部品 <b>${roomText(s.capacity)}</b></span>`}${last}</footer>`;
  }
}
