import { HUMAN_KEYS, HUMAN_OPTIONS, randomHuman, type Human } from '../core/human';

const LABEL: Record<keyof Human, string> = { shape: '体つき', hair: '髪型', eyes: '目', tint: '髪の色', skin: '肌の色', wear: '服', cloth: '服の色' };

/** 乗り手の見た目を選ぶ画面。初めて機体を降りるときと、第1話の前と、一覧から開く */
export class Mirror {
  readonly window = document.createElement('div');
  onDress = () => {};
  onDone = () => {};
  /** 顔を大きく見せるか */
  close = true;
  private readonly root = document.createElement('section');
  private readonly panel = document.createElement('div');

  constructor(app: HTMLElement, public human: Human, private readonly title: string, private readonly lead: string) {
    this.root.className = 'garage outfitter mirror';
    this.root.setAttribute('aria-label', title);
    this.window.className = 'bay';
    this.window.setAttribute('aria-label', '乗り手。横になぞると回る');
    this.panel.className = 'panel';
    this.root.append(this.window, this.panel);
    app.append(this.root);
    for (const t of ['pointerdown', 'pointermove', 'pointerup'] as const) this.root.addEventListener(t, (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-do]');
      if (!b) return;
      const { do: what, key, arg } = b.dataset;
      if (what === 'done') return this.onDone();
      if (what === 'random') this.human = randomHuman();
      if (what === 'close') this.close = !this.close;
      if (what === 'set') {
        this.human = { ...this.human, [key!]: arg };
        // 服を選ぶときは全身、顔まわりを選ぶときは顔を見せる
        this.close = key !== 'wear' && key !== 'cloth' && key !== 'shape';
      }
      this.draw();
      this.panel.querySelector<HTMLElement>(what === 'set' ? `[data-key="${key}"][data-arg="${arg}"]` : `[data-do="${what}"]`)?.focus({ preventScroll: true });
      this.onDress();
    });
    this.draw();
  }

  remove() {
    this.root.remove();
  }

  private draw() {
    const top = this.panel.scrollTop;
    this.panel.innerHTML = `<header><h2>${this.title}</h2><button data-do="close">${this.close ? '全身' : '顔'}を見る</button><button data-do="random">おまかせ</button></header>
      <p>${this.lead}</p>
      ${HUMAN_KEYS.map((k) => `<h3 class="sub">${LABEL[k]}</h3><div class="picks">${Object.entries(HUMAN_OPTIONS[k]).map(([v, o]) => `<button data-do="set" data-key="${k}" data-arg="${v}" aria-pressed="${this.human[k] === v}">${o.color ? `<i style="background:${o.color}"></i>` : ''}${o.name}</button>`).join('')}</div>`).join('')}
      <footer><button class="go" data-do="done">この見た目にする</button></footer>`;
    this.panel.scrollTop = top;
  }
}
