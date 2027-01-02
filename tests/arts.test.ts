import { abilityLeft, fixAbilities, noAbilities, raiseAbility } from '../src/core/abilities';
import { beforeEach, describe, expect, it } from 'vitest';
import { ART_IDS, artsOf, PILOT_TYPES, createBook, fixBook, freePoints, gainExp, learn, maxOf, passiveOf, worth, LEVEL_CAP, STOCK, nextExp, resetArts, rootOf, toggleArt, unlocked } from '../src/core/arts';
import { createEnemy, type Enemy, type EnemyType } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { applyLoadout, createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory, deriveStats, deserialize, dressUp, equip, picksOf, startBody, type ItemId } from '../src/core/inventory';
import { artFacts, focusLines } from '../src/core/describe';
import { absorb, paceOf } from '../src/core/cast';
import { rateOf } from '../src/core/damage';
import { figures, PLAIN } from '../src/core/tune';
import items from '../src/data/items';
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
    expect(freePoints(b)).toBe(1);
  });
  it('点が無いと覚えられず、段階が上がると点が増える', () => {
    const b = createBook();
    expect(learn(b, 'lift')).toBe(true);
    expect(learn(b, 'lift')).toBe(false);
    expect(gainExp(b, nextExp(1) + nextExp(2))).toBe(2);
    expect(learn(b, 'lift')).toBe(true);
  });
  it('レベルには上限があり、着いたら決まった量だけ経験を貯める', () => {
    const b = createBook();
    gainExp(b, 1e9);
    expect([b.level, b.exp]).toEqual([LEVEL_CAP, STOCK]);
    expect(gainExp(b, 1e6)).toBe(0);
    expect(fixBook({ ...b, level: 99 }).level).toBe(LEVEL_CAP);
  });
  it('派生スキルは、元のスキルのレベルが足りると覚えられる', () => {
    const b = createBook();
    b.level = 9;
    resetArts(b);
    learn(b, 'pull');
    expect(learn(b, 'shards')).toBe(false);
    learn(b, 'pull');
    expect(learn(b, 'shards')).toBe(true);
    expect(learn(b, 'gather')).toBe(false);
    learn(b, 'shards');
    expect(learn(b, 'gather')).toBe(true);
  });
  it('縮地と軽身は器用貧乏、反しは攻防一体だけが覚えられる', () => {
    for (const t of PILOT_TYPES.filter((k) => cfg.types[k].ready)) for (const id of ['rush', 'feather', 'ward'] as const) {
      const owner = id === 'ward' ? 'bulwark' : 'tuner';
      if (t !== owner) expect(artsOf(t), t).not.toContain(id);
    }
    // 前に覚えていた人は、振った点が戻り、枠が空く
    const old = { ...createBook(), learned: { pull: 1, lift: 1, press: 1, rush: 3 }, set: ['pull', 'lift', 'press', 'rush'] as const };
    const now = fixBook({ ...old, set: [...old.set], level: 9 });
    expect(now.set).toEqual(['pull', 'lift', 'press', null]);
    expect(freePoints(now)).toBe(cfg.startPoints + 8 - 3);
  });
  it('派生の元をたどると、必ず始めから覚えられるスキルに着く', () => {
    for (const id of ART_IDS) {
      let at = id;
      for (let i = 0; rootOf(at); i++) {
        expect(i, id).toBeLessThan(ART_IDS.length);
        expect(rootOf(at)!.need).toBeLessThanOrEqual(maxOf(rootOf(at)!.from));
        at = rootOf(at)!.from;
      }
    }
    for (const t of PILOT_TYPES) expect(freePoints(createBook(t)), t).toBeGreaterThanOrEqual(0);
  });
  it('ツリーができる前に覚えた派生スキルは、取り上げない', () => {
    const b = fixBook({ level: 1, exp: 0, learned: { pull: 1, lift: 1, press: 1, drop: 1 }, set: ['pull', 'lift', 'press', 'drop'], abilities: noAbilities() });
    expect(b.learned.drop).toBe(1);
    expect(unlocked(b, 'drop')).toBe(true);
  });
  it('持ち込めるのは4つまでで、振り直すと点が戻る', () => {
    const b = createBook();
    b.level = 5;
    learn(b, 'press');
    learn(b, 'drop');
    expect(toggleArt(b, 'drop')).toBe(false);
    toggleArt(b, 'pull');
    expect(toggleArt(b, 'drop')).toBe(true);
    resetArts(b);
    expect(freePoints(b)).toBe(cfg.startPoints + 4);
  });
  it('術が無かったころの保存や、おかしな値でも読める', () => {
    const { arts: _, ...old } = createInventory();
    expect(deserialize(JSON.stringify({ v: 1, inv: old }))!.arts).toEqual(createBook());
    expect(freePoints(fixBook({ level: 1, exp: 0, learned: { pull: 5, lift: 5 }, set: ['pull', null, null, null], abilities: noAbilities() }))).toBeGreaterThanOrEqual(0);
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
  it('轟雷は、自分の周りへ3回落ち、最後の1回だけ敵を狂わせる。遠い敵には届かない', () => {
    field([['howitzer', 0, 10], ['howitzer', -9, -6], ['howitzer', 0, 70]]);
    wait(0.1);
    for (const e of g.enemies) e.stun = 99;
    const before = g.enemies.map((e) => e.parts.core);
    const ev = use('storm', 1.4);
    const falls = ev.filter((k) => k.type === 'storm');
    expect(falls.map((k) => k.type === 'storm' && k.last)).toEqual([false, false, true]);
    expect(g.enemies.map((e, i) => e.parts.core < before[i])).toEqual([true, true, false]);
    expect(new Set(ev.flatMap((k) => (k.type === 'glitch' ? [k.enemy] : []))).size).toBe(2);
    expect(g.casting.storm).toBeNull();
  });
  it('轟雷は、撃っている間に動くと付いてくる', () => {
    field([['howitzer', 0, 60]]);
    wait(0.1);
    g.enemies[0].stun = 99;
    const hp = g.enemies[0].parts.core;
    use('storm', 0.2);
    expect(g.enemies[0].parts.core).toBe(hp);
    g.player.pos.z = g.enemies[0].pos.z - 8;
    wait(0.6);
    expect(g.enemies[0].parts.core).toBeLessThan(hp);
  });
  it('迅雷は、周りが遅い間に選んだ方向へ、同じ距離だけ抜ける', () => {
    for (const dt of [1 / 60, 1 / 30]) {
      field([]);
      wait(0.3);
      use('blink', 0);
      expect(paceOf(g)).toBe(cfg.list.blink.slow);
      const from = { ...g.player.pos };
      const ev: GameEvent[] = [];
      for (let i = 0; i < 90 && paceOf(g) < 1; i++) ev.push(...stepGame(g, { ...emptyInput(), moveX: 1 }, dt * paceOf(g)));
      expect(ev.filter((k) => k.type === 'blink')).toHaveLength(1);
      while (g.player.dashTime > 0) stepGame(g, { ...emptyInput(), moveX: 1 }, dt);
      expect(Math.hypot(g.player.pos.x - from.x, g.player.pos.z - from.z)).toBeCloseTo(cfg.list.blink.reach, -0.3);
      // 横に倒すと少しずつ向きも回るので、その分だけ逸れる
      expect(Math.abs(g.player.pos.z - from.z)).toBeLessThan(5);
      expect(Math.hypot(g.player.vel.x, g.player.vel.z)).toBeLessThan(60);
    }
  });
  it('迅雷は、薄い壁をすり抜けない', () => {
    field([]);
    g.world = { ...g.world, blocks: [{ x: 0, z: 14, hx: 30, hz: 0.6, h: 30 } as (typeof g.world.blocks)[number]] };
    wait(0.3);
    use('blink', 1.2);
    expect(g.player.pos.z).toBeLessThan(14);
  });
  it('迅雷は、レベルが上がるほど消費が減るが、待ち時間は変わらない', () => {
    const at = (lv: number) => figures(PLAIN, 'blink', lv);
    expect(at(1).energy).toBe(30);
    expect(at(10).energy).toBeCloseTo(9);
    expect(at(10).cooldown).toBe(at(1).cooldown);
    expect(at(1).cooldown).toBeGreaterThan(5);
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
    expect(b.magic).toBe(a.magic + 20);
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
    for (const [id, d] of Object.entries(items) as [ItemId, { focus?: { pilot: 'gravity' | 'thunder' | 'thermal'; tune: object } }][]) {
      if (!d.focus) continue;
      expect(focusLines(id).length, id).toBeGreaterThan(0);
      for (const k of Object.keys(d.focus.tune)) if (k !== 'all' && k !== 'shock') expect(artsOf(d.focus.pilot) as string[], id).toContain(k);
    }
  });
});

