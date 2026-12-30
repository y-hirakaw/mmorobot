import './style.css';
import './workshop.css';
import * as THREE from 'three';
import { BODY_KEYS, BODY_OPTIONS, createInventory, equipped, itemDef, SLOTS, startBody, type Body, type ItemId, type Slot } from './core/inventory';
import itemData from './data/items.json';
import { bodyPicker } from './ui/bodyPicker';
import { SLOT_NAME } from './ui/garage';
import { Booth, spin } from './view/booth';
import { buildStatue } from './view/machine';
import { Painter } from './view/painter';

/** 装備をすべて自由に試着できるページ。ゲームの持ち物とは別 */
const app = document.getElementById('workshop')!;
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true;
app.append(renderer.domElement);
const painter = new Painter(renderer);
const booth = new Booth();
const root = document.createElement('section');
root.className = 'garage';
root.innerHTML = '<div class="bay" aria-label="機体。横になぞると回る"></div><div class="panel"></div>';
app.append(root);
const [bay, panel] = root.children as unknown as [HTMLElement, HTMLElement];

const ids = Object.keys(itemData) as ItemId[];
const of = (s: Slot) => ids.filter((i) => itemDef(i).slot === s);
const EMPTY = 'none';
let body: Body = startBody();
const first = createInventory();
let worn: Record<Slot, ItemId | typeof EMPTY> = Object.fromEntries(SLOTS.map((s) => [s, equipped(first, s)?.item ?? EMPTY])) as Record<Slot, ItemId | typeof EMPTY>;
let slot: Slot | 'body' = 'body';
let note = '';
let aim = false;

const nameOf = (s: Slot) => (worn[s] === EMPTY ? 'なし' : itemDef(worn[s] as ItemId).name);
const paint = () => booth.render(renderer, painter, bay.getBoundingClientRect());
let queued = false;
/** 動きがあったときだけ描く */
function redraw() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    paint();
  });
}
function dress() {
  booth.show(buildStatue(body, Object.fromEntries(SLOTS.map((s) => [s, worn[s] === EMPTY ? undefined : itemDef(worn[s] as ItemId).gear])), aim));
  // 大きさの変化に寄せるため、少しの間描き続ける
  let n = 20;
  const step = () => {
    paint();
    if (n-- > 0) requestAnimationFrame(step);
  };
  step();
}
function draw() {
  const items = slot === 'body' ? [] : [...(of(slot).some((i) => !itemDef(i).gear) ? [] : [EMPTY]), ...of(slot)];
  panel.innerHTML = `
    <header><h2>機体づくり</h2><button data-do="aim" aria-pressed="${aim}">${aim ? '下ろす' : '構える'}</button><button data-do="random">おまかせ</button></header>
    <nav><button data-do="slot" data-arg="body" aria-pressed="${slot === 'body'}">素体<small>顔・体・足</small></button>${SLOTS.map((s) => `<button data-do="slot" data-arg="${s}" aria-pressed="${s === slot}">${SLOT_NAME[s]}<small>${nameOf(s)}</small></button>`).join('')}</nav>
    ${slot === 'body' ? bodyPicker(body) : `<div class="wear">${items.map((i) => `<button data-do="wear" data-arg="${i}" aria-pressed="${worn[slot as Slot] === i}"><b>${i === EMPTY ? 'なし' : itemDef(i as ItemId).name}</b><small>${i === EMPTY ? '素体のまま' : itemDef(i as ItemId).desc}</small></button>`).join('')}</div>`}
    <button class="copy" data-do="copy">${note || 'この組み合わせをコピー'}</button>`;
}
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];
root.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-do]');
  if (!b) return;
  const { do: what, arg = '' } = b.dataset;
  note = '';
  if (what === 'slot') {
    slot = arg as Slot | 'body';
  } else if (what === 'body') {
    body = { ...body, [b.dataset.body!]: arg };
    dress();
  } else if (what === 'wear') {
    worn = { ...worn, [slot]: arg };
    dress();
  } else if (what === 'aim') {
    aim = !aim;
    dress();
  } else if (what === 'random') {
    body = Object.fromEntries(BODY_KEYS.map((k) => [k, pick(Object.keys(BODY_OPTIONS[k]))])) as unknown as Body;
    worn = Object.fromEntries(SLOTS.map((s) => [s, pick([...of(s)])])) as typeof worn;
    dress();
  } else if (what === 'copy') {
    const text = `素体: ${BODY_KEYS.map((k) => BODY_OPTIONS[k][body[k]]).join('・')}\n装備: ${SLOTS.map((s) => `${SLOT_NAME[s]}=${nameOf(s)}`).join('、')}`;
    navigator.clipboard.writeText(text).then(() => (note = 'コピーしました'), () => (note = 'コピーできませんでした')).then(draw);
    return;
  }
  draw();
});
spin(bay, booth, redraw);
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  redraw();
}
addEventListener('resize', resize);
draw();
resize();
dress();
