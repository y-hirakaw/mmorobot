import * as THREE from 'three';
import { makeRng } from '../../core/math';
import { dispose } from '../debris';
import { asActor, GLOW } from '../layers';
import { armor, axle, box, paint, solid, toon } from '../shapes';
import type { StorySet } from './film';
import type { Human } from '../../core/human';
import { HumanView } from '../human';

/** 画面の中のゲーム。横に1機、荒野に立っている。turn でこちらを向き、noise で乱れる */
class Screen {
  readonly texture: THREE.CanvasTexture;
  turn = 0;
  noise = 0;
  private readonly c: CanvasRenderingContext2D;
  constructor() {
    const k = document.createElement('canvas');
    k.width = 192;
    k.height = 108;
    this.c = k.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(k);
    this.texture.magFilter = THREE.NearestFilter;
    this.texture.colorSpace = THREE.SRGBColorSpace;
  }
  draw(time: number) {
    const { c } = this;
    const fill = (color: string, x: number, y: number, w: number, h: number) => {
      c.fillStyle = color;
      c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    fill('#e8a35c', 0, 0, 192, 108);
    fill('#f3c98a', 0, 34, 192, 26);
    fill('#fff0c8', 128, 24, 16, 16);
    for (let i = 0; i < 9; i++) fill('#a8693f', i * 26 - 6, 60 - ((i * 37) % 22), 15, 40);
    fill('#7a4a30', 0, 60, 192, 48);
    // 機体。横向きから正面へ、幅と目の位置を変える
    const t = this.turn;
    const x = 96;
    const sway = Math.sin(time * 1.6) * (1 - t);
    const wide = 12 + 14 * t;
    const dark = '#26242b';
    const edge = '#4a4650';
    fill(dark, x - wide * 0.55 - 4 * t, 70, 8, 26);
    fill(dark, x + wide * 0.55 - 5 + 4 * t, 70, 8, 26);
    fill(dark, x - wide * 0.7, 40 + sway, wide * 1.4, 32);
    fill(edge, x - wide * 0.7, 40 + sway, wide * 1.4, 3);
    fill(dark, x - wide, 40 + sway, 7, 30);
    fill(dark, x + wide - 6, 40 + sway, 7, 30);
    fill(edge, x + wide - 6 + 2, 58 + sway, 30 * (1 - t) + 3, 4);
    fill(dark, x - 6, 28 + sway, 13, 12);
    const eye = '#ff4438';
    if (t > 0.5) {
      fill(eye, x - 4, 33, 3, 3);
      fill(eye, x + 2, 33, 3, 3);
    } else fill(eye, x + 4, 33 + sway, 3, 2);
    // 計器
    if (t < 0.9) {
      fill('#fff', 8, 98, 60, 4);
      fill('#5ad1c0', 8, 98, 46, 4);
      fill('#fff', 150, 8, 34, 2);
      fill('#fff', 150, 13, 24, 2);
      c.strokeStyle = '#ffffffb0';
      c.strokeRect(70.5, 26.5, 52, 52);
    }
    for (let i = 0; i < 26 * this.noise; i++) {
      const y = Math.random() * 108;
      const h = 1 + Math.random() * 7;
      c.drawImage(c.canvas, 0, y, 192, h, (Math.random() - 0.5) * 60 * this.noise, y, 192, h);
      if (Math.random() < 0.3) fill(['#5ad1c0', '#ff4438', '#ffffff'][i % 3], Math.random() * 192, y, 30, 1);
    }
    this.texture.needsUpdate = true;
  }
}

/** 2027年の部屋。灯りは画面と窓だけ。机に鏡餅が載っている */
export function buildRoom(human: Human): StorySet {
  const rng = makeRng(2027);
  const scene = new THREE.Scene();
  const night = new THREE.Color('#0d1424');
  scene.background = night;
  scene.fog = new THREE.Fog(night, 30, 140);
  const g: THREE.BufferGeometry[] = [];
  const lit: THREE.BufferGeometry[] = [];
  const WALL = '#5d6074';
  // 部屋は 3.6 x 4.2m。奥（-Z）の壁に机、左の壁に窓
  g.push(box('#6b4f3a', 3.6, 0.1, 4.2, 0, -0.05, 0), box(WALL, 3.6, 2.5, 0.1, 0, 1.25, -2.1), box(WALL, 0.1, 2.5, 4.2, 1.8, 1.25, 0), box('#4a4c5c', 3.6, 0.1, 4.2, 0, 2.55, 0));
  for (let i = 1; i < 6; i++) g.push(box('#5d4432', 3.6, 0.004, 0.02, 0, 0.003, -2.1 + i * 0.7));
  // 窓のある壁
  g.push(box(WALL, 0.1, 0.85, 4.2, -1.8, 0.425, 0), box(WALL, 0.1, 0.4, 4.2, -1.8, 2.3, 0), box(WALL, 0.1, 1.3, 1.7, -1.8, 1.5, 1.25), box(WALL, 0.1, 1.3, 0.35, -1.8, 1.5, -1.92));
  for (const z of [-1.75, -0.67, 0.4]) g.push(box('#c9c6ba', 0.08, 1.3, 0.05, -1.77, 1.5, z));
  g.push(box('#c9c6ba', 0.14, 0.05, 2.25, -1.75, 0.86, -0.67), box('#c9c6ba', 0.1, 0.05, 2.25, -1.77, 2.13, -0.67));
  for (let i = 0; i < 5; i++) g.push(box(i % 2 ? '#3d4a68' : '#48567a', 0.09, 1.5, 0.09, -1.7, 1.42, 0.45 + i * 0.09));
  // 机と画面
  g.push(box('#8a6a4c', 1.7, 0.04, 0.72, 0.1, 0.72, -1.68), ...[-0.7, 0.9].map((x) => box('#33363e', 0.05, 0.7, 0.6, x, 0.35, -1.68)));
  g.push(armor('#1b1d23', 0.98, 0.58, 0.04, 0, 1.14, -1.9), box('#1b1d23', 0.06, 0.16, 0.06, 0, 0.82, -1.92), box('#1b1d23', 0.3, 0.015, 0.2, 0, 0.75, -1.9));
  g.push(armor('#2a2d36', 0.46, 0.025, 0.15, -0.02, 0.755, -1.5), box('#16181d', 0.2, 0.42, 0.42, 0.78, 0.95, -1.74));
  for (let i = 0; i < 4; i++) g.push(box('#5a5f70', 0.41, 0.008, 0.022, -0.02, 0.772, -1.55 + i * 0.03));
  lit.push(box('#ff6a4a', 0.004, 0.3, 0.01, 0.677, 0.95, -1.54), box('#7ff2d8', 0.004, 0.02, 0.02, 0.677, 1.1, -1.66));
  // 鏡餅。三方、二段の餅、橙
  g.push(box('#d9b98a', 0.17, 0.05, 0.17, -0.56, 0.78, -1.62), box('#e4c89c', 0.22, 0.02, 0.22, -0.56, 0.815, -1.62));
  for (const [r, y] of [[0.085, 0.85], [0.062, 0.9]]) g.push(paint(new THREE.SphereGeometry(r, 12, 6).scale(1, 0.45, 1), '#f4f1e6', 0.15).translate(-0.56, y, -1.62));
  g.push(paint(new THREE.IcosahedronGeometry(0.032, 1), '#f08a24', 0.2).translate(-0.56, 0.95, -1.62), box('#4f8a3c', 0.05, 0.006, 0.02, -0.545, 0.985, -1.62));
  // 缶、マグ、本棚、ベッド、ポスターの代わりの暦
  g.push(paint(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 9), '#3f7fd0', 0.2).translate(0.42, 0.8, -1.5), paint(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 9), '#d0503f', 0.2).translate(0.5, 0.8, -1.58));
  g.push(box('#7a5c40', 0.34, 1.9, 0.9, 1.6, 0.95, -0.7));
  for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) g.push(box(['#b9584a', '#d8c79a', '#4f7f9a', '#6f9a6a', '#8a7fae'][Math.floor(rng() * 5)], 0.1, 0.24 + rng() * 0.08, 0.05 + rng() * 0.03, 1.4, 0.36 + k * 0.44, -1.08 + i * 0.088));
  g.push(box('#46506c', 1.0, 0.36, 2, 1.25, 0.2, 1.05), box('#8f9cc0', 1.02, 0.12, 1.4, 1.25, 0.42, 1.3), box('#dfe2ea', 0.5, 0.12, 0.32, 1.25, 0.44, 0.3));
  g.push(box('#e9e4d4', 0.3, 0.42, 0.01, 0.95, 1.75, -2.04), box('#c9402f', 0.3, 0.09, 0.012, 0.95, 1.92, -2.04));
  // 椅子
  const chair = [box('#20232b', 0.5, 0.08, 0.48, 0, 0.44, -0.86), armor('#262a34', 0.46, 0.66, 0.08, 0, 0.86, -0.6, 0.8), box('#c9402f', 0.05, 0.5, 0.01, 0.12, 0.88, -0.555), box('#c9402f', 0.05, 0.5, 0.01, -0.12, 0.88, -0.555), box('#3a3e48', 0.06, 0.36, 0.06, 0, 0.24, -0.86), axle('#3a3e48', 0.03, 0.5, 0, 0.06, -0.86), box('#3a3e48', 0.05, 0.05, 0.5, 0, 0.06, -0.86)];
  // 窓の外の町
  for (let i = 0; i < 60; i++) {
    const [x, z] = [-16 - rng() * 70, -46 + rng() * 84];
    const h = 5 + rng() ** 3 * 26;
    const w = 4 + rng() * 6;
    g.push(box('#1c2438', w, h, w, x, h / 2 - 9, z));
    for (let k = 0; k < 7; k++) if (rng() < 0.7) lit.push(box(rng() < 0.7 ? '#ffd58a' : '#cfe4ff', 0.1, 0.55, 0.8, x + w / 2 + 0.05, -8 + rng() * (h - 1.5), z + (rng() - 0.5) * (w - 1.2)));
  }
  const walls = solid(g, toon());
  const lamps = solid(lit, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  lamps.castShadow = false;
  const screen = new Screen();
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.52), new THREE.MeshBasicMaterial({ map: screen.texture, fog: false }));
  glass.position.set(0, 1.14, -1.876);
  const me = new HumanView(human, true).at(0, -0.92, Math.PI);
  me.pose = 'desk';
  // 雪。窓の外をゆっくり落ちる
  const flakes = Array.from({ length: 70 }, () => [-2.2 - rng() * 9, rng() * 6 - 1, -5 + rng() * 9]);
  const snow = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.035, 0.035), new THREE.MeshBasicMaterial({ color: '#dfe8f8', fog: false }), flakes.length);
  snow.layers.set(GLOW);
  const m4 = new THREE.Matrix4();

  const moon = new THREE.DirectionalLight('#9db8ff', 0.9);
  moon.position.set(-6, 5, 1.5);
  moon.castShadow = true;
  Object.assign(moon.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, far: 20 });
  moon.shadow.normalBias = 0.02;
  const fill = new THREE.HemisphereLight('#8fa0d8', '#4a3a44', 0.85);
  const glow = new THREE.PointLight('#ffc48a', 2.2, 5, 1.4);
  glow.position.set(0, 1.2, -1.35);
  for (const l of [moon, fill, glow]) l.layers.enableAll();
  scene.add(walls, lamps, glass, me.root, asActor(solid(chair, toon())), snow, moon, moon.target, fill, glow);

  let wild = 0;
  /** 顔に寄る間は、画面の光で白く飛ばないよう弱める */
  let dim = 1;
  return {
    scene,
    shots: {
      wide: () => ({ from: [1.25, 1.75, 1.55], to: [-0.45, 1.0, -1.5], drift: [-0.03, -0.01, -0.03], fov: 46 }),
      desk: () => ({ from: [-0.95, 1.35, -0.35], to: [-0.1, 1.0, -1.65], drift: [0.012, 0, -0.012], fov: 40 }),
      screen: () => ({ from: [0.36, 1.3, -0.92], to: [0, 1.12, -1.9], drift: [-0.01, -0.004, -0.01], fov: 44 }),
      // 返事を選ぶ間。画面の光に照らされた顔を、机の奥から
      you: () => ((dim = 0.3), { from: [0.3, 1.2, -1.72], to: [-0.02, 1.08, -0.9], drift: [-0.008, 0, 0], fov: 44 }),
      none: () => ({ from: [0, 1.2, -1], to: [0, 1.14, -1.9] }),
    },
    cues: {
      glitch: () => (wild = 0.5),
      turn: () => {
        wild = 0.15;
        screen.turn = Math.max(screen.turn, 0.001);
      },
      white: () => (wild = 1),
    },
    update(dt, time) {
      if (screen.turn > 0) screen.turn = Math.min(1, screen.turn + dt * 0.55);
      screen.noise = wild * (0.4 + 0.6 * Math.abs(Math.sin(time * 9)));
      screen.draw(time);
      glow.intensity = (2.2 + wild * (3 + Math.sin(time * 31) * 2)) * dim;
      dim = 1;
      me.update(dt, time);
      flakes.forEach((f, i) => {
        f[1] -= dt * (0.35 + (i % 5) * 0.06);
        if (f[1] < -1) f[1] += 6;
        snow.setMatrixAt(i, m4.makeTranslation(f[0] + Math.sin(time * 0.6 + i) * 0.15, f[1], f[2]));
      });
      snow.instanceMatrix.needsUpdate = true;
    },
    dispose: () => {
      screen.texture.dispose();
      dispose(scene);
    },
  };
}
