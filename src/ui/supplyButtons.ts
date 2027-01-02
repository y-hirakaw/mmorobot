import type { Game } from '../core/game';
import { SUPPLY_IDS, supplyDef } from '../core/supplies';

/** 消耗品のボタン。持っている物だけを、残りの数と一緒に出す */
export class SupplyButtons {
  onPress = (_i: number) => {};
  private readonly root = document.createElement('div');
  private readonly items: HTMLButtonElement[];

  constructor(app: HTMLElement) {
    this.root.className = 'hud supply-bar';
    this.items = SUPPLY_IDS.map((id, i) => {
      const b = document.createElement('button');
      b.innerHTML = `<small>${i + 5}</small><span>${supplyDef(id).name}</span><b></b><u></u><i></i>`;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.onPress(i);
      });
      return b;
    });
    this.root.append(...this.items);
    app.append(this.root);
  }

  update(g: Game) {
    SUPPLY_IDS.forEach((id, i) => {
      const b = this.items[i];
      const n = g.inv.cargo.supplies[id] ?? 0;
      b.hidden = !n || !!g.world.safe;
      const text = `×${n}`;
      const num = b.querySelector('b')!;
      const wait = g.supplyWait[id] ?? 0;
      const left = b.querySelector('u')!;
      const sec = wait > 0 ? String(Math.ceil(wait)) : '';
      if (left.textContent !== sec) left.textContent = sec;
      if (wait > 0) b.querySelector('i')!.style.setProperty('--p', (1 - wait / supplyDef(id).cooldown).toFixed(3));
      if (num.textContent !== text) num.textContent = text;
      b.classList.toggle('dry', wait > 0);
      // 傷んだときだけ目立たせる
      b.classList.toggle('want', supplyDef(id).heal ? g.player.hp < g.player.maxHp * 0.4 : g.player.overheated);
    });
  }
}
