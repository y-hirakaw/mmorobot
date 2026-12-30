import names from '../data/names.json';

export const NAME_MAX = 12;
/** 名前を整える。前後の空白と制御文字を除き、長すぎる分は切る。空なら null */
export const cleanName = (t: unknown): string | null => (typeof t === 'string' && [...t.replace(/\p{C}/gu, '').trim()].slice(0, NAME_MAX).join('').trim()) || null;
/** 候補の名前。i を変えると別の名前になる */
export const nameIdea = (i: number) => names[Math.abs(Math.floor(i)) % names.length];
/** 使われていない候補を選ぶ */
export function freshName(used: string[], rng: () => number = Math.random): string {
  const left = names.filter((n) => !used.includes(n));
  const list = left.length ? left : names;
  return list[Math.floor(rng() * list.length)];
}
