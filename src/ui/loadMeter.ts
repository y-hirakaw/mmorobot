import { loadLabel } from '../core/weight';

const WIDE = 1.3;
const at = (load: number) => Math.min(1, load / WIDE) * 100;

export interface Lift {
  mass: number;
  lift: number;
}

/**
 * 重さと浮揚力の釣り合いを、1本の棒と言葉で見せる。
 * next を渡すと、付け替えたあとの重さを添え、棒の増える分は縞、減る分は薄い色で重ねる
 */
export function loadMeter(mass: number, lift: number, next?: Lift): string {
  const now = mass / lift;
  const load = next ? next.mass / next.lift : now;
  const kind = load > 1 ? 'over' : load > 0.9 ? 'full' : '';
  const gap = next ? Math.round((next.mass - mass) * 10) / 10 : 0;
  const same = !next || (!gap && next.lift === lift);
  const t = (a: string, b: string) => (same || a === b ? `<b>${a}</b>` : `${a}<s class="to"></s><b>${b}</b>`);
  const delta = same || !gap ? '' : `<small class="${gap > 0 ? 'more' : 'less'}">${gap > 0 ? '+' : '-'}${Math.abs(gap).toFixed(1)} t</small>`;
  const low = at(Math.min(now, load));
  const ghost = same ? '' : `<u class="${load > now ? 'gain' : 'cut'}" style="left:${low}%;width:${at(Math.max(now, load)) - low}%"></u>`;
  return `<div class="load ${kind}"><span>重さ ${t(mass.toFixed(1), (next?.mass ?? mass).toFixed(1))} / 浮揚力 ${t(String(lift), String(next?.lift ?? lift))} t${delta}</span><em>${loadLabel(load)}</em><i><u style="width:${low}%"></u>${ghost}</i></div>`;
}
