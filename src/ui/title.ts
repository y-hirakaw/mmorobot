import { lang, setLang } from '../i18n';
import { canTrack } from '../track';
import { FEEDBACK } from './feedback';

/** 初めて開いたときの画面。すぐ遊ぶか、機体から作るかを選ぶ */
export class Title {
  readonly root = document.createElement('section');
  readonly window = document.createElement('div');
  onQuick = () => {};
  onMake = () => {};
  private readonly beats: HTMLElement[];
  /** いま流れている見せ場の字幕を光らせる */
  say(n: number) {
    this.beats.forEach((b, i) => b.classList.toggle('on', i === n));
  }
  /** 立っている機体の絵に戻す */
  still() {
    this.root.classList.remove('live');
  }

  /** lines は、後ろで流す見せ場の字幕。無ければ、立っている機体を見せる */
  constructor(app: HTMLElement, lines: string[] = []) {
    this.root.className = lines.length ? 'title live' : 'title';
    this.window.className = 'bay';
    this.window.setAttribute('aria-label', '機体。横になぞると回る');
    const box = document.createElement('div');
    box.className = 'front';
    box.innerHTML = `
      <h1>ロボ狩り<small>試作</small></h1>
      ${lines.length ? `<ol class="beats">${lines.map((l) => `<li>${l}</li>`).join('')}</ol>` : ''}
      <p class="lead">もいだ武器は、自分の武器になる。</p>
      <button class="go" data-t="quick">すぐ出撃する</button>
      <button data-t="make">機体を選んでから始める</button>
      <p class="fine">3分で一通り遊べます。音が出ます。続きはこのブラウザに自動で保存されます。${canTrack() ? '遊ばれ方の統計に Google アナリティクスを使います（設定で停止可）。' : ''}<br><a data-feedback="x" href="${FEEDBACK.x}" target="_blank" rel="noopener">Xで感想を送る</a></p>`;
    this.beats = [...box.querySelectorAll<HTMLElement>('.beats li')];
    const word = document.createElement('button');
    word.className = 'lang';
    word.translate = false;
    word.textContent = lang === 'ja' ? 'English' : '日本語';
    word.addEventListener('click', () => setLang(lang === 'ja' ? 'en' : 'ja'));
    this.root.append(this.window, box, word);
    app.append(this.root);
    for (const t of ['pointerdown', 'pointermove', 'pointerup'] as const) this.root.addEventListener(t, (e) => e.stopPropagation());
    box.addEventListener('click', (e) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-t]')?.dataset.t;
      if (t === 'quick') this.onQuick();
      if (t === 'make') this.onMake();
    });
  }
}
