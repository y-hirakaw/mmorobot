import * as THREE from 'three';
import { choked } from '../core/arms/choke';
import { partPos, type Enemy } from '../core/enemy';
import type { Game } from '../core/game';
import { toWorld, vec } from '../core/math';
import playerCfg from '../data/player.json';

/** 狙う敵が居ないときに、輪を出す距離（m） */
const FAR = 45;
/** 輪の半径の下限と上限（画面の点）。部位の印と重ならず、画面をふさがない大きさに収める */
const SIZE = [30, 130];
/** 弾は四角く散るので、角まで入る広さにする */
const CORNER = 1.3;

/** すぼめ散弾の、いまの散りを示す4つの弧。弾の散る広さに合わせて開き、止まると閉じる */
export class SpreadMark {
  private readonly el = document.createElement('div');
  private readonly v = new THREE.Vector3();

  constructor(app: HTMLElement) {
    this.el.className = 'spread';
    this.el.setAttribute('aria-hidden', 'true');
    this.el.innerHTML = '<i></i><i></i><i></i><i></i>';
    this.el.hidden = true;
    app.append(this.el);
  }

  update(g: Game, target: Enemy | null, cam: THREE.PerspectiveCamera) {
    const w = g.stats.armR;
    const on = !!w.choke && !g.world.safe && !g.foot && g.player.down <= 0 && !g.duel;
    this.el.hidden = !on;
    if (!on) return;
    const p = g.player;
    const at = target ? partPos(target, g.lock.part) : toWorld(vec(p.pos.x, p.pos.y + playerCfg.eyeHeight, p.pos.z), p.yaw, vec(0, Math.sin(p.pitch) * FAR, Math.cos(p.pitch) * FAR));
    const d = Math.hypot(at.x - p.pos.x, at.z - p.pos.z);
    this.v.set(at.x, at.y, at.z);
    const eye = this.v.distanceTo(cam.position);
    this.v.project(cam);
    if (this.v.z >= 1) return void (this.el.hidden = true);
    const r = (CORNER * choked(w, g.tight).spread * d * innerHeight) / (2 * Math.tan((cam.fov * Math.PI) / 360) * eye);
    // 遠くて小さいときも、開き具合の違いは見えるようにする
    const size = Math.min(SIZE[1], Math.max(SIZE[0] * (1 + 0.9 * (1 - g.tight)), r));
    this.el.style.translate = `${((this.v.x + 1) / 2) * innerWidth}px ${((1 - this.v.y) / 2) * innerHeight}px`;
    this.el.style.setProperty('--r', `${size.toFixed(1)}px`);
    this.el.classList.toggle('tight', g.tight >= 1);
  }
}
