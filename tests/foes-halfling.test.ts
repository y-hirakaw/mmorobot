import { describe, expect, it } from 'vitest';
import { carryAt } from '../src/core/belts';
import type { GameEvent } from '../src/core/events';
import { alive, createEnemy, damagePart, enemyDef, type PartId } from '../src/core/enemy';
import { createGame, startAt, stepGame, type Game } from '../src/core/game';
import { emptyInput } from '../src/core/input';
import { createInventory } from '../src/core/inventory';
import { tornCount } from '../src/core/loot';
import { vec } from '../src/core/math';
import { createWorld } from '../src/core/world';

const DT = 1 / 60;
const p = enemyDef({ type: 'halfling' }).special as unknown as Record<string, number>;
const HANDS: PartId[] = ['armR', 'armL', 'head'];
type Foe = Extract<GameEvent, { type: 'foe' }>;

function duel(id = 0, z = 30): Game {
  const g = createGame(1, { ...createInventory(), place: { map: 'waste', at: [0, 4, 0] } });
  g.world = { radius: 1000, blocks: [] };
  g.player.pos = vec();
  Object.assign(g.player, { hp: 1e7, maxHp: 1e7 });
  g.enemies = [createEnemy(0, 'halfling', 0, z, 0)];
  Object.assign(g.enemies[0], createEnemy(id, 'halfling', 0, z, 0), { id: 0, mode: 'fight' });
  return g;
}
function run(g: Game, seconds: number, each: (c: Foe) => void = () => {}) {
  const cues: Foe[] = [];
  for (let i = 0; i < seconds * 60; i++) for (const ev of stepGame(g, emptyInput(), DT)) if (ev.type === 'foe') {
    cues.push(ev);
    each(ev);
  }
  return cues;
}
const hands = (g: Game) => HANDS.filter((k) => alive(g.enemies[0], k)).length;
const count = (list: Foe[], cue: string) => list.filter((c) => c.cue === cue).length;

describe('組みかけ', () => {
  it('付いている数は、群れの中でまちまちに始まる。付いていない部位は、もいだと数えない', () => {
    for (const id of [0, 1, 2]) {
      const g = duel(id);
      expect(hands(g)).toBe(id);
      expect(tornCount(g.enemies[0])).toBe(0);
    }
  });
  it('止まって1つずつ付け、そろうと知らせる', () => {
    const g = duel();
    const cues = run(g, 30);
    expect(hands(g)).toBe(3);
    expect(count(cues, 'fitted')).toBe(3);
    expect(count(cues, 'whole')).toBe(1);
    expect(count(cues, 'pound') + count(cues, 'miss')).toBeGreaterThan(3);
    expect(count(cues, 'rivet')).toBeGreaterThan(8);
  });
  it('もいだ分は、予備の数だけしか付け直せない', () => {
    const g = duel(2);
    let fitted = 0;
    run(g, 90, (c) => { if (c.cue === 'fitted') fitted++; });
    for (let i = 0; i < 6; i++) {
      for (const k of HANDS) if (alive(g.enemies[0], k)) damagePart(g.enemies[0], k, 1e6, vec(0, 0, 1), []);
      g.enemies[0].parts.core = 1e6;
      run(g, 12, (c) => { if (c.cue === 'fitted') fitted++; });
    }
    expect(fitted).toBe(1 + p.spare);
    expect(tornCount(g.enemies[0])).toBe(3);
  });
  it('付けている間に止められると、付けるのは途切れる', () => {
    const g = duel();
    let stopped = false;
    const cues = run(g, p.first + p.time + 0.3, (c) => {
      if (c.cue !== 'fit' || stopped) return;
      stopped = true;
      g.enemies[0].stun = 0.5;
    });
    expect(stopped).toBe(true);
    expect(count(cues, 'fitted')).toBe(0);
  });
});