/** 全身の部位が減った合計 */
const sum = (e: Enemy) => Object.values(e.parts).reduce((n, v) => n + Math.max(0, v ?? 0), 0);
const worn = (e: Enemy) => sum(createEnemy(0, e.type, 0, 0)) - sum(e);
const hottest = (e: Enemy) => Math.max(...Object.values(e.heat));

describe('能力値、杖、盾', () => {
  const stats = (picks: Record<string, ItemId> = {}, edit: (i: ReturnType<typeof createInventory>) => void = () => {}) => {
    const inv = createInventory();
    dressUp(inv, startBody(), { ...picksOf(inv), ...picks });
    edit(inv);
    return deriveStats(inv);
  };
  it('点は持っている分だけ振れ、壊れた保存は振り直しになる', () => {
    const a = noAbilities();
    expect(raiseAbility(a, 1, 'magic', 5)).toBe(true);
    expect(raiseAbility(a, 1, 'magic', 5)).toBe(true);
    expect([a.magic, abilityLeft(a, 1)]).toEqual([6, 0]);
    expect(raiseAbility(a, 1, 'sense')).toBe(false);
    expect(abilityLeft(a, 3)).toBe(6);
    expect(fixAbilities({ magic: 50 }, 1)).toEqual(noAbilities());
    expect(fixAbilities({ magic: 2, tough: NaN }, 1).magic).toBe(2);
  });
  it('振った能力値は、担当の数字だけを変える', () => {
    const base = stats();
    const up = (k: 'magic' | 'handling' | 'sense' | 'tough') => stats({}, (i) => { i.arts.level = 9; i.arts.abilities[k] = 10; });
    const lv = stats({}, (i) => { i.arts.level = 9; });
    expect(up('magic').magic).toBeGreaterThan(lv.magic);
    expect(up('magic').fire.any).toBeCloseTo(lv.fire.any);
    expect(up('handling').fire.any).toBeGreaterThan(base.fire.any * 1.15);
    expect(up('sense').bonus.crit).toBeGreaterThan(base.bonus.crit ?? 0);
    expect(up('tough').maxHp).toBeGreaterThan(base.maxHp + 200);
  });
  it('杖を持つと魔導力が大きく上がり、武器の火力は落ちる', () => {
    const [gun, staff] = [stats(), stats({ armR: 'wand', armL: 'conduit' })];
    expect(staff.magic).toBeGreaterThan(gun.magic + 50);
    expect(staff.fire.any).toBeLessThan(gun.fire.any * 0.3);
    expect(figures(staff, 'lift', 1).cooldown).toBeLessThan(figures(gun, 'lift', 1).cooldown);
  });
  it('火力を使うスキルは、装備の火力と魔導力の両方で伸びる', () => {
    const [none, sword] = [stats(), stats({ armR: 'sword' })];
    expect(none.fire.melee).toBe(0);
    expect(figures(sword, 'blaze', 1).hit(100, 100, true)).toBeCloseTo(sword.magic + sword.fire.melee);
    expect(figures(none, 'blaze', 1).hit(100, 100, true)).toBeCloseTo(none.magic);
  });
  it('杖の弾は、乗り手のタイプの属性になって敵へ届く', () => {
    field([['howitzer', 0, 40]]);
    dressUp(g.inv, startBody(), { ...picksOf(g.inv), armR: 'wand', armL: 'conduit' });
    g.inv.type = 'thermal';
    applyLoadout(g);
    g.lock.enemy = 0;
    stepGame(g, { ...emptyInput(), fire: true }, 1 / 60);
    expect(g.shots.some((s) => s.kind === 'orb' && s.attr === 'fire')).toBe(true);
    wait(1.2);
    expect(worn(g.enemies[0])).toBeGreaterThan(0);
  });
  const struck = (item: 'towerShield' | 'beamShield' | 'cannon', yaw: number, edit: () => void = () => {}) => {
    field([]);
    dressUp(g.inv, startBody(), { ...picksOf(g.inv), armL: item });
    applyLoadout(g);
    g.player.yaw = yaw;
    edit();
    const hp = g.player.hp;
    g.shots = [{ ...enemyShot(), pos: { x: 0, y: 3, z: 12 }, vel: { x: 0, y: 0, z: -120 } }];
    wait(0.3);
    return hp - g.player.hp;
  };
  const enemyShot = () => {
    const other = createGame(1, createInventory());
    other.world = { radius: 999, blocks: [] };
    other.enemies = [createEnemy(0, 'howitzer', 0, 45)];
    for (let i = 0; i < 1800; i++) {
      stepGame(other, emptyInput(), 1 / 60);
      const s = other.shots.find((k) => !k.arm);
      if (s) return { ...s, blast: 0, homing: 0, life: 2 };
    }
    throw new Error('撃ってこない');
  };
  it('盾は正面の攻撃だけを減らし、背中は守らない', () => {
    const bare = struck('cannon', 0);
    expect(bare).toBeGreaterThan(0);
    expect(struck('towerShield', 0)).toBeCloseTo(bare * 0.35, 0);
    expect(struck('towerShield', Math.PI)).toBeCloseTo(bare, 0);
  });
  it('光の盾は、エネルギーが切れると消える', () => {
    const bare = struck('cannon', 0);
    expect(struck('beamShield', 0)).toBeLessThan(bare * 0.7);
    expect(struck('beamShield', 0, () => { g.player.overheated = true; g.player.energy = 0; })).toBeCloseTo(bare, 0);
    expect(stats({ armL: 'beamShield' }).energy).toBe(stats().energy - 30);
    expect(stats({ back: 'reservoir' }).energy).toBe(stats().energy + 35);
  });
});

