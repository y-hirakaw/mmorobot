import { loadLabel } from '../core/weight';

/** 重さと浮揚力の釣り合いを、1本の棒と言葉で見せる */
export function loadMeter(mass: number, lift: number): string {
  const load = mass / lift;
  const kind = load > 1 ? 'over' : load > 0.9 ? 'full' : '';
  return `<div class="load ${kind}"><span>重さ <b>${mass.toFixed(1)}</b> / 浮揚力 <b>${lift}</b> t</span><em>${loadLabel(load)}</em><i><u style="scale:${Math.min(1, load / 1.3)} 1"></u></i></div>`;
}