describe('解く流れの組みかけ', () => {
  const given = (make: { fit?: number; undo?: boolean }, id = 0) => {
    const g = duel(id);
    g.enemies[0] = Object.assign(createEnemy(id, 'halfling', 0, 300, 0, { hp: 1, damage: 1, make }), { id: 0 });
    return g;
  };
  it('群れの設定で、初めに付いている数が決まる', () => {
    for (const fit of [0, 1, 2, 3]) for (const id of [0, 1, 2]) expect(hands(given({ fit }, id))).toBe(fit);
    expect(hands(given({ undo: true }))).toBe(3);
  });
  it('見つかる前から1つずつ外され、もいだとは数えない。付け直しもしない', () => {
    const g = given({ undo: true });
    const cues = run(g, p.loose + p.time + 0.5);
    expect(g.enemies[0].mode).toBe('idle');
    expect(hands(g)).toBe(2);
    expect(count(cues, 'unfitted')).toBe(1);
    run(g, (p.peel + p.time) * 2 + 1);
    expect(hands(g)).toBe(0);
    expect(tornCount(g.enemies[0])).toBe(0);
    g.enemies[0].pos.z = 20;
    expect(count(run(g, 20), 'fit')).toBe(0);
    expect(hands(g)).toBe(0);
  });
  it('外している間に止めると、その部位は残る', () => {
    const g = given({ undo: true });
    run(g, p.loose + 0.5);
    expect(g.enemies[0].mem.off).toBeGreaterThan(0);
    g.enemies[0].stun = 0.3;
    expect(count(run(g, 1), 'keep')).toBe(1);
    expect(hands(g)).toBe(3);
  });
  it('出直すと、またそろって降りてくる', () => {
    const g = given({ undo: true });
    run(g, 70);
    damagePart(g.enemies[0], 'core', 1e9, vec(0, 0, 1), []);
    run(g, 32);
    expect(hands(g)).toBe(3);
  });
  it('通し場では、放っておいても持ち場から流されない', () => {
    for (const map of ['lane', 'weave'] as const) for (const pattern of ['a', 'b']) {
      const g = createGame(1);
      startAt(g, { map, at: [0, -118, 0], pattern });
      g.player.pos.z = -149;
      const posts = g.enemies.filter((e) => Math.hypot(e.pos.x, e.pos.z + 149) > 64);
      run(g, 60);
      for (const e of posts.filter((k) => k.mode === 'idle')) expect(Math.hypot(e.pos.x - e.home.x, e.pos.z - e.home.z), `${map} ${pattern} ${e.type} ${e.home.x},${e.home.z}`).toBeLessThan(26);
    }
  });
});

describe('鳴り町で、襲う敵と襲わない敵', () => {
  const truce = { grade: 0, hp: 50, damage: 1, truce: true };
  const meet = (type: 'halfling' | 'howitzer', at = 30) => {
    const g = duel();
    const e = g.enemies[0] = Object.assign(createEnemy(0, type, g.player.pos.x, g.player.pos.z + at, 0, truce), { id: 0 });
    return { g, e };
  };
  it('作業の機械は、撃たれるまで襲ってこない。兵器は、見つければ襲ってくる', () => {
    const { g, e } = meet('halfling');
    run(g, 5);
    expect(e.mode).toBe('idle');
    damagePart(e, 'core', 1, vec(0, 0, 1), []);
    run(g, 0.2);
    expect(e.mode).toBe('fight');
    const gun = meet('howitzer');
    run(gun.g, 1);
    expect(gun.e.mode).toBe('fight');
  });
  it('帯の上で動かなければ兵器にも気づかれず、動くと気づかれる', () => {
    const { g, e } = meet('howitzer', 40);
    g.world.belts = [{ x: 0, z: 0, hx: 400, hz: 400, vz: 0.01 }];
    e.mode = 'return';
    run(g, 3);
    expect(e.mode).not.toBe('fight');
    for (let i = 0; i < 60; i++) stepGame(g, { ...emptyInput(), moveX: 1 }, 1 / 60);
    expect(e.mode).toBe('fight');
    // 追われていても、撃っていなければ、止まれば見失う
    run(g, 1);
    expect(e.mode).not.toBe('fight');
  });
});

describe('動く床', () => {
  const world = createWorld('yard');
  it('立っている機体を運び、跳んでいる間は運ばない。隣の通りは逆へ流れる', () => {
    const [a, b] = world.belts!;
    expect(Math.sign(a.vz)).toBe(-Math.sign(b.vz));
    expect(carryAt(world.belts, { x: a.x, y: 0, z: 0 })).toBe(a.vz);
    expect(carryAt(world.belts, { x: a.x, y: 5, z: 0 })).toBe(0);
    expect(carryAt(world.belts, { x: a.x + a.hx + 2, y: 0, z: 0 })).toBe(0);
    const g = createGame(1, { ...createInventory(), place: { map: 'yard', at: [0, 60, 0] } });
    g.enemies = [];
    for (let i = 0; i < 60; i++) stepGame(g, emptyInput(), DT);
    expect(Math.abs(g.player.pos.z - 60)).toBeGreaterThan(7);
    expect(Math.abs(g.player.pos.z - 60)).toBeLessThan(10);
  });
  it('帯の上に棟が建たず、群れは棟に埋もれない', () => {
    for (const s of world.blocks) for (const t of world.belts!) expect(Math.abs(s.x - t.x)).toBeGreaterThan(s.hx + t.hx);
    const g = createGame(1, { ...createInventory(), place: { map: 'yard', at: [12, 214, 0] } });
    for (const e of g.enemies) expect(world.blocks.some((b) => Math.abs(e.pos.x - b.x) < b.hx && Math.abs(e.pos.z - b.z) < b.hz), `${e.type} ${e.pos.x},${e.pos.z}`).toBe(false);
  });
});
