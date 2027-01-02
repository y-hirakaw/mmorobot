import { describe, expect, it } from 'vitest';
import ranks from '../src/data/ranks.json';
import spoils from '../src/data/spoils.json';
import items from '../src/data/items';
import { chances, dropsOf, foesIn, isBeaten, LANDS, recordFoe, setWant } from '../src/core/atlas';
import { createEnemy, ENEMIES, ENEMY_TYPES, enemyDef, foeKey, partMax, type Power } from '../src/core/enemy';
import { createGame } from '../src/core/game';
import { createInventory, deserialize, serialize, type ItemId } from '../src/core/inventory';
import { dropFromKill, might, spoilsOf } from '../src/core/loot';
import { makeRng } from '../src/core/math';
import { formsOf, mapDef } from '../src/core/world';

const at = (rank?: Power['rank'], more: Partial<Power> = {}): Power => ({ hp: 1, damage: 1, ...(rank ? { rank } : {}), ...more });

describe('敵の階級', () => {
  it('精鋭、リーダーの順に大きく、硬く、色と名前が変わる。元の型は変わらない', () => {
    const [n, e, l] = [undefined, 'elite', 'leader'].map((r) => enemyDef({ type: 'hound', power: at(r as Power['rank']) }));
    expect(n).toBe(ENEMIES.hound);
    expect(e.scale).toBeGreaterThan(n.scale);
    expect(l.scale).toBeGreaterThan(e.scale);
    expect(new Set([n, e, l].map((d) => d.look.colors.main)).size).toBe(3);
    expect(l.name).toBe(`${n.name} ${ranks.leader.name}`);
  });
  it('土地に置いた数だけ、強い個体がいる。倒しても、同じ階級で出直す', () => {
    const g = createGame(1, { ...createInventory(), place: { map: 'valley', at: [0, 200, 0] } });
    for (const rank of ['elite', 'leader'] as const) {
      const want = mapDef('valley').groups.reduce((s, k) => s + (rank === 'leader' ? (k.leader ? 1 : 0) : (k.elite ?? 0)), 0);
      expect(g.enemies.filter((e) => e.power.rank === rank), rank).toHaveLength(want);
    }
    const lead = g.enemies.find((e) => e.power.rank === 'leader' && e.type === 'hound')!;
    const mate = g.enemies.find((e) => !e.power.rank && e.type === 'hound')!;
    expect(partMax(lead, 'core')).toBeCloseTo(partMax(mate, 'core') * ranks.leader.hp);
    expect(createEnemy(0, lead.type, 0, 0, 0, lead.power).power.rank).toBe('leader');
  });
  it('精鋭とリーダーは、群れの数に収まり、その土地にしか居ない機械には付けない', () => {
    for (const m of LANDS) for (const k of formsOf(m).flatMap((d) => d.groups)) {
      expect((k.leader ? 1 : 0) + (k.elite ?? 0), `${m} ${k.type}`).toBeLessThanOrEqual(k.count);
      if (k.leader || k.elite) expect(ENEMIES[k.type as 'hound'].look.same, k.type).toBeFalsy();
    }
  });
});

describe('落とし物の分類', () => {
  const list = (type: (typeof ENEMY_TYPES)[number], p: Power) => dropsOf({ type, power: p });
  it('型は階級にも土地にもよらず、その敵だけの物は階級と土地で変わる', () => {
    const of = (p: Power, from: string) => list('hound', p).filter((d) => d.from === from).map((d) => d.item);
    expect(of(at('leader', { kin: 'salt' }), 'type')).toEqual(of(at(), 'type'));
    expect(of(at(), 'own')).toEqual([]);
    expect(of(at('leader'), 'own')).toContain('alphaClaw');
    expect(of(at(undefined, { kin: 'salt' }), 'own')).toContain('saltShoulder');
    expect(of(at('elite'), 'own')).not.toContain('alphaClaw');
  });
  it('強さの物は、段に届いた敵だけが落とす', () => {
    for (const type of ENEMY_TYPES) for (const grade of [0, 1, 2, 3]) for (const rank of [undefined, 'elite', 'leader'] as const) {
      const p = at(rank, { grade });
      const got = spoilsOf({ type, power: p }).filter((s) => s.from === 'strong').map((s) => s.might);
      expect(got).toEqual(spoils.strong.filter((s) => might({ type, power: p }) >= s.from).map((s) => s.from));
    }
  });
  it('書いた物はすべて実在し、いまの土地のどこかで手に入る。同じ物を2つの分類に入れない', () => {
    const got = new Set(LANDS.flatMap((m) => foesIn(m).flatMap((f) => dropsOf(f).map((d) => d.item))));
    for (const s of [spoils.common, ...spoils.strong, ...spoils.own]) for (const i of s.items) {
      expect(Object.keys(items)).toContain(i);
      expect(got.has(i as ItemId), i).toBe(true);
    }
    for (const m of LANDS) for (const f of foesIn(m)) {
      const list = dropsOf(f).filter((d) => !d.part).map((d) => d.item);
      expect(list.filter((i, n) => list.indexOf(i) !== n), foeKey(f)).toEqual([]);
    }
  });
  it('載せる確率は、実際に落ちる割合と合う', () => {
    const inv = createInventory();
    const rng = makeRng(8);
    const e = createEnemy(0, 'hound', 0, 0, 0, at('leader', { kin: 'salt', grade: 2 }));
    const n = 20000;
    const got: Record<string, number> = {};
    for (let i = 0; i < n; i++) for (const l of dropFromKill(e, inv, rng)) if (l.kind === 'part') got[l.part.item] = (got[l.part.item] ?? 0) + 1;
    for (const d of dropsOf(e).filter((k) => !k.part && ['alphaClaw', 'saltTails', 'warGreave', 'pods'].includes(k.item))) expect(Math.abs((got[d.item] ?? 0) / n - d.rate), d.item).toBeLessThan(0.012);
  });
});

describe('手帳', () => {
  it('階級と土地の姿が違えば、別の敵として載る。保存しても残る', () => {
    const inv = createInventory();
    const lead = { type: 'hound' as const, power: at('leader', { kin: 'salt' }) };
    expect(recordFoe(inv, lead)).toBe(true);
    expect(isBeaten(inv, { type: 'hound' })).toBe(false);
    expect(deserialize(serialize(inv))!.beaten).toEqual([foeKey(lead)]);
  });
  it('ほしい物の狙い先に、どの敵も落とす物は並べない', () => {
    const inv = createInventory();
    for (const m of LANDS) for (const f of foesIn(m)) recordFoe(inv, f);
    setWant(inv, 'pods');
    expect(chances(inv)).toEqual([]);
    setWant(inv, 'alphaClaw');
    expect(chances(inv).length).toBeGreaterThan(0);
    expect(chances(inv).every((c) => c.power.rank === 'leader')).toBe(true);
  });
});
