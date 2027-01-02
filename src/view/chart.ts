import { makeRng } from '../core/math';
import type { MapId } from '../core/world';

/**
 * 全体の地図の背景。広い世界はまだ決まっていないので、仮の地形を計算で描く。
 * 印のある土地のまわりだけがはっきり見え、離れた所は霧に隠れる。土地の位置は maps/<土地>.json の chart（左上からの%）
 */
const W = 352;
const H = 176;
let made: string | null = null;

/** なめらかにつないだ乱数。大きな起伏から細かい起伏まで重ねる */
function terrain(seed: number) {
  const rng = makeRng(seed);
  const n = 64;
  const grid = Array.from({ length: n * n }, () => rng());
  const ease = (t: number) => t * t * (3 - 2 * t);
  const at = (x: number, y: number) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [ease(x - i), ease(y - j)];
    const g = (a: number, b: number) => grid[(((b % n) + n) % n) * n + (((a % n) + n) % n)];
    return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v;
  };
  return (x: number, y: number, size: number, folds = 4) => {
    let sum = 0;
    let all = 0;
    for (let k = 0, a = 1, f = 1 / size; k < folds; k++, a *= 0.5, f *= 2) {
      sum += at(x * f + k * 17, y * f + k * 9) * a;
      all += a;
    }
    return sum / all;
  };
}
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k);
/** 2×2の網点。色の境目と霧を、ゲームの絵と同じドットの粗さでなじませる */
const DOT = [[0, 0.5], [0.75, 0.25]];

const SOIL = ['#6b5f43', '#85754f', '#9c8a5e', '#b3a071'].map(rgb);
const TINT: Partial<Record<MapId, string[]>> = {
  valley: ['#3f4850', '#59646c', '#7b868c', '#a3abad'],
  graveyard: ['#4a332f', '#6b463d', '#87594a', '#a67560'],
  brine: ['#6f6a5e', '#8b8576', '#aaa390', '#cfcaba'],
  still: ['#16161f', '#20212c', '#2b2c3a', '#3a3c4c'],
  yard: ['#2f3a30', '#445242', '#5d6f55', '#7c9068'],
  works: ['#4a4f45', '#5f6355', '#777a67', '#8f907b'],
};

