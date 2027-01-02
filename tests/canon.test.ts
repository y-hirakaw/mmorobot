import { describe, expect, it } from 'vitest';
import canon from '../src/data/canon.json';
import { ENEMY_TYPES } from '../src/core/enemy';
import maps from '../src/data/maps';
import story from '../src/data/story.json';
import { formsOf, mapDef, type MapId } from '../src/core/world';
import world from '../docs/world.md?raw';

/**
 * 設定の正本（docs/world.md）と、ゲームの中身がずれていないかを見る。
 * 落ちたら、まず world.md を読む。canon.json を書き換えて通すのは、設定のほうが変わったときだけ
 */
const STAGES = Object.keys(canon.stages);
const DATA = import.meta.glob('../src/data/**/*.json', { eager: true, import: 'default' });
const CODE = import.meta.glob<string>('../src/{ui,play,core}/*.ts', { eager: true, query: '?raw', import: 'default' });
const LAWS = new Set([...world.matchAll(/^- (W\d+)【(決|仮|未)】/gm)].map((m) => m[1]));
const mapIds = Object.keys(maps) as MapId[];
const foes = canon.foes as Record<string, { make: string; from: string[] }>;
const lands = canon.lands as Record<string, { stage: string; from: string[]; within?: string }>;
const stages = canon.stages as Record<string, { label: string; makes: string[] }>;