describe('炎と氷', () => {
  const shocks = (ev: GameEvent[]) => ev.filter((e) => e.type === 'shock').length;
  it('熱してから冷やすと装甲が割れ、続けては割れない', () => {
    field([['colossus', 0, 12]]);
    g.lock.enemy = 0;
    expect(shocks(use('flare', 0.2))).toBe(0);
    expect(hottest(g.enemies[0])).toBeGreaterThan(0);
    expect(shocks(use('freeze', 0.1))).toBe(1);
    expect(hottest(g.enemies[0])).toBe(0);
    g.casting.wait = {};
    expect(shocks(use('flare', 0.1))).toBe(0);
  });
  it('冷えた敵は、動きが鈍る', () => {
    const run = (cold: boolean) => {
      field([['jammer', 0, 60]]);
      g.enemies[0].mode = 'fight';
      if (cold) g.enemies[0].chill.core = 9;
      wait(2);
      return Math.hypot(g.enemies[0].pos.x, g.enemies[0].pos.z - 60);
    };
    expect(run(true)).toBeLessThan(run(false) * 0.8);
  });
  it('火柱は、中に居る敵を焼き続ける', () => {
    field([['howitzer', 0, 20]]);
    g.lock.enemy = 0;
    expect(use('pillar', 2).filter((e) => e.type === 'temper' && e.how === 'tick').length).toBeGreaterThanOrEqual(4);
    expect(hurt(g.enemies[0])).toBeGreaterThan(100);
  });
  it('氷の壁は、敵の弾だけを止める', () => {
    field([]);
    use('wall');
    const shot = { ...g.shots[0], kind: 'shell', pos: { x: 0, y: 3, z: 25 }, vel: { x: 0, y: 0, z: -90 }, damage: 50, life: 3, blast: 0, homing: 0, size: 1, target: null, part: 'core' } as unknown as Game['shots'][number];
    g.shots = [{ ...shot, arm: null } as typeof shot, { ...shot, arm: 'armR', pos: { x: 0, y: 3, z: 1 }, vel: { x: 0, y: 0, z: 90 } }];
    const ev = wait(0.35);
    expect(ev.filter((e) => e.type === 'wallHit').length).toBe(1);
    expect(g.shots.length).toBe(1);
  });
  it('近接の技は刃が無いと使えず、クロスブレイズは必ず割る', () => {
    field([['howitzer', 0, 8]]);
    g.lock.enemy = 0;
    expect(use('cross').some((e) => e.type === 'castFail')).toBe(true);
    dressUp(g.inv, startBody(), { ...picksOf(g.inv), armR: 'sword' });
    applyLoadout(g);
    expect(shocks(use('cross', 0.1))).toBe(1);
  });
  it('付与の上乗せは、連射の速さが違っても毎秒でほぼ同じ', () => {
    const extra = (armR: ItemId) => {
      const once = (on: boolean) => {
        field([['colossus', 0, 25]]);
        dressUp(g.inv, startBody(), { ...picksOf(g.inv), armR });
        applyLoadout(g);
        g.lock.enemy = 0;
        g.enemies[0].stun = 99;
        if (on) g.casting.enchant = { attr: 'fire', left: 99, level: 1 };
        // 乗った分は炎のダメージとして出る
        return stepFor(6).filter((e) => e.type === 'damage' && e.attr === 'fire').reduce((n, e) => n + (e.type === 'damage' ? e.amount : 0), 0) / 6;
      };
      return once(true) - once(false);
    };
    const stepFor = (s: number) => wait(s, { fire: true });
    const [a, b] = [extra('rifle'), extra('smg')];
    expect(a).toBeGreaterThan(10);
    expect(Math.max(a, b) / Math.min(a, b)).toBeLessThan(1.35);
  });
});

