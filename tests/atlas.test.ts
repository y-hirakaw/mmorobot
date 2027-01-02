import { describe, expect, it } from 'vitest';
import { AREAS, areaOf, chances, dropsOf, foesIn, holders, LANDS, recordFoe, setWant, wantedPart } from '../src/core/atlas';
import { createEnemy, enemyDef, foeKey } from '../src/core/enemy';
import { createGame, stepGame } from '../src/core/game';
import { dropFromKill } from '../src/core/loot';
import { makeRng } from '../src/core/math';
import { emptyInput } from '../src/core/input';
import { buyItem, createInventory, deriveStats, deserialize, equip, itemDef, serialize, SHOP_ITEMS, upgrade, upgradeRate, type Part } from '../src/core/inventory';

describe('地図の手帳', () => {
  it('街を除くどの土地にも敵が載り、落とす物の確率は1を超えない', () => {
    expect(LANDS).not.toContain('town');
    for (const m of LANDS) for (const f of foesIn(m)) {
      expect(enemyDef(f).story, f.type).toBeFalsy();
      for (const d of dropsOf(f)) expect(d.rate > 0 && d.rate <= 1, f.type).toBe(true);
    }
    expect(foesIn('valley').map((f) => f.type)).toContain('carrier');
  });
  it('どの土地も、全体の地図の印のどれか1つから開ける', () => {
    for (const m of LANDS) expect(AREAS.filter((a) => a.lands.includes(m)), m).toHaveLength(1);
    expect(areaOf('foundry')!.id).toBe('works');
    for (const a of AREAS) expect(a.x > 5 && a.x < 95 && a.y > 5 && a.y < 90, a.id).toBe(true);
  });
  it('1回倒すと載り、2回目は知らせない。保存しても残る', () => {
    const g = createGame(1, createInventory(undefined, undefined, 'thunder'));
    g.world = { radius: 999, blocks: [] };
    const kill = () => {
      g.enemies = [createEnemy(0, 'watcher', 0, 30)];
      g.enemies[0].parts.core = 1;
      g.casting.wait = {};
      g.inv.arts.set[0] = 'bolt';
      g.lock.enemy = 0;
      return stepGame(g, { ...emptyInput(), art: 0 }, 1 / 60).map((e) => e.type);
    };
    expect(kill()).toEqual(expect.arrayContaining(['enemyDown', 'foeKnown']));
    const again = kill();
    expect(again).toContain('enemyDown');
    expect(again).not.toContain('foeKnown');
    setWant(g.inv, 'smg');
    const back = deserialize(serialize(g.inv))!;
    expect(back.beaten).toEqual(['watcher']);
    expect(back.want).toBe('smg');
  });
  it('手帳ができる前の保存は、素材や弱点の記録から埋める', () => {
    const { beaten: _, want: __, ...old } = createInventory();
    old.mats = { 'hound.0': 2 };
    old.cargo.mats = { 'warden.1': 1 };
    const back = deserialize(JSON.stringify({ v: 3, inv: old }))!;
    expect([...back.beaten].sort()).toEqual(['hound', 'warden']);
    expect(back.want).toBeNull();
  });
  it('載せる確率は、実際に落ちる割合と合う', () => {
    const inv = createInventory();
    const rng = makeRng(5);
    for (const type of ['kiln', 'strider', 'mortar'] as const) for (const torn of [false, true]) {
      const e = createEnemy(0, type, 0, 0);
      if (torn) for (const k of Object.keys(e.parts) as (keyof typeof e.parts)[]) if (k !== 'core') e.parts[k] = 0;
      const n = 20000;
      let got = 0;
      for (let i = 0; i < n; i++) if (dropFromKill(e, inv, rng).some((l) => l.kind === 'part' && l.part.item === 'ventHeat')) got++;
      const d = dropsOf({ type }).find((k) => k.item === 'ventHeat')!;
      expect(Math.abs(got / n - (torn ? d.top : d.rate)), `${type} ${torn}`).toBeLessThan(0.012);
    }
  });
  it('ほしい物の狙い先は、倒した敵だけが、出やすい順に並ぶ', () => {
    const inv = createInventory();
    setWant(inv, 'ventHeat');
    expect(chances(inv)).toEqual([]);
    for (const t of ['mortar', 'kiln', 'watcher', 'strider'] as const) recordFoe(inv, { type: t });
    const list = chances(inv);
    expect(list.map((c) => c.type)).toEqual(['strider', 'kiln', 'mortar']);
    expect(list[1].once).toBe(true);
    expect(list[0].lands.map((l) => l.id)).toEqual(['valley', 'graveyard']);
  });
  it('手帳の星は、その土地で本当に落とす敵にだけ付く', () => {
    const inv = createInventory();
    for (const id of LANDS) for (const f of foesIn(id)) recordFoe(inv, f);
    for (const item of ['longCloth', 'streamers', 'twinCooler', 'howitzerArm'] as const) {
      inv.want = item;
      for (const id of LANDS) {
        const real = foesIn(id).filter((f) => dropsOf(f).some((d) => d.item === item && d.from !== 'common')).map((f) => foeKey(f));
        expect(holders(inv, id).sort(), `${item} ${id}`).toEqual([...new Set(real)].sort());
      }
    }
    inv.want = 'longCloth';
    expect(LANDS.filter((id) => holders(inv, id).length)).toEqual(['valley']);
  });
  it('ほしい物の印は、倒したことのある敵の、残っている部位にだけ付く', () => {
    const inv = createInventory();
    const e = createEnemy(0, 'howitzer', 0, 30);
    setWant(inv, 'howitzerArm');
    expect(wantedPart(inv, e)).toBeNull();
    recordFoe(inv, { type: 'howitzer' });
    expect(holders(inv, 'waste')).toEqual(['howitzer']);
    expect(wantedPart(inv, e)).toBe('armR');
    e.parts.armR = 0;
    expect(wantedPart(inv, e)).toBeNull();
    setWant(inv, 'axe');
    expect(wantedPart(inv, e)).toBe('core');
    setWant(inv, 'axe');
    expect(inv.want).toBeNull();
  });
});

