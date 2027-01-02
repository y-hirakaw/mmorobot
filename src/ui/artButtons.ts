import { artDef, artLevel, artShort, type ArtId } from '../core/arts';
import { storeMax, whyNot } from '../core/cast';
import { figures } from '../core/tune';
import type { Game } from '../core/game';
import { edged } from './skin';
import { SCHOOL } from '../view/artView';

/** スキルのボタン。待ち時間は、下の細いゲージと、その右横の小さい秒で見せる */
export class ArtButtons {
  onPress = (_i: number) => {};
  private readonly root = document.createElement('div');
  private readonly items: { b: HTMLButtonElement; name: HTMLElement; veil: HTMLElement; left: HTMLElement; why: HTMLElement; id: ArtId | null | undefined }[] = [];

  constructor(app: HTMLElement) {
    this.root.className = 'hud art-bar';
    for (let i = 0; i < 4; i++) {
      const b = document.createElement('button');
      b.innerHTML = `<i></i><small>${i + 1}</small><span></span><u></u><em></em>`;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.onPress(i);
      });
      this.root.append(b);
      this.items.push({ b, name: b.querySelector('span')!, veil: b.querySelector('i')!, left: b.querySelector('u')!, why: b.querySelector('em')!, id: undefined });
    }
    app.append(this.root);
  }

  update(g: Game) {
    this.items.forEach((k, i) => {
      const id = g.inv.arts.set[i];
      if (k.id !== id) {
        k.id = id;
        k.b.hidden = !id;
        if (id) {
          k.name.textContent = artShort(id);
          k.b.classList.toggle('long', artShort(id).length > 3);
          k.b.dataset.art = id;
          k.b.style.setProperty('--fc', edged(SCHOOL[artDef(id).school][0]));
          k.b.style.setProperty('--c', SCHOOL[artDef(id).school][0]);
          k.b.setAttribute('aria-label', `スキル ${artDef(id).name}`);
        }
      }
      if (!id) return;
      const wait = g.casting.wait[id] ?? 0;
      const all = figures(g.stats, id, artLevel(g.inv.arts, id) || 1).cooldown;
      k.veil.style.setProperty('--p', (1 - Math.min(1, wait / all)).toFixed(3));
      const text = wait > 0 ? String(Math.ceil(wait)) : '';
      if (k.left.textContent !== text) k.left.textContent = text;
      // 使えるようになった瞬間に、1度だけ光らせる
      if (k.b.classList.contains('cool') && wait <= 0) k.b.animate([{ filter: 'brightness(3)' }, { filter: 'none' }], { duration: 420, easing: 'ease-out' });
      k.b.classList.toggle('cool', wait > 0);
      const lack = wait > 0 ? null : whyNot(g, id);
      const why = lack === 'energy' ? 'EN不足' : lack === 'blade' ? '要 近接' : lack === 'tempo' ? '調子不足' : lack === 'star' ? '星なし' : '';
      if (k.why.textContent !== why) k.why.textContent = why;
      // 倍返しは、溜まった力をボタンの下の帯で見せる
      if (id === 'release') k.b.style.setProperty('--store', String(Math.min(1, g.casting.store / storeMax(g))));
      k.b.classList.toggle('charged', id === 'release' && g.casting.store > storeMax(g) * 0.95);
      k.b.classList.toggle('dry', !!why);
    });
  }
}