describe('覚えているだけで効くスキル', () => {
  it('枠に入らず、持ち込めず、使えない', () => {
    const b = createBook();
    b.level = LEVEL_CAP;
    toggleArt(b, 'shards');
    learn(b, 'lift');
    expect(learn(b, 'weightless')).toBe(true);
    expect(b.set).toContain(null);
    expect(toggleArt(b, 'weightless')).toBe(false);
    expect(fixBook({ ...b, set: ['weightless', null, null, null] }).set[0]).toBeNull();
    expect(fixBook(b).learned.weightless).toBe(1);
  });
  it('レベルの分だけ効き、触媒の効き目に足される', () => {
    const inv = createInventory();
    const base = deriveStats(inv);
    Object.assign(inv.arts.learned, { weightless: 3, gather: 5, dynamo: 2 });
    const s = deriveStats(inv);
    expect(s.bonus.float).toBeCloseTo((base.bonus.float ?? 0) + 0.15);
    expect(figures(s, 'lift', 1).radius).toBeCloseTo(figures(base, 'lift', 1).radius * 1.2);
    expect(s.energy).toBe(base.energy + 12);
    // 元のデータを書き換えていない
    expect(deriveStats(createInventory()).tune).toEqual({});
  });
  it('10まで伸びるスキルがあり、5を過ぎると伸びがゆるくなる', () => {
    const ten = ART_IDS.filter((id) => maxOf(id) === 10);
    expect(ten.some((id) => passiveOf(id)) && ten.some((id) => !passiveOf(id))).toBe(true);
    expect([1, 5, 10].map(worth)).toEqual([1, 5, 8]);
    const b = createBook();
    b.level = LEVEL_CAP;
    while (learn(b, 'press'));
    expect(b.learned.press).toBe(10);
    while (learn(b, 'pull'));
    expect(b.learned.pull).toBe(5);
  });
  it('どのタイプにもあり、上限まで育てても全部は取れない', () => {
    for (const t of PILOT_TYPES.filter((k) => cfg.types[k].ready)) {
      const mine = artsOf(t);
      expect(mine.filter(passiveOf).length, t).toBeGreaterThan(0);
      const points = cfg.startPoints + LEVEL_CAP - 1;
      // 3つの系統のうち、1.5くらいを取り切れる量にする
      const share = points / mine.reduce((n, id) => n + maxOf(id), 0);
      expect(share, t).toBeGreaterThan(0.45);
      expect(share, t).toBeLessThan(0.56);
    }
  });
});

