import cfg from '../data/weight.json';

/**
 * 重さの扱い。機体は浮揚器で重さの大半を打ち消して動いている。
 * 重さ ÷ 浮揚力 を負荷と呼び、1 を超えると打ち消しきれない分が脚にかかる。
 */
export type LoadEffect = Exclude<keyof typeof cfg.steps, 'load'>;

/** 負荷から、動きに掛ける倍率を出す */
export function loadEffect(kind: LoadEffect, load: number): number {
  const x = cfg.steps.load;
  const y = cfg.steps[kind];
  if (load <= x[0]) return y[0];
  for (let i = 1; i < x.length; i++) {
    if (load <= x[i]) return y[i - 1] + ((y[i] - y[i - 1]) * (load - x[i - 1])) / (x[i] - x[i - 1]);
  }
  return y[y.length - 1];
}
export const loadLabel = (load: number) => cfg.labels.find((l) => load <= l.to)!.text;
