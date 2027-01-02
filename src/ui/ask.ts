/** 進む前に、はいかいいえを聞く小さな窓。開いている間は、ゲームの操作を受け付けない */
export class Ask {
  isOpen = false;
  onToggle = (_open: boolean) => {};
  private readonly root = document.createElement('div');
  private yes = () => {};
  /** 読んで閉じるだけの案内か。どう閉じても先へ進む */
  private only = false;

  constructor(app: HTMLElement) {
    this.root.className = 'ask';
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    app.append(this.root);
    for (const t of ['pointerdown', 'pointermove', 'pointerup'] as const) this.root.addEventListener(t, (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (b) this.done('yes' in b.dataset);
    });
    // 上昇や攻撃を押したまま入っても勝手に決まらないよう、決めるキーは Enter と R だけにする
    addEventListener('keydown', (e) => {
      if (!this.isOpen) return;
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (e.code === 'Enter' || e.code === 'KeyR') this.done(true);
      else if (e.code === 'Escape') this.done(false);
      else if (e.code !== 'Tab') return;
      if (e.code !== 'Tab') e.preventDefault();
    }, true);
  }

  open(place: string, text: string, yes: () => void, go = '入る', stop = 'やめる') {
    this.yes = yes;
    this.only = !stop;
    this.isOpen = true;
    this.root.setAttribute('aria-label', text);
    this.root.innerHTML = `<div><small>${place}</small><h2>${text.replace(/。(?=.)/g, '。<br>')}</h2><p>${stop ? `<button data-no>${stop}<kbd>Esc</kbd></button>` : ''}<button data-yes>${go}<kbd>R</kbd></button></p></div>`;
    this.root.classList.toggle('long', !stop);
    this.root.hidden = false;
    this.onToggle(true);
  }

  private done(ok: boolean) {
    this.isOpen = false;
    this.root.hidden = true;
    this.onToggle(false);
    if (ok || this.only) this.yes();
  }
}
