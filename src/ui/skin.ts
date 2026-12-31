import { SCHOOL } from '../view/artView';

/**
 * 画面の「皮」。角を落とした装甲板の枠と、背景の紋を SVG で作り、CSS の変数に渡す（使う側は skin.css）。
 * 枠は9つに切って伸ばすので、どの大きさでも角と端子の形が崩れない
 */
const svg = (w: number, h: number, body: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`)}")`;
const S = 48;

interface Plate {
  fill: string;
  line: string;
  /** 落とす角の大きさ。左上、右上、右下、左下 */
  cut?: [number, number, number, number];
  /** 左上に付ける端子の色 */
  pin?: string;
  /** 内側に重ねる、細い光の線 */
  glow?: string;
  width?: number;
}
const outline = ([a, b, c, d]: number[], i: number) => {
  const e = S - i;
  // 内側へ寄せるほど、斜めの辺も平行に寄る
  const k = i * 0.414;
  const p = (n: number) => (n ? n + k : 0);
  return `M${i + (a ? p(a) - i + i * 0.586 : 0)} ${i}H${e - (b ? p(b) - i * 0.414 : 0)}L${e} ${i + (b ? p(b) - i * 0.414 : 0)}V${e - (c ? p(c) - i * 0.414 : 0)}L${e - (c ? p(c) - i * 0.414 : 0)} ${e}H${i + (d ? p(d) - i * 0.414 : 0)}L${i} ${e - (d ? p(d) - i * 0.414 : 0)}V${i + (a ? p(a) - i * 0.414 : 0)}Z`;
};
export function plate({ fill, line, cut = [0, 9, 0, 9], pin, glow, width = 1.5 }: Plate): string {
  return svg(S, S, `<path d="${outline(cut, width / 2)}" fill="${fill}" stroke="${line}" stroke-width="${width}"/>`
    + (glow ? `<path d="${outline(cut, 3.5)}" fill="none" stroke="${glow}" stroke-width="1" opacity="0.45"/>` : '')
    + (pin ? `<path d="M${cut[0] + 2} 0h9v2.500h-9z" fill="${pin}"/>` : ''));
}

/** 2つの色を混ぜる。k が大きいほど b に近い */
function blend(a: string, b: string, k: number, alpha = 1): string {
  const at = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgba(${[0, 1, 2].map((i) => Math.round(at(a, i) + (at(b, i) - at(a, i)) * k)).join()},${alpha})`;
}
const DARK = '#101a19';
/** 通電している部品。その色で光る */
export const live = (color: string, cut?: Plate['cut']) => plate({ fill: blend(DARK, color, 0.24, 0.96), line: color, glow: color, cut });
/** 色の付いた枠だけの部品。戦闘中のスキルのボタンなど、後ろを少し透かす */
export const edged = (color: string, cut?: Plate['cut']) => plate({ fill: blend(DARK, color, 0.14, 0.84), line: color, cut, width: 2 });

/** スキルを使ったとき足元に出る陣と、同じ組み立ての紋。sides は多角形の角の数 */
export function sigil(color: string, sides: number, size = 200, strong = 1): string {
  const c = size / 2;
  const at = (r: number, a: number) => `${(c + Math.sin(a) * r * c).toFixed(1)} ${(c - Math.cos(a) * r * c).toFixed(1)}`;
  const skip = sides > 4 ? 2 : 1;
  const star = [0, Math.PI / sides].map((off) => Array.from({ length: sides }, (_, i) => `M${at(0.78, (i / sides) * Math.PI * 2 + off)}L${at(0.78, ((i + skip) / sides) * Math.PI * 2 + off)}`).join('')).join('');
  const ticks = Array.from({ length: sides * 6 }, (_, i) => `M${at(0.84, (i / (sides * 6)) * Math.PI * 2)}L${at(i % 6 ? 0.88 : 0.95, (i / (sides * 6)) * Math.PI * 2)}`).join('');
  return svg(size, size, `<g fill="none" stroke="${color}" stroke-opacity="${strong}"><circle cx="${c}" cy="${c}" r="${c * 0.97}" stroke-width="1.500"/><circle cx="${c}" cy="${c}" r="${c * 0.8}"/><circle cx="${c}" cy="${c}" r="${c * 0.36}"/><path d="${star}" stroke-width="1.200"/><path d="${ticks}" stroke-width="1.500"/></g>`);
}
/** コロニーの天蓋と同じ、六角の格子 */
const hexes = () => {
  const [w, h] = [56, 97];
  return svg(w, h, `<path d="M28 0v16l28 16.200v32.300L28 80.800 0 64.600V32.300L28 16.200M28 80.800V97" fill="none" stroke="#8fb5a8" stroke-opacity="0.075"/>`);
};

const SIDES: Record<string, number> = { gravity: 6, thunder: 7, thermal: 3, bulwark: 4, tuner: 8 };
let worn = '';
/** 乗っている人のタイプの色を、画面に流す。施設の中では、その施設の色に替える */
export function wearSkin(type: string, color: string, room = '') {
  const key = `${type}:${color}:${room}`;
  if (key === worn) return;
  worn = key;
  const c = room || color;
  const set = (k: string, v: string) => document.documentElement.style.setProperty(k, v);
  set('--mana', c);
  set('--pilot', color);
  set('--f-on', live(c));
  set('--f-tab', live(c, [9, 9, 0, 0]));
  set('--f-page', live(c, [9, 0, 0, 9]));
  set('--sigil', sigil(color, SIDES[type] ?? 6));
  set('--sigil-dim', sigil(c, SIDES[type] ?? 6, 640, 0.13));
}

/** 色の変わらない枠。始めに1回だけ用意する */
export function hangSkin() {
  const set = (k: string, v: string) => document.documentElement.style.setProperty(`--f-${k}`, v);
  const brass = '#c2a25c';
  set('plate', plate({ fill: 'rgba(27,40,38,0.94)', line: '#4d645d', cut: [0, 12, 0, 12], pin: brass }));
  set('sunk', plate({ fill: 'rgba(11,18,18,0.9)', line: '#33443f', cut: [0, 12, 0, 12] }));
  set('btn', plate({ fill: 'rgba(43,60,56,0.96)', line: '#6b857c' }));
  set('hover', plate({ fill: 'rgba(58,81,75,0.98)', line: '#b7cfc5' }));
  set('tab0', plate({ fill: 'rgba(24,36,34,0.96)', line: '#465c55', cut: [9, 9, 0, 0] }));
  set('go', plate({ fill: '#ff6a2b', line: '#ffc3a1', pin: '#1c120a' }));
  set('cell', plate({ fill: 'rgba(33,48,45,0.95)', line: '#546b63', cut: [0, 6, 0, 6] }));
  set('slot', plate({ fill: 'rgba(12,19,19,0.7)', line: '#273530', cut: [0, 6, 0, 6], width: 1 }));
  set('worn', plate({ fill: 'rgba(28,71,64,0.95)', line: '#7ff2d8', cut: [0, 6, 0, 6] }));
  set('own', plate({ fill: 'rgba(24,46,43,0.95)', line: '#5fb8a6', cut: [0, 12, 0, 12], pin: '#7ff2d8' }));
  set('mint', plate({ fill: 'rgba(14,48,44,0.92)', line: '#7ff2d8', glow: '#7ff2d8', pin: '#7ff2d8' }));
  set('warn', plate({ fill: 'rgba(84,38,20,0.95)', line: '#ff8a5c', pin: '#ff8a5c' }));
  set('gold', plate({ fill: 'rgba(66,54,24,0.95)', line: '#ffd34d', cut: [0, 12, 0, 12], pin: '#ffd34d' }));
  set('hud', plate({ fill: 'rgba(16,25,25,0.72)', line: 'rgba(190,214,204,0.5)', cut: [0, 9, 0, 9], pin: brass }));
  set('bone', plate({ fill: 'rgba(240,233,214,0.97)', line: '#fffaf0', cut: [0, 12, 0, 12], pin: '#ff6a2b' }));
  document.documentElement.style.setProperty('--hexes', hexes());
  wearSkin('gravity', SCHOOL['引'][0]);
}

/** メニューの項目の絵。24×24の線画 */
export const PAGE_ICON: Record<string, string> = {
  bag: 'M4 8h16v12H4zM8 8V5h8v3M4 13h16M10 13v3h4v-3',
  gear: 'M12 3l3 2v4l-3 2-3-2V5zM5 9l4 1M19 9l-4 1M4 9v7l3 2M20 9v7l-3 2M9 12l-1 9M15 12l1 9M9 13h6',
  arts: 'M12 7a5 5 0 1 0 .1 0M12 2v5M12 17v5M2 12h5M17 12h5M12 10v4M10 12h4',
  atlas: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  settings: 'M4 7h9M17 7h3M15 4.500v5M4 17h3M11 17h9M9 14.500v5',
  forge: 'M4 9h11l5 3H15v3H9v-3L4 11zM8 15h9v2H8zM6 20h13',
  trade: 'M7 4v13M7 17l-3-3M7 17l3-3M17 20V7M17 7l-3 3M17 7l3 3',
  depot: 'M3 9l9-5 9 5v11H3zM7 20v-7h10v7M7 16.500h10',
  body: 'M9 3h6v4H9zM6 8h12v6H6zM6 9l-2 7M18 9l2 7M9 14l-1 7M15 14l1 7',
  pilots: 'M12 4a4 4 0 1 0 .1 0M4 21c0-5 3.500-8 8-8s8 3 8 8',
};
export const icon = (id: string) => `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="${PAGE_ICON[id]}"/></svg>`;
