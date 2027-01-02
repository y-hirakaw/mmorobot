import melee from '../src/data/melee.json';
import { describe, expect, it } from 'vitest';
import enemies from '../src/data/enemies';
import playerCfg from '../src/data/player.json';
import { createEnemy, damagePart, jamAt, stepEnemy, type Enemy, type EnemyType } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { vec } from '../src/core/math';
import { createInventory } from '../src/core/inventory';
import { createPlayer } from '../src/core/player';
import { leadPoint, sweepSphere } from '../src/core/shots';
import { partInDirection } from '../src/core/targeting';
import type { World } from '../src/core/world';

const def = enemies.howitzer;
const open: World = { radius: 1000, blocks: [] };

/** 荒野から始める */
const waste = () => createGame(1, { ...createInventory(), place: { map: 'waste', at: [0, 4, 0] } });

/** 障害物のない場所で1対1にする */
function duel(z = 40, type: EnemyType = 'howitzer'): Game {
  const g = waste();
  g.world = open;
  g.player.pos = vec();
  g.enemies = [createEnemy(0, type, 0, z)];
  return g;
}
function run(g: Game, seconds: number, input: Partial<Input> = {}) {
  const events: GameEvent[] = [];
  for (let i = 0; i < seconds * 60; i++) events.push(...stepGame(g, { ...emptyInput(), ...input }, 1 / 60));
  return events;
}

describe('部位破壊', () => {
  it('撃ち続けると、最初に狙う砲腕が数秒で落ちる', () => {
    const g = duel();
    let t = 0;
    while (g.enemies[0].parts.armR > 0 && t < 10) {
      run(g, 0.1, { fire: true });
      t += 0.1;
    }
    expect(t).toBeGreaterThan(1.5);
    expect(t).toBeLessThan(6);
    expect(g.lock.part).not.toBe('armR');
  });

  it('壊れるときは傷みの段階を2回通り、破壊は1回だけ起きる', () => {
    const e = createEnemy(0, 'howitzer', 0, 0);
    const events: GameEvent[] = [];
    for (let i = 0; i < 100; i++) damagePart(e, 'armR', 20, vec(0, 0, 1), events);
    const mine = events.filter((x) => 'part' in x && x.part === 'armR');
    expect(mine.map((x) => x.type)).toEqual(['damageStage', 'damageStage', 'partBreak']);
    expect(e.parts.core).toBeLessThan(def.parts.core.hp);
  });

  const fight = (hurtPart: 'armR' | 'armL' | 'legs' | null) => {
    const e: Enemy = createEnemy(0, 'howitzer', 0, 0);
    if (hurtPart) damagePart(e, hurtPart, 9999, vec(0, 0, 1), []);
    const kinds = new Set<string>();
    const target = { pos: vec(0, 0, 60), vel: vec(), height: 5, active: true };
    let top = 0;
    let seed = 0.3;
    for (let i = 0; i < 60 * 12; i++) {
      stepEnemy(e, target, 1 / 60, open, () => (seed = (seed * 7.13) % 1), (s) => kinds.add(s.kind), []);
      top = Math.max(top, Math.hypot(e.vel.x, e.vel.z));
    }
    return { kinds, top };
  };
  it('砲腕を壊すと砲撃が止まり、反対の腕を壊すとミサイルが止まる', () => {
    expect(fight(null).kinds).toEqual(new Set(['shell', 'missile']));
    expect(fight('armR').kinds).toEqual(new Set(['missile']));
    expect(fight('armL').kinds).toEqual(new Set(['shell']));
  });
  it('脚を壊すと遅くなる', () => {
    expect(fight('legs').top).toBeLessThan(fight(null).top * 0.5);
  });
});

