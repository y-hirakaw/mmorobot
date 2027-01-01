import * as THREE from 'three';
import cfg from '../data/people.json';
import type { Human } from '../core/human';

const mix = (c: string, d: string, k: number) => `#${new THREE.Color(c).lerp(new THREE.Color(d), k).getHexString()}`;
const LINE = '#2a1c22';
/** 話の中で見せる表情。smile は眉をゆるめて口を開け、glad は目を細めて笑う、oh は驚く、doubt は疑う、sorry は目をつぶって眉を下げる */
export type Mood = 'calm' | 'smile' | 'glad' | 'oh' | 'doubt' | 'sorry';

/** 目の形。64マスの絵での、枠の上端、高さ、内側の端（中央線から）、幅。slant は目尻の上がり、cut は上まぶたの切れ込み、iris は瞳の幅、gap は瞳の下に残す白目 */
interface Eye { top: number; high: number; from: number; wide: number; slant: number; cut: number; brow: 'soft' | 'keen' | 'mild' | 'flat' | 'bold' | 'fierce'; iris?: number; gap?: number }
const EYES: Record<Human['eyes'], Eye> = {
  round: { top: 27, high: 17, from: 4, wide: 14, slant: 0, cut: 0, brow: 'soft' },
  cat: { top: 27, high: 17, from: 4, wide: 15, slant: 2, cut: 0, brow: 'keen' },
  calm: { top: 28, high: 16, from: 4, wide: 15, slant: -1, cut: 0, brow: 'mild' },
  sharp: { top: 30, high: 13, from: 5, wide: 14, slant: 3, cut: 1, brow: 'keen' },
  half: { top: 31, high: 12, from: 4, wide: 15, slant: 0, cut: 2, brow: 'flat' },
  // ここから3つは、太いまゆと小さめの瞳で、男っぽく見せる目。だれでも選べる
  noble: { top: 30, high: 13, from: 5, wide: 14, slant: 1, cut: 1, brow: 'bold', iris: 9 },
  hawk: { top: 32, high: 10, from: 5, wide: 14, slant: 3, cut: 1, brow: 'fierce', iris: 8 },
  wild: { top: 30, high: 13, from: 5, wide: 14, slant: 2, cut: 1, brow: 'fierce', iris: 7, gap: 3 },
};

