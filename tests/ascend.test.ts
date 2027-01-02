import { beforeEach, describe, expect, it } from 'vitest';
import up from '../src/data/uppers.json';
import arts from '../src/data/arts.json';
import { artDef, artsOf, callOf, capOf, createBook, expRatio, freePoints, gainExp, learn, LEVEL_CAP, maxOf, nextExp, PILOT_TYPES, STOCK, swapArt, UPPER_IDS, upperDef, upperFor, type PilotType } from '../src/core/arts';
import { ascend, ASCEND_LEVEL, levelAfter, LORDS, lordDown, mayAscend, roadTo } from '../src/core/ascend';
import { SAMPLES } from '../src/core/ascendTrial';
import { recordFoe } from '../src/core/atlas';
import { createGame, startAt, stepGame } from '../src/core/game';
import { emptyInput } from '../src/core/input';
import { createInventory, deriveStats, deserialize, serialize, townPlace, type Inventory } from '../src/core/inventory';
import { swapPilot } from '../src/core/pilots';
import { MARKS } from '../src/ui/marks';

const BEATEN = LORDS.map((t) => `${t}`);
/** 条件をすべて満たした持ち物 */
const ready = (type: PilotType = 'tuner'): Inventory => {
  const inv = createInventory(undefined, undefined, type);
  inv.arts.level = ASCEND_LEVEL;
  inv.beaten = [...BEATEN];
  return inv;
};
let inv: Inventory;
beforeEach(() => { inv = ready(); });

describe('なる条件', () => {
  it('レベル35で、3体の主を倒していると、なれる。1つでも欠けるとなれない', () => {
    expect(mayAscend(inv)).toBe(true);
    for (const t of LORDS) expect(mayAscend({ ...inv, beaten: BEATEN.filter((k) => k !== t) })).toBe(false);
    inv.arts.level = ASCEND_LEVEL - 1;
    expect(mayAscend(inv)).toBe(false);
    expect(ascend(inv)).toBeNull();
    expect(inv.arts.upper).toBeUndefined();
  });
  it('主の記録は、土地の姿や階級が付いていても数え、よく似た名前の敵は数えない', () => {
    const fresh = createInventory();
    recordFoe(fresh, { type: LORDS[1], power: { hp: 1, damage: 1, kin: 'salt' } });
    expect(lordDown(fresh, LORDS[1])).toBe(true);
    expect(lordDown({ beaten: [`${LORDS[0]}x`] }, LORDS[0])).toBe(false);
  });
  it('3体は、それぞれ別の門の先に居る。行き方は土地の名前で出る', () => {
    expect(LORDS.map((t) => roadTo(t).gate)).toEqual(['north', 'east', 'south']);
    expect(roadTo('kiln').lands).toEqual(['錆の荒野', '無人工廠']);
    expect(roadTo('bailer').lands).toEqual(['積み潮', '積み残し']);
    expect(roadTo('gauger').lands).toEqual(['鳴り町', '通し場']);
  });
  it('主を本当に倒すと、済みになる', () => {
    const g = createGame(1, Object.assign(createInventory(), { place: { map: 'foundry', at: [0, -34, 0] } }));
    expect(lordDown(g.inv, 'kiln')).toBe(false);
    const boss = g.enemies.find((e) => e.type === 'kiln')!;
    boss.parts.core = 1;
    Object.assign(g.player.pos, { x: boss.pos.x, z: boss.pos.z - 20 });
    Object.assign(g.lock, { enabled: true, enemy: boss.id, chosen: boss.id, part: 'core' });
    for (let i = 0; i < 300 && boss.mode !== 'dead'; i++) stepGame(g, { ...emptyInput(), fire: true }, 1 / 60);
    expect(boss.mode).toBe('dead');
    expect(lordDown(g.inv, 'kiln')).toBe(true);
  });
  it('上位タイプがまだ無いタイプは、条件を満たしてもならない', () => {
    for (const t of PILOT_TYPES.filter((k) => !upperFor(k))) expect(mayAscend(ready(t)), t).toBe(false);
    expect(PILOT_TYPES.filter((k) => upperFor(k)).sort()).toEqual(['gravity', 'tuner']);
  });
});

