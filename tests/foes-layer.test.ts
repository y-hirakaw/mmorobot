import { describe, expect, it } from 'vitest';
import type { GameEvent } from '../src/core/events';
import { alive, createEnemy, damagePart, enemyDef, type PartId } from '../src/core/enemy';
import { applyLoadout, createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory, type ItemId } from '../src/core/inventory';
import { vec } from '../src/core/math';
import { clearWalk } from '../src/core/path';
import { ownPlates, raise, roam, traps } from '../src/core/plates';
import { hitBlock, type Block } from '../src/core/world';

const DT = 1 / 60;
const p = enemyDef({ type: 'layer' }).special as unknown as Record<string, number>;
type PlateEvent = Extract<GameEvent, { type: 'plate' }>;

/** 敷き手が z=32、自機は原点。自機は倒れない */
function field(torn: PartId[] = [], blocks: Block[] = [], z = 32): Game {
  const g = createGame(1, { ...createInventory(), place: { map: 'waste', at: [0, 4, 0] } });
  g.world = { radius: 1000, blocks };
  g.player.pos = vec();
  Object.assign(g.player, { hp: 1e7, maxHp: 1e7 });
  g.enemies = [Object.assign(createEnemy(0, 'layer', 0, z, 0), { mode: 'fight', provoked: 1e9 })];
  for (const k of torn) g.enemies[0].parts[k] = 0;
  return g;
}
function run(g: Game, seconds: number, each: (e: GameEvent) => void = () => {}, input: () => Input = emptyInput) {
  const out: GameEvent[] = [];
  for (let i = 0; i < seconds * 60; i++) for (const ev of stepGame(g, input(), DT)) {
    out.push(ev);
    each(ev);
  }
  return out;
}
const plates = (list: GameEvent[], how: PlateEvent['how']) => list.filter((e): e is PlateEvent => e.type === 'plate' && e.how === how);
const hurts = (list: GameEvent[]) => list.filter((e) => e.type === 'playerHit').length;
function wear(g: Game, slot: 'armR' | 'armL', item: ItemId) {
  g.inv.parts.push({ uid: 999, item, roll: 0, level: 0, sockets: 0, chips: [] });
  g.inv.equip[slot] = 999;
  applyLoadout(g);
  Object.assign(g.player, { hp: 1e7, maxHp: 1e7 });
}

