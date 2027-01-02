/** これより間が空いたら、別の攻撃として数え直す。合計もここから薄れる（秒） */
export const JOIN = 0.5;
/** 速い連射は、この間隔でまとめて1つの「+」にする（秒）。これより速く差し替わると読めない */
export const BEAT = 0.1;
/** 次が来ない時に「+」を見せておく長さと、合計へ吸い込まれる長さ（秒） */
export const HOLD = 0.16;
export const SLIDE = 0.08;

export interface Add { amount: number; crit: boolean; echo: boolean; color: string; age: number }
/** 敵1体に続けて当たった分。shown は画面の合計で、「+」が吸い込まれるたびに total へ追いつく */
export interface Run {
  n: number;
  total: number;
  shown: number;
  idle: number;
  crit: boolean;
  plus: Add | null;
  next: Add | null;
}
export const createRun = (): Run => ({ n: 0, total: 0, shown: 0, idle: 9, crit: false, plus: null, next: null });
export const restart = (r: Run) => void Object.assign(r, createRun());

/** 1発を足す。1発だけの間（true を返す）は、ふつうの数字に任せる。「+」は狙っている敵だけ */
export function count(r: Run, hit: Omit<Add, 'age'>, main: boolean): boolean {
  if (r.idle > JOIN) restart(r);
  r.n++;
  r.total += hit.amount;
  r.crit ||= hit.crit;
  r.idle = 0;
  if (r.n === 1 && !hit.echo) {
    r.shown = r.total;
    return true;
  }
  if (!main) {
    settle(r);
    return false;
  }
  const k = r.next;
  if (!k) r.next = { ...hit, age: 0 };
  else {
    // まとめた中にクリティカルがあればその色。残像の分が混ざっても、自分の1発があればその色で出す
    if (!hit.echo && (k.echo || (hit.crit && !k.crit))) k.color = hit.color;
    k.amount += hit.amount;
    k.crit ||= hit.crit;
    k.echo &&= hit.echo;
  }
  return false;
}
/** 待っている分を、すべて合計へ入れる */
export function settle(r: Run) {
  r.shown = r.total;
  r.plus = r.next = null;
}
/** 時間を進める。「+」が合計へ入った瞬間に true */
export function pass(r: Run, dt: number): boolean {
  r.idle += dt;
  let hit = false;
  if (r.plus) {
    r.plus.age += dt;
    if (r.plus.age >= (r.next ? BEAT : HOLD + SLIDE)) {
      r.shown += r.plus.amount;
      r.plus = null;
      hit = true;
    }
  }
  if (!r.plus && r.next) [r.plus, r.next] = [r.next, null];
  return hit;
}

/** 画面の四角。x と y は真ん中 */
export interface Box { x: number; y: number; w: number; h: number }
export const clash = (a: Box, b: Box) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
/** ほかの物に重ならない、初めの置き場所の番号。前の場所が空いていれば動かさない。無ければ -1 */
export function spot(spots: Box[], taken: Box[], last: number, wide: number, high: number): number {
  const free = (b: Box) => b.x - b.w / 2 >= 2 && b.x + b.w / 2 <= wide - 2 && b.y - b.h / 2 >= 2 && b.y + b.h / 2 <= high - 2 && !taken.some((t) => clash(t, b));
  return last >= 0 && last < spots.length && free(spots[last]) ? last : spots.findIndex(free);
}
