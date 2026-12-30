import { musicOn, setMusic } from '../sound/musicSwitch';
import { STYLE_IDS, STYLE_INFO, type StyleId } from '../view/painter';
import { canTrack, setTracking, tracking } from '../track';
import { FEEDBACK } from './feedback';
import type { ViewMode } from '../view/cameraRig';

/** ビルドのときに vite.config.ts が埋める、コミットの番号と日時 */
declare const __VERSION__: string;

export interface Choices {
  style: StyleId;
  sound: boolean;
  view: ViewMode;
}

/** 絵柄、音、視点をまとめて変える画面。開いている間はゲームを止める */
export class Settings {
  onChange = (_c: Partial<Choices>) => {};
  onToggle = (_open: boolean) => {};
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
      if (k === 'sound') this.onChange({ sound: v === 'on' });
      if (k === 'music') setMusic(v === 'on');
      if (k === 'track') setTracking(v === 'on');
      if (k === 'view') this.onChange({ view: v as ViewMode });
      this.draw();
    });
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
    this.root.innerHTML = `<div>
      <header><h2>設定</h2><button data-k="close">閉じる</button></header>
      <h3>絵柄</h3>
      <div class="opts">${STYLE_IDS.map((id) => row('style', id, id === c.style, STYLE_INFO[id].label, STYLE_INFO[id].note)).join('')}</div>
      <h3>視点</h3>
      <div class="opts">${row('view', 'chase', c.view === 'chase', '機体の後ろ')}${row('view', 'cockpit', c.view === 'cockpit', '操縦席')}</div>
      <h3>音</h3>
      <div class="opts">${row('sound', 'on', c.sound, '出す')}${row('sound', 'off', !c.sound, '消す')}</div>
      <h3>音楽</h3>
      <div class="opts">${row('music', 'on', musicOn(), '流す', c.sound ? '' : '音を消している間は鳴りません')}${row('music', 'off', !musicOn(), '消す')}</div>
      <h3>感想を送る</h3>
      <div class="opts links"><a data-feedback="x" href="${FEEDBACK.x}" target="_blank" rel="noopener">Xに書く</a><a data-feedback="github" href="${FEEDBACK.github}" target="_blank" rel="noopener">GitHubに書く</a></div>
      ${canTrack() ? `<h3>遊ばれ方の統計</h3>
      <p class="fine">どこまで進んだか、どれくらい遊んだかを、Google アナリティクスに送ります。Cookie を使います。名前や連絡先は送らず、広告にも使いません。</p>
      <div class="opts">${row('track', 'on', tracking(), '送る')}${row('track', 'off', !tracking(), '送らない')}</div>` : ''}
      <h3>データ</h3>
      <div class="opts">${row('reset', '', this.sure, this.sure ? 'もう一度押すと、すべて消えます' : '最初からやり直す', '装備、素材、お金、スキルが消え、元に戻せません')}</div>
    <p class="version">版 ${__VERSION__}</p>
    </div>`;
  }
}
