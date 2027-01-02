import * as THREE from 'three';
import data from '../data/comms.json';
import type { FaceId, VoiceId } from '../core/comms';
import { CAST } from '../core/human';
import { dispose } from './debris';
import { HumanView } from './human';
import { faceMap, type Mood } from './humanFace';
import { box, solid, toon } from './shapes';

/** 窓の絵の粒の数。通信らしく粗くし、窓はこれを整数倍に広げて見せる（本人、2027-01-02） */
export const COMM_W = 49;
export const COMM_H = 56;
/** 1粒を、縦横いくつの点から作るか。細かく描いてから粗くする */
const FINE = 4;
const [BIG_W, BIG_H] = [COMM_W * FINE, COMM_H * FINE];
/** 1色の段の数と、画面の色への寄せ方 */
const STEPS = 11;
const TINT = [0.95, 1, 0.96];
/** まゆの線の色。髪の上でも沈まない濃さにする */
const BROW_INK = [52, 22, 32];
type Look = { brow: Mood; eye: Mood; /** waver と waver2 は、結んだまま震える口 */ mouth: (Mood | 'waver' | 'waver2')[]; /** 頭を下げる角度 */ nod?: number; /** まゆを「ハ」の字へ傾ける強さ */ slant?: number; /** 目の下の縁に涙をためる */ wet?: boolean };
const FACES = data.faces as Record<FaceId, Look>;
/** 目をつぶった表情。まばたきの絵は要らない */
const CLOSED: Mood[] = ['glad', 'sorry'];

/** 顔の絵の、まゆと目の境、目の枠（中央から外へ）、口の枠。64に割ったうちのいくつか */
const BROW = 26.6;
const EYE = [3.6, 26.8, 18, 18.4] as const;
const MOUTH = [25, 48.8, 14, 9] as const;
/** 粗い粒でも表情が読めるよう、目と口を大きくする倍率 */
const EYE_UP = 1.1;
const MOUTH_UP = 1.75;

/** まゆの絵。slant の分だけ、眉間を上げて外側を下げる */
function brows(h: Parameters<typeof faceMap>[0], { brow, slant = 0 }: Look): HTMLCanvasElement {
  const src = faceMap(h, false, brow).image as HTMLCanvasElement;
  if (!slant) return src;
  const N = src.width;
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d')!;
  g.drawImage(src, 0, 0);
  for (let x = 0; x < N; x++) {
    const out = Math.min(19, Math.abs((x / N) * 64 - 32));
    g.drawImage(src, x, 0, 1, N, x, (Math.max(4, out) - 13) * slant * (N / 64), 1, N);
  }
  return cv;
}

