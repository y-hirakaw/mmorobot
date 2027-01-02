import cfg from '../data/kanade.json';
import type { ArtId } from '../core/arts';
import { stepOf } from '../core/kanade';
import type { Game } from '../core/game';
import { MARKS } from './marks';

/** スキルのボタンに、技の形の絵を入れる。1本の線、輪、前への束、四方からの交差 */
export function addMarks(bar: Element, set: (ArtId | null)[]) {
  [...bar.querySelectorAll('button')].forEach((b, i) => {
    const id = set[i];
    b.querySelector('svg')?.remove();
    if (id) b.querySelector('span')!.insertAdjacentHTML('beforebegin', `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${MARKS[id]}"/></svg>`);
  });
}

/** 調子の表示。スキルのボタンのすぐ上に、3つに分かれた細い帯を1本だけ出す。1つ埋まると1段 */
export class TempoMeter {
  private readonly root = document.createElement('div');
  private readonly bars: HTMLElement[];
  private key = '';

  constructor(bar: Element) {
    this.root.className = 'tempo';
    this.root.setAttribute('role', 'img');
    this.root.innerHTML = `<small>調子</small>${cfg.tempo.steps.map(() => '<i><b></b></i>').join('')}`;
    this.bars = [...this.root.querySelectorAll('b')];
    bar.append(this.root);
  }

  update(g: Game) {
    const k = g.kanade;
    this.root.style.display = k ? '' : 'none';
    if (!k) return;
    const n = stepOf(k);
    const [a, b, c] = cfg.tempo.steps;
    const fill = [[0, a], [a, b], [b, c]].map(([from, to]) => Math.round(Math.min(1, Math.max(0, (k.tempo - from) / (to - from))) * 40) / 40);
    const key = `${n}|${fill}|${k.hold <= 0}`;
    if (key === this.key) return;
    if (n > Number(this.key.split('|')[0] || 0)) this.bars[n - 1].animate([{ filter: 'brightness(2.4)' }, { filter: 'none' }], { duration: 360, easing: 'ease-out' });
    this.key = key;
    this.root.setAttribute('aria-label', `調子 ${n}段`);
    this.root.classList.toggle('falling', k.hold <= 0);
    this.bars.forEach((e, i) => {
      e.style.scale = `${fill[i]} 1`;
      e.classList.toggle('on', i < n);
    });
  }
}