describe('敷き手', () => {
  it('初めに自分の前へ板を起こし、その陰へ入って胴を隠す', () => {
    const g = field();
    const seen = run(g, 3.4);
    expect(plates(seen, 'rise')[0].plate.role).toBe('cover');
    const cover = ownPlates(g.world, 0).find((k) => k.role === 'cover')!;
    expect(cover.up).toBe(true);
    expect(cover.z).toBeLessThan(g.enemies[0].pos.z);
    expect(clearWalk(g.world, g.player.pos, g.enemies[0].pos, 0.1)).toBe(false);
  });
  it('左右と後ろを囲み、びょうで留め、動かなければ足元の床をはね上げる', () => {
    const g = field();
    const seen = run(g, 9);
    const walls = plates(seen, 'rise').filter((k) => k.plate.role === 'wall').slice(0, 3);
    expect(walls.map((k) => `${k.plate.ux},${k.plate.uz}`).sort()).toEqual(['-1,0', '0,-1', '1,0']);
    expect(plates(seen, 'pin').length).toBeGreaterThanOrEqual(3);
    expect(plates(seen, 'rise').some((k) => k.plate.role === 'flip')).toBe(true);
    expect(hurts(seen)).toBeGreaterThan(0);
  });
  it('印が出てから走れば、囲まれる前に抜けられ、はね上げられもしない', () => {
    const g = field();
    let go = 0;
    const seen = run(g, 8, (e) => {
      if (e.type === 'plate' && e.how === 'mark' && e.plate.role === 'wall') go = 1;
    }, () => ({ ...emptyInput(), moveX: go, moveY: go, boost: !!go }));
    expect(seen.some((e) => e.type === 'plate' && e.how === 'rise' && e.plate.role === 'flip')).toBe(false);
  });
  it('びょう留めをもぐと、板は留まらず、早く倒れる', () => {
    const g = field(['armL']);
    let up = 0;
    let fell = 0;
    const seen = run(g, 9, (e) => {
      if (e.type !== 'plate' || e.plate.role !== 'wall') return;
      if (e.how === 'rise' && !up) up = e.plate.id;
      if (e.how === 'fall' && e.plate.id === up) fell = e.plate.t - e.plate.mark;
    });
    expect(plates(seen, 'pin')).toEqual([]);
    expect(fell).toBeGreaterThan(1);
    expect(fell).toBeLessThan(p.stay + 0.2);
  });
  it('起こす腕をもぐと、印の出ている板も起きず、二度と起こさない', () => {
    const g = field();
    let done = false;
    const seen = run(g, 10, (e) => {
      if (done || e.type !== 'plate' || e.how !== 'mark' || e.plate.role !== 'wall') return;
      done = true;
      damagePart(g.enemies[0], 'armR', 1e6, vec(0, 0, 1), []);
    });
    expect(done).toBe(true);
    expect(plates(seen, 'rise').filter((k) => k.plate.role !== 'cover')).toEqual([]);
  });
  it('起こす腕をもがれたあとは、びょうを撃たず、体当たりだけになる', () => {
    const g = field(['armR']);
    const seen = run(g, 12);
    expect(seen.filter((e) => e.type === 'foe' && e.cue === 'rivet')).toEqual([]);
    expect(seen.some((e) => e.type === 'enemyRam')).toBe(true);
  });
  it('板に隠れた腕から、見えている部位へ照準が移り、板が無くなると戻る。選び直した部位は動かさない', () => {
    const g = field();
    g.enemies[0].mode = 'fight';
    run(g, 0.1);
    expect(g.lock.part).toBe('armR');
    run(g, 3);
    expect(['armL', 'head']).toContain(g.lock.part);
    const cover = ownPlates(g.world, 0).find((k) => k.role === 'cover')!;
    g.lock.part = 'core';
    run(g, 0.5);
    expect(g.lock.part).toBe('core');
    // 選び直していないときは、板が倒れると腕へ戻る
    const h = field();
    run(h, 3);
    for (const k of h.world.plates!) k.left = 0;
    h.enemies[0].stun = 9;
    run(h, 1.5);
    expect(h.lock.part).toBe('armR');
    expect(cover.up).toBe(true);
  });
  it('剣は、遠くの敵を狙っていても、目の前の板を斬れる', () => {
    const g = field([], [], 60);
    wear(g, 'armR', 'sword');
    g.wait.armL = 99;
    g.enemies[0].stun = 99;
    const wall = raise(g.world, { by: 0, role: 'wall', x: 0, z: 7, ux: 0, uz: 1, half: 4.5, h: 6, mark: 0, left: 9, hp: 900, damage: 0, fling: 0 }, []);
    wall.up = true;
    g.world.blocks.push((wall.block = { x: 0, z: 7, hx: 4.5, hz: 0.55, h: 6, hp: 900, plate: wall }));
    expect(plates(run(g, 1.5, () => {}, () => ({ ...emptyInput(), fire: true })), 'hit').length).toBeGreaterThan(0);
  });
  it('倒れると、板がすべて消える', () => {
    const g = field();
    run(g, 5);
    expect(g.world.blocks.length).toBeGreaterThan(1);
    damagePart(g.enemies[0], 'core', 1e9, vec(0, 0, 1), []);
    run(g, 1);
    expect(g.world.blocks).toEqual([]);
    expect(g.world.plates).toEqual([]);
  });
  it('立っている板は弾を止め、削れば崩れて通れるようになる', () => {
    const g = field();
    run(g, 3.4);
    const cover = ownPlates(g.world, 0).find((k) => k.role === 'cover')!;
    const was = g.enemies[0].parts.core;
    g.shots.push({ id: -5, kind: 'rifle', arm: 'armR', blast: 0, pos: vec(0, 3, 0), vel: vec(0, 0, 300), life: 2, damage: 50, homing: 0, size: 1, aim: null });
    run(g, 0.3);
    expect(g.enemies[0].parts.core).toBe(was);
    expect(cover.block!.hp).toBeLessThan(cover.hp);
    const seen: GameEvent[] = [];
    hitBlock(g.world, cover.block!, 1e6, vec(), seen);
    expect(plates(seen, 'break')).toHaveLength(1);
    run(g, 0.1);
    expect(g.world.blocks).toEqual([]);
  });
  it('剣は板を斬り、陰に居る敵には届かない', () => {
    const g = field([], [], 14);
    wear(g, 'armR', 'sword');
    run(g, 2.6);
    const cover = ownPlates(g.world, 0).find((k) => k.role === 'cover')!;
    g.enemies[0].stun = 9;
    const parts = { ...g.enemies[0].parts };
    Object.assign(g.player.pos, { x: cover.x, y: 0, z: cover.z - 4 });
    g.player.yaw = 0;
    g.wait.armL = 99;
    const seen = run(g, 1.2, () => {}, () => ({ ...emptyInput(), fire: true }));
    expect(seen.some((e) => e.type === 'swingHit')).toBe(true);
    expect(plates(seen, 'hit').length + plates(seen, 'break').length).toBeGreaterThan(0);
    expect(plates(seen, 'break').length || (g.enemies[0].parts.armR === parts.armR && g.enemies[0].parts.core === parts.core)).toBeTruthy();
  });
  it('狭い通路と行き止まりでも起こすが、自機を閉じ込めない', () => {
    // 幅18mの通路。自機の後ろは行き止まり
    const tunnel: Block[] = [{ x: -13, z: 20, hx: 4, hz: 60, h: 20 }, { x: 13, z: 20, hx: 4, hz: 60, h: 20 }, { x: 0, z: -18, hx: 9, hz: 4, h: 20 }];
    for (const torn of [[], ['head']] as PartId[][]) {
      const g = field(torn, tunnel.map((b) => ({ ...b })));
      let side = 1;
      let most = 0;
      const seen = run(g, 40, (e) => {
        if (e.type !== 'plate' || e.how !== 'rise') return;
        side = -side;
        // 起きた瞬間に、手前の側へ抜ける道が残っている。はね上げた板は、すぐ戻るので数えない
        if (e.plate.role === 'flip') return;
        expect(roam(g.world, g.player.pos).free, `${e.plate.role} ${g.player.pos.x} ${g.player.pos.z}`).toBe(true);
        most = Math.max(most, g.world.plates!.length);
      }, () => ({ ...emptyInput(), moveX: side * 0.6 }));
      expect(plates(seen, 'rise').length).toBeGreaterThan(3);
      expect(most).toBeLessThanOrEqual(6);
    }
  });
  it('板を足すと出られなくなる所には、起こさない', () => {
    const g = field();
    const wall = (x: number, z: number, hx: number, hz: number): Block => ({ x, z, hx, hz, h: 9 });
    g.world.blocks = [wall(-6, 0, 1, 8), wall(6, 0, 1, 8), wall(0, -7, 6, 1)];
    const lid = { x: 0, z: 7, ux: 0, uz: 1, half: 4.5, h: 6 };
    expect(traps(g.world, lid, vec())).toBe(true);
    g.world.blocks.pop();
    expect(traps(g.world, lid, vec())).toBe(false);
  });
  it('屋根の上や宙に居る相手には、びょうをじかに打つ', () => {
    const g = field([], [{ x: 0, z: 0, hx: 5, hz: 5, h: 14 }]);
    g.player.pos.y = 14;
    expect(run(g, 8).filter((e) => e.type === 'foe' && e.cue === 'rivet').length).toBeGreaterThan(3);
  });
});

