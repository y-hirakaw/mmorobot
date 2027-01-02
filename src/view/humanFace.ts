import * as THREE from 'three';
import cfg from '../data/people.json';
import { tintOf, type Human } from '../core/human';

const mix = (c: string, d: string, k: number) => `#${new THREE.Color(c).lerp(new THREE.Color(d), k).getHexString()}`;
const LINE = '#2a1c22';
/** 話の中で見せる表情。smile は眉をゆるめて口を開け、glad は目を細めて笑う、oh は驚く、doubt は疑う、sorry は目をつぶって眉を下げる、teary は目をうるませたまま笑う、weep は目を細めて泣き笑い */
export type Mood = 'calm' | 'smile' | 'glad' | 'oh' | 'doubt' | 'sorry' | 'teary' | 'weep';

/**
 * 目の形。長さは顔の絵を64に割ったうちのいくつか（1つが4mm）。high は開いた高さ、tilt は目尻の上がり、flat は上まぶたの平たさ、
 * iris は瞳の半分の幅、tall は瞳の縦長さ、cover は瞳の上が、まぶたに隠れる割合、float は瞳の下に残す白目
 */
interface Eye { wide: number; high: number; tilt: number; flat: number; iris: number; tall: number; cover: number; float?: number; brow: 'soft' | 'keen' | 'mild' | 'flat' | 'bold' | 'fierce' }
const EYES: Record<Human['eyes'], Eye> = {
  round: { wide: 13.4, high: 14.2, tilt: 0, flat: 0, iris: 5.5, tall: 1.34, cover: 0.1, brow: 'soft' },
  cat: { wide: 14, high: 13, tilt: 2, flat: 0.1, iris: 5.3, tall: 1.28, cover: 0.12, brow: 'keen' },
  calm: { wide: 13.8, high: 12.2, tilt: -1.2, flat: 0.2, iris: 5.2, tall: 1.28, cover: 0.16, brow: 'mild' },
  sharp: { wide: 13.8, high: 10.2, tilt: 2.4, flat: 0.45, iris: 4.6, tall: 1.24, cover: 0.18, brow: 'keen' },
  half: { wide: 13.8, high: 9.4, tilt: 0.6, flat: 0.85, iris: 4.9, tall: 1.28, cover: 0.3, brow: 'flat' },
  // ここから3つは、太いまゆと小さめの瞳で、男っぽく見せる目。だれでも選べる
  noble: { wide: 14.4, high: 10.8, tilt: 1.6, flat: 0.45, iris: 4.6, tall: 1.24, cover: 0.18, brow: 'bold' },
  hawk: { wide: 14.4, high: 8.6, tilt: 2.6, flat: 0.6, iris: 4, tall: 1.2, cover: 0.22, brow: 'fierce' },
  wild: { wide: 14, high: 9.8, tilt: 2.2, flat: 0.45, iris: 3.2, tall: 1.2, cover: 0.14, float: 1.3, brow: 'fierce' },
};
/** 目の内側の端（中央線から）と、下まぶたの高さ。目は下にそろえ、開く分は上へ伸ばす */
const FROM = 4.8;
const FLOOR = 42.6;

/**
 * 顔の絵。日本のアニメの描き方にそろえる：瞳は縦長で上下のまぶたに触れ、上まぶたの線が主役。鼻は点、口は短い線で、
 * 鼻筋、鼻の穴、唇の色は描かない。陰はぼかさず1段で塗り分ける。
 * 小さい絵ほど線を太くして、遠くでも目が潰れないようにする。x は中央から外へ、y は上から
 */
