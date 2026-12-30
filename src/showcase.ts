import * as THREE from 'three';
import { buildPerson } from './view/evolvedModel';
import { asActor } from './view/layers';
import { Painter } from './view/painter';

/** 1体分。human は背景の色を変えるための区別 */
export interface Exhibit {
  name: string;
  human: boolean;
  build: () => THREE.Group;
}

// 1つの描画先で全員を描き、それぞれの枠へ写す
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true;
const painter = new Painter(renderer);
painter.cellScale = 0.62;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 900);
camera.layers.enableAll();
scene.add(camera);
const sun = new THREE.DirectionalLight('#ffe9bd', 2.8);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.normalBias = 0.05;
sun.shadow.bias = -0.001;
const sky = new THREE.HemisphereLight('#cfd3b0', '#6b5140', 1.7);
sun.layers.enableAll();
sky.layers.enableAll();
const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: '#8a7850' }));
floor.receiveShadow = true;
scene.add(sun, sun.target, sky, floor);

interface View { model: THREE.Group; canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; angle: number; r: number; mid: number; human: boolean }

function draw(v: View) {
  const w = Math.round(v.canvas.clientWidth * Math.min(devicePixelRatio, 2));
  const h = Math.round(v.canvas.clientHeight * Math.min(devicePixelRatio, 2));
  if (!w || !h) return;
  if (v.canvas.width !== w || v.canvas.height !== h) {
    v.canvas.width = w;
    v.canvas.height = h;
  }
  const size = renderer.getSize(new THREE.Vector2());
  if (size.x !== w || size.y !== h) renderer.setSize(w, h, false);
  const far = (v.r * 1.3) / Math.tan((15 * Math.PI) / 180);
  const tone = v.human ? '#a8b7a6' : '#bdb089';
  scene.background = new THREE.Color(tone);
  scene.fog = new THREE.Fog(tone, far * 1.02, far * 3.2);
  floor.scale.setScalar(v.r * 14);
  (floor.material as THREE.MeshToonMaterial).color.set(v.human ? '#8c9478' : '#8a7850');
  camera.aspect = w / h;
  camera.near = far * 0.02;
  camera.far = far * 20;
  camera.position.set(Math.sin(v.angle) * far * 0.97, v.mid + far * 0.24, Math.cos(v.angle) * far * 0.97);
  camera.lookAt(0, v.mid, 0);
  camera.updateProjectionMatrix();
  // 光はカメラと一緒に回し、どの向きでも形が見えるようにする
  sun.position.set(Math.sin(v.angle + 0.8) * v.r * 3, v.r * 4.4, Math.cos(v.angle + 0.8) * v.r * 3);
  const c = sun.shadow.camera;
  c.left = c.bottom = -v.r * 1.7;
  c.right = c.top = v.r * 1.7;
  c.far = v.r * 12;
  c.updateProjectionMatrix();
  scene.add(v.model);
  painter.render(scene, camera);
  scene.remove(v.model);
  v.ctx.drawImage(renderer.domElement, 0, 0);
}

/** root の中の article を順に見て、canvas に機体を描く。選んだ番号を下の帯に集める */
export function exhibit(root: HTMLElement, list: Exhibit[]) {
  const views = [...root.querySelectorAll<HTMLElement>('article')].map((el, i): View => {
    const c = list[i];
    const model = c.build();
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const tall = Math.max(bounds.max.y, 1.0);
    const r = Math.max(size.x, size.z, tall, 1.5) * 0.52;
    // 人は、機体の脇の少し奥に立たせる
    const person = buildPerson();
    person.position.set(r * 0.7, 0, -r * 0.8);
    model.add(person);
    asActor(model);
    const canvas = el.querySelector('canvas')!;
    const v: View = { model, canvas, ctx: canvas.getContext('2d')!, angle: 0.6, r, mid: Math.max(tall * 0.48, 0.5), human: c.human };
    let last: number | null = null;
    canvas.addEventListener('pointerdown', (e) => {
      last = e.clientX;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (last === null) return;
      v.angle -= (e.clientX - last) * 0.012;
      last = e.clientX;
      requestAnimationFrame(() => draw(v));
    });
    for (const t of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(t, () => (last = null));
    return v;
  });
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) draw(views[Number((e.target.closest('article') as HTMLElement).dataset.i)]);
  }, { rootMargin: '300px' });
  views.forEach((v) => seen.observe(v.canvas));
  addEventListener('resize', () => views.forEach(draw));

  // 遊んでいる間は後ろ姿を見るので、全員を後ろ向きにして比べられるようにする
  const turn = root.querySelector<HTMLButtonElement>('[data-turn]');
  let back = false;
  turn?.addEventListener('click', () => {
    back = !back;
    turn.textContent = back ? '前から見る' : '後ろから見る';
    for (const v of views) {
      v.angle = back ? Math.PI + 0.35 : 0.6;
      draw(v);
    }
  });

  const chosen = new Set<number>();
  const picked = document.getElementById('picked')!;
  const copy = document.getElementById('copy') as HTMLButtonElement;
  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('article button');
    if (!b) return;
    const a = b.closest('article')!;
    const n = Number(a.dataset.i) + 1;
    if (chosen.has(n)) chosen.delete(n);
    else chosen.add(n);
    a.classList.toggle('on', chosen.has(n));
    b.setAttribute('aria-pressed', String(chosen.has(n)));
    const order = [...chosen].sort((x, y) => x - y);
    picked.textContent = order.length ? order.map((k) => `${k} ${list[k - 1].name}`).join('、') : '気に入った番号を選んでください';
    copy.disabled = !order.length;
    copy.textContent = '番号をコピー';
  });
  copy.addEventListener('click', () => {
    navigator.clipboard.writeText(`気に入った機体: ${picked.textContent}`).then(() => (copy.textContent = 'コピーしました'), () => (copy.textContent = 'コピーできませんでした'));
  });
}
