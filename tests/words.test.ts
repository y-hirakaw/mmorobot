import { expect, it } from 'vitest';
import { build, isJa, parse } from '../src/i18n/tr';

const texts = Object.values(import.meta.glob<string>('../src/i18n/**/*.txt', { eager: true, query: '?raw', import: 'default' }));
const data = import.meta.glob(['../src/data/**/*.json', '!../src/data/{canon,music,lineup,sounds}*.json'], { eager: true, import: 'default' });
const { tr } = build(texts);

/** データの中の、日本語の文をすべて集める */
function gather(v: unknown): string[] {
  if (typeof v === 'string') return isJa(v) ? [v] : [];
  return v && typeof v === 'object' ? Object.values(v).flatMap(gather) : [];
}

it('データに出てくる日本語は、すべて英語にできる', () => {
  const all = [...new Set(gather(data))];
  expect(all.length).toBeGreaterThan(500);
  expect(all.filter((s) => isJa(tr(s)))).toEqual([]);
});

it('訳に日本語が残らず、{} の数が合っている', () => {
  for (const [ja, en] of texts.flatMap(parse)) {
    expect(isJa(en), `${ja} = ${en}`).toBe(false);
    const used = en.match(/\{\d?\}/g)?.length ?? 0;
    expect(used, ja).toBe(ja.split('{}').length - 1);
  }
});

it('数や名前の入った文を、型に当てはめる。知らない名前は変えない', () => {
  expect(tr('成功。強化3になった')).toBe('Success. Now upgrade 3');
  expect(tr('釣瓶の落とし物が、地図に載った')).toBe('Well Bailer: drops added to the map');
  expect(tr('ひらさん')).toBe('ひらさん');
  expect(tr('Lv 3')).toBe('Lv 3');
});

/** 画面に出ない文と、変わる所の組み合わせで決まる文。後ろの物は画面を開いて確かめる（SAY=en npm run screens） */
const SKIP = ['の説明がない', '7の7', '7を手で持つ7', '77', '失敗すると7', '保存されます。7', 'チップの枠 17', '＋火力の%は、7の', '#ロボ狩り試作'];

it('コードに書いた画面の文も、英語にできる', () => {
  const code = import.meta.glob<string>(['../src/{core,play,ui,input}/**/*.ts', '../src/main.ts'], { eager: true, query: '?raw', import: 'default' });
  // Xに書く文は、日本語と英語を別々に組み立てる（tests/deeds.test.ts が見る）
  const left = Object.entries(code).filter(([f]) => !f.endsWith('/draft.ts')).flatMap(([f, text]) => {
    let s = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{])\/\/.*$/gm, '');
    for (let i = 0; i < 6; i++) s = s.replace(/\$\{[^{}]*\}/g, '7');
    const bits = s.split(/<[^<>]*>|[`'"\n]/).map((b) => b.trim());
    return [...new Set(bits)].filter((b) => isJa(b) && b !== '日本語' && isJa(tr(b)) && !SKIP.some((k) => b.includes(k))).map((b) => `${f}: ${b}`);
  });
  expect(left).toEqual([]);
});
