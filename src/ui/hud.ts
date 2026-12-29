import cfg from '../data/player.json';
import type { Player } from '../core/player';

export class Hud {
  onView = () => {};
  private readonly root = document.createElement('div');
  private readonly energy: HTMLElement;
  private readonly speed: HTMLElement;

  constructor(app: HTMLElement) {
    this.root.className = 'hud';
    this.root.innerHTML = `
      <div class="menu"><button data-a="view">視点</button></div>
      <p class="help keys">WASD 移動　Shift ブースト　Space 上昇<br>矢印・ドラッグ 視点　V 視点切替</p>
      <p class="help fingers">左半分をなぞって移動、右半分で視点</p>
      <div class="status">
        <div class="speed"><b>0</b> km/h</div>
        <div class="bar energy"><i></i></div>
      </div>`;
    app.append(this.root);
    this.energy = this.root.querySelector('.energy')!;
    this.speed = this.root.querySelector('.speed b')!;
    const view = this.root.querySelector<HTMLButtonElement>('[data-a=view]')!;
    view.addEventListener('click', () => {
      view.blur();
      this.onView();
    });
  }

  update(p: Player) {
    this.speed.textContent = String(Math.round(Math.hypot(p.vel.x, p.vel.y, p.vel.z) * 3.6));
    (this.energy.firstElementChild as HTMLElement).style.scale = `${p.energy / cfg.energy.max} 1`;
    this.energy.classList.toggle('hot', p.overheated);
  }
}