describe('なったあと', () => {
  it('レベル、スキル、能力値、持ち込みはそのまま続き、技が4つ増える', () => {
    Object.assign(inv.arts.learned, { rush: 6 });
    inv.arts.abilities.handling = 20;
    const was = structuredClone(inv.arts);
    expect(ascend(inv)).toBe('kanade');
    expect(inv.arts).toMatchObject({ level: was.level, learned: was.learned, set: was.set, abilities: was.abilities });
    expect(callOf(inv)).toBe('カナデ');
    const more = artsOf('tuner', 'kanade').filter((a) => !artsOf('tuner').includes(a));
    expect(more).toHaveLength(4);
    for (const a of more) expect([artDef(a).type, typeof MARKS[a]]).toEqual(['kanade', 'string']);
    expect(learn(inv.arts, more[0])).toBe(true);
    expect(mayAscend(inv)).toBe(false);
  });
  it('点を使い切っていても、新しい技を1つずつ覚えられる', () => {
    while (freePoints(inv.arts) > 0 && artsOf('tuner').some((a) => learn(inv.arts, a)));
    expect(freePoints(inv.arts)).toBe(0);
    ascend(inv);
    for (const a of artsOf('tuner', 'kanade').filter((k) => artDef(k).type === 'kanade')) expect(learn(inv.arts, a), a).toBe(true);
  });
  it('止まっている間の経験は決まった量まで貯まり、なった時にまとめて入る', () => {
    gainExp(inv.arts, nextExp(LEVEL_CAP) + 10);
    expect([inv.arts.level, inv.arts.exp, expRatio(inv.arts)]).toEqual([LEVEL_CAP, nextExp(LEVEL_CAP) + 10, 1]);
    expect(levelAfter(inv.arts)).toBe(LEVEL_CAP + 1);
    gainExp(inv.arts, 1e9);
    expect(inv.arts.exp).toBe(STOCK);
    ascend(inv);
    expect([inv.arts.level, inv.arts.exp]).toEqual([LEVEL_CAP + up.stock, 0]);
  });
  it('70まで伸び、そこで止まる。要る経験は途切れずに増える', () => {
    ascend(inv);
    gainExp(inv.arts, 1e9);
    expect([inv.arts.level, inv.arts.exp, capOf(inv.arts)]).toEqual([up.cap, 0, 70]);
    for (let n = 1; n < up.cap; n++) expect(nextExp(n + 1), String(n)).toBeGreaterThan(nextExp(n));
    // 35までの伸び方は、前のまま
    for (const n of [1, 10, 34, 35]) expect(nextExp(n)).toBe(Math.round(arts.exp.first * arts.exp.growth ** (n - 1)));
  });
  it('70まで育てても、元の技と上位の技の全部は取れない', () => {
    for (const id of UPPER_IDS) {
      const b = Object.assign(createBook(upperDef(id).of as PilotType), { level: up.cap, upper: id, learned: {} });
      const share = freePoints(b) / artsOf(upperDef(id).of as PilotType, id).reduce((n, a) => n + maxOf(a), 0);
      expect(share, id).toBeGreaterThan(0.6);
      expect(share, id).toBeLessThan(0.75);
    }
  });
});

describe('持ち込みの入れ替え', () => {
  it('4つ埋まっていても、覚えた技を選んだ枠と入れ替えられる。覚えていない技と、もう入っている技は入れない', () => {
    ascend(inv);
    const was = [...inv.arts.set];
    expect(swapArt(inv.arts, 'rondo', 1)).toBe(false);
    learn(inv.arts, 'rondo');
    expect(swapArt(inv.arts, 'rondo', 1)).toBe(true);
    expect(inv.arts.set).toEqual([was[0], 'rondo', was[2], was[3]]);
    expect(swapArt(inv.arts, 'rondo', 2)).toBe(false);
    expect(swapArt(inv.arts, 'rush', 9)).toBe(false);
  });
});

describe('保存と交代', () => {
  it('なったことと、35より上のレベルと点を、保存して読み直せる', () => {
    ascend(inv);
    gainExp(inv.arts, nextExp(35) + nextExp(36) + 7);
    Object.assign(inv.arts.learned, { chainRush: 2 });
    inv.arts.set = ['chainRush', 'rush', null, null];
    const now = deserialize(serialize(inv))!;
    expect(now.arts).toEqual(inv.arts);
    expect(now.arts).toMatchObject({ upper: 'kanade', level: 37 });
  });
  it('前の保存は、なっていない人のまま読める。タイプの合わない上位は外す', () => {
    const now = deserialize(serialize(inv))!;
    expect('upper' in now.arts).toBe(false);
    const odd = deserialize(serialize({ ...inv, arts: { ...inv.arts, upper: 'mikaboshi', level: 60 } }))!;
    expect([odd.arts.upper, odd.arts.level]).toEqual([undefined, LEVEL_CAP]);
  });
  it('主の記録は乗り手どうしで共有し、上位タイプは1人ずつ。交代すると戦いの仕組みも替わる', () => {
    ascend(inv);
    const other = ready('gravity');
    inv.bench[1] = { type: 'gravity', name: 'ソラ', arts: other.arts, body: other.body, parts: structuredClone(other.parts), equip: { ...other.equip }, cargo: other.cargo };
    const g = createGame(1, inv);
    expect([!!g.kanade, !!g.mikaboshi]).toEqual([true, false]);
    swapPilot(inv, 1);
    startAt(g, inv.place);
    expect([!!g.kanade, !!g.mikaboshi, callOf(inv), mayAscend(inv)]).toEqual([false, false, 'ホシヨセ', true]);
    ascend(inv);
    startAt(g, townPlace());
    expect([!!g.kanade, !!g.mikaboshi]).toEqual([false, true]);
  });
});

describe('試しの保存', () => {
  it('どれも、点を使いすぎず、保存しても変わらず、街に立てる', () => {
    for (const s of SAMPLES) {
      const made = s.make();
      expect(freePoints(made.arts), s.name).toBeGreaterThanOrEqual(0);
      expect(deserialize(serialize(made)), s.name).toEqual(made);
      expect(deriveStats(made).magic, s.name).toBeGreaterThan(100);
      expect(createGame(1, made).world.safe, s.name).toBe(true);
    }
    expect(SAMPLES.map((s) => mayAscend(s.make()))).toEqual([true, true, false, false, false, false, false]);
  });
});