/** 顔の絵。64、32、16マスを別々に描き、遠くでも目が潰れないようにする。x は中央から外へ、y は上から */
function draw(N: number, h: Human, shut: boolean, mood: Mood = 'calm'): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d')!;
  const skin = cfg.skin[h.skin].color;
  const girl = h.shape === 'woman';
  const e = EYES[h.eyes];
  const manly = e.brow === 'bold' || e.brow === 'fierce';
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
  /** 角を k マスずつ落とした、丸い塊 */
  const blob = (c: string, x: number, y: number, w: number, hh: number, k: number) => {
    for (let i = 0; i < hh; i++) {
      const edge = Math.min(i, hh - 1 - i);
      const cut = edge < k ? Math.ceil(((k - edge) ** 1.6) / k ** 0.6) : 0;
      m(c, x + cut, y + i, w - cut * 2, 1);
    }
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
    if (mood === 'glad') {
      // 笑った目は、上へふくらむ弧
      const y = top + Math.round(high / 2) - 1;
      m(LINE, from + 4, y, wide - 8, 3);
      m(LINE, from + 2, y + 1, 3, 3);
      m(LINE, end - 5, y + 1, 3, 3);
      m(LINE, from + 1, y + 3, 2, 2);
      m(LINE, end - 3, y + 3, 3, 2);
      if (girl) m(LINE, end, y + 1, 2, 2);
    } else if (shut || mood === 'sorry') {
      // 閉じた目も、下へふくらむ弧にする
      const y = top + high - 5;
      m(LINE, from + 3, y + 1, wide - 6, 2);
      m(LINE, from + 1, y, 3, 2);
      m(LINE, end - 4, y, 3, 2);
      m(LINE, end - 2, y - 1, 3, 2);
      if (girl) m(LINE, end, y + 2, 2, 1);
    } else {
      // 白目。下の角を丸く落とし、上はまぶたの影
      blob('#fffaf5', from + 1, top + 1, wide - 2, high - 1, 3);
      m('#d3cbd8', from + 2, top + 2, wide - 4, 2);
      // 瞳は縦長の丸。濃い縁、色、下ほど明るい所、瞳孔
      const iw = e.iris ?? Math.min(11, wide - 4);
      const ix = from + (e.iris ? Math.round((wide - iw) / 2) - 1 : 1);
      const deep = high - 1 - (e.gap ?? 0);
      // きつい目は角を残し、丸い目は大きく落とす
      const soft = high > 14 ? 3 : 2;
      blob(dark, ix, top + 1, iw, deep, soft);
      blob(iris, ix + 1, top + 4, iw - 2, deep - 4, soft);
      blob(light, ix + 2, top + deep - (deep > 9 ? 5 : 3), iw - 4, deep > 9 ? 4 : 2, 2);
      blob('#120d18', ix + 3, top + 4, Math.max(2, iw - 6), Math.max(deep > 9 ? 5 : 3, high - 10), 1);
      // 光は、左右とも同じ側に。大きい1つと、斜め下の小さい1つ
      const big = high > 15 ? 4 : e.iris ? 2 : 3;
      for (const x of [N / 2 + ix, N / 2 - ix - iw]) {
        if (e.iris) r('#ffffff', x + 2, top + 2 + cut, 2, 3);
        else {
          r('#ffffff', x + 3, top + 2 + cut, big - 1, big + 1);
          r('#ffffff', x + 2, top + 3 + cut, big + 1, big - 1);
        }
        if (!e.iris) r(mix(iris, '#ffffff', 0.7), x + iw - 4, top + deep - 5, 2, 2);
      }
      // 上まぶた。真ん中を高く、両端を下げた弧
      m(LINE, from + 3, top - 1, wide - 6, 1);
      m(LINE, from + 1, top, wide - 2, 2 + cut);
      m(LINE, from, top + 2, 2, 2);
      m(LINE, end - 3, top + 1 - Math.max(0, slant), 4, 3);
      if (slant > 0) {
        m(LINE, end - 1, top - 1, 3, 2);
        m(skin, from, top, 2, 1);
      } else {
        m(LINE, end - 1, top + 2, 2, 3);
        if (slant < 0) m(LINE, end, top + 4, 2, 2);
      }
      if (girl && !manly) {
        // 目尻のまつげ
        m(LINE, end + 1, top + (slant > 0 ? -2 : 1), 1, 2);
        m(LINE, end + (slant > 0 ? 0 : 1), top + 5, 1, 1);
      }
      m(shade, from + 3, top - 4, wide - 6, 1);
      // 下まぶたは、輪郭ではなく肌の影の色で柔らかく
      m(mix(shade, LINE, 0.35), from + 4, top + high, wide - 8, 1);
    }
    if (mood === 'doubt' && !shut) {
      // まぶたを半分下ろす
      m(skin, from - 1, top - 3, wide + 4, 8);
      m(LINE, from, top + 5, wide, 2);
      m(LINE, end - 1, top + 4, 3, 2);
    }
    // まゆは細く短く、目から離す
    const b = (manly ? top - 8 : Math.min(top - 7, 21)) + (mood === 'oh' ? -2 : mood === 'doubt' ? 2 : 0);
    const t = girl ? 1 : 2;
    if (mood === 'smile') {
      m(brow, from + 2, b, 3, t);
      m(brow, from + 5, b - 1, 5, t);
      m(brow, from + 10, b, 3, t);
    } else if (mood === 'sorry') {
      // 眉間が上がった、困った眉
      m(brow, from, b, 4, t + 1);
      m(brow, from + 4, b + 1, 4, t + 1);
      m(brow, from + 8, b + 3, 4, t);
    } else if (mood === 'doubt') {
      m(brow, from - 1, b + 5, 4, t + 1);
      m(brow, from + 3, b + 3, 4, t + 1);
      m(brow, from + 7, b + 2, 5, t);
    } else if (e.brow === 'bold') {
      // まっすぐで太い
      m(brow, from - 1, b + 2, 5, 3);
      m(brow, from + 4, b + 1, 6, 3);
      m(brow, from + 10, b + 2, 4, 2);
    } else if (e.brow === 'fierce') {
      // 眉間へ下がる
      m(brow, from - 1, b + 4, 4, 3);
      m(brow, from + 3, b + 2, 5, 3);
      m(brow, from + 8, b + 1, 6, 2);
    } else if (e.brow === 'keen') {
      m(brow, from, b + 2, 4, t + 1);
      m(brow, from + 4, b + 1, 5, t);
      m(brow, from + 9, b, 4, t);
    } else if (e.brow === 'mild') {
      m(brow, from + 2, b, 7, t);
      m(brow, from + 9, b + 1, 3, t);
    } else if (e.brow === 'flat') m(brow, from, b + 2, wide - 1, t);
    else {
      m(brow, from + 3, b + 1, 2, t);
      m(brow, from + 5, b, 5, t);
      m(brow, from + 10, b + 1, 2, t);
    }
    // 鼻は、影を1つ置くだけ
    r(mix(skin, shade, 0.7), 31, 46, 2, 1);
    // 口は小さく。濃い肌では、暗い線にしないと埋もれる
    const mouth = h.skin === 's5' || h.skin === 's6' ? mix(skin, '#2a0c12', 0.8) : mix(skin, '#7c2a30', 0.78);
    if (mood === 'smile') {
      r(mouth, 27, 49, 10, 1);
      r(mouth, 28, 50, 8, 1);
      r(mouth, 29, 51, 6, 1);
      r('#fff6f0', 29, 50, 6, 1);
      r('#e8837a', 30, 51, 4, 1);
    } else if (mood === 'glad') {
      // 大きく開けて笑う
      r(mouth, 26, 49, 12, 1);
      r(mouth, 27, 50, 10, 3);
      r(mouth, 29, 53, 6, 1);
      r('#fff6f0', 28, 50, 8, 1);
      r('#e8837a', 30, 52, 4, 1);
    } else if (mood === 'oh') {
      r(mouth, 30, 49, 4, 1);
      r(mouth, 29, 50, 6, 3);
      r(mouth, 30, 53, 4, 1);
      r('#e8837a', 30, 52, 4, 1);
    } else if (mood === 'doubt') {
      r(mouth, 30, 50, 4, 1);
      m(mouth, 2, 51, 2, 1);
    } else if (mood === 'sorry') {
      r(mouth, 28, 51, 2, 1);
      r(mouth, 30, 50, 2, 1);
      r(mouth, 32, 51, 2, 1);
      r(mouth, 34, 50, 2, 1);
    } else if (h.eyes === 'round') {
      // 小さく開いた、笑った口
      m(mouth, 2, 49, 1, 1);
      r(mouth, 30, 50, 4, 1);
      r('#e8837a', 31, 51, 2, 1);
    } else if (h.eyes === 'sharp' || h.eyes === 'half' || manly) {
      // 片方だけ口角を上げる
      r(mouth, 30, 51, 4, 1);
      r(mouth, 33, 50, 3, 1);
    } else {
      r(mouth, 30, 51, 4, 1);
      m(mouth, 2, 50, 1, 1);
    }
    if ((girl && !manly) || h.eyes === 'round') {
      blob(blush, 16, 45, 8, 4, 1);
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
    if (mood === 'glad') {
      m(LINE, 4, top + 2, 4, 1);
      m(LINE, 3, top + 3, 1, 1);
      m(LINE, 8, top + 3, 1, 1);
    } else if (shut || mood === 'sorry') m(LINE, 3, top + high - 2, 6, 1);
    else {
      m('#fdf8f2', 8, top + 1, 1, high - 1);
      m(dark, 3, top + 1, 5, high - 2);
      m(dark, 4, top + high - 1, 3, 1);
      m(iris, 3, top + 3, 5, high - 5);
      m(iris, 4, top + high - 2, 3, 1);
      m(light, 4, top + high - 3, 3, 1);
      for (const x of [N / 2 + 4, N / 2 - 7]) r('#ffffff', x, top + 1, 1, 2);
      m(LINE, 3, top, 6, 1);
      m(LINE, 8, top - (e.slant > 0 ? 1 : 0), 2, 2);
    }
    m(brow, e.brow === 'keen' ? 4 : 3, top - 3, manly ? 6 : 5, 1);
    if (manly) m(brow, 2, top - 2, 4, 1);
    if (e.brow === 'keen' && mood !== 'smile') m(brow, 3, top - 2, 2, 1);
    r(mix(skin, '#7c2a30', 0.6), mood === 'glad' ? 14 : 15, 25, mood === 'glad' ? 4 : 2, mood === 'glad' || mood === 'oh' ? 2 : 1);
    if ((girl && !manly) || h.eyes === 'round') m(blush, 8, 22, 3, 1);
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
export function faceMap(h: Human, shut: boolean, mood: Mood = 'calm'): THREE.Texture {
  const key = [h.shape, h.eyes, h.iris, h.skin, h.tint, h.front, h.extra === 'glasses' ? h.accent : '', shut, mood].join();
  let t = made.get(key);
  if (!t) {
    const levels = [64, 32, 16].map((n) => draw(n, h, shut, mood));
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
