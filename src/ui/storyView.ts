import { lang, tr } from '../i18n';
import type { Beat } from '../core/story';

/** 1文字を出す間隔と、続けて押したときに読み飛ばさないための間（ミリ秒） */
const PACE = lang === 'ja' ? 34 : 18;
const GUARD = 260;

/** 話の間、上下に出る黒い帯。台詞は下の帯に白い文字で出し、返事は3つから選ぶ */
export class StoryView {
  isOpen = false;
  onNext = () => {};
  onPick = (_i: number) => {};
  /** 台詞を出し終えて、返事を待ち始めた */
  onAsk = () => {};
  onSkip = () => {};
  private readonly root = document.createElement('div');
  private readonly el: Record<'veil' | 'title' | 'who' | 'text' | 'asks', HTMLElement>;
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private letters: HTMLElement[] = [];
  private shown = 0;
  private timer = 0;
  private since = 0;
  private asking = false;

  constructor(app: HTMLElement) {
    this.root.className = 'story';
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.innerHTML = `<div class="veil"></div>
      <div class="band top"><b data-s="title"></b><button data-skip>とばす</button></div>
      <div class="band low"><div class="say"><b data-s="who"></b><p data-s="text"></p><div class="asks" data-s="asks"></div><i class="more" aria-hidden="true"></i></div></div>`;
    const at = (q: string) => this.root.querySelector<HTMLElement>(q)!;
    this.el = { veil: at('.veil'), title: at('[data-s=title]'), who: at('[data-s=who]'), text: at('[data-s=text]'), asks: at('[data-s=asks]') };
    app.append(this.root);
    for (const t of ['pointerdown', 'pointermove', 'pointerup'] as const) this.root.addEventListener(t, (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (b && 'skip' in b.dataset) this.onSkip();
      else if (b) this.pick(Number(b.dataset.i));
      else this.press();
    });
    addEventListener('keydown', (e) => {
      if (!this.isOpen || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'Tab') return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (e.repeat) return;
      const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
      if (n >= 0) return this.pick(n);
      const step = { ArrowRight: 1, ArrowDown: 1, KeyD: 1, KeyS: 1, ArrowLeft: -1, ArrowUp: -1, KeyA: -1, KeyW: -1 }[e.code];
      if (step && this.asking) return this.move(step);
      if (!['Enter', 'Space', 'KeyJ', 'KeyR'].includes(e.code)) return;
      const f = document.activeElement as HTMLElement | null;
      if (f && this.root.contains(f) && f.tagName === 'BUTTON') f.click();
      else this.press();
    }, true);
  }

  open(title: string) {
    this.isOpen = true;
    this.el.title.textContent = title;
    this.root.hidden = false;
    void this.root.offsetWidth;
    this.root.classList.add('on');
  }

  close() {
    this.isOpen = false;
    clearInterval(this.timer);
    this.root.classList.remove('on');
    this.root.hidden = true;
    this.veil('none', 0);
  }

  /** 画面を白や黒で覆う。帯と文字は隠さない */
  veil(color: 'white' | 'black' | 'none', sec: number) {
    const { style } = this.el.veil;
    style.transition = `opacity ${sec}s`;
    if (color !== 'none') style.background = color === 'white' ? '#fff' : '#000';
    style.opacity = color === 'none' ? '0' : '1';
  }

  /** 帯の内側の高さ。カメラが、隠れない所の真ん中に写す */
  get bands() {
    const h = (q: string) => this.root.querySelector(q)!.getBoundingClientRect().height;
    return { top: h('.top'), low: h('.low') };
  }

  show(b: Beat) {
    const { who, text, asks } = this.el;
    const line = tr(b.text);
    clearInterval(this.timer);
    who.textContent = b.who ?? '';
    who.hidden = !b.who;
    this.root.classList.toggle('plain', !b.who);
    text.setAttribute('aria-label', line);
    text.replaceChildren(...[...line].map((c) => {
      const s = document.createElement('span');
      s.textContent = c;
      s.setAttribute('aria-hidden', 'true');
      return s;
    }));
    this.letters = [...text.children] as HTMLElement[];
    this.shown = 0;
    this.since = performance.now();
    this.asking = false;
    asks.replaceChildren(...(b.ask ?? []).map((c, i) => {
      const k = document.createElement('button');
      k.dataset.i = String(i);
      k.innerHTML = `<kbd>${i + 1}</kbd>`;
      k.append(c.text);
      return k;
    }));
    asks.hidden = !b.ask;
    this.root.classList.remove('ready', 'asking');
    if (this.calm) return this.all();
    this.timer = window.setInterval(() => this.type(), PACE);
  }

  private type() {
    // 句読点では、ひと呼吸おく
    const prev = this.letters[this.shown - 1]?.textContent ?? '';
    if ('。、…！？.,!?'.includes(prev) && prev && Math.random() < 0.72 && this.shown < this.letters.length) return;
    this.letters[this.shown++]?.classList.add('on');
    if (this.shown >= this.letters.length) this.all();
  }

  private all() {
    clearInterval(this.timer);
    this.letters.forEach((l) => l.classList.add('on'));
    this.shown = this.letters.length;
    const was = this.asking;
    this.asking = !this.el.asks.hidden;
    if (this.asking && !was) this.onAsk();
    this.root.classList.add('ready');
    this.root.classList.toggle('asking', this.asking);
  }

  private press() {
    if (performance.now() - this.since < GUARD) return;
    if (this.shown < this.letters.length) {
      this.since = performance.now() - GUARD / 2;
      return this.all();
    }
    if (!this.asking) this.onNext();
  }

  private move(step: number) {
    const list = [...this.el.asks.querySelectorAll('button')];
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    list[i < 0 ? (step > 0 ? 0 : list.length - 1) : (i + step + list.length) % list.length].focus();
  }

  private pick(i: number) {
    if (!this.asking || performance.now() - this.since < GUARD) return;
    (document.activeElement as HTMLElement | null)?.blur();
    this.onPick(i);
  }
}