/** 画面に出る文。データの日本語と、画面を作るコードの文字（コメントは除く） */
function shown(): { at: string; text: string }[] {
  const out: { at: string; text: string }[] = [];
  const walk = (at: string, v: unknown) => {
    if (typeof v === 'string') out.push({ at, text: v });
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(`${at}.${k}`, x);
  };
  const base = (path: string) => path.replace(/^.*\/(?=maps\/)/, '').replace('maps/', 'maps.').split('/').at(-1)!.replace('.json', '');
  // 古い名前を読み替える表と、この決まり自身は見ない
  for (const [path, v] of Object.entries(DATA)) if (!['canon', 'renames'].includes(base(path))) walk(base(path), v);
  for (const [path, code] of Object.entries(CODE)) out.push({ at: base(path), text: code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '') });
  return out;
}
const SHOWN = shown();
it('W の番号が重なっていない', () => {
  // 何人かで並べて足すと、同じ番号を使ってしまうことがある
  const all = [...world.matchAll(/^- (W\d+)【/gm)].map((m) => m[1]);
  expect(all.filter((w, i) => all.indexOf(w) !== i)).toEqual([]);
});
it('1行ずつ足す一覧に、同じ名前の行が2つ無い', () => {
  // 並べて作った物を合わせると両方の行が残るので、同じ行を2人が直すと重なる（.gitattributes）
  const raw = import.meta.glob<string>('../src/data/{canon,items}.json', { eager: true, query: '?raw', import: 'default' });
  for (const [path, text] of Object.entries(raw)) for (const part of text.split(/^ {2}\S.*\{$/m)) {
    const keys = [...part.matchAll(/^ +"([^"]+)": /gm)].map((m) => m[1]);
    expect(keys.filter((k, i) => keys.indexOf(k) !== i), path).toEqual([]);
  }
});
/** 読み込む場所が変わって、何も見ないまま通るのを防ぐ */
it('文を読めている', () => {
  expect(SHOWN.length).toBeGreaterThan(500);
  expect(SHOWN.some((s) => s.text.includes('マガネ'))).toBe(true);
  expect(LAWS.size).toBeGreaterThan(15);
  expect(SHOWN.some((s) => s.at.startsWith('maps.yard.'))).toBe(true);
});

describe('設定とのずれ', () => {
  it('すべての土地と敵が、作り替えのどの段の物かと、どの決まりから来たかを持つ', () => {
    for (const id of mapIds) expect(lands[id], `土地 ${id} を canon.json の lands に書く`).toBeDefined();
    for (const id of ENEMY_TYPES) expect(foes[id], `敵 ${id} を canon.json の foes に書く`).toBeDefined();
    for (const [id, d] of [...Object.entries(lands), ...Object.entries(foes)]) {
      expect(d.from.length, `${id} の from が空`).toBeGreaterThan(0);
      for (const w of d.from) expect(LAWS.has(w), `${id} の ${w} は world.md に無い`).toBe(true);
    }
    for (const [id, d] of Object.entries(lands)) expect(STAGES, id).toContain(d.stage);
  });
  it('土地の段に合う型の敵だけがいる', () => {
    for (const id of mapIds) for (const g of formsOf(id).flatMap((d) => d.groups)) for (const t of [g.type, ...(g.brood ? [g.brood.type] : [])]) {
      expect(stages[lands[id].stage].makes, `${id}（${stages[lands[id].stage].label}）に ${t}`).toContain(foes[t].make);
    }
  });
  /** まだ W38 に届いていない土地と、その理由。届いたら消す */
  const SHORT: Record<string, string> = {};
  it('古い土地を出たら、共通の敵はその土地の姿になり、その土地だけの敵が多数派になる（W38）', () => {
    // 積み残しは積み潮の中にある。within の土地は、外側の土地と1つに数える（W38）
    const homes = (type: string) => [...new Set(mapIds.filter((id) => formsOf(id).some((d) => d.groups.some((g) => g.type === type))).map((id) => lands[id].within ?? id))];
    for (const id of mapIds) for (const { groups, kin } of formsOf(id)) {
      if (!groups.length || STAGES.indexOf(lands[id].stage) < STAGES.indexOf('edge')) continue;
      const own = groups.filter((g) => homes(g.type).length === 1).reduce((n, g) => n + g.count, 0);
      const all = groups.reduce((n, g) => n + g.count, 0);
      if (own < all) expect(kin, `${id} の共通の敵に、土地の姿が無い`).toBeDefined();
      expect(own / all > 0.5, `${id} で固有の敵は ${own}/${all}。SHORT の記載も直す`).toBe(!SHORT[id]);
    }
  });
  it('仕上がった土地には空気が無い', () => {
    for (const id of mapIds) if (lands[id].stage === 'done') expect(mapDef(id).look.stars, `${id} の空`).toBe(true);
  });
  it('移動ポイントは、作り替えの段を飛ばさない。街から4つの方角へ出る門だけは別（W33）', () => {
    for (const id of mapIds) for (const p of mapDef(id).portals) {
      if ((id === 'town' || p.to === 'town') && lands[id].stage !== 'heart' && lands[p.to].stage !== 'heart') continue;
      expect(Math.abs(STAGES.indexOf(lands[id].stage) - STAGES.indexOf(lands[p.to].stage)), `${id} から ${p.to}`).toBeLessThanOrEqual(1);
    }
  });
});

describe('言葉', () => {
  it('決めた呼び名を使い、使わないと決めた物を出さない', () => {
    for (const { at, text } of SHOWN) {
      for (const [old, now] of Object.entries(canon.words)) expect(text.includes(old), `${at}：「${old}」は「${now}」に直す`).toBe(false);
      for (const [word, why] of Object.entries(canon.never)) expect(text.includes(word), `${at}：「${word}」は使わない。${why}`).toBe(false);
    }
  });
  it('まだ明かさないことが、話にもほかの文にも出ない', () => {
    const tales = canon.tales as Record<string, string>;
    for (const id of Object.keys(story.tales)) expect(tales[id], `話 ${id} を canon.json の tales に書く`).toBeDefined();
    for (const { at, text } of SHOWN) {
      // 話はその段まで、土地の文はその土地の段まで。ほかは最初から見えるので、いちばん手前とみなす
      const [file, group, id] = at.split('.');
      const stage = file === 'story' && group === 'tales' ? tales[id] : file === 'maps' ? lands[group]?.stage : 'left';
      for (const [word, when] of Object.entries(canon.secrets)) {
        if (text.includes(word)) expect(STAGES.indexOf(stage), `${at}：「${word}」は ${when} まで出さない`).toBeGreaterThanOrEqual(STAGES.indexOf(when));
      }
    }
  });
});
