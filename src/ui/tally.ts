/** 速い連射と散弾は、この間隔で1つの数字にまとめる（秒） */
export const BEAT = 0.12;
/** クリティカルは間引かない。同じ引き金の散弾だけを、1つの大きい数字にまとめる（秒） */
export const SAME = 0.05;

/** 何発も当たる技の、1回の合計。use は1回ごとの番号（core/use.ts） */
export interface Total { use: number; enemy: number; n: number; sum: number; idle: number }
/** 技の1回ごと、敵ごとに足す。別の技や、次に使った分とは混ざらない */
export function count(list: Total[], use: number, enemy: number, amount: number): Total {
  let t = list.find((k) => k.use === use && k.enemy === enemy);
  if (!t) list.push((t = { use, enemy, n: 0, sum: 0, idle: 0 }));
  t.n++;
  t.sum += amount;
  t.idle = 0;
  return t;
}
/** その敵の頭の上に出す合計。2発から出す。重なったら、あとから使った技を出す */
export const leading = (list: Total[], enemy: number) => list.filter((k) => k.enemy === enemy && k.n > 1).reduce<Total | null>((a, b) => (a && a.use > b.use ? a : b), null);

/** 1発ごとの数字の間引き。出してよい時はまとめた数を返し、まだ早ければ溜めておく */
export class Beat<T> {
  private gap = 0;
  private sum = 0;
  private best = 0;
  private hit: T | null = null;
  constructor(private readonly every = BEAT) {}
  push(hit: T, amount: number) {
    this.sum += amount;
    // 場所や属性は、まとめた中でいちばん大きい1発に合わせる
    if (!this.hit || amount > this.best) [this.hit, this.best] = [hit, amount];
  }
  step(dt: number): { hit: T; amount: number; best: number } | null {
    this.gap -= dt;
    if (!this.hit || this.gap > 0) return null;
    const out = { hit: this.hit, amount: this.sum, best: this.best };
    this.gap = this.every;
    this.sum = this.best = 0;
    this.hit = null;
    return out;
  }
}

/** 画面の四角。x と y は真ん中 */
export interface Box { x: number; y: number; w: number; h: number }
export const clash = (a: Box, b: Box) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
/** ほかの物をよけて、上か下の近い方へずらした y。far より離れるなら null。was は前にずらした量で、境目で上下に行き来しないよう同じ側を選びやすくする */
export function dodge(b: Box, taken: Box[], high: number, far: number, was: number): number | null {
  const cost = (y: number) => Math.abs(y - b.y) - (was && Math.sign(y - b.y) === Math.sign(was) ? 12 : 0);
  const near = [rise(b, taken, high), rise(b, taken, high, true)].filter((y): y is number => y !== null && Math.abs(y - b.y) <= far).sort((p, q) => cost(p) - cost(q));
  return near[0] ?? null;
}
/** ほかの物に重ならない高さまで、上へ押し上げた y を返す。down なら下へ押し下げる。どこにも置けなければ null */
export function rise(b: Box, taken: Box[], high: number, down = false): number | null {
  let { y } = b;
  for (let i = 0; i < 12; i++) {
    const r = taken.find((t) => clash(t, { ...b, y }));
    if (!r) return y - b.h / 2 < 2 || y + b.h / 2 > high - 2 ? null : y;
    y = r.y + ((r.h + b.h) / 2 + 1) * (down ? 1 : -1);
  }
  return null;
}
