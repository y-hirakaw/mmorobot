import './style.css';
import './skin.css';
import { hangSkin } from './ui/skin';
hangSkin();
import * as THREE from 'three';
import { itemDef, startBody, startPicks, type ItemId } from './core/inventory';
import itemData from './data/items';
import { Outfitter } from './ui/outfitter';
import { Booth, spin } from './view/booth';
import { buildStatue, outfitOfPicks } from './view/machine';
import { Painter } from './view/painter';

/** 装備をすべて自由に試着できるページ。ゲームの持ち物とは別 */
const app = document.getElementById('app')!;
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true;
app.append(renderer.domElement);
const painter = new Painter(renderer);
const booth = new Booth();
const ids = Object.keys(itemData) as ItemId[];
const ui = new Outfitter(app, startBody(), startPicks(), {
  title: '機体づくり', lead: '', finish: 'copy', pool: (s) => ids.filter((i) => itemDef(i).slot === s),
});

// 動きがあったときだけ描く。大きさの変化に寄せるため、少しの間は続ける
let left = 0;
function redraw(frames = 1) {
  const idle = left === 0;
  left = Math.max(left, frames);
  if (idle) requestAnimationFrame(tick);
}
function tick() {
  booth.render(renderer, painter, ui.window.getBoundingClientRect());
  if (--left > 0) requestAnimationFrame(tick);
}
ui.onDress = () => {
  booth.show(buildStatue(ui.body, outfitOfPicks(ui.picks), ui.aim));
  redraw(20);
};
spin(ui.window, booth, redraw);
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  redraw();
}
addEventListener('resize', resize);
resize();
ui.onDress();
