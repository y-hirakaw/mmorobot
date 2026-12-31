import { artDef, artShort, type ArtId } from '../core/arts';
import { storeMax, whyNot } from '../core/cast';
import { figures } from '../core/tune';
import type { Game } from '../core/game';
import { edged } from './skin';
import { SCHOOL } from '../view/artView';

/** スキルのボタン。待ち時間を暗い幕の高さで見せる */
export class ArtButtons {
  onPress = (_i: number) => {};
  private readonly root = document.createElement('div');
  private readonly items: { b: HTMLButtonElement; name: HTMLElement; veil: HTMLElement; id: ArtId | null | undefined }[] = [];

  constructor(app: HTMLElement) {
    this.root.className = 'hud art-bar';
    for (let i = 0; i < 4; i++) {
      const b = document.createElement('button');
      b.innerHTML = `<i></i><small>${i + 1}</small><span></span>`;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.onPress(i);
      });
      this.root.append(b);
      this.items.push({ b, name: b.querySelector('span')!, veil: b.querySelector('i')!, id: undefined });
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
      k.veil.style.scale = `1 ${Math.min(1, (g.casting.wait[id] ?? 0) / figures(g.stats, id, 1).cooldown)}`;
      // 倍返しは、溜まった力をボタンの下の帯で見せる
      if (id === 'release') k.b.style.setProperty('--store', String(Math.min(1, g.casting.store / storeMax(g))));
      k.b.classList.toggle('charged', id === 'release' && g.casting.store > storeMax(g) * 0.95);
      k.b.classList.toggle('dry', ['energy', 'blade'].includes(whyNot(g, id) ?? ''));
    });
  }
}
