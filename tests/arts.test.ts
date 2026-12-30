import { beforeEach, describe, expect, it } from 'vitest';
import { ART_IDS, artsOf, PILOT_TYPES, createBook, fixBook, freePoints, gainExp, learn, nextExp, resetArts, rootOf, toggleArt, unlocked } from '../src/core/arts';
import { createEnemy, type Enemy, type EnemyType } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory, deriveStats, deserialize, equip, type ItemId } from '../src/core/inventory';
import { artFacts, focusLines } from '../src/core/describe';
import { figures } from '../src/core/tune';
import items from '../src/data/items.json';
import cfg from '../src/data/arts.json';

let g: Game;
function field(list: [EnemyType, number, number][]) {
  const inv = createInventory();
  for (const a of ART_IDS) inv.arts.learned[a] = 1;
  g = createGame(3, inv);
  g.world = { radius: 999, blocks: [] };
  g.enemies = list.map(([t, x, z], i) => createEnemy(i, t, x, z));
  g.player.pos = { x: 0, y: 0, z: 0 };
  g.player.yaw = 0;
}
const use = (id: (typeof ART_IDS)[number], seconds = 0, input: Partial<Input> = {}): GameEvent[] => {
  g.inv.arts.set[0] = id;
  const out = stepGame(g, { ...emptyInput(), art: 0 }, 1 / 60);
  return [...out, ...wait(seconds, input)];
};
const wait = (seconds: number, input: Partial<Input> = {}) => Array.from({ length: Math.round(seconds * 60) }, () => stepGame(g, { ...emptyInput(), ...input }, 1 / 60)).flat();
const hurt = (e: Enemy) => createEnemy(0, e.type, 0, 0).parts.core - e.parts.core;

describe('術を覚える', () => {
  it('最初に4つ覚えていて、点が余っている', () => {
    const b = createBook();
    expect(b.set.every(Boolean)).toBe(true);
    expect(freePoints(b)).toBe(2);
  });
  it('点が無いと覚えられず、段階が上がると点が増える', () => {
    const b = createBook();
    expect(learn(b, 'rush') && learn(b, 'rush')).toBe(true);
    expect(learn(b, 'rush')).toBe(false);
    expect(gainExp(b, nextExp(1) + nextExp(2))).toBe(2);
    expect(learn(b, 'rush')).toBe(true);
  });
  it('派生スキルは、元のスキルのレベルが足りると覚えられる', () => {
    const b = createBook();
    b.level = 9;
    expect(learn(b, 'shards')).toBe(false);
    expect(learn(b, 'pull')).toBe(true);
    expect(learn(b, 'shards')).toBe(true);
    learn(b, 'rush');
    learn(b, 'feather');
    expect(learn(b, 'ward')).toBe(false);
    learn(b, 'feather');
    expect(learn(b, 'ward')).toBe(true);
  });
  it('派生の元をたどると、必ず始めから覚えられるスキルに着く', () => {
    for (const id of ART_IDS) {
      let at = id;
      for (let i = 0; rootOf(at); i++) {
        expect(i, id).toBeLessThan(ART_IDS.length);
        expect(rootOf(at)!.need).toBeLessThanOrEqual(cfg.maxLevel);
        at = rootOf(at)!.from;
      }
    }
    for (const t of PILOT_TYPES) expect(freePoints(createBook(t)), t).toBeGreaterThanOrEqual(0);
  });
  it('ツリーができる前に覚えた派生スキルは、取り上げない', () => {
    const b = fixBook({ level: 1, exp: 0, learned: { pull: 1, lift: 1, press: 1, drop: 1 }, set: ['pull', 'lift', 'press', 'drop'] });
    expect(b.learned.drop).toBe(1);
    expect(unlocked(b, 'drop')).toBe(true);
  });
  it('持ち込めるのは4つまでで、振り直すと点が戻る', () => {
    const b = createBook();
    learn(b, 'pull');
    learn(b, 'shards');
    expect(toggleArt(b, 'shards')).toBe(false);
    toggleArt(b, 'pull');
    expect(toggleArt(b, 'shards')).toBe(true);
    resetArts(b);
    expect(freePoints(b)).toBe(cfg.startPoints);
  });
  it('術が無かったころの保存や、おかしな値でも読める', () => {
    const { arts: _, ...old } = createInventory();
    expect(deserialize(JSON.stringify({ v: 1, inv: old }))!.arts).toEqual(createBook());
    expect(freePoints(fixBook({ level: 1, exp: 0, learned: { pull: 5, lift: 5 }, set: ['pull', null, null, null] }))).toBeGreaterThanOrEqual(0);
  });
});

