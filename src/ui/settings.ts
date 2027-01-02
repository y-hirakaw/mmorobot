import type { Wish } from '../view/quality';
import { lang, setLang, type Lang } from '../i18n';
import { setVolume, volumeOf, type Part } from '../sound/volume';
import { STYLE_IDS, STYLE_INFO, type StyleId } from '../view/painter';
import { canTrack, setTracking, tracking } from '../track';
import { FEEDBACK } from './feedback';
import { rate, rated, RATES } from './rate';
import type { ViewMode } from '../view/cameraRig';

/** ビルドのときに vite.config.ts が埋める、コミットの番号と日時 */
declare const __VERSION__: string;

export interface Choices {
  style: StyleId;
  view: ViewMode;
  wish: Wish;
  meter: boolean;
}

/** 絵柄、音の大きさ、視点をまとめて変える画面。開いている間はゲームを止める */
export class Settings {
  onChange = (_c: Partial<Choices>) => {};
  onToggle = (_open: boolean) => {};
  /** 大きさを動かしている間と、指を離したとき */
  onVolume = (_p: Part, _done: boolean) => {};
  onReset = () => {};
  private sure = false;
  isOpen = false;
  private readonly root = document.createElement('section');

  constructor(app: HTMLElement, private readonly now: () => Choices) {
    this.root.className = 'settings';
    this.root.hidden = true;
    this.root.setAttribute('aria-label', '設定');
    app.append(this.root);
    for (const t of ['pointerdown', 'pointermove', 'pointerup'] as const) this.root.addEventListener(t, (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-k]');
      if (!b) return;
      const { k, v } = b.dataset;
      if (k === 'close') return this.toggle();
      if (k === 'reset' && this.sure) return this.onReset();
      this.sure = k === 'reset';
      if (k === 'style') this.onChange({ style: v as StyleId });
      if (k === 'rate') rate(v!, 'settings');
      if (k === 'track') setTracking(v === 'on');
      if (k === 'lang') return setLang(v as Lang);
      if (k === 'wish') this.onChange({ wish: v as Wish });
      if (k === 'meter') this.onChange({ meter: v === 'on' });
      if (k === 'view') this.onChange({ view: v as ViewMode });
      this.draw();
    });
    this.root.addEventListener('input', (e) => {
      const i = e.target as HTMLInputElement;
      const p = i.dataset.volume as Part;
      setVolume(p, i.valueAsNumber);
      this.fill(i);
      this.onVolume(p, false);
    });
    this.root.addEventListener('change', (e) => this.onVolume((e.target as HTMLInputElement).dataset.volume as Part, true));
    // つまみを選んでいる間は、ゲームのほうでキーを受け取らないので、ここで閉じる
    this.root.addEventListener('keydown', (e) => {
      if (e.code !== 'Escape' || !(e.target instanceof HTMLInputElement)) return;
      e.stopPropagation();
      this.toggle();
    });
  }

  /** つまみの左を塗り、数字を書き替える */
  private fill(i: HTMLInputElement) {
    i.style.setProperty('--at', `${i.value}%`);
    i.nextElementSibling!.textContent = i.value === '0' ? '消音' : i.value;
  }

  toggle() {
    this.isOpen = !this.isOpen;
    this.root.hidden = !this.isOpen;
    this.sure = false;
    if (this.isOpen) this.draw();
    this.onToggle(this.isOpen);
  }

  private draw() {
    const c = this.now();
    const row = (k: string, v: string, on: boolean, label: string, note = '') =>
      `<button data-k="${k}" data-v="${v}" aria-pressed="${on}">${label}${note ? `<small>${note}</small>` : ''}</button>`;
    const slide = (p: Part, label: string) => `<label class="volume"><span>${label}</span><input type="range" min="0" max="100" step="5" value="${volumeOf(p)}" data-volume="${p}"><output></output></label>`;
    this.root.innerHTML = `<div>
      <header><h2>設定</h2><button data-k="close">閉じる</button></header>
      <h3>絵柄</h3>
      <div class="opts">${STYLE_IDS.map((id) => row('style', id, id === c.style, STYLE_INFO[id].label, STYLE_INFO[id].note)).join('')}</div>
      <h3>画面の細かさ</h3>
      <div class="opts three">${row('wish', 'auto', c.wish === 'auto', '自動', '遅いときだけ下げる')}${row('wish', 'fine', c.wish === 'fine', '細かい')}${row('wish', 'light', c.wish === 'light', '軽い')}</div>
      <div class="opts">${row('meter', c.meter ? 'off' : 'on', c.meter, '1秒のコマ数を表示')}</div>
      <h3>言葉</h3>
      <div class="opts" translate="no">${row('lang', 'ja', lang === 'ja', '日本語')}${row('lang', 'en', lang === 'en', 'English')}</div>
      <h3>視点</h3>
      <div class="opts">${row('view', 'chase', c.view === 'chase', '機体の後ろ')}${row('view', 'cockpit', c.view === 'cockpit', '操縦席')}</div>
      <h3>音の大きさ</h3>
      ${slide('sfx', '効果音')}${slide('music', '音楽')}
      <h3>感想を送る</h3>
      ${!canTrack() || !tracking() ? '' : rated() ? '<p class="fine">答えてくれて、ありがとうございます。</p>' : `<div class="opts three">${RATES.map((r) => `<button data-k="rate" data-v="${r.id}">${r.label}</button>`).join('')}</div>`}
      <div class="opts links"><a data-feedback="x" href="${FEEDBACK.x}" target="_blank" rel="noopener">Xに書く</a><a data-feedback="github" href="${FEEDBACK.github}" target="_blank" rel="noopener">GitHubに書く</a></div>
      ${canTrack() ? `<h3>遊ばれ方の統計</h3>
      <p class="fine">どこまで進んだか、どれくらい遊んだかを、Google アナリティクスに送ります。Cookie を使います。名前や連絡先は送らず、広告にも使いません。</p>
      <div class="opts">${row('track', 'on', tracking(), '送る')}${row('track', 'off', !tracking(), '送らない')}</div>` : ''}
      <h3>データ</h3>
      <div class="opts">${row('reset', '', this.sure, this.sure ? 'もう一度押すと、すべて消えます' : '最初からやり直す', '装備、素材、お金、スキルが消え、元に戻せません')}</div>
    <p class="version">版 ${__VERSION__}</p>
    </div>`;
    this.root.querySelectorAll<HTMLInputElement>('input[data-volume]').forEach((k) => this.fill(k));
  }
}