describe('照準', () => {
  it('フリックした側に見えている部位へ移る', () => {
    const p = createPlayer();
    const e = createEnemy(0, 'howitzer', 0, 40); // こちらを向いている
    expect(partInDirection(p, e, 'core', 0, 1)).toBe('head');
    expect(partInDirection(p, e, 'core', 0, -1)).toBe('legs');
    // 向かい合うと、敵の右腕は画面の左に見える
    expect(partInDirection(p, e, 'core', -1, 0)).toBe('armR');
    expect(partInDirection(p, e, 'armR', -1, 0)).toBe('armR');
    e.yaw = 0; // 背中を向けた
    expect(partInDirection(p, e, 'core', 1, 0)).toBe('armR');
  });
  it('ロックを切ると追わず、入れ直すと拾う', () => {
    const g = duel();
    run(g, 0.1);
    expect(g.lock.enemy).toBe(0);
    stepGame(g, { ...emptyInput(), lock: true }, 1 / 60);
    run(g, 0.5);
    expect(g.lock.enemy).toBeNull();
    stepGame(g, { ...emptyInput(), lock: true }, 1 / 60);
    expect(g.lock.enemy).toBe(0);
  });
  it('横に動く相手の先を狙う', () => {
    expect(leadPoint(vec(), vec(0, 0, 100), vec(10, 0, 0), 100).x).toBeCloseTo(10, 0);
  });
  it('速い弾も球をすり抜けない', () => {
    expect(sweepSphere(vec(0, 0, -50), vec(0, 0, 50), vec(), 1)).toBeCloseTo(0.49);
    expect(sweepSphere(vec(3, 0, -50), vec(3, 0, 50), vec(), 1)).toBeNull();
  });
});

describe('勝敗', () => {
  it('棒立ちだと大破し、街から再開する', () => {
    const g = duel();
    const events = run(g, 60);
    expect(events.some((e) => e.type === 'playerDown')).toBe(true);
    expect(events.some((e) => e.type === 'playerSpawn')).toBe(true);
    expect(g.map).toBe('town');
  });
  it('倒すと一定時間で元の場所に復活する', () => {
    const g = duel();
    damagePart(g.enemies[0], 'core', 99999, vec(), []);
    expect(g.enemies[0].mode).toBe('dead');
    // 近くに居る間は、挟み撃ちにしないよう3倍待つ。離れれば、いつもの時間で戻る
    run(g, def.respawn + 0.2);
    expect(g.enemies[0].mode).toBe('dead');
    g.player.pos.z = g.enemies[0].home.z - melee.arrive.far - 5;
    run(g, 0.1);
    expect(g.enemies[0].mode).not.toBe('dead');
    expect(g.enemies[0].parts.armR).toBe(def.parts.armR.hp);
  });
  it('ブーストすれば振り切れる', () => {
    expect(playerCfg.boostSpeed).toBeGreaterThan(def.move.speed * 2);
    const g = duel(200);
    g.enemies[0].mode = 'fight';
    run(g, 0.2);
    expect(g.enemies[0].mode).not.toBe('fight');
  });
});

describe('敵の種類', () => {
  const killTime = (type: EnemyType) => {
    const g = duel(30, type);
    let t = 0;
    while (g.enemies[0].mode !== 'dead' && t < 200) {
      g.player.hp = playerCfg.hp; // 時間だけを測る
      g.player.down = 0;
      run(g, 0.1, { fire: true });
      t += 0.1;
    }
    return t;
  };
  it('倒すのにかかる時間が、種類ではっきり違う', () => {
    const [crawler, watcher, howitzer, colossus] = (['crawler', 'watcher', 'howitzer', 'colossus'] as const).map(killTime);
    expect(crawler).toBeLessThan(2.5);
    expect(watcher).toBeLessThan(5);
    expect(howitzer).toBeGreaterThan(watcher * 1.8);
    expect(howitzer).toBeLessThan(18);
    expect(colossus).toBeGreaterThan(howitzer * 4);
  });
  it('格上は棒立ちの相手を1発で大破させる', () => {
    const g = duel(60, 'colossus');
    const events = run(g, 8);
    expect(events.filter((e) => e.type === 'playerHit' && e.damage >= playerCfg.hp).length).toBeGreaterThan(0);
  });
  it('格上に見つかっても、ブーストで離れれば振り切れる', () => {
    const g = duel(80, 'colossus');
    run(g, 0.1);
    expect(g.enemies[0].mode).toBe('fight');
    stepGame(g, { ...emptyInput(), lock: true }, 1 / 60);
    const events = run(g, 4, { moveY: -1, boost: true });
    expect(events.some((e) => e.type === 'enemyGiveUp')).toBe(true);
    expect(events.some((e) => e.type === 'playerDown')).toBe(false);
  });
  it('群れは1体が気づくと全員が向かってきて、互いに重ならない', () => {
    const g = waste();
    const pack = g.enemies.filter((e) => e.type === 'crawler' && e.group === g.enemies.find((k) => k.type === 'crawler')!.group);
    expect(pack.length).toBeGreaterThan(3);
    g.player.pos = vec(pack[0].pos.x, 0, pack[0].pos.z - 40);
    run(g, 0.1);
    expect(pack.every((e) => e.mode === 'fight')).toBe(true);
    run(g, 3);
    const gaps = pack.flatMap((a, i) => pack.slice(i + 1).map((b) => Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z)));
    expect(Math.min(...gaps)).toBeGreaterThan(1.5);
  });
  it('右へ替えると、隣の敵へ移る', () => {
    const g = duel(40, 'crawler');
    g.enemies.push(createEnemy(1, 'crawler', -12, 40)); // 画面の右
    run(g, 0.05);
    g.lock.enemy = 0;
    stepGame(g, { ...emptyInput(), side: 1 }, 1 / 60);
    expect(g.lock.enemy).toBe(1);
  });
  it('待機中の敵を見ている間に襲われたら、襲ってきた敵へロックが移る', () => {
    const g = duel(90, 'watcher');
    run(g, 0.1);
    expect(g.lock.enemy).toBe(0);
    g.enemies.push(createEnemy(1, 'crawler', 10, -10));
    run(g, 0.3);
    expect(g.lock.enemy).toBe(1);
  });
  it('開始地点で待っていても襲われない', () => {
    const g = waste();
    run(g, 40);
    expect(g.player.hp).toBe(g.player.maxHp);
  });
});

