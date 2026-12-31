import { canTrack, track, tracking } from '../track';
import { FEEDBACK } from './feedback';

/** ボタンを1回押すだけの感想。押すと、選んだ答えだけが統計に送られる */
export const RATES = [
  { id: 'good', label: '面白かった' },
  { id: 'ok', label: 'ふつう' },
  { id: 'bad', label: 'いまいち' },
] as const;
const KEY = 'mmorobot.rate';
/** 出てすぐは、話を読み進めていた指やクリックが当たるので受け付けない（ミリ秒） */
const HOLD = 600;

let given: string | null = null;
try {
  given = localStorage.getItem(KEY);
} catch {
  // 覚えられないブラウザでは、開くたびに1回聞く
}
const keep = (v: string) => {
  given = v;
  try {
    localStorage.setItem(KEY, v);
  } catch {
    // 上と同じ
  }
};
/** 答えたか。閉じただけの人は、設定からあとで答えられる */
export const rated = () => RATES.some((r) => r.id === given);
export function rate(id: string, at: string) {
  if (rated()) return;
  keep(id);
  track(`rate_${id}`, { at });
}

/** 話の区切りで1度だけ感想を聞く窓。開いている間は、ゲームの操作を受け付けない */
export class RateCard {
  isOpen = false;
  onToggle = (_open: boolean) => {};
  private readonly root = document.createElement('div');
  private since = 0;
  private at = '';
  private then = () => {};

  constructor(app: HTMLElement) {
    this.root.className = 'ask rate';
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', '感想');
    app.append(this.root);
    for (const t of ['pointerdown', 'pointermove', 'pointerup'] as const) this.root.addEventListener(t, (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (b) this.press(b.dataset.rate);
    });
    addEventListener('keydown', (e) => {
      if (!this.isOpen) return;
      e.stopImmediatePropagation();
      if (e.repeat) return;
      const n = RATES[Number(e.key) - 1];
      if (n && !rated()) this.press(n.id);
      else if (e.code === 'Escape') this.press();
    }, true);
  }

  /** まだ聞いていなければ聞く。聞いても聞かなくても、済んだら then へ進む */
  open(place: string, at: string, then: () => void) {
    // 統計を断っている人からは送れないので、聞かない。統計の無い版では、見た目を確かめられるよう出す
    if (given || (canTrack() && !tracking())) return then();
    Object.assign(this, { at, then, isOpen: true, since: performance.now() });
    this.root.innerHTML = `<div><small>${place}まで遊んで</small><h2>どうでしたか？</h2>
      <p>${RATES.map((r, i) => `<button data-rate="${r.id}">${r.label}<kbd>${i + 1}</kbd></button>`).join('')}</p>
      <small>${canTrack() ? '1回押すだけで、名前は送りません' : 'この版からは、答えは送られません'}</small>
      <button class="skip">答えない</button></div>`;
    this.root.hidden = false;
    this.onToggle(true);
  }

  private press(id?: string) {
    if (performance.now() - this.since < HOLD) return;
    if (id) {
      rate(id, this.at);
      this.root.innerHTML = `<div><h2>ありがとうございます</h2>
        <small>ひとこと書いてもらえると、直すときの助けになります</small>
        <p class="after"><a data-feedback="x" href="${FEEDBACK.x}" target="_blank" rel="noopener">Xに書く</a><button>ゲームに戻る</button></p></div>`;
      return;
    }
    if (!rated()) keep('skip');
    this.isOpen = false;
    this.root.hidden = true;
    this.onToggle(false);
    this.then();
  }
}
