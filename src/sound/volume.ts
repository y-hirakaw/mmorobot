import cfg from '../data/music.json';

/** 効果音と音楽の大きさ。設定画面で0〜100から選び、このブラウザに覚えておく。0 なら鳴らさない */
export type Part = 'sfx' | 'music';
const KEY = 'mmorobot.volume';
/** 音楽の入り切りだけを覚えていたころの名前 */
const OLD = 'mmorobot.music';
export const PARTS: Part[] = ['sfx', 'music'];
const start = (): Record<Part, number> => {
  const v = { ...cfg.dial };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Record<Part, unknown>> | null;
    if (saved) for (const p of PARTS) if (Number.isFinite(saved[p])) v[p] = Math.min(100, Math.max(0, saved[p] as number));
    if (!saved && localStorage.getItem(OLD) === 'off') v.music = 0;
  } catch {
    // 読めなければ、はじめの大きさで鳴らす
  }
  return v;
};
const now = start();
export const volumeOf = (p: Part) => now[p];
/** 実際に掛ける倍率。はじめの位置で1倍。耳には大きさが比例して聞こえないので、少し曲げる */
export const gainOf = (p: Part, v = now[p]) => (v / cfg.dial[p]) ** cfg.curve;
export function setVolume(p: Part, v: number) {
  now[p] = v;
  try {
    localStorage.setItem(KEY, JSON.stringify(now));
  } catch {
    // 覚えられなくても、いまの画面では効く
  }
}