describe('交易所の装備', () => {
  it('お金が足りれば買えて、倉庫に届き、魔導力が上がる', () => {
    const inv = createInventory();
    for (const id of SHOP_ITEMS) {
      const price = itemDef(id).price!;
      inv.money = price - 1;
      expect(buyItem(inv, id)).toBe(false);
      inv.money = price;
      const before = deriveStats(inv).magic;
      expect(buyItem(inv, id)).toBe(true);
      expect(inv.money).toBe(0);
      // 買ってすぐ売っても得をしない
      expect(itemDef(id).sell).toBeLessThan(price * 0.4);
      equip(inv, inv.parts.at(-1)!);
      expect(deriveStats(inv).magic - before, id).toBe(itemDef(id).armor!.magic);
    }
  });
});

describe('強化', () => {
  const make = (level: number) => {
    const inv = createInventory();
    inv.money = 1e9;
    const p: Part = inv.parts[0];
    p.level = level;
    return { inv, p };
  };
  it('5までは必ず成功し、6から上は失敗することがある', () => {
    for (let lv = 0; lv < 10; lv++) expect(upgradeRate(make(lv).p) < 1, `${lv + 1}`).toBe(lv >= 5);
    const { inv, p } = make(0);
    for (let i = 0; i < 5; i++) expect(upgrade(inv, p, () => 0.999)).toBe('up');
    expect(p.level).toBe(5);
  });
  it('失敗すると、そのままか1つ下がる。5より下へは下がらない', () => {
    const roll = (...v: number[]) => () => v.shift()!;
    const a = make(7);
    expect(upgrade(a.inv, a.p, roll(0.99, 0.9))).toBe('stay');
    expect(a.p.level).toBe(7);
    expect(upgrade(a.inv, a.p, roll(0.99, 0.1))).toBe('down');
    expect(a.p.level).toBe(6);
    const b = make(5);
    expect(upgrade(b.inv, b.p, roll(0.99, 0.1))).toBe('stay');
    expect(b.p.level).toBe(5);
    const c = make(10);
    expect(upgrade(c.inv, c.p, () => 0)).toBeNull();
  });
});
