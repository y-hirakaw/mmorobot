import { describe, expect, it } from 'vitest';
import { clawOf } from '../src/core/arms/hook';
import { share } from '../src/core/arms/swarm';
import * as threads from '../src/core/arms/thread';
import { createEnemy, enemyDef, partPos, type Enemy, type EnemyType } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { applyLoadout, createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { armClassName, createInventory, equip, itemDef, rollPart, type ItemId } from '../src/core/inventory';
import { distXZ, makeRng } from '../src/core/math';
import type { Block } from '../src/core/world';
import crate from '../src/data/crate.json';
import items from '../src/data/items';
import { SLOT_NAME } from '../src/ui/itemSheet';

const DT = 1 / 60;
const { tieOf } = threads;
/** 何も無い広い所に敵を並べる。敵は動かず、撃ってこない */
function arena(item: ItemId, list: [EnemyType, number, number][], blocks: Block[] = []): Game {
  const g = createGame(1, { ...createInventory(), place: { map: 'waste', at: [0, 0, 0] } });
  g.world = { radius: 1000, blocks };
  const p = { ...rollPart(g.inv, item, makeRng(1)), roll: 0, chips: [] };
  g.inv.parts.push(p);
  equip(g.inv, p);
  applyLoadout(g);
  Object.assign(g.player, { hp: 1e6, maxHp: 1e6, yaw: 0 });
  g.enemies = list.map(([t, x, z], i) => Object.assign(createEnemy(i, t, x, z, 1), { mode: 'fight' as const, stun: 999 }));
  return g;
}
function run(g: Game, seconds: number, input: Partial<Input> | ((t: number) => Partial<Input>) = {}) {
  const events: GameEvent[] = [];
  for (let t = 0; t < seconds; t += DT) events.push(...stepGame(g, { ...emptyInput(), ...(typeof input === 'function' ? input(t) : input) }, DT));
  return events;
}
const tough = (g: Game) => { for (const e of g.enemies) for (const k in e.parts) if (e.parts[k as 'core'] > 0) e.parts[k as 'core'] = 1e6; };
const gap = (g: Game, e: Enemy) => distXZ(g.player.pos, e.pos) - enemyDef(e).radius * enemyDef(e).scale;
const hooks = (list: GameEvent[]) => list.flatMap((e) => (e.type === 'hook' ? [e.how] : []));
/** 右腕だけを見るため、左腕は撃たせない */
const mute = (g: Game) => { g.wait.armL = 1e9; };

describe('武器の種類', () => {
  it('どの武器にも種類があり、武器でない物には無い', () => {
    for (const id of Object.keys(items) as ItemId[]) {
      const d = itemDef(id);
      expect(!!armClassName(d), id).toBe(!!d.weapon);
      if (d.weapon) expect(['右腕', '左腕']).toContain(SLOT_NAME[d.slot]);
    }
  });
});

describe('引き爪', () => {
  it('離れた敵へ爪が飛び、自分が引き寄せられて、着いた所で裂く。敵は動かない', () => {
    const g = arena('hookClaw', [['howitzer', 0, 50]]);
    tough(g);
    mute(g);
    // クリティカルを出さない
    g.rng = () => 0.5;
    const [e] = g.enemies;
    const at = { ...e.pos };
    const list = run(g, 1.4, { fire: true });
    expect(hooks(list).slice(0, 2)).toEqual(['throw', 'bite']);
    expect(gap(g, e)).toBeLessThan(g.stats.armR.melee!.reach);
    expect(distXZ(at, e.pos)).toBeLessThan(0.01);
    const cuts = list.filter((k) => k.type === 'damage').map((k) => k.amount);
    const { damage, hook } = g.stats.armR;
    expect(cuts[0]).toBeCloseTo(damage * hook!.stab, 3);
    expect(cuts.some((v) => Math.abs(v - damage * hook!.rip.rate) < 0.01)).toBe(true);
  });
  it('近ければ、爪を飛ばさずに続けて裂く', () => {
    const g = arena('hookClaw', [['howitzer', 0, 9]]);
    tough(g);
    mute(g);
    const list = run(g, 1.5, { fire: true });
    expect(hooks(list)).toEqual([]);
    expect(list.filter((k) => k.type === 'swingHit').length).toBeGreaterThanOrEqual(3);
  });
  it('宙の敵へも飛びつき、自分も浮く', () => {
    const g = arena('hookClaw', [['hornet', 0, 44]]);
    tough(g);
    mute(g);
    const [e] = g.enemies;
    Object.assign(e, { float: 30, air: 16 });
    let top = 0;
    const list: GameEvent[] = [];
    for (let i = 0; i < 80; i++) { Object.assign(e, { float: 30, air: 16 }); e.pos.y = 16; list.push(...run(g, DT, { fire: true })); top = Math.max(top, g.player.pos.y); }
    expect(hooks(list)).toContain('bite');
    expect(top).toBeGreaterThan(8);
    expect(list.filter((k) => k.type === 'slash').length).toBeGreaterThan(0);
  });
  it('届かない敵へは、伸びきってから戻る。自分は動かない', () => {
    const g = arena('hookClaw', [['howitzer', 0, 90]]);
    mute(g);
    const list = run(g, 1, (t) => ({ fire: t < 0.05 }));
    expect(hooks(list)).toEqual(['throw', 'short', 'back', 'home']);
    expect(clawOf(g)).toBeNull();
    expect(Math.hypot(g.player.pos.x, g.player.pos.z)).toBeLessThan(1);
  });
  it('間に壁があれば、弾かれて戻る', () => {
    const g = arena('hookClaw', [['howitzer', 0, 50]], [{ x: 0, z: 25, hx: 9, hz: 2, h: 30 }]);
    mute(g);
    const list = run(g, 1, (t) => ({ fire: t < 0.05 }));
    expect(hooks(list)).toEqual(['throw', 'clang', 'back', 'home']);
    expect(g.player.pos.z).toBeLessThan(1);
  });
  it('引かれる途中で建物の角に掛かっても、引っかかったままにならない', () => {
    // 爪は脇を抜けるが、機体の幅では通れない
    for (const x of [-4, -2.6, 2.6, 4]) for (const h of [6, 12, 40]) {
      const g = arena('hookClaw', [['howitzer', 0, 50]], [{ x: x < 0 ? x - 6 : x + 6, z: 24, hx: 5.5, hz: 5, h }]);
      tough(g);
      mute(g);
      run(g, 2, (t) => ({ fire: t < 0.05 }));
      expect(clawOf(g), `${x} ${h}`).toBeNull();
    }
  });
  it('大きな敵にも、体の表面で止まって裂ける', () => {
    for (const type of ['colossus', 'carrier', 'strider', 'kiln', 'gauger'] as EnemyType[]) {
      const g = arena('hookClaw', [[type, 0, 62]]);
      tough(g);
      mute(g);
      const list = run(g, 2, (t) => ({ fire: t < 0.05 }));
      expect(hooks(list), type).toContain('bite');
      expect(list.filter((k) => k.type === 'slash').length, type).toBeGreaterThan(0);
      expect(clawOf(g), type).toBeNull();
    }
  });
  it('引かれている間にダッシュすると、外れる', () => {
    const g = arena('hookClaw', [['howitzer', 0, 55]]);
    tough(g);
    mute(g);
    const list: GameEvent[] = [];
    while (clawOf(g)?.how !== 'pull') list.push(...run(g, DT, { fire: true }));
    list.push(...run(g, 0.5, (t) => ({ dash: t < DT, moveX: 1 })));
    expect(list.some((k) => k.type === 'slash')).toBe(false);
    expect(Math.abs(g.player.pos.x)).toBeGreaterThan(8);
  });
});

describe('すぼめ散弾', () => {
  it('止まると1秒で閉じ、動くとすぐ開く', () => {
    const g = arena('chokeScatter', []);
    expect(g.tight).toBe(0);
    run(g, 0.5);
    expect(g.tight).toBeGreaterThan(0.4);
    expect(g.tight).toBeLessThan(0.6);
    run(g, 0.6);
    expect(g.tight).toBe(1);
    run(g, 0.5, { moveX: 1 });
    expect(g.tight).toBe(0);
  });
  it('絞ると10発すべてが1か所に当たり、開いていると散る', () => {
    const count = (still: boolean) => {
      const g = arena('chokeScatter', [['howitzer', 0, 40]]);
      tough(g);
      mute(g);
      g.lock.part = 'armR';
      run(g, 1.2);
      if (!still) g.tight = 0;
      const list = run(g, 0.4, (t) => ({ fire: t < DT, moveX: still ? 0 : 1 }));
      return list.filter((k) => k.type === 'hit').length;
    };
    expect(count(true)).toBe(10);
    expect(count(false)).toBeLessThan(8);
  });
  it('ほかの銃の散りは変えない', () => {
    const g = arena('scatterArm', []);
    run(g, 2);
    expect(g.tight).toBe(0);
  });
});

describe('束ね筒', () => {
  const near: [EnemyType, number, number][] = [['watcher', -14, 42], ['watcher', 0, 46], ['watcher', 15, 40], ['watcher', 6, 56]];
  it('20発が、別々の敵へ分かれて当たる', () => {
    const g = arena('tubePack', near);
    tough(g);
    mute(g);
    const list = run(g, 2.1, (t) => ({ fire: t < DT }));
    expect(list.filter((k) => k.type === 'hatch')).toHaveLength(20);
    const hit = list.flatMap((k) => (k.type === 'hit' ? [k.enemy] : []));
    expect(hit.length).toBeGreaterThanOrEqual(18);
    for (const e of g.enemies) expect(hit.filter((id) => id === e.id).length).toBeGreaterThanOrEqual(3);
  });
  it('敵が1体なら、部位へ分かれる', () => {
    for (const d of [14, 30, 55]) {
      const g = arena('tubePack', [['howitzer', 0, d]]);
      tough(g);
      mute(g);
      const list = run(g, 2.4, (t) => ({ fire: t < DT }));
      const hit = list.flatMap((k) => (k.type === 'hit' ? [k.part] : []));
      expect(hit.length, `${d}m`).toBeGreaterThanOrEqual(17);
      expect(new Set(hit).size, `${d}m`).toBeGreaterThanOrEqual(4);
    }
  });
  it('戦っていない、ほかの群れは狙わない。壁の向こうも狙わない', () => {
    const g = arena('tubePack', [['watcher', 0, 40], ['watcher', 12, 40], ['watcher', -30, 40]], [{ x: -16, z: 20, hx: 5, hz: 2, h: 40 }]);
    Object.assign(g.enemies[1], { mode: 'idle', group: 9 });
    expect(new Set(share(g, g.stats.armR.swarm!, g.enemies[0]).map((k) => k.enemy))).toEqual(new Set([0]));
  });
  it('狙う敵が居ないまま撃っても、気づいていない敵は狙わない', () => {
    const g = arena('tubePack', [['watcher', 0, 40], ['watcher', 10, 40]]);
    for (const [i, e] of g.enemies.entries()) Object.assign(e, { mode: 'idle', group: 5 + i });
    expect(share(g, g.stats.armR.swarm!, null)).toEqual([]);
    g.enemies[1].mode = 'fight';
    expect(new Set(share(g, g.stats.armR.swarm!, null).map((k) => k.enemy))).toEqual(new Set([1]));
  });
  it('部品の箱を狙うと、近くても遠くても2回撃つうちに壊せる', () => {
    for (const d of [6, 8, 12, 20, 30, 42]) {
      const box: Block = { kind: 'crate', x: 3, z: d, hx: 1.8, hz: 1.8, h: 3.2, id: 0, hp: crate.hp };
      const g = arena('tubePack', [], [box]);
      mute(g);
      const list = run(g, 4.4, { fire: true });
      expect(list.some((k) => k.type === 'blockDown'), `${d}m`).toBe(true);
    }
  });
  it('行き先の敵が先に倒れたら、残りの敵へ移る', () => {
    const g = arena('tubePack', near);
    tough(g);
    mute(g);
    run(g, 0.5, (t) => ({ fire: t < DT }));
    for (const e of g.enemies.slice(0, 3)) Object.assign(e, { mode: 'dead', respawn: 999 });
    const list = run(g, 2, {});
    expect(list.filter((k) => k.type === 'hit' && k.enemy === 3).length).toBeGreaterThan(8);
  });
});

describe('繋ぎ糸', () => {
  const two = () => {
    const g = arena('tieThread', [['howitzer', 0, 30], ['howitzer', 16, 34]]);
    tough(g);
    g.wait.armR = 1e9;
    g.lock.enemy = 0;
    g.lock.part = 'armR';
    return g;
  };
  it('当てた敵と近くの1体を結び、ダメージの25%が同じ部位へ伝わる', () => {
    const g = two();
    run(g, 0.8, (t) => ({ fire: t < DT }));
    const t = tieOf(g)!;
    expect(new Set([t.a.enemy, t.b.enemy])).toEqual(new Set([0, 1]));
    const before = g.enemies[1].parts.armR;
    g.wait.armR = 0;
    g.wait.armL = 1e9;
    const list = run(g, 0.6, { fire: true });
    const own = list.filter((k) => k.type === 'damage' && k.enemy === 0).reduce((v, k) => v + (k.type === 'damage' ? k.amount : 0), 0);
    expect(own).toBeGreaterThan(50);
    expect(before - g.enemies[1].parts.armR).toBeCloseTo(own * 0.25, 1);
  });
  it('伝わった分は、もう一度は伝わらない', () => {
    const g = two();
    run(g, 0.8, (t) => ({ fire: t < DT }));
    const was = g.enemies.map((e) => ({ ...e.parts }));
    const [a, b] = g.enemies;
    const list: GameEvent[] = [];
    a.parts.armR -= 1000;
    list.push({ type: 'damage', enemy: 0, part: 'armR', amount: 1000, attr: 'bullet', rate: 1, why: [], crit: false, pos: partPos(a, 'armR') });
    threads.stepThread(g, DT, list);
    expect(was[1].armR - b.parts.armR).toBeCloseTo(250, 5);
    expect(was[0].armR - a.parts.armR).toBeCloseTo(1000, 5);
    // 次のコマにも戻ってこない
    run(g, 0.2);
    expect(was[0].armR - a.parts.armR).toBeCloseTo(1000, 5);
  });
  it('1体だけなら、当たった部位と胴を結ぶ。胴に当てたときは、残っている部位と結ぶ', () => {
    for (const part of ['armR', 'core'] as const) {
      const g = arena('tieThread', [['howitzer', 0, 30]]);
      tough(g);
      g.wait.armR = 1e9;
      g.lock.part = part;
      g.lock.enemy = 0;
      run(g, 0.8, (t) => ({ fire: t < DT }));
      const t = tieOf(g)!;
      expect(t.a.enemy).toBe(t.b.enemy);
      expect(t.a.part).not.toBe(t.b.part);
      expect([t.a.part, t.b.part]).toContain('core');
    }
  });
  it('片方が倒れると、残りの敵へ結び直す。時間が来ると切れる', () => {
    const g = arena('tieThread', [['howitzer', 0, 30], ['howitzer', 14, 34], ['howitzer', -18, 34]]);
    tough(g);
    g.wait.armR = 1e9;
    g.lock.enemy = 0;
    run(g, 0.8, (t) => ({ fire: t < DT }));
    const t = tieOf(g)!;
    const gone = [t.a, t.b].find((k) => k.enemy !== 0)!.enemy;
    Object.assign(g.enemies[gone], { mode: 'dead', respawn: 999 });
    run(g, 0.1);
    const u = tieOf(g)!;
    expect([u.a.enemy, u.b.enemy]).not.toContain(gone);
    expect(u.left).toBeLessThan(g.stats.armL.thread!.time - 0.3);
    run(g, 6.2);
    expect(tieOf(g)).toBeNull();
  });
  it('戦っていない、ほかの群れは結ばない', () => {
    const g = two();
    Object.assign(g.enemies[1], { mode: 'idle', group: 7 });
    run(g, 0.8, (t) => ({ fire: t < DT }));
    const t = tieOf(g)!;
    expect(t.a.enemy).toBe(t.b.enemy);
    expect(g.enemies[1].mode).toBe('idle');
  });
});

describe('強さ', () => {
  it('どれも、同じ種類のいちばん強い武器を超えない', () => {
    const power = (id: ItemId) => {
      const w = itemDef(id).weapon!;
      const mean = w.melee ? w.melee.combo.reduce((v, c) => v + c.rate, 0) / w.melee.combo.length : 1;
      return (w.damage * (w.pellets ?? 1) * mean) / w.interval;
    };
    expect(power('hookClaw')).toBeLessThan(power('alphaClaw'));
    expect(power('chokeScatter')).toBeLessThan(power('scatterArm') * 1.2);
    expect(power('tubePack')).toBeLessThan(power('rainTube') * 1.1);
    const magic = (id: ItemId) => itemDef(id).staff!.magic;
    expect(magic('tieThread')).toBeLessThan(magic('greatConduit'));
  });
});
