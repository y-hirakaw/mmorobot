/** 画面に出す札1つ。left と top は、ずらす前の左上。first は優先して残す、d は自分からの距離 */
export interface Tag { left: number; top: number; w: number; h: number; d: number; first?: boolean }
/** 上下にずらす量の候補。近い順 */
const SHIFTS = [0, -24, 24, -48, 48];
type Box = Pick<Tag, 'left' | 'top' | 'w' | 'h'>;
const hits = (a: Box, b: Box) => a.left < b.left + b.w + 6 && b.left < a.left + a.w + 6 && a.top < b.top + b.h + 2 && b.top < a.top + a.h + 2;

/**
 * 重なる札を譲り合わせる。危険の札、次に近い物から場所を取り、あとの物は上下へずらす。それでも空かなければ null（出さない）。
 * was は前のコマのずらし方。同じ所から試すので、少し動いただけでは跳ねない
 */
export function giveWay(tags: (Tag | null)[], solid: Box[], was: (number | null)[] = []): (number | null)[] {
  const out: (number | null)[] = tags.map(() => null);
  const taken = [...solid];
  const order = tags.flatMap((t, i) => (t ? [{ t, i }] : [])).sort((a, b) => Number(!!b.t.first) - Number(!!a.t.first) || a.t.d - b.t.d);
  for (const { t, i } of order) {
    const last = was[i];
    const shift = (last == null ? SHIFTS : [last, ...SHIFTS]).find((s) => !taken.some((b) => hits({ ...t, top: t.top + s }, b)));
    if (shift === undefined) continue;
    out[i] = shift;
    taken.push({ ...t, top: t.top + shift });
  }
  return out;
}
/** 札の字のおよその幅（px）。毎コマ画面に聞くと重いので、数えて出す */
export const textWidth = (s: string, size = 13) => [...s].reduce((w, c) => w + (c > '\u00ff' ? size : size * 0.58), 0);
