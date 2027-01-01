import { tr } from '../i18n';
import { HUMAN_KEYS, HUMAN_OPTIONS, PRESETS, randomHuman, statureOf, type Human } from '../core/human';
import { cleanName, freshName, NAME_MAX } from '../core/names';
import type { Icons } from '../view/icons';
import { esc } from './escape';

type Key = keyof Human;
type Tab = 'preset' | 'hair' | 'face' | 'wear';
const TABS: { id: Tab; name: string; keys: Key[] }[] = [
  { id: 'preset', name: 'お手本', keys: [] },
  { id: 'hair', name: '髪', keys: ['front', 'back', 'tint'] },
  { id: 'face', name: '顔と体', keys: ['shape', 'tall', 'eyes', 'iris', 'skin'] },
  { id: 'wear', name: '服', keys: ['wear', 'cloth', 'accent', 'extra'] },
];
const LABEL: Record<Key, string> = { shape: '体つき', tall: '身長', front: '前髪', back: '後ろ髪', tint: '髪の色', eyes: '目', iris: '目の色', skin: '肌の色', wear: '服', cloth: '服の色', accent: '差し色', extra: '小物' };
/** 絵で選ぶ項目。色は丸い見本、ほかは文字だけ */
const DRAWN: Key[] = ['front', 'back', 'eyes', 'wear', 'extra'];

export interface MirrorOptions {
  title: string;
  lead: string;
  /** 決めるボタンの文 */
  done: string;
  /** 渡すと、名前も決めてもらう */
  name?: string;
}

/** 乗り手を作る画面。機体を作ったあとと、一覧から開く */
export class Mirror {
  readonly window = document.createElement('div');
  onDress = () => {};
  onDone = () => {};
  /** 機体作りへ戻る。無ければボタンを出さない */
  onBack: (() => void) | null = null;
  /** 顔を大きく見せるか */
  close = true;
  private tab: Tab = 'preset';
  private name: string;
  private readonly past: Human[] = [];
  private readonly root = document.createElement('section');
  private readonly panel = document.createElement('div');

  constructor(app: HTMLElement, public human: Human, private readonly opt: MirrorOptions, private readonly icons: Icons) {
    this.name = opt.name ?? '';
    if (opt.name === undefined) this.tab = 'hair';
    this.root.className = 'garage outfitter mirror';
    this.root.setAttribute('aria-label', opt.title);
    this.window.className = 'bay';
    this.window.setAttribute('aria-label', '乗り手。横になぞると回る');
    this.panel.className = 'panel';
    this.root.append(this.window, this.panel);
    app.append(this.root);
    for (const t of ['pointerdown', 'pointermove', 'pointerup'] as const) this.root.addEventListener(t, (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-do]');
      if (b) this.act(b.dataset.do!, b.dataset.key as Key, b.dataset.arg ?? '');
    });
    // 打っている途中で描き直すと入力が途切れるので、値だけ受け取る
    this.root.addEventListener('input', (e) => (this.name = (e.target as HTMLInputElement).value));
    this.root.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing && e.target instanceof HTMLInputElement) e.target.blur();
    });
    this.draw(true);
  }

  /** 決まった名前。空のままなら候補から付ける */
  get called() {
    return cleanName(this.name) ?? tr(freshName([]));
  }

  remove() {
    this.root.remove();
  }
  refresh() {
    this.draw();
  }

  private act(what: string, key: Key, arg: string) {
    if (what === 'done') return this.onDone();
    if (what === 'back') return this.onBack?.();
    if (what === 'tab') {
      this.tab = arg as Tab;
      return this.draw(true);
    }
    if (what === 'reroll') {
      this.name = tr(freshName([this.name]));
      return this.draw();
    }
    const turn = (h: Human) => {
      this.past.push(this.human);
      this.human = h;
    };
    if (what === 'undo') this.human = this.past.pop() ?? this.human;
    if (what === 'random') turn(randomHuman());
    if (what === 'preset') turn({ ...PRESETS[Number(arg)] });
    if (what === 'close') this.close = !this.close;
    if (what === 'set') {
      turn({ ...this.human, [key]: arg });
      // 服を選ぶときは全身、顔まわりを選ぶときは顔を見せる
      this.close = !['wear', 'cloth', 'accent', 'shape', 'tall'].includes(key);
    }
    this.draw();
    this.panel.querySelector<HTMLElement>(what === 'set' ? `[data-key="${key}"][data-arg="${arg}"]` : `[data-do="${what}"][data-arg="${arg}"], [data-do="${what}"]`)?.focus({ preventScroll: true });
    this.onDress();
  }

  private field(k: Key) {
    const { human, icons } = this;
    const drawn = DRAWN.includes(k);
    const list = Object.entries(HUMAN_OPTIONS[k]);
    const tone = !!list[0][1].color;
    const tiles = list.map(([v, o]) => {
      const attr = `data-do="set" data-key="${k}" data-arg="${v}" aria-pressed="${human[k] === v}"`;
      if (tone) return `<button ${attr} aria-label="${LABEL[k]} ${o.name}" title="${o.name}"><i style="background:${o.color}"></i>${k === 'skin' ? o.name : ''}</button>`;
      // 髪は、小物に隠れないように外して見せる
      const h = { ...human, ...(k === 'front' || k === 'back' ? { extra: 'none' } : {}), [k]: v } as Human;
      return `<button ${attr}>${drawn ? `<img src="${k === 'wear' ? icons.person(h) : icons.face(h, k === 'back')}" alt="">` : ''}${k === 'tall' ? `${statureOf(h)}cm` : o.name}</button>`;
    }).join('');
    return `<h3 class="sub">${LABEL[k]}</h3><div class="${tone ? 'tones' : drawn ? 'looks' : 'picks'}">${tiles}</div>`;
  }

  private draw(top = false) {
    const { opt, tab, panel, human, icons } = this;
    const was = panel.scrollTop;
    const same = (p: Human) => HUMAN_KEYS.every((k) => p[k] === human[k]);
    const now = TABS.find((t) => t.id === tab)!;
    panel.innerHTML = `<header><h2>${opt.title}</h2>${this.onBack ? '<button data-do="back">戻る</button>' : ''}<button data-do="close">${this.close ? '全身' : '顔'}</button></header>
      <p>${opt.lead}</p>
      <div class="tabs">${TABS.map((t) => `<button data-do="tab" data-arg="${t.id}" aria-pressed="${t.id === tab}">${t.name}</button>`).join('')}</div>
      ${tab === 'preset' ? `<div class="looks presets">${PRESETS.map((p, i) => `<button data-do="preset" data-arg="${i}" aria-pressed="${same(p)}" aria-label="お手本 ${i + 1}"><img src="${icons.face(p)}" alt="">${i + 1}</button>`).join('')}</div>` : now.keys.map((k) => this.field(k)).join('')}
      <footer>${opt.name === undefined || tab !== 'preset' ? '' : `<div class="naming"><input name="pilot" type="text" value="${esc(this.name)}" maxlength="${NAME_MAX}" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="乗り手の名前"><button data-do="reroll">別の名前</button></div>`}<button data-do="random">おまかせ</button><button data-do="undo" ${this.past.length ? '' : 'disabled'}>ひとつ戻す</button><button class="go" data-do="done">${opt.done}</button></footer>`;
    panel.scrollTop = top ? 0 : was;
  }
}