describe('器用貧乏', () => {
  const dress = (picks: Record<string, ItemId>, type: 'tuner' | 'bulwark' = 'tuner') => {
    dressUp(g.inv, startBody(), { ...picksOf(g.inv), ...picks });
    g.inv.type = type;
    applyLoadout(g);
  };
  it('早業の間は、同じ時間で多く撃てる', () => {
    const shots = (on: boolean) => {
      field([]);
      dress({ armR: 'rifle' });
      if (on) use('volley');
      return wait(4, { fire: true }).filter((e) => e.type === 'fire' && e.arm === 'armR').length;
    };
    expect(shots(true)).toBeGreaterThan(shots(false) * 1.15);
  });
  it('看破と剥離は、武器のダメージを増やし、時間がたつと消える', () => {
    field([['howitzer', 0, 25]]);
    g.lock.enemy = 0;
    const base = rateOf({}, g.enemies[0], 'core', 'bullet').rate;
    use('scan');
    use('strip');
    const up = rateOf({}, g.enemies[0], 'core', 'bullet').rate;
    expect(up).toBeCloseTo(base + 0.22 + 0.18);
    wait(12);
    expect(rateOf({}, g.enemies[0], 'core', 'bullet').rate).toBeCloseTo(base);
  });
  it('看破は、その敵の弱点をすべて明かし、2回目は知らせない', () => {
    field([['jammer', 0, 25]]);
    g.lock.enemy = 0;
    const found = (list: GameEvent[]) => list.filter((e) => e.type === 'weakFound').length;
    expect(found(use('scan'))).toBe(2);
    expect([...g.inv.known.jammer!].sort()).toEqual(['bullet', 'thunder']);
    g.casting.wait = {};
    expect(found(use('scan'))).toBe(0);
  });
  it('足絡めで、敵は遅くなる', () => {
    const run = (dull: boolean) => {
      field([['jammer', 0, 60]]);
      g.enemies[0].mode = 'fight';
      if (dull) g.enemies[0].dull = 9;
      wait(2);
      return Math.hypot(g.enemies[0].pos.x, g.enemies[0].pos.z - 60);
    };
    expect(run(true)).toBeLessThan(run(false) * 0.8);
  });
  it('縮地は、魔導力と装備の火力の両方で伸びる', () => {
    const hit = (armR: ItemId) => {
      field([['colossus', 0, 20]]);
      dress({ armR });
      g.lock.enemy = 0;
      return use('rush', 0.8).filter((e) => e.type === 'damage' && e.attr === 'slash').reduce((n, e) => n + (e.type === 'damage' ? e.amount / (e.crit ? 2 : 1) : 0), 0);
    };
    expect(hit('sword')).toBeGreaterThan(hit('wand') * 1.3);
  });
});