export function chart(marks: { id: MapId; x: number; y: number }[], roads: [number[], number[]][]): string {
  if (made) return made;
  const noise = terrain(2327);
  const spots = marks.map((m) => ({ ...m, px: (m.x / 100) * W, py: (m.y / 100) * H, soil: TINT[m.id]?.map(rgb) }));
  const near = (x: number, y: number, id: MapId) => {
    const s = spots.find((k) => k.id === id);
    return s ? Math.hypot(x - s.px, (y - s.py) * 1.1) : 999;
  };
  // 高さ。谷は切り立った尾根、墓場は砲弾の穴だらけにする
  const holes = makeRng(91);
  const grave = spots.find((s) => s.id === 'graveyard');
  const craters = grave ? Array.from({ length: 13 }, () => ({ x: grave.px + (holes() - 0.5) * 78, y: grave.py + (holes() - 0.5) * 40, r: 2.5 + holes() * 5.5 })) : [];
  const height = (x: number, y: number) => {
    let h = noise(x, y, 46);
    const v = Math.max(0, 1 - near(x, y, 'valley') / 50);
    if (v) h += v * (0.42 - Math.abs(noise(x + 90, y * 1.6, 17, 3) - 0.5) * 2.6);
    for (const c of craters) {
      const d = Math.hypot(x - c.x, (y - c.y) * 1.25) / c.r;
      if (d < 1.35) h += d < 0.85 ? -0.16 : 0.12;
    }
    return h;
  };
  const coast = (x: number, y: number) => x / W + (noise(x, y, 38) - 0.5) * 0.5 - (y / H - 0.5) * 0.18;

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dot = DOT[y % 2][x % 2] - 0.375;
    const h = height(x, y);
    const shore = coast(x, y);
    let col: number[];
    if (shore > 0.9) {
      // 干上がった海。岸に沿って、水が引いた跡の線が並ぶ
      const k = (shore - 0.9) * 26;
      col = mix(rgb('#40545a'), rgb('#26363c'), Math.min(1, (shore - 0.9) * 4));
      if (k % 1 < 0.2 && k < 4) col = rgb('#6f8584');
    } else {
      let soil = SOIL;
      let most = 0;
      for (const s of spots) {
        const k = 1 - Math.hypot(x - s.px, (y - s.py) * 1.1) / 44 + (noise(x + 40, y + 70, 12, 2) - 0.5) * 0.7 + dot * 0.25;
        if (s.soil && k > 0.12 && k > most) {
          soil = s.soil;
          most = k;
        }
      }
      const step = Math.max(0, Math.min(3, Math.floor((h - 0.25) * 6.4 + dot * 0.9)));
      col = soil[step];
      // 左上から光を当て、起伏の陰を付ける
      const slope = (height(x + 1, y + 1) - height(x - 1, y - 1)) * 5;
      col = mix(col, slope > 0 ? rgb('#1f2420') : rgb('#fff1c9'), Math.min(0.42, Math.abs(slope)));
      // 等高線
      if (Math.floor(h * 13) !== Math.floor(height(x + 1, y) * 13) || Math.floor(h * 13) !== Math.floor(height(x, y + 1) * 13)) col = mix(col, rgb('#2c2a20'), 0.2);
    }
    // 印から離れるほど霧が濃くなる
    const far = Math.min(...spots.map((s) => Math.hypot(x - s.px, (y - s.py) * 1.15)));
    const fog = (far - 34) / 34 + (noise(x + 200, y + 30, 26) - 0.5) * 1.1 + dot * 0.3;
    col = mix(col, rgb('#1b2220'), fog < 0.1 ? 0 : fog < 0.45 ? 0.38 : fog < 0.8 ? 0.68 : 0.88);
    img.data.set([...col, 255], (y * W + x) * 4);
  }
  ctx.putImageData(img, 0, 0);

  // 荒野の廃墟と、工廠の敷地。小さな四角を街区のように並べる
  const rng = makeRng(77);
  const town = (id: MapId, n: number, spread: number, color: string, top: string, grid: number) => {
    const s = spots.find((k) => k.id === id);
    if (!s) return;
    for (let i = 0; i < n; i++) {
      const x = Math.round((s.px + (rng() - 0.5) * spread * 2) / grid) * grid;
      const y = Math.round((s.py + (rng() - 0.5) * spread * 1.2) / grid) * grid;
      const [w, d, up] = [2 + Math.floor(rng() * 3), 2 + Math.floor(rng() * 2), 1 + Math.floor(rng() * 3)];
      ctx.fillStyle = '#1f2420aa';
      ctx.fillRect(x + 1, y + 1, w + 1, d);
      ctx.fillStyle = color;
      ctx.fillRect(x, y - up, w, d + up);
      ctx.fillStyle = top;
      ctx.fillRect(x, y - up, w, d - 1);
    }
  };
  town('waste', 46, 34, '#4e4a3a', '#8d866c', 1);
  town('works', 30, 15, '#33372f', '#a19b80', 4);
  town('yard', 54, 24, '#26302a', '#a9b896', 4);
  // 土地をつなぐ道
  ctx.fillStyle = '#f0dca0';
  for (const [a, b] of roads) {
    const [ax, ay, bx, by] = [(a[0] / 100) * W, (a[1] / 100) * H, (b[0] / 100) * W, (b[1] / 100) * H];
    const n = Math.round(Math.hypot(bx - ax, by - ay));
    for (let i = 0; i < n; i++) {
      if (i % 5 > 2) continue;
      const t = i / n;
      const bend = Math.sin(t * Math.PI) * 5;
      ctx.fillRect(Math.round(ax + (bx - ax) * t + (by - ay > 0 ? bend : -bend) * 0.5), Math.round(ay + (by - ay) * t + bend * 0.4), 1, 1);
    }
  }
  return (made = c.toDataURL());
}