describe('床起こし', () => {
  const fire = () => ({ ...emptyInput(), fire: true });
  it('狙った敵の足元を起こし、敵の向こう側に壁を残す', () => {
    const g = field();
    g.enemies = [createEnemy(0, 'howitzer', 0, 30, 0)];
    wear(g, 'armL', 'floorLifter');
    g.wait.armR = 99;
    const seen = run(g, 1, () => {}, fire);
    const [rise] = plates(seen, 'rise');
    expect(rise.plate.by).toBe(-1);
    expect(rise.plate.z).toBeGreaterThan(30);
    expect(seen.some((e) => e.type === 'damage' && e.attr === 'gravity')).toBe(true);
    expect(g.world.blocks).toHaveLength(1);
  });
  it('立てておける板は2枚まで', () => {
    const g = field();
    g.enemies = [createEnemy(0, 'howitzer', 0, 30, 0)];
    for (const k of Object.keys(g.enemies[0].parts) as PartId[]) if (alive(g.enemies[0], k)) g.enemies[0].parts[k] = 1e9;
    wear(g, 'armL', 'floorLifter');
    g.wait.armR = 99;
    let most = 0;
    run(g, 9, () => { most = Math.max(most, g.world.blocks.length); }, fire);
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(2);
  });
  it('足が板より高い敵には当たらない', () => {
    const g = field();
    g.enemies = [createEnemy(0, 'hornet', 0, 26, 0)];
    g.enemies[0].pos.y = g.enemies[0].alt = enemyDef({ type: 'hornet' }).move.hover!;
    raise(g.world, { by: -1, role: 'wall', x: 0, z: 29, ux: 0, uz: -1, half: 4.5, h: 6, mark: 0.01, left: 1, hp: 100, damage: 99, fling: 0 }, []);
    expect(run(g, 0.1).some((e) => e.type === 'damage')).toBe(false);
  });
});