function draw(N: number, h: Human, shut: boolean, mood: Mood): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d')!;
  const skin = cfg.skin[h.skin].color;
  const girl = h.shape === 'woman';
  const e = EYES[h.eyes];
  const manly = e.brow === 'bold' || e.brow === 'fierce';
  const iris = cfg.iris[h.iris].color;
  const dusky = h.skin === 's5' || h.skin === 's6';
  const shade = mix(skin, '#a8443c', dusky ? 0.24 : 0.27);
  const ink = mix(tintOf(h), LINE, 0.62);
  const far = N < 64;
  /** 線の太さの倍率 */
  /** 目を細めて、口を開けて笑う */
  const joy = mood === 'glad' || mood === 'weep';
  const fat = N >= 256 ? 1 : N === 128 ? 1.1 : N === 64 ? 1.4 : N === 32 ? 1.9 : 2.4;
  /** 前髪で隠れる側の目とまゆ。毛の間から切れ端が出ないよう、描かない */
  const hidden = (side: number) => h.front === 'veil' && side < 0;
  g.scale(N / 64, N / 64);
  g.lineCap = g.lineJoin = 'round';
  const fill = (c: string, f: () => void) => {
    g.fillStyle = c;
    g.beginPath();
    f();
    g.fill();
  };
  const line = (c: string, w: number, f: () => void) => {
    g.strokeStyle = c;
    g.lineWidth = w * fat;
    g.beginPath();
    f();
    g.stroke();
  };
  /** 左右に同じ物を描く。side は画面の右で 1 */
  const both = (f: (side: number) => void) => [1, -1].forEach((s) => {
    g.save();
    g.translate(32, 0);
    g.scale(s, 1);
    f(s);
    g.restore();
  });

  g.fillStyle = skin;
  g.fillRect(0, 0, 64, 64);
  // 前髪の落とす影。毛先の形に、とがらせる。額を出す髪では、生え際だけ
  const bare = h.front === 'up' || h.front === 'mid';
  const veil = bare ? 12 : 25;
  fill(shade, () => {
    g.moveTo(0, 0);
    g.lineTo(0, veil + 6);
    for (let i = 0; i < 8; i++) {
      const x = i * 8;
      const d = bare ? 0 : (Math.abs(i - 3.5) / 3.5) ** 2 * 5;
      g.lineTo(x + 4.5, veil + d + 2.2);
      g.lineTo(x + 8, veil + d - 2);
    }
    g.lineTo(64, 0);
  });
  // ほおの赤み。ぼかさず、薄い色を1つ置く
  if ((girl && !manly) || h.eyes === 'round' || joy || mood === 'teary') both(() => {
    fill(mix(skin, '#f0604e', dusky ? 0.16 : joy || mood === 'teary' ? 0.26 : 0.17), () => g.ellipse(17.6, 46.4, 4.4, 1.9, 0, 0, 7));
    if (N >= 128 && girl) line(mix(skin, '#e0503e', 0.42), 0.4, () => {
      for (const x of [16, 17.8, 19.6]) {
        g.moveTo(x + 0.5, 45.6);
        g.lineTo(x - 0.5, 47.2);
      }
    });
  });

  const [x0, x1] = [FROM, FROM + e.wide];
  const mid = (x0 + x1) / 2 - 0.2;
  const high = e.high * (mood === 'oh' ? 1.1 : 1) * (girl || manly ? 1 : 0.92);
  const low = FLOOR;
  const lid = low - high + (mood === 'doubt' ? high * 0.32 : 0);
  /** 目尻と目頭の、上まぶたの線の降りる所 */
  const outY = low - high * 0.4 - e.tilt;
  const inY = low - high * 0.42 + e.tilt * 0.35;
  const k = 2.6 + e.flat * 2;
  /** 上まぶたの線。いちばん高い所は中ほどで、目尻へは急に降りる */
  const upper = (d = 0, out = 0) => {
    g.bezierCurveTo(x0 + 0.5, lid + d + high * 0.16, mid - k, lid + d, mid + 0.4, lid + d - e.tilt * 0.12);
    g.bezierCurveTo(mid + k + 0.6, lid + d - e.tilt * 0.25, x1 - 0.5 + out, lid + d + high * 0.16 - e.tilt * 0.6, x1 + out, outY);
  };
  const closed = shut || mood === 'sorry' || joy;
  both((side) => {
    if (hidden(side)) return;
    if (closed) {
      // 笑った目は上へ、つぶった目は下へふくらむ弧。真ん中ほど太い
      const up = joy;
      const y = up ? low - 1.5 : low - 3.4;
      const c = up ? -high * 0.82 : high * 0.42;
      fill(LINE, () => {
        g.moveTo(x0 + 0.2, y);
        g.quadraticCurveTo(mid, y + c * 1.5 - 0.9 * fat, x1 + 0.6, y - e.tilt * 0.4);
        g.quadraticCurveTo(mid, y + c * 1.5 + 1.5 * fat, x0 + 0.2, y);
      });
      if (girl && !far) line(LINE, 0.7, () => {
        g.moveTo(x1 - 0.6, y + (up ? -0.8 : 0.3));
        g.lineTo(x1 + 1.9, y + (up ? 0.6 : 1));
        g.moveTo(x1 - 2.2, y + c * 0.35);
        g.lineTo(x1 + 0.7, y + c * 0.35 + (up ? -0.7 : 1.5));
      });
      // 目尻にたまった涙
      if (mood === 'weep' && !far) drop(g, x1 - 1.5, low + 0.3, 1);
      return;
    }
    g.save();
    g.beginPath();
    g.moveTo(x0 + 0.5, inY);
    upper();
    g.quadraticCurveTo(x1 - 0.5, low - 0.8, x1 - 3, low + 0.1);
    g.quadraticCurveTo(mid, low + 0.9, x0 + 2.6, low - 0.1);
    g.quadraticCurveTo(x0 + 0.5, low - 1.6, x0 + 0.5, inY);
    g.closePath();
    g.clip();
    g.fillStyle = '#fffdfb';
    g.fillRect(x0 - 2, lid - 4, e.wide + 5, high + 8);
    // 瞳。縦長の丸で、上はまぶたに隠れ、下は下まぶたに触れる
    const r = e.iris * (mood === 'oh' ? 0.84 : 1);
    const ry = Math.min(r * e.tall, high * (0.5 + e.cover * 0.5));
    const cy = low + 0.5 - (e.float ?? 0) - ry - (mood === 'oh' ? 1.2 : 0);
    const cx = mid - 0.35;
    const oval = (a: number, b: number, dy: number, c: string) => {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(cx, cy + dy, a, b, 0, 0, 7);
      g.fill();
    };
    const dark = mix(iris, '#1a1030', 0.72);
    oval(r, ry, 0, dark);
    g.save();
    g.beginPath();
    g.ellipse(cx, cy, r - 0.55, ry - 0.55, 0, 0, 7);
    g.clip();
    // 上は暗く、下へ明るく。境目ははっきり
    g.fillStyle = iris;
    g.fillRect(cx - r, cy - ry * 0.18, r * 2, ry * 2);
    g.fillStyle = mix(iris, '#1a1030', 0.42);
    g.beginPath();
    g.ellipse(cx, cy - ry * 0.5, r * 1.15, ry * 0.62, 0, 0, 7);
    g.fill();
    g.fillStyle = mix(iris, '#ffffff', 0.38);
    g.beginPath();
    g.ellipse(cx, cy + ry * 0.92, r * 0.86, ry * 0.5, 0, 0, 7);
    g.fill();
    g.restore();
    oval(r * 0.36, ry * 0.42, ry * 0.02, '#160e20');
    // まぶたの影
    g.fillStyle = 'rgba(60,40,90,0.34)';
    g.beginPath();
    g.moveTo(x0 - 1, lid - 3);
    g.lineTo(x1 + 2, lid - 3);
    g.lineTo(x1 + 2, outY + 1);
    g.quadraticCurveTo(mid, lid + high * 0.16, x0 - 1, inY + 1);
    g.fill();
    g.restore();
    // 光は、左右とも画面の同じ側に。大きい1つと、斜め下の小さい1つ
    const dot = (x: number, y: number, a: number, b: number, c: string) => fill(c, () => g.ellipse(cx + x * side, y, a * Math.min(fat, 1.3), b * Math.min(fat, 1.3), 0, 0, 7));
    const big = manly ? 0.8 : 1;
    const hi = Math.max(cy - ry * 0.46, lid + 2.1 + r * 0.3);
    dot(-r * 0.4, hi, r * 0.3 * big, r * 0.4 * big, '#ffffff');
    if (!far) dot(r * 0.44, cy + ry * 0.48, r * 0.17 * big, r * 0.17 * big, '#ffffff');
    if (mood === 'teary') {
      // うるんだ目。下の縁にたまった涙と、揺れる光を足す
      dot(r * 0.02, cy + ry * 0.66, r * 0.34, r * 0.2, 'rgba(255,255,255,0.9)');
      dot(-r * 0.62, cy + ry * 0.2, r * 0.13, r * 0.13, '#ffffff');
      fill('rgba(214,242,255,0.95)', () => {
        g.moveTo(x0 + 2.4, low - 1.3);
        g.quadraticCurveTo(mid, low + 0.1, x1 - 1.4, low - 2.6);
        g.quadraticCurveTo(x1 + 0.2, low + 1.2, x1 - 2.4, low + 1.3);
        g.quadraticCurveTo(mid, low + 1.7, x0 + 2.4, low - 1.3);
      });
      // こぼれる手前の1粒
      fill('#9fd4ea', () => g.ellipse(x1 - 2.2, low + 2.9, 1.35, 1.9, 0, 0, 7));
      fill('#f2fcff', () => g.ellipse(x1 - 2.4, low + 2.7, 0.85, 1.35, 0, 0, 7));
    }
    // 上まぶた。この顔でいちばん濃い線。目頭は細く、目尻へ太くなって下へ回り込む
    const t = (girl && !manly ? 1.75 : 1.45) * fat;
    const wing = girl && !manly ? 1.5 : 0.5;
    fill(LINE, () => {
      g.moveTo(x0 - 0.1, inY + 0.6);
      upper(0.4, -0.5);
      g.lineTo(x1 - 0.5, outY + high * 0.13);
      g.lineTo(x1 + 0.7, outY + high * 0.04);
      g.lineTo(x1 + 0.6 + wing, outY - 0.9 - e.tilt * 0.3);
      g.bezierCurveTo(x1 - 0.3, lid - t * 0.55 + high * 0.1 - e.tilt * 0.65, mid + k + 0.8, lid - t - e.tilt * 0.3, mid + 0.4, lid - t * 0.92 - e.tilt * 0.12);
      g.bezierCurveTo(mid - k, lid - t * 0.8, x0 + 0.2, lid + high * 0.1, x0 - 0.1, inY + 0.6);
    });
    if (girl && !manly && !far) fill(LINE, () => {
      // 目尻のまつげを2本
      g.moveTo(x1 - 0.8, outY - 2.2 - e.tilt * 0.2);
      g.lineTo(x1 + 2.5, outY - 3.4 - e.tilt * 0.3);
      g.lineTo(x1 + 0.3, outY - 0.6);
      g.moveTo(x1 - 0.2, outY - 0.3);
      g.lineTo(x1 + 2.1, outY + 0.5);
      g.lineTo(x1 - 0.3, outY + 1.3);
    });
    if (!far) {
      // 二重の線は短く。下まぶたは、目尻の側だけ
      line(mix(shade, LINE, 0.35), 0.42, () => {
        g.moveTo(mid - 2.6, lid - t - 1.5);
        g.quadraticCurveTo(mid + 2.6, lid - t - 2.1 - e.tilt * 0.4, x1 - 1.3, lid + high * 0.1 - t - 0.5 - e.tilt * 0.7);
      });
      line(mix(LINE, skin, 0.25), 0.55, () => {
        g.moveTo(mid + 0.6, low + 0.7);
        g.quadraticCurveTo(x1 - 3, low + 0.6, x1 - 1.3, low - 1.4);
      });
    }
  });

  // まゆ。細い1本の弧。目から離し、眉間の側が少し太い
  const B = { soft: [0.5, -0.9, 0.9, 0.95], keen: [1.9, -0.3, -0.9, 1.05], mild: [-0.5, -0.7, 1.7, 0.95], flat: [0.7, 0.2, 0.6, 1.05], bold: [1.3, -0.5, 0.5, 1.9], fierce: [2.9, 0.1, -0.9, 1.9] }[e.brow];
  const M = { calm: [0, 0, 0], smile: [-0.7, -1.2, -0.3], glad: [-1, -1.6, -0.2], oh: [-2, -2.8, -1.8], doubt: [2.6, 1, 0.2], sorry: [-2.8, -0.4, 2.2], teary: [-2.6, -1, 1.2], weep: [-2.9, -1.2, 1.5] }[mood];
  const by = (closed ? FLOOR - 13 : low - high) - (manly ? 4.4 : 5.6);
  const w = B[3] * (girl ? 0.85 : 1.1) * (far ? fat * 0.8 : 1);
  both((side) => {
    if (hidden(side)) return;
    // 疑うときは、片方の眉だけを上げる
    const lift = mood === 'doubt' && side > 0 ? -2.6 : 0;
    const [a, b, c] = [by + B[0] + M[0] + lift, by + B[1] + M[1] + lift, by + B[2] + M[2] + lift * 0.6];
    fill(ink, () => {
      g.moveTo(x0 + 0.4, a - w * 0.4);
      g.quadraticCurveTo(mid + 0.5, b - w * 0.9, x1 + 0.4, c);
      g.quadraticCurveTo(mid + 0.5, b + w * 0.35, x0 + 0.6, a + w * 0.6);
    });
  });
  const ink2 = dusky ? mix(skin, '#2a0c12', 0.8) : mix(skin, '#7a2c30', N > 64 ? 0.82 : 0.96);
  const y = girl ? 52.2 : 51.8;
  if (N >= 64) {
    // 鼻は、先の下に小さな影を1つ
    fill(mix(skin, '#9c3c36', dusky ? 0.4 : 0.46), () => {
      g.moveTo(31.3, 47.3);
      g.lineTo(32.9, 47);
      g.lineTo(32.3, 48);
    });
  }
  if (N >= 32) {
    const wide = mood === 'glad' ? 5 : mood === 'weep' ? 4.6 : mood === 'smile' || mood === 'teary' ? 3.9 : mood === 'oh' ? 1.7 : 2.5;
    if (joy || mood === 'smile' || mood === 'teary' || mood === 'oh') {
      // 開けた口。上の線はまっすぐに近く、下はまるい
      const deep = joy ? 4.4 : mood === 'oh' ? 3.1 : 2.7;
      g.save();
      g.beginPath();
      if (mood === 'oh') g.ellipse(32, y + 1, wide, deep * 0.62, 0, 0, 7);
      else {
        g.moveTo(32 - wide, y - 0.7);
        g.quadraticCurveTo(32, y + 0.5, 32 + wide, y - 0.7);
        g.bezierCurveTo(32 + wide * 0.75, y + deep * 1.15, 32 - wide * 0.75, y + deep * 1.15, 32 - wide, y - 0.7);
      }
      g.closePath();
      g.fillStyle = '#8a2c38';
      g.fill();
      g.clip();
      g.fillStyle = '#f0908a';
      g.beginPath();
      g.ellipse(32, y + deep * 0.95, wide * 0.66, deep * 0.42, 0, 0, 7);
      g.fill();
      if (joy) {
        g.fillStyle = '#ffffff';
        g.fillRect(32 - wide, y - 2, wide * 2, 2.9);
      }
      g.restore();
      if (mood !== 'oh') line(ink2, 0.55, () => {
        g.moveTo(32 - wide, y - 0.7);
        g.quadraticCurveTo(32, y + 0.5, 32 + wide, y - 0.7);
      });
    } else {
      const smirk = h.eyes === 'sharp' || h.eyes === 'half' || manly;
      line(ink2, 0.68, () => {
        if (mood === 'sorry') {
          g.moveTo(32 - wide, y + 0.5);
          g.quadraticCurveTo(32, y - 1, 32 + wide, y + 0.5);
        } else if (mood === 'doubt') {
          g.moveTo(32 - 1.8, y + 0.4);
          g.quadraticCurveTo(32, y - 0.5, 32 + 1.9, y + 0.1);
        } else if (smirk) {
          g.moveTo(32 - wide, y + 0.1);
          g.quadraticCurveTo(32.4, y + 0.5, 32 + wide + 0.3, y - 0.7);
        } else {
          g.moveTo(32 - wide, y - 0.5);
          g.quadraticCurveTo(32, y + 0.9, 32 + wide, y - 0.5);
        }
      });
    }
    // 下唇の影は、ごく短く
    if (N >= 128 && !joy) line(shade, 0.5, () => {
      const d = mood === 'oh' ? 4.4 : mood === 'smile' ? 3.9 : 2.5;
      g.moveTo(31, y + d);
      g.lineTo(33, y + d);
    });
  }
  if (h.extra === 'glasses') {
    const c = cfg.accent[h.accent].color === '#f4efe2' ? '#4a4450' : mix(cfg.accent[h.accent].color, '#2b2430', 0.35);
    both(() => {
      // 下の縁だけの眼鏡。上の枠は前髪とまゆに混ざって汚く見える
      line(c, 0.9, () => {
        g.moveTo(x0 - 1.8, low - 7);
        g.bezierCurveTo(x0 - 1.4, low + 4.2, x1 + 1, low + 4.4, x1 + 2, low - 7.4);
        g.lineTo(x1 + 12, low - 8);
        g.moveTo(0, low - 6.4);
        g.lineTo(x0 - 1.8, low - 6);
      });
    });
  }
  return cv;
}

