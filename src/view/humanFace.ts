import * as THREE from 'three';
import cfg from '../data/people.json';
import type { Human } from '../core/human';

const mix = (c: string, d: string, k: number) => `#${new THREE.Color(c).lerp(new THREE.Color(d), k).getHexString()}`;
const LINE = '#2a1c22';

/** 目の形。64マスの絵での、枠の上端、高さ、内側の端（中央線から）、幅。slant は目尻の上がり、cut は上まぶたの切れ込み */
interface Eye { top: number; high: number; from: number; wide: number; slant: number; cut: number; brow: 'soft' | 'keen' | 'mild' | 'flat' }
const EYES: Record<Human['eyes'], Eye> = {
  round: { top: 27, high: 16, from: 5, wide: 13, slant: 0, cut: 0, brow: 'soft' },
  cat: { top: 28, high: 14, from: 5, wide: 13, slant: 2, cut: 0, brow: 'keen' },
  calm: { top: 29, high: 13, from: 5, wide: 13, slant: -1, cut: 1, brow: 'mild' },
  sharp: { top: 29, high: 14, from: 6, wide: 13, slant: 3, cut: 1, brow: 'keen' },
  half: { top: 30, high: 12, from: 5, wide: 13, slant: 0, cut: 1, brow: 'flat' },
};