describe('ジャミング', () => {
  const { radius, edge } = enemies.jammer.jam;
  it('妨害機に近づくほど強くなり、範囲の外では効かない', () => {
    const e = createEnemy(0, 'jammer', 0, 0);
    expect(jamAt([e], vec(radius + 1, 0, 0))).toBe(0);
    expect(jamAt([e], vec(radius - edge / 2, 0, 0))).toBeCloseTo(0.5);
    expect(jamAt([e], vec(10, 0, 0))).toBe(1);
  });
  it('アンテナを壊すか倒すと消える。ほかの部位では消えない', () => {
    const e = createEnemy(0, 'jammer', 0, 0);
    damagePart(e, 'armR', 9999, vec(), []);
    expect(jamAt([e], vec())).toBe(1);
    damagePart(e, 'head', 9999, vec(), []);
    expect(jamAt([e], vec())).toBe(0);
    const f = createEnemy(1, 'jammer', 0, 0);
    damagePart(f, 'core', 9999, vec(), []);
    expect(jamAt([f], vec())).toBe(0);
  });
  it('開始地点と群れの居場所は妨害されない', () => {
    const { enemies: all } = waste();
    expect(jamAt(all, vec())).toBe(0);
    for (const e of all) if (e.type === 'crawler') expect(jamAt(all, e.pos)).toBe(0);
  });
});

describe('後ろへ振り向く', () => {
  const facing = (g: Game, x: number, z: number) => Math.cos(g.player.yaw - Math.atan2(x - g.player.pos.x, z - g.player.pos.z));
  it('後ろの敵をロックし直して、すぐにそちらを向く', () => {
    const g = duel(30);
    g.enemies.push(createEnemy(1, 'howitzer', 4, -40));
    for (const e of g.enemies) e.stun = 99;
    run(g, 0.5);
    expect(g.lock.enemy).toBe(0);
    const ev = stepGame(g, { ...emptyInput(), moveY: -1, about: true }, 1 / 60);
    expect(ev.some((e) => e.type === 'about')).toBe(true);
    expect(g.lock.enemy).toBe(1);
    run(g, playerCfg.about.time + 0.1, { moveY: -1 });
    expect(facing(g, g.enemies[1].pos.x, g.enemies[1].pos.z)).toBeGreaterThan(0.99);
    run(g, 1);
    expect(g.lock.enemy).toBe(1);
  });
  it('敵がいなくても、ちょうど真後ろを向く。ロックを切っていても使える', () => {
    for (const enabled of [true, false]) {
      const g = duel();
      g.enemies = [];
      g.lock.enabled = enabled;
      run(g, 0.2);
      const yaw = g.player.yaw;
      stepGame(g, { ...emptyInput(), about: true }, 1 / 60);
      run(g, 0.6);
      expect(Math.cos(g.player.yaw - yaw)).toBeLessThan(-0.99);
      expect(g.lock.enabled).toBe(enabled);
    }
  });
});
