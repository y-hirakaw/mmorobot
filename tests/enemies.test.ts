import kin from '../src/data/kin.json';
import ranks from '../src/data/ranks.json';
import spoils from '../src/data/spoils.json';
import { describe, expect, it } from 'vitest';
// @ts-expect-error 型の無い道具
import { foes } from '../tools/foes.mjs';
import chips from '../src/data/chips';
import items from '../src/data/items';
import story from '../src/data/story.json';
import maps from '../src/data/maps';
import { steerOf } from '../src/core/attacks';
import { SPECIALS } from '../src/core/foes';
import { FOE_BODIES } from '../src/view/foes';
import { ENEMIES, ENEMY_TYPES } from '../src/core/enemy';
import { chipDef, itemDef, type ItemId } from '../src/core/inventory';
import { ATTRS, attrName } from '../src/core/damage';
import { formsOf, mapDef, type MapId } from '../src/core/world';

it('敵の登録が、いまあるファイルと揃っている', () => {
  expect(foes(), 'npm run foes を動かしてください').toEqual([]);
});

const mapIds = Object.keys(maps) as MapId[];
/** 話の中だけに出る敵の土地 */
const scene = (t: string) => Object.values(story.bouts).find((b) => b.foe === t)!.map as MapId;
const placed = (t: string) => ENEMIES[t as (typeof ENEMY_TYPES)[number]].story ? [scene(t)] : mapIds.filter((m) => formsOf(m).some((d) => d.groups.some((g) => g.type === t)));

it('data/enemies にあるファイルは、すべて一覧に載っている', () => {
  const files = Object.keys(import.meta.glob('../src/data/enemies/*.json')).map((f) => f.replace(/.*\/|\.json/g, ''));
  expect(files.sort()).toEqual([...ENEMY_TYPES].sort());
});