describe('術の効き目', () => {
  beforeEach(() => field([['howitzer', 0, 30], ['howitzer', 14, 34], ['howitzer', -12, 26]]));
  it('引力で敵が集まる', () => {
    use('lift', 0);
    field([['crawler', 0, 30], ['crawler', 16, 34], ['crawler', -14, 26]]);
    wait(0.1);
    const spread = () => Math.max(...g.enemies.map((e) => Math.hypot(e.pos.x - g.enemies[0].pos.x, e.pos.z - g.enemies[0].pos.z)));
    const before = spread();
    use('pull', 1);
    expect(spread()).toBeLessThan(before * 0.6);
  });
  it('浮遊で動けなくなり、落ちると傷つく', () => {
    wait(0.1);
    const e = g.enemies.find((k) => k.id === g.lock.enemy)!;
    use('lift', 1);
    expect(e.pos.y).toBeGreaterThan(4);
    expect(g.shots).toHaveLength(0);
    const events = wait(3);
    expect(events.some((k) => k.type === 'enemyLand')).toBe(true);
    expect(hurt(e)).toBeGreaterThan(80);
  });
  it('浮いた敵に重圧を使うと、別々に使うより大きく傷つく', () => {
    wait(0.1);
    const e = g.enemies.find((k) => k.id === g.lock.enemy)!;
    use('lift', 1);
    const events = use('press', 1);
    expect(events).toContainEqual(expect.objectContaining({ type: 'enemyLand', hard: true }));
    expect(hurt(e)).toBeGreaterThan(cfg.list.lift.damage + cfg.list.press.damage + 300);
  });
  it('落星は、重い機体ほど強い', () => {
    const run = (mass: number) => {
      field([['howitzer', 0, 24]]);
      wait(0.1);
      g.stats.mass = mass;
      const events = use('drop', 2);
      expect(events.some((k) => k.type === 'quake')).toBe(true);
      return hurt(g.enemies[0]);
    };
    expect(run(36)).toBeGreaterThan(run(18) * 1.5);
  });
  it('縮地は狙った部位を斬る', () => {
    wait(0.1);
    g.lock.part = 'armL';
    const e = g.enemies.find((k) => k.id === g.lock.enemy)!;
    const before = e.parts.armL;
    const events = use('rush', 0.8);
    expect(events.some((k) => k.type === 'slash')).toBe(true);
    expect(e.parts.armL).toBeLessThan(before - 200);
  });
  it('礫弾は狙った敵に当たる', () => {
    wait(0.1);
    const e = g.enemies.find((k) => k.id === g.lock.enemy)!;
    const sum = () => Object.values(e.parts).reduce((a, b) => a + b, 0);
    const before = sum();
    use('shards', 2);
    expect(sum()).toBeLessThan(before - 100);
  });
  it('反しの間は、敵の弾が当たらず相手へ返る', () => {
    wait(0.1);
    const shoot = () => g.shots.push({ id: 999, kind: 'shell', arm: null, pos: { x: 0, y: 5, z: 20 }, vel: { x: 0, y: 0, z: -100 }, life: 2, damage: 200, homing: 0, blast: 0, size: 1, aim: null });
    const hp = g.player.hp;
    for (const e of g.enemies) e.stun = 9;
    use('ward');
    shoot();
    const events = wait(0.8);
    expect(events.some((k) => k.type === 'reflect')).toBe(true);
    expect(g.player.hp).toBe(hp);
    expect(g.enemies.some((e) => hurt(e) > 100)).toBe(true);
  });
  it('軽身の間は速く、エネルギーが減りにくい', () => {
    const run = (feather: boolean) => {
      field([]);
      if (feather) use('feather');
      g.player.energy = 100;
      wait(2, { moveY: 1, boost: true });
      return { v: g.player.vel.z, e: g.player.energy };
    };
    const a = run(true);
    const b = run(false);
    expect(a.v).toBeGreaterThan(b.v * 1.15);
    expect(a.e).toBeGreaterThan(b.e + 8);
  });
  it('待ち時間の間と、浮揚が止まっている間は使えない', () => {
    wait(0.1);
    use('lift');
    expect(use('lift')).toContainEqual({ type: 'castFail' });
    field([['howitzer', 0, 30]]);
    g.player.overheated = true;
    g.player.energy = 0;
    expect(use('press')).toContainEqual({ type: 'castFail' });
  });
  it('巨砲には浅くしかかからない', () => {
    field([['colossus', 0, 40]]);
    wait(0.1);
    use('lift', 0.6);
    expect(g.enemies[0].air).toBeLessThan(3.5);
    expect(g.enemies[0].air).toBeGreaterThan(0.5);
  });
});

