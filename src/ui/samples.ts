import type { Sample } from '../core/ascendTrial';

/** 上位タイプになる所の試しのページで、どの保存から始めるかを選ぶ窓。右上の「試し」で、いつでも開ける */
export class Samples {
  isOpen = false;
  onToggle = (_open: boolean) => {};
  onPick = (_s: Sample) => {};
  private readonly root = document.createElement('div');

  constructor(app: HTMLElement, private readonly list: Sample[]) {
    this.root.className = 'tower samples';
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', '試しに使う保存');
    this.root.innerHTML = `<section><header><h2>上位タイプになる所の試し</h2><button data-i="-1">閉じる</button></header>
      <p>始める保存を選んでください。塔の前に立ちます。ふだんの記録には触りません。</p>
      <ul>${list.map((s, i) => `<li><button data-i="${i}"><b>${s.name}</b><small>${s.note}</small></button></li>`).join('')}</ul></section>`;
    app.append(this.root);
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'wheel'] as const) this.root.addEventListener(t, (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b) return;
      this.show(false);
      const s = this.list[Number(b.dataset.i)];
      if (s) this.onPick(s);
    });
    addEventListener('keydown', (e) => {
      if (!this.isOpen) return;
      e.stopImmediatePropagation();
      if (e.code === 'Escape') this.show(false);
    }, true);
  }

  show(open: boolean) {
    this.isOpen = open;
    this.root.hidden = !open;
    this.onToggle(open);
  }
}