describe('攻防一体', () => {
  const enemyHit = (dir = { x: 0, y: 0, z: -1 }, amount = 300) => {
    const events: GameEvent[] = [];
    return absorb(g, amount, 0, dir, events);
  };
  beforeEach(() => {
    field([['howitzer', 0, 9]]);
    g.inv.type = 'bulwark';
    applyLoadout(g);
  });
  it('受けた攻撃が力として溜まり、ほかのタイプでは溜まらない', () => {
    enemyHit();
    expect(g.casting.store).toBeGreaterThan(100);
    g.casting.store = 0;
    g.inv.type = 'gravity';
    enemyHit();
    expect(g.casting.store).toBe(0);
  });
  it('不動は全方向から減らし、止めた分まで溜まる', () => {
    use('brace');
    expect(enemyHit({ x: 0, y: 0, z: 1 })).toBeCloseTo(300 * 0.45 * (1 - g.stats.ease), 0);
    expect(g.casting.store).toBeGreaterThan(200);
    wait(4);
    expect(enemyHit()).toBeCloseTo(300 * (1 - g.stats.ease), 0);
  });
  it('倍返しは溜まっているほど強く、使うと空になる', () => {
    const blow = (store: number) => {
      field([['colossus', 0, 12]]);
      g.inv.type = 'bulwark';
      applyLoadout(g);
      g.casting.store = store;
      return use('release').filter((e) => e.type === 'damage').reduce((n, e) => n + (e.type === 'damage' ? e.amount / (e.crit ? 2 : 1) : 0), 0);
    };
    expect(blow(500)).toBeGreaterThan(blow(0) + 700);
    expect(g.casting.store).toBe(0);
  });
  it('結界は敵の弾だけを縁で止める', () => {
    field([]);
    use('dome');
    const shot = { id: 1, kind: 'shell', pos: { x: 0, y: 4, z: 30 }, vel: { x: 0, y: 0, z: -90 }, damage: 50, life: 3, blast: 0, homing: 0, size: 1, aim: null } as unknown as Game['shots'][number];
    g.shots = [{ ...shot, arm: null }, { ...shot, id: 2, arm: 'armR', pos: { x: 0, y: 4, z: 2 }, vel: { x: 0, y: 0, z: 90 } }];
    const ev = wait(0.35);
    expect(ev.filter((e) => e.type === 'domeHit')).toHaveLength(1);
    expect(g.shots).toHaveLength(1);
  });
  it('突貫と地割れは、向いた先の敵を止める', () => {
    g.lock.enemy = 0;
    use('onrush', 0.4);
    expect(g.enemies[0].stun).toBeGreaterThan(0);
    field([['howitzer', 0, 30], ['howitzer', 30, 0]]);
    use('fissure');
    expect(worn(g.enemies[0])).toBeGreaterThan(100);
    expect(worn(g.enemies[1])).toBe(0);
  });
});
