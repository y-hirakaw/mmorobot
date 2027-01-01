import { humanOf, HUMAN_KEYS, HUMAN_OPTIONS, PRESETS, randomHuman } from '../src/core/human';
import { describe, expect, it } from 'vitest';
import { artLevel } from '../src/core/arts';
import { createInventory, deriveStats, deserialize, equip, equipped, giveTrial, rollPart, serialize, startBody, startPicks, type ItemId } from '../src/core/inventory';
import { makeRng } from '../src/core/math';
import { act, actions, createGame, learnWeak, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { deal, type Attr } from '../src/core/damage';
import { createEnemy } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { mapDef } from '../src/core/world';
import { addPilot, berths, expRate, PILOT_SLOTS, pilotAt, removePilot, renamePilot, setHuman, swapPilot } from '../src/core/pilots';
import { leftovers, sellLeftovers, tidy } from '../src/core/storage';

const two = () => {
  const inv = createInventory();
  inv.created = true;
  giveTrial(inv);
  inv.money = 500;
  inv.cargo.mats = { 'crawler.0': 7 };
  equip(inv, inv.parts.find((p) => p.item === 'sword')!);
  addPilot(inv, 2, 'thunder', { ...startBody(), scheme: 'ink' }, startPicks());
  return inv;
};
const uids = (inv: ReturnType<typeof two>) => [...inv.parts, ...inv.cargo.parts, ...inv.bench.flatMap((p) => (p ? [...p.parts, ...p.cargo.parts] : []))].map((p) => p.uid);

describe('乗り手', () => {
  it('先に育てた人に追いつくまで、あとの人には経験が多く入る', () => {
    const inv = two();
    expect(expRate(inv)).toBe(1);
    inv.bench[0]!.arts.level = 20;
    expect(expRate(inv)).toBeGreaterThan(2);
    inv.arts.level = 20;
    expect(expRate(inv)).toBe(1);
    // いちばん育っている本人には付かない
    swapPilot(inv, 0);
    inv.arts.level = 30;
    expect(expRate(inv)).toBe(1);
  });
  it('新しい乗り手はタイプのスキルを持ち、倉庫とお金は共有、所持品は別', () => {
    const inv = two();
    expect(inv.type).toBe('thunder');
    expect(artLevel(inv.arts, 'bolt')).toBe(2);
    expect(artLevel(inv.arts, 'pull')).toBe(0);
    expect(inv.money).toBe(500);
    expect(inv.cargo.mats).toEqual({});
    expect(inv.parts.some((p) => p.item === 'axe')).toBe(true);
    // ほかの人が付けている物は、倉庫から見えない
    expect(inv.parts.some((p) => p.item === 'sword')).toBe(false);
  });
  it('替えて戻ると、装備も所持品もレベルも元のまま。部品は増えも減りもしない', () => {
    const inv = two();
    const all = uids(inv).sort();
    expect(new Set(all).size).toBe(all.length);
    inv.arts.level = 7;
    expect(swapPilot(inv, 0)).toBe(true);
    expect(equipped(inv, 'armR')!.item).toBe('sword');
    expect(inv.cargo.mats).toEqual({ 'crawler.0': 7 });
    expect(inv.arts.level).toBe(1);
    expect(deriveStats(inv).armR.melee).toBeDefined();
    expect(swapPilot(inv, 2)).toBe(true);
    expect(inv.arts.level).toBe(7);
    expect(uids(inv).sort()).toEqual(all);
    expect(swapPilot(inv, 1)).toBe(false);
  });
  it('使っている所には作れず、乗っている人は消せない。消すと装備は倉庫へ戻る', () => {
    const inv = two();
    expect(addPilot(inv, 0, 'thunder', startBody(), startPicks())).toBe(false);
    expect(removePilot(inv, 2)).toBe(false);
    expect(removePilot(inv, 0)).toBe(true);
    expect(inv.parts.some((p) => p.item === 'sword')).toBe(true);
    expect(inv.mats).toEqual({ 'crawler.0': 7 });
    expect(pilotAt(inv, 0)).toBeNull();
  });
  it('名前は変えられ、空や長すぎる名前は受け付けない形に直す', () => {
    const inv = two();
    expect(inv.name).not.toBe(pilotAt(inv, 0)!.name);
    expect(renamePilot(inv, 0, '  カイ ')).toBe(true);
    expect(pilotAt(inv, 0)!.name).toBe('カイ');
    expect(renamePilot(inv, 0, '   ')).toBe(false);
    expect(renamePilot(inv, 2, 'あ'.repeat(40))).toBe(true);
    expect(inv.name).toHaveLength(12);
  });
  it('全員分を保存して読める。控えの人の無くなった装備も補う', () => {
    const inv = two();
    expect(deserialize(serialize(inv))).toEqual(inv);
    (inv.bench[0]!.parts.find((p) => p.item === 'sword') as { item: string }).item = 'removed';
    const back = deserialize(serialize(inv))!;
    swapPilot(back, 0);
    expect(deriveStats(back).armR.damage).toBeGreaterThan(0);
  });
});

describe('整理', () => {
  const add = (inv: ReturnType<typeof createInventory>, item: ItemId, roll: number, more = {}) => {
    const p = { ...rollPart(inv, item, makeRng(1)), roll, sockets: 0, ...more };
    inv.cargo.parts.push(p);
    return p;
  };
  it('同じ装備で負けている物だけを余りとし、1つは必ず残る', () => {
    const inv = createInventory();
    const best = add(inv, 'missileArm', 0.2);
    const weak = add(inv, 'missileArm', 0.1);
    const same = add(inv, 'missileArm', 0.2);
    const holes = add(inv, 'missileArm', 0.05, { sockets: 2 });
    const raised = add(inv, 'missileArm', 0, { level: 1 });
    const alone = add(inv, 'axe', 0);
    const list = leftovers(inv, 'bag');
    expect(list).toContain(weak);
    expect(list.filter((p) => p === best || p === same)).toHaveLength(1);
    for (const p of [holes, raised, alone]) expect(list).not.toContain(p);
    expect(sellLeftovers(inv, 'bag')).toBe(2);
    expect(inv.money).toBeGreaterThan(0);
    expect(leftovers(inv, 'bag')).toEqual([]);
  });
  it('倉庫にもっと良い物があれば、所持品の同じ物は余りになる', () => {
    const inv = createInventory();
    const mine = add(inv, 'missileArm', 0.1);
    inv.parts.push({ ...rollPart(inv, 'missileArm', makeRng(1)), roll: 0.3 });
    expect(leftovers(inv, 'bag')).toEqual([mine]);
    expect(leftovers(inv, 'store')).toEqual([]);
  });
  it('同じ装備が、性能の高い順に隣り合って並ぶ', () => {
    const inv = createInventory();
    add(inv, 'missileArm', 0.1); add(inv, 'axe', 0); add(inv, 'missileArm', 0.3); add(inv, 'smg', 0);
    tidy(inv, 'bag');
    const list = inv.cargo.parts.map((p) => `${p.item}${p.roll}`);
    expect(list.indexOf('missileArm0.1') - list.indexOf('missileArm0.3')).toBe(1);
    expect(list.at(-1)).toBe('axe0');
  });
});

describe('街での交代', () => {
  const town = () => {
    const inv = createInventory();
    inv.created = true;
    addPilot(inv, 1, 'thunder', startBody(), startPicks());
    return createGame(1, inv);
  };
  it('待つ場所は人数分あり、建物とも互いとも重ならない', () => {
    const { at, size } = mapDef('town').berth!;
    expect(at).toHaveLength(PILOT_SLOTS);
    const g = town();
    at.forEach(([x, z], i) => {
      for (const b of g.world.blocks) expect(Math.hypot(Math.max(0, Math.abs(x - b.x) - b.hx), Math.max(0, Math.abs(z - b.z) - b.hz))).toBeGreaterThan(size);
      for (const [x2, z2] of at.slice(i + 1)) expect(Math.hypot(x - x2, z - z2)).toBeGreaterThan(size * 2 + 2);
    });
  });
  it('待っている人のそばでだけ交代でき、その人の場所から出る', () => {
    const g = town();
    const [first] = berths(g.inv).filter((b) => !b.out);
    expect(first.slot).toBe(0);
    g.player.pos = { x: 0, y: 0, z: 40 };
    expect(actions(g).some((a) => a.do === 'swap')).toBe(false);
    g.player.pos = { x: first.x + 5, y: 0, z: first.z };
    const a = actions(g).find((k) => k.do === 'swap')!;
    expect(act(g, a)).toEqual([{ type: 'swap', slot: 0 }]);
    expect(g.inv.slot).toBe(0);
    expect(g.inv.place).toEqual({ map: 'town', at: [first.x, first.z, 0] });
    expect(berths(g.inv).find((b) => b.slot === 1)!.out).toBe(false);
  });
  it('待っている機体はすり抜けない', () => {
    const g = town();
    const b = berths(g.inv).find((k) => !k.out)!;
    g.player.pos = { x: b.x + 1, y: 0, z: b.z };
    stepGame(g, emptyInput(), 1 / 60);
    expect(Math.hypot(g.player.pos.x - b.x, g.player.pos.z - b.z)).toBeGreaterThan(mapDef('town').berth!.size);
  });
});

describe('弱点の記録', () => {
  it('突いた属性だけを1回覚え、交代しても、保存しても残る', () => {
    const inv = two();
    const g = createGame(1, inv);
    const e = createEnemy(0, 'jammer', 0, 20);
    g.enemies = [e];
    const strike = (attr: Attr) => {
      const events: GameEvent[] = [];
      deal(g, e, 'core', 5, attr, { x: 0, y: 0, z: 1 }, events);
      return learnWeak(g, events);
    };
    expect(strike('ice')).toHaveLength(0);
    expect(inv.known.jammer ?? []).toEqual([]);
    expect(strike('thunder')).toEqual([{ type: 'weakFound', enemy: 0, attr: 'thunder' }]);
    expect(strike('thunder')).toHaveLength(0);
    inv.place = { map: 'town', at: [0, 0, 0] };
    swapPilot(inv, 0);
    expect(inv.known.jammer).toEqual(['thunder']);
    expect(deserialize(serialize(inv))!.known).toEqual({ jammer: ['thunder'] });
  });
  it('記録の無い昔の保存や、合わない記録も読める', () => {
    const inv = createInventory();
    const raw = JSON.parse(serialize(inv));
    delete raw.inv.known;
    expect(deserialize(JSON.stringify(raw))!.known).toEqual({});
    raw.inv.known = { crawler: ['ice', 'blast'], nobody: ['fire'] };
    expect(deserialize(JSON.stringify(raw))!.known).toEqual({ crawler: ['blast'] });
  });
});

describe('街で機体を降りる', () => {
  const walkFor = (g: Game, s: number, input: Partial<Input> = {}) => {
    const out: GameEvent[] = [];
    for (let i = 0; i < s * 60; i++) out.push(...stepGame(g, { ...emptyInput(), ...input }, 1 / 60));
    return out;
  };
  const off = () => {
    const g = createGame(1);
    walkFor(g, 0.2);
    const a = actions(g).find((k) => k.do === 'getOff')!;
    expect(act(g, a)).toEqual([{ type: 'foot', on: true }]);
    return g;
  };

  it('降りると機体はその場に残り、歩いて離れ、戻ると乗れる', () => {
    const g = off();
    const { mech } = g.foot!;
    expect(actions(g)).toEqual([]); // 綱で降りている間は何もできない
    walkFor(g, 1.5);
    expect(g.foot!.hang).toBeNull();
    expect(g.player.pos.y).toBe(0);
    const at = { ...g.player.pos };
    g.player.yaw = mech.yaw;
    walkFor(g, 1.5, { moveY: 1, boost: true, fire: true, art: 0 });
    expect(Math.hypot(g.player.pos.x - at.x, g.player.pos.z - at.z)).toBeGreaterThan(8);
    expect(g.player.energy).toBe(g.player.maxEnergy);
    expect(g.shots).toEqual([]);
    expect(actions(g).some((k) => k.do === 'getOn')).toBe(false);
    Object.assign(g.player.pos, at);
    expect(act(g, { do: 'getOn' })).toEqual([{ type: 'climb' }]);
    expect(walkFor(g, 1.5)).toContainEqual({ type: 'foot', on: false });
    expect(g.foot).toBeNull();
    expect(g.player.pos).toMatchObject({ x: mech.x, z: mech.z });
  });

  it('歩いて外へは出られず、飛んでいる間と狩り場では降りられない', () => {
    const g = off();
    walkFor(g, 1.5);
    const [gate] = g.world.portals!;
    Object.assign(g.player.pos, { x: gate.x, z: gate.z });
    walkFor(g, 1);
    expect(g.map).toBe('town');
    const h = createGame(1);
    walkFor(h, 0.5, { rise: true });
    expect(actions(h).some((k) => k.do === 'getOff')).toBe(false);
    h.leaving = { map: 'waste', at: [0, 4, 0] };
    walkFor(h, 0.5);
    expect(actions(h).some((k) => k.do === 'getOff')).toBe(false);
  });

  it('見た目は1人ずつ持ち、交代と保存で入れ替わらない', () => {
    const inv = createInventory();
    const [a, b] = [randomHuman(() => 0), randomHuman(() => 0.99)];
    setHuman(inv, 0, a);
    addPilot(inv, 1, 'thunder', inv.body, startPicks());
    expect(inv.human).toBeUndefined();
    setHuman(inv, 1, b);
    swapPilot(inv, 0);
    const back = deserialize(serialize(inv))!;
    expect([back.human, back.bench[1]!.human]).toEqual([a, b]);
    // 選んでいない人は、置き場ごとに違う。知らない値は、はじめの見た目で補う
    expect(new Set([0, 1, 2, 3, 4].map((i) => JSON.stringify(humanOf({}, i)))).size).toBe(5);
    const odd = humanOf({ human: { ...a, back: 'gone' as never } }, 0);
    for (const k of HUMAN_KEYS) expect(HUMAN_OPTIONS[k]).toHaveProperty(odd[k]);
  });

  it('髪型が1つだったころの保存は、前髪と後ろ髪に分けて引き継ぐ', () => {
    const inv = createInventory();
    const old = { shape: 'man', hair: 'long', eyes: 'sharp', tint: 'gold', skin: 'tan', wear: 'coat', cloth: 'moss' };
    const raw = JSON.parse(serialize(inv));
    const back = deserialize(JSON.stringify({ v: 2, inv: { ...raw.inv, human: old } }))!;
    expect(humanOf(back, 0)).toMatchObject({ shape: 'man', front: 'mid', back: 'long', skin: 's4', tint: 'gold', wear: 'coat', tall: 'mid' });
  });

  it('お手本とおまかせは、どれも選べる物だけでできている', () => {
    const rng = makeRng(5);
    for (const h of [...PRESETS, ...Array.from({ length: 200 }, () => randomHuman(rng))]) for (const k of HUMAN_KEYS) expect(HUMAN_OPTIONS[k]).toHaveProperty(h[k]);
    expect(PRESETS).toHaveLength(8);
  });
});