describe.each(ENEMY_TYPES)('%s のデータ', (t) => {
  const e = ENEMIES[t];
  it('書き漏れがない', () => {
    for (const k of ['name', 'scale', 'size', 'radius', 'parts', 'aimOrder', 'breakCoreDamage', 'repair', 'respawn', 'exp', 'sense', 'move', 'attacks', 'material', 'drops', 'look'] as const) expect(e[k], k).toBeDefined();
    for (const k of ['aggroRange', 'giveUpRange', 'leash'] as const) expect(e.sense[k], k).toBeGreaterThan(0);
    for (const k of ['range', 'speed', 'speedNoLegs', 'turnRate', 'turnRateNoLegs'] as const) expect(e.move[k], k).toBeGreaterThan(0);
    for (const k of ['main', 'sub', 'frame', 'dark', 'glow'] as const) expect(e.look.colors[k], k).toMatch(/^#[0-9a-f]{6}$/i);
    expect(e.material.names).toHaveLength(3);
    expect(['tiny', 'small', 'medium', 'large']).toContain(e.size);
  });
  it('書いた名前が、すべて実在する', () => {
    for (const c of e.drops.chips) expect(Object.keys(chips)).toContain(c);
    for (const i of [...Object.values(e.drops.parts), ...e.drops.rare]) expect(Object.keys(items)).toContain(i);
    for (const a of Object.keys(e.weak ?? {})) expect([...ATTRS] as string[]).toContain(a);
    for (const p of [...e.aimOrder, ...Object.keys(e.drops.parts)]) expect(Object.keys(e.parts)).toContain(p);
    for (const s of [e.move.armed, e.move.unarmed]) expect(steerOf(s), s).toBeTypeOf('function');
    if (e.special) expect(Object.keys(SPECIALS)).toContain(e.special.id);
    if (e.look.shape) expect(Object.keys(FOE_BODIES)).toContain(e.look.shape);
    if (e.shield) expect(e.parts[e.shield.part]).toBeDefined();
  });
  it('武器には、それを止められる腕がある', () => {
    if (e.attacks.shell) expect(e.parts.armR).toBeDefined();
    if (e.attacks.missile) expect(e.parts.armL).toBeDefined();
  });
  it('どこかの土地に出る', () => expect(placed(t)).not.toEqual([]));
});

/** docs/enemies.md はこのテストが作る。データを変えたら npm run docs で書き直す */
it('敵と落とし物の一覧が、データと合っている', async () => {
  const pct = (v: number) => `${Math.round(v * 1000) / 10}%`;
  const parts = (t: (typeof ENEMY_TYPES)[number]) => Object.entries(ENEMIES[t].drops.parts).map(([p, i]) => `${itemDef(i).name}（${ENEMIES[t].parts[p as 'core']!.label}）`).join('、');
  /** 形のあるダンジョンでは、いちばん少ない形から多い形まで */
  const range = (m: MapId, of: (g: ReturnType<typeof mapDef>['groups'][number]) => number) => {
    const all = formsOf(m).map((d) => d.groups.reduce((n, g) => n + of(g), 0));
    const [low, high] = [Math.min(...all), Math.max(...all)];
    return high && (low === high ? `${high}` : `${low}〜${high}`);
  };
  const broods = (m: MapId, t: string) => range(m, (g) => (g.brood?.type === t ? g.brood.count * g.count : 0));
  const named = (ids: string[]) => ids.map((i) => itemDef(i as ItemId).name).join('、');
  const RANK: Record<string, string> = { elite: ranks.elite.name, leader: ranks.leader.name };
  const own = (t: string) => (spoils.own as { type?: string; rank?: string; rate: number; items: string[] }[]).filter((s) => s.type === t).map((s) => `${RANK[s.rank ?? ''] ?? ''} ${named(s.items)}（${pct(s.rate)}）`).join('、');
  const out = ['# 敵と落とし物の一覧', '', 'データから自動で作っています。手で直さず、`src/data/enemies/` と `src/data/spoils.json` を直して `npm run docs` を動かしてください。', '',
    '落とす物は、型、その敵、強さ、共通の4つに分かれる。強さは、土地の等級に、精鋭なら1、リーダーなら2、大きな敵なら1を足した段。', '',
    `- 共通（${pct(spoils.common.rate)}でどれか1つ）：${named(spoils.common.items)}`,
    ...spoils.strong.map((s) => `- 強さ${s.from}以上（${pct(s.rate)}でどれか1つ）：${named(s.items)}`),
    ...(spoils.own as { type?: string; kin?: keyof typeof kin; rank?: string; rate: number; items: string[] }[]).filter((s) => !s.type && !s.rank && s.kin).map((s) => `- ${kin[s.kin!].name}敵（${pct(s.rate)}でどれか1つ）：${named(s.items)}`)];
  const wide = (spoils.own as { type?: string; kin?: keyof typeof kin; rank?: string; land?: MapId; rate: number; items: string[] }[]).filter((s) => !s.type && s.rank);
  for (const s of wide) out.push(`- ${s.kin ? kin[s.kin].name : `${mapDef(s.land!).name}の`}${RANK[s.rank!]}（${pct(s.rate)}）：${named(s.items)}`);
  for (const t of ENEMY_TYPES) {
    const e = ENEMIES[t];
    const { shell, missile, ram } = e.attacks;
    out.push('', `## ${e.name}（\`${t}\`）`, '',
      `- 出る土地：${e.story ? `${mapDef(scene(t)).name}（話の中で1回だけ）` : placed(t).map((m) => `${mapDef(m).name}（${range(m, (g) => (g.type === t ? g.count : 0))}体${broods(m, t) ? `、母機の連れ ${broods(m, t)}体` : ''}）`).join('、')}`,
      `- 部位の耐久：${Object.values(e.parts).map((p) => `${p.label} ${p.hp}`).join('、')}`,
      `- 弱点：${Object.entries(e.weak ?? {}).map(([a, v]) => `${attrName(a as (typeof ATTRS)[number])} +${pct(v)}`).join('、') || 'なし'}`,
      `- 攻撃：${[shell && `砲 ${shell.damage}`, missile && `ミサイル ${missile.damage}×${missile.count}`, e.special && String(e.special.label ?? '特別な攻撃'), `体当たり ${ram.damage}`].filter(Boolean).join('、')}`,
      `- 経験：${e.exp}`,
      `- 素材：${e.material.names.join(' / ')}（${e.material.price}〜、倒すと${e.material.count}個）`,
      `- 部位を壊すと${pct(e.drops.partRate)}：${parts(t) || 'なし'}`,
      `- 倒すと${pct(e.drops.rareRate)}でどれか1つ：${e.drops.rare.map((i) => itemDef(i).name).join('、') || 'なし'}`,
      `- この敵が落とす：${own(t) || 'なし'}`,
      `- チップ：${e.drops.chips.map((c) => chipDef(c).name).join('、')}`);
  }
  await expect(out.join('\n') + '\n').toMatchFileSnapshot('../docs/enemies.md');
});
