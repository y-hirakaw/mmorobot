import { artShort, type ArtId } from '../core/arts';
import { drillOf, type Step } from '../core/guide';

/** スキルの練習の文は、タイプと、持ち込んだ番号で決まる */
const drillText = (d: NonNullable<ReturnType<typeof drillOf>>) => ({ head: d.head, touch: `${d.lead}「${artShort(d.art as ArtId)}」を押す`, keys: `${d.lead} ${d.at + 1} を押す` });

/** 案内の文。左が指、右がキーボード */
const TEXT: Record<Exclude<Step, 'drill1' | 'drill2'>, { head: string; touch: string; keys: string }> = {
  move: { head: '前へ進む', touch: '画面の左半分をなぞる', keys: 'W を押す。Shift で加速' },
  tear: { head: '砲の付いた腕をもぐ', touch: '「攻撃」を押し続ける。狙いは自動で合う', keys: 'J かクリックを押し続ける。狙いは自動で合う' },
  pick: { head: 'もいだ腕を拾う', touch: '光の柱まで進む', keys: '光の柱まで進む' },
  home: { head: '腕をコロニーへ持ち帰る', touch: '後ろの光の柱「コロニー カスミ」へ入る', keys: '後ろの光の柱「コロニー カスミ」へ入る' },
  equip: { head: '腕を自分に付ける', touch: '「メニューを開く」→ 左腕 → 装備する', keys: 'Tab でメニュー → 左腕 → 装備する' },
};

export class GuideView {
  onSkip = () => {};
  private readonly root = document.createElement('div');
  private step: Step | null = null;

  constructor(app: HTMLElement) {
    this.root.className = 'hud guide';
    this.root.hidden = true;
    this.root.setAttribute('aria-live', 'polite');
    app.append(this.root);
    this.root.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('button')) this.onSkip();
    });
  }

  show(step: Step | null, n: number, all: number, drill: ReturnType<typeof drillOf>) {
    this.step = step;
    this.root.hidden = !step;
    // 押す所を光らせるために、いまの段を画面全体に知らせる
    document.body.dataset.guide = step ?? '';
    for (const b of document.querySelectorAll<HTMLElement>('.art-bar button')) b.classList.toggle('try', !!drill && b.dataset.art === drill.art);
    if (!step) return;
    const t = drill ? drillText(drill) : TEXT[step as keyof typeof TEXT];
    this.root.innerHTML = `<div><small>${n + 1} / ${all}</small><b>${t.head}</b><button>案内を消す</button><span class="for-touch">${t.touch}</span><span class="for-keys">${t.keys}</span></div>`;
    const box = this.root.firstElementChild!;
    box.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
  }

  get now() {
    return this.step;
  }
}