/** 涙の1粒。明るい縁と、白い光。汗に見えないよう、ふちを水色にして、目の端から始める */
function drop(g: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const one = (c: string, dx: number, dy: number, a: number, b: number) => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x + dx * size, y + dy * size, a * size, b * size, 0, 0, 7);
    g.fill();
  };
  one('#7fc0e2', 0, 0, 1.45, 2);
  one('#d9f3ff', -0.1, -0.1, 0.95, 1.45);
  one('#ffffff', -0.3, 0.45, 0.45, 0.6);
}
/** 1粒が流れて消えるまでと、もう片方が遅れる秒数 */
const FALL = 1.35;
const LATE = 0.55;
/** 涙が流れ終わるまでの秒数 */
export const TEARS = FALL + LATE + 0.35;
/** 目の端から頬へ、あごの手前まで。頬の丸みに沿って、少しふくらんでから内へ入る */
const path = (x: number, y: number, u: number): [number, number] => [x + Math.sin(u * Math.PI * 0.8) * 0.9 - u * u * 2.4, y + u * 12];
let sheet: { cv: HTMLCanvasElement; map: THREE.CanvasTexture } | null = null;
/** 泣き笑いの顔に、流れる途中の涙を描き足した絵。t は流れ始めてからの秒数。動いている間だけ呼ぶ */
export function tearMap(h: Human, t: number): THREE.Texture {
  const base = faceMap(h, false, 'weep').image as HTMLCanvasElement;
  const N = base.width;
  if (!sheet) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const map = new THREE.CanvasTexture(cv);
    map.generateMipmaps = false;
    map.minFilter = THREE.LinearFilter;
    map.colorSpace = THREE.SRGBColorSpace;
    sheet = { cv, map };
  }
  const g = sheet.cv.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(base, 0, 0);
  g.scale(N / 64, N / 64);
  const [x, y] = [FROM + EYES[h.eyes].wide - 1.5, FLOOR + 1.2];
  for (const [side, late] of [[1, 0], [-1, LATE]]) {
    const s = (t - late) / FALL;
    if (s <= 0 || s > 1 + 0.35 / FALL) continue;
    g.save();
    g.translate(32, 0);
    g.scale(side, 1);
    // ゆっくり動き出して、途中から速く
    const u = Math.min(1, s) ** 1.9;
    const from = Math.max(0, u - 0.42 * Math.min(1, u * 2));
    const fade = s > 1 ? 1 - (s - 1) / (0.35 / FALL) : 1;
    g.strokeStyle = `rgba(190,232,250,${(0.8 * fade).toFixed(3)})`;
    g.lineCap = 'round';
    g.lineWidth = 0.95;
    g.beginPath();
    for (let i = 0; i <= 8; i++) g.lineTo(...path(x, y, from + ((u - from) * i) / 8));
    g.stroke();
    // あごの手前で、細くなって消える
    const size = s > 1 ? 0 : Math.min(1, (1 - u) / 0.28);
    if (size > 0.05) drop(g, ...path(x, y, u), 0.55 + 0.45 * size);
    g.restore();
  }
  sheet.map.needsUpdate = true;
  return sheet.map;
}

const made = new Map<string, THREE.Texture>();
/** 同じ見た目の絵は使い回す */
export function faceMap(h: Human, shut: boolean, mood: Mood = 'calm'): THREE.Texture {
  const key = [h.shape, h.eyes, h.iris, h.skin, tintOf(h), h.front, h.extra === 'glasses' ? h.accent : '', shut, mood].join();
  let t = made.get(key);
  if (!t) {
    const levels = [256, 128, 64, 32, 16].map((n) => draw(n, h, shut, mood));
    t = new THREE.CanvasTexture(levels[0]);
    t.mipmaps = levels as unknown as typeof t.mipmaps;
    t.generateMipmaps = false;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapNearestFilter;
    t.colorSpace = THREE.SRGBColorSpace;
    made.set(key, t);
  }
  return t;
}