/** 顔の絵。64、32、16マスを別々に描き、遠くでも目が潰れないようにする。x は中央から外へ、y は上から */
function draw(N: number, h: Human, shut: boolean): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d')!;
  const skin = cfg.skin[h.skin].color;
  const girl = h.shape === 'woman';
  const e = EYES[h.eyes];
  const iris = cfg.iris[h.iris].color;
  const [light, dark] = [mix(iris, '#ffffff', 0.22), mix(iris, '#140f22', 0.68)];
  const shade = mix(skin, '#a8443c', 0.3);
  const brow = mix(cfg.tint[h.tint].color, LINE, 0.5);
  const r = (c: string, x: number, y: number, w: number, k: number) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, k);
  };
  const m = (c: string, x: number, y: number, w: number, k: number) => {
    r(c, N / 2 + x, y, w, k);
    r(c, N / 2 - x - w, y, w, k);
  };
  r(skin, 0, 0, N, N);
  // 前髪の落とす影。額を出す髪では、生え際だけ
  const veil = h.front === 'up' || h.front === 'mid' ? 0.17 : 0.4;
  r(shade, 0, 0, N, Math.round(N * veil));
  const blush = mix(skin, '#f0604e', 0.36);
  if (N === 64) {
    const { top, from, wide, slant, cut } = e;
    const high = e.high - (girl ? 0 : 1);
    const end = from + wide;
    if (shut) {
      m(LINE, from + 1, top + high - 4, wide - 2, 2);
      m(LINE, from, top + high - 5, 2, 2);
      m(LINE, end - 2, top + high - 5, 3, 2);
      if (girl) m(LINE, end, top + high - 3, 2, 1);
    } else {
      // 白目。上はまぶたの影
      m('#fdf8f2', from + 1, top + 2, wide - 2, high - 3);
      m('#cfc8d6', from + 1, top + 2, wide - 2, 2);
      // 瞳。濃い縁、色、下の明るい所、瞳孔
      const ix = from + 2;
      const iw = 9;
      m(dark, ix, top + 1, iw, high - 2);
      m(iris, ix + 1, top + 5, iw - 2, high - 7);
      m(light, ix + 2, top + high - 5, iw - 4, 3);
      m('#120d18', ix + 3, top + 4, iw - 6, Math.max(3, high - 9));
      // 光は、左右とも同じ側に入れる
      for (const x of [N / 2 + ix, N / 2 - ix - iw]) {
        r('#ffffff', x + 1, top + 2 + cut, 3, high > 13 ? 4 : 3);
      }
      // 上まぶた。目尻の上がり下がりで表情が決まる
      m(LINE, from + 1, top, wide - 2, 2 + (cut > 1 ? 2 : cut));
      m(LINE, from, top + 2, 2, 2);
      m(LINE, end - 3, top + 1 - Math.max(0, slant), 4, 3);
      if (slant > 0) {
        m(LINE, end - 1, top - 1, 3, 2);
        m(skin, from, top, 2, 1);
      }
      if (slant < 0) m(LINE, end, top + 3, 2, 2);
      if (girl) {
        m(LINE, end + 1, top - 1 - Math.max(0, slant - 1), 1, 2);
        m(LINE, end, top + 5, 1, 2);
      }
      m(shade, from + 2, top - 3, wide - 4, 1);
      m(LINE, from + 4, top + high - 1, wide - 6, 1);
    }
    const b = top - 7;
    const t = girl ? 1 : 2;
    if (e.brow === 'keen') {
      m(brow, from, b + 2, 4, t + 1);
      m(brow, from + 4, b + 1, 5, t);
      m(brow, from + 9, b, 4, t);
    } else if (e.brow === 'mild') {
      m(brow, from, b, 9, t);
      m(brow, from + 9, b + 1, 4, t);
    } else if (e.brow === 'flat') m(brow, from, b + 2, wide - 1, t);
    else {
      m(brow, from + 1, b + 1, 3, t);
      m(brow, from + 4, b, 6, t);
      m(brow, from + 10, b + 1, 3, t);
    }
    r(shade, 31, 46, 2, 1);
    // 口。端を上げると、ほほえんで見える
    // 濃い肌では、暗い線にしないと埋もれる
    const mouth = h.skin === 's5' || h.skin === 's6' ? mix(skin, '#2a0c12', 0.8) : mix(skin, '#7c2a30', 0.78);
    if (h.eyes === 'round') {
      r(mouth, 29, 50, 6, 1);
      r(mouth, 30, 51, 4, 1);
      r('#e8837a', 31, 51, 2, 1);
    } else r(mouth, 29, 51, 6, 1);
    if (h.eyes !== 'sharp' && h.eyes !== 'half') m(mouth, 3, h.eyes === 'round' ? 49 : 50, 1, 1);
    else {
      // 片方だけ口角を上げる
      r(mouth, 34, 50, 3, 1);
      r(mouth, 36, 49, 2, 1);
    }
    if (girl || h.eyes === 'round') {
      m(blush, 17, 45, 6, 2);
      m(blush, 18, 44, 4, 1);
    }
    if (h.extra === 'glasses') {
      const c = cfg.accent[h.accent].color === '#f4efe2' ? '#4a4450' : mix(cfg.accent[h.accent].color, '#2b2430', 0.35);
      // 下の縁だけの眼鏡。上の枠は前髪とまゆに混ざって汚く見える
      const [y, k] = [top - 2, high + 5];
      m(c, from - 2, y + k - 1, wide + 4, 2);
      m(c, from - 3, y + 6, 2, k - 6);
      m(c, end + 2, y + 6, 2, k - 6);
      m(c, end + 4, y + 6, 9, 2);
      m(c, 0, y + 6, 3, 2);
    }
  } else if (N === 32) {
    const top = Math.round(e.top / 2);
    const high = Math.max(5, Math.round(e.high / 2) - (girl ? 0 : 1));
    if (shut) m(LINE, 3, top + high - 2, 6, 1);
    else {
      m('#fdf8f2', 8, top + 1, 1, high - 1);
      m(dark, 3, top + 1, 5, high - 1);
      m(iris, 3, top + 3, 5, high - 3);
      m(light, 4, top + high - 2, 3, 1);
      for (const x of [N / 2 + 4, N / 2 - 7]) r('#ffffff', x, top + 1, 1, 2);
      m(LINE, 3, top, 6, 1);
      m(LINE, 8, top - (e.slant > 0 ? 1 : 0), 2, 2);
    }
    m(brow, e.brow === 'keen' ? 4 : 3, top - 3, 5, 1);
    if (e.brow === 'keen') m(brow, 3, top - 2, 2, 1);
    r(mix(skin, '#7c2a30', 0.6), 15, 25, 2, 1);
    if (girl || h.eyes === 'round') m(blush, 8, 22, 3, 1);
    if (h.extra === 'glasses') {
      m('#4a4450', 2, top + high + 1, 8, 1);
      m('#4a4450', 0, top + 2, 2, 1);
    }
  } else {
    const high = e.high > 13 ? 4 : 3;
    if (shut) m(LINE, 2, 9, 3, 1);
    else {
      m('#fdf8f2', 4, 9, 1, 1);
      m(dark, 2, 7, 2, high);
      m(iris, 2, 9, 2, high - 2);
      m(LINE, 2, 7, 3, 1);
    }
  }
  return cv;
}

const made = new Map<string, THREE.Texture>();
/** 同じ見た目の絵は使い回す */
export function faceMap(h: Human, shut: boolean): THREE.Texture {
  const key = [h.shape, h.eyes, h.iris, h.skin, h.tint, h.front, h.extra === 'glasses' ? h.accent : '', shut].join();
  let t = made.get(key);
  if (!t) {
    const levels = [64, 32, 16].map((n) => draw(n, h, shut));
    t = new THREE.CanvasTexture(levels[0]);
    t.mipmaps = levels as unknown as typeof t.mipmaps;
    t.generateMipmaps = false;
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestMipmapNearestFilter;
    t.colorSpace = THREE.SRGBColorSpace;
    made.set(key, t);
  }
  return t;
}