describe('雷のスキル', () => {
  const thunder = () => {
    field([['howitzer', 0, 30], ['howitzer', 12, 34], ['howitzer', 24, 38]]);
    wait(0.1);
    return g.enemies.find((e) => e.id === g.lock.enemy)!;
  };
  it('落雷で砲腕を狂わせると、しばらく撃てない', () => {
    const e = thunder();
    g.lock.part = 'armR';
    for (const k of g.enemies) if (k !== e) k.stun = 99;
    use('bolt');
    expect(e.glitch.armR).toBeGreaterThan(3);
    e.shellWait = 0;
    expect(wait(2).some((k) => k.type === 'enemyFire' && k.kind === 'shell')).toBe(false);
    e.shellWait = 0;
    expect(wait(5).some((k) => k.type === 'enemyFire' && k.kind === 'shell')).toBe(true);
  });
  it('撃つ直前の腕に当てると暴発し、余計に傷つく', () => {
    const e = thunder();
    g.lock.part = 'armR';
    const hp = e.parts.armR;
    e.mode = 'fight';
    e.charge = 0.5;
    expect(use('bolt').some((k) => k.type === 'glitch' && k.misfire)).toBe(true);
    expect(hp - e.parts.armR).toBeGreaterThan(cfg.list.bolt.damage + cfg.glitch.misfire - 1);
    expect(e.charge).toBe(0);
  });
  it('連鎖は敵から敵へ飛び移り、同じ敵には2度当たらない', () => {
    thunder();
    const hit = use('chain').flatMap((k) => (k.type === 'glitch' ? [k.enemy] : []));
    expect(hit).toHaveLength(3);
    expect(new Set(hit).size).toBe(3);
  });
  it('磁縛の間は、ほとんど進めない', () => {
    const run = (bind: boolean) => {
      const e = thunder();
      e.parts.armR = e.parts.armL = 0;
      e.mode = 'fight';
      const from = { ...e.pos };
      if (bind) use('bind');
      wait(1);
      return Math.hypot(e.pos.x - from.x, e.pos.z - from.z);
    };
    expect(run(true)).toBeLessThan(run(false) * 0.4);
  });
  it('過電流は、不具合の部位が多いほど効き、流すと不具合が消える', () => {
    const run = (parts: ('armR' | 'armL' | 'legs')[]) => {
      const e = thunder();
      for (const p of parts) e.glitch[p] = 3;
      g.lock.part = 'armR';
      use('surge');
      expect(parts.every((p) => e.glitch[p] === 0)).toBe(true);
      return Object.values(createEnemy(0, 'howitzer', 0, 0).parts).reduce((a, b) => a + b) - Object.values(e.parts).reduce((a, b) => a + b);
    };
    const none = run([]);
    expect(run(['armR'])).toBeGreaterThan(none * 4);
    expect(run(['armR', 'armL', 'legs'])).toBeGreaterThan(run(['armR']) * 2);
  });
});

describe('魔導力と触媒', () => {
  const wear = (item: ItemId, type: 'gravity' | 'thunder' = 'thunder') => {
    const inv = createInventory(undefined, undefined, type);
    const p = { uid: inv.nextUid++, item, roll: 0, level: 0, sockets: 0, chips: [] };
    inv.parts.push(p);
    return { inv, ok: equip(inv, p) };
  };
  it('説明の%は、魔導力に対して実際に入るダメージと一致する', () => {
    field([['colossus', 0, 40]]);
    wait(0.1);
    g.rng = () => 0.99; // クリティカルを出さない
    g.stats = { ...g.stats, magic: 130, bonus: {} };
    g.lock.part = 'legs';
    g.inv.arts.learned.bolt = 3;
    const e = g.enemies[0];
    const before = e.parts.legs;
    use('bolt');
    const shown = parseFloat(artFacts('bolt').rows[0].at(3)) / 100;
    // 不具合を起こした部位には、その分の倍率も乗る
    expect(before - e.parts.legs).toBeCloseTo(130 * shown * 1.2, 0);
  });
  it('レベルが上がると魔導力が上がる。武器の威力は装備だけで決まる', () => {
    const inv = createInventory();
    const a = deriveStats(inv);
    inv.arts.level = 11;
    const b = deriveStats(inv);
    expect(b.magic).toBe(140);
    expect(b.armR.damage).toBe(a.armR.damage);
  });
  it('触媒は、合うタイプだけが付けられ、スキルを変える', () => {
    expect(wear('hornFork', 'gravity').ok).toBe(false);
    const { inv, ok } = wear('hornFork');
    expect(ok).toBe(true);
    const s = deriveStats(inv);
    expect(figures(s, 'chain', 1).count(5)).toBe(8);
    expect(figures(s, 'chain', 1).rate(100)).toBeCloseTo(120);
    expect(figures(s, 'bolt', 1).rate(100)).toBe(100);
    expect(s.magic).toBeGreaterThan(100);
  });
  it('排熱器はどのタイプでも付けられ、待ち時間が縮む', () => {
    for (const t of ['gravity', 'thunder'] as const) {
      const { inv, ok } = wear('cooler', t);
      expect(ok).toBe(true);
      expect(figures(deriveStats(inv), 'rush', 1).cooldown).toBeLessThan(cfg.list.rush.cooldown);
    }
  });
  it('書いたスキルの名前は実在し、専用のタイプが使える物だけを変える', () => {
    for (const [id, d] of Object.entries(items) as [ItemId, { focus?: { pilot: 'gravity' | 'thunder'; tune: object } }][]) {
      if (!d.focus) continue;
      expect(focusLines(id).length, id).toBeGreaterThan(0);
      for (const k of Object.keys(d.focus.tune)) if (k !== 'all') expect(artsOf(d.focus.pilot) as string[], id).toContain(k);
    }
  });
});