/** まゆ、目、口を、別々の表情の絵から取って1枚にする。表情の絵そのものは増やさない */
function patch(h: Parameters<typeof faceMap>[0], f: Look, mouth: Look['mouth'][number], shut: boolean): THREE.Texture {
  const of = (m: Mood, s = false) => faceMap(h, s, m).image as HTMLCanvasElement;
  const eye = of(f.eye, shut);
  const k = eye.width / 64;
  const cv = document.createElement('canvas');
  cv.width = cv.height = eye.width;
  const g = cv.getContext('2d')!;
  g.drawImage(eye, 0, 0);
  const cut = (src: HTMLCanvasElement, x: number, y: number, w: number, d: number) => g.drawImage(src, x * k, y * k, w * k, d * k, x * k, y * k, w * k, d * k);
  cut(brows(h, f), 0, 0, 64, BROW);
  for (const side of [-1, 1]) {
    const [x, y, w, d] = EYE;
    const left = side > 0 ? 32 + x : 32 - x - w;
    g.drawImage(eye, left * k, y * k, w * k, d * k, (left - (w * (EYE_UP - 1)) / 2) * k, (y - d * (EYE_UP - 1)) * k, w * EYE_UP * k, d * EYE_UP * k);
  }
  if (f.wet && !shut) for (const side of [-1, 1]) {
    g.fillStyle = '#d6f4ff';
    g.beginPath();
    g.ellipse((32 + side * 12.4) * k, 43.6 * k, 5.2 * k, 1.5 * k, side * -0.12, 0, 7);
    g.fill();
  }
  const [x, y, w, d] = MOUTH;
  if (mouth === 'waver' || mouth === 'waver2') {
    // 笑おうとして、片方の端だけ上がり、波打ってしまう口
    const up = mouth === 'waver' ? 1 : -1;
    g.drawImage(eye, 27 * k, 54.5 * k, 10 * k, 3 * k, 24 * k, 49 * k, 16 * k, 6 * k);
    g.strokeStyle = '#6b2028';
    g.lineWidth = 1.5 * k;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(26.4 * k, (52.6 + up * 0.5) * k);
    g.bezierCurveTo(28.4 * k, (51 - up * 1.1) * k, 30 * k, (54 + up * 0.9) * k, 32 * k, 52.4 * k);
    g.bezierCurveTo(34 * k, (50.9 - up * 0.9) * k, 36 * k, (53.4 + up * 0.9) * k, 39 * k, (49.6 - up * 0.4) * k);
    g.stroke();
  } else g.drawImage(of(mouth), x * k, y * k, w * k, d * k, (32 - (w * MOUTH_UP) / 2) * k, (52 - (52 - y) * MOUTH_UP) * k, w * MOUTH_UP * k, d * MOUTH_UP * k);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** 座席の背もたれ、肩の帯、左右の計器の柱。暗く沈め、顔だけが目に入るようにする */
const seat = (y: number) => solid([
  box('#26343a', 0.4, 0.5, 0.06, 0, y - 0.24, -0.22), box('#2c3c42', 0.27, 0.3, 0.06, 0, y + 0.1, -0.21), box('#1a2429', 0.19, 0.2, 0.04, 0, y + 0.11, -0.17),
  box('#18222a', 0.06, 1.2, 0.06, -0.26, y, -0.3), box('#18222a', 0.06, 1.2, 0.06, 0.27, y, -0.3),
  ...[-0.02, 0.03, 0.08].map((d, i) => box(i ? '#2f6f63' : '#7ff2d8', 0.03, 0.02, 0.02, -0.24, y + d, -0.26)),
], toon());

/** まゆだけを抜き出した絵。アニメの描き方にならい、前髪の上に重ねて、隠れても表情が読めるようにする */
function browOf(h: Parameters<typeof faceMap>[0], f: Look): THREE.Texture {
  const src = brows(h, f);
  const N = src.width;
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d')!;
  g.drawImage(src, 0, 0);
  const img = g.getImageData(0, 0, N, N);
  for (let i = 0; i < N * N; i++) {
    const [r, gr, b] = [img.data[i * 4], img.data[i * 4 + 1], img.data[i * 4 + 2]];
    // 肌と影は明るく、まゆの線は暗い
    const dark = Math.min(1, Math.max(0, (165 - (r + gr + b) / 3) / 40));
    img.data.set(BROW_INK, i * 4);
    img.data[i * 4 + 3] = i / N < (BROW / 64) * N ? dark * 235 : 0;
  }
  // 粗い粒にしても残るよう、上下へずらして重ね、太くする
  const fat = document.createElement('canvas');
  fat.width = fat.height = N;
  const f2 = fat.getContext('2d')!;
  g.putImageData(img, 0, 0);
  for (const d of [-0.9, -0.3, 0.3, 0.9]) f2.drawImage(cv, 0, (d * N) / 64);
  const t = new THREE.CanvasTexture(fat);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** 細かい絵を粒にまとめ、色の段を減らす。線が薄まらないよう、いちばん暗い点へ少し寄せる */
function coarsen(px: Uint8Array): Uint8ClampedArray {
  const out = new Uint8ClampedArray(COMM_W * COMM_H * 3);
  for (let y = 0; y < COMM_H; y++) for (let x = 0; x < COMM_W; x++) {
    const sum = [0, 0, 0];
    let low = [1, 1, 1];
    for (let v = 0; v < FINE; v++) for (let u = 0; u < FINE; u++) {
      const i = ((BIG_H - 1 - y * FINE - v) * BIG_W + x * FINE + u) * 4;
      // 描いた色は光の量のままなので、画面の明るさに直す
      const c = [0, 1, 2].map((k) => (px[i + k] / 255) ** (1 / 2.2));
      c.forEach((n, k) => (sum[k] += n / FINE ** 2));
      if (c[0] + c[1] + c[2] < low[0] + low[1] + low[2]) low = c;
    }
    const gray = (sum[0] + sum[1] + sum[2]) / 3;
    // 段に分けるのは明るさだけ。色ごとに分けると、肌が緑にかたよる
    const lit = Math.max(0.01, gray * 0.72 + ((low[0] + low[1] + low[2]) / 3) * 0.28);
    const step = (Math.round(lit * STEPS) + 0.15) / STEPS / lit;
    for (let k = 0; k < 3; k++) {
      const c = sum[k] * 0.72 + low[k] * 0.28;
      out[(y * COMM_W + x) * 3 + k] = (c * 0.86 + lit * 0.14) * TINT[k] * step * 255;
    }
  }
  return out;
}

interface Job { voice: VoiceId; key: string; face: FaceId; mouth: number; shut: boolean }

/**
 * 通信の窓に映す人の絵。表情ごとに、口の形3つとまばたき1つを先に描いておき、窓は絵を切り替えるだけにする。
 * 話の間に1枚ずつ、終わるのを待たずに読み出すので、戦いのコマは止まらない
 */
export class CommFaces {
  private readonly made = new Map<string, Uint8ClampedArray>();
  private readonly target = new THREE.WebGLRenderTarget(BIG_W, BIG_H, { samples: 4 });
  private readonly camera = new THREE.PerspectiveCamera(14.2, COMM_W / COMM_H, 0.1, 20);
  private readonly models = new Map<VoiceId, { scene: THREE.Scene; view: HumanView; skin: THREE.MeshToonMaterial; brow: THREE.MeshBasicMaterial; y: number }>();
  private jobs: Job[] = [];
  private busy = false;

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    this.camera.layers.enableAll();
  }

  /** 使う表情を、描く順番に並べる。first は先に要る表情 */
  ready(voice: VoiceId, first: FaceId = 'calm') {
    if (!('cast' in data.voices[voice])) return;
    for (const face of [first, 'calm', ...(Object.keys(FACES) as FaceId[])] as FaceId[]) {
      for (const [mouth, shut] of [[0, false], [1, false], [2, false], [0, true]] as const) {
        if (shut && CLOSED.includes(FACES[face].eye)) continue;
        const key = `${voice}:${face}:${shut ? 'shut' : mouth}`;
        if (this.made.has(key) || this.jobs.some((j) => j.key === key)) continue;
        this.jobs.push({ voice, key, face, mouth, shut });
      }
    }
  }

  /** いま使える、いちばん近い絵。まだ1枚も無ければ null */
  get(voice: VoiceId, face: FaceId, mouth: number, shut: boolean): Uint8ClampedArray | null {
    const at = (f: FaceId, m: number | 'shut') => this.made.get(`${voice}:${f}:${m}`);
    return (shut ? at(face, 'shut') : undefined) ?? at(face, mouth) ?? at(face, 0) ?? at('calm', 0) ?? null;
  }

  /** 1枚だけ描く。窓が、絵を切り替えるたびに呼ぶ。描いている間は true */
  work(): boolean {
    if (this.busy) return true;
    const job = this.jobs.shift();
    if (!job) return false;
    this.busy = true;
    void this.draw(job).finally(() => (this.busy = false));
    return true;
  }

  private model(voice: VoiceId) {
    let m = this.models.get(voice);
    if (m) return m;
    const h = CAST[(data.voices[voice] as { cast: keyof typeof CAST }).cast];
    const view = new HumanView(h, true);
    view.pose = 'sit';
    view.update(0, 0);
    view.root.updateMatrixWorld(true);
    let face!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshToonMaterial>;
    view.root.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material.map) face = o as typeof face;
    });
    const brow = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false });
    const over = new THREE.Mesh(face.geometry, brow);
    over.renderOrder = 9;
    face.parent!.add(over);
    const y = new THREE.Box3().setFromObject(face).getCenter(new THREE.Vector3()).y;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1215');
    // 前の計器の光が顔を照らし、上の小窓の光が髪の縁に残る
    const key = new THREE.DirectionalLight('#e9fff6', 2.5);
    key.position.set(-1.6, 1.2, 4);
    const top = new THREE.DirectionalLight('#ffd9a0', 1.5);
    top.position.set(2.4, 4, -2.6);
    for (const l of [key, top]) l.layers.enableAll();
    scene.add(key, top, new THREE.HemisphereLight('#a9c4c4', '#26343a', 1.5), view.root, seat(y));
    m = { scene, view, skin: face.material, brow, y };
    this.models.set(voice, m);
    return m;
  }

  private async draw({ voice, key, face, mouth, shut }: Job) {
    const { renderer, camera, target } = this;
    const { scene, view, skin, brow, y } = this.model(voice);
    const f = FACES[face];
    const h = CAST[(data.voices[voice] as { cast: keyof typeof CAST }).cast];
    view.look = { x: f.nod ?? 0, y: 0.16 };
    view.update(0, 0);
    const map = patch(h, f, f.mouth[mouth], shut);
    skin.map = map;
    brow.map = browOf(h, f);
    camera.position.set(0.1, y + 0.03, 1.62);
    camera.lookAt(0, y - 0.035, 0);
    const was = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    const px = new Uint8Array(BIG_W * BIG_H * 4);
    const read = renderer.readRenderTargetPixelsAsync(target, 0, 0, BIG_W, BIG_H, px);
    renderer.setRenderTarget(was);
    map.dispose();
    brow.map.dispose();
    await read;
    this.made.set(key, coarsen(px));
    // 全部描き終えたら、模型を片付ける
    if (this.jobs.some((j) => j.voice === voice)) return;
    this.models.delete(voice);
    dispose(scene);
  }
}
