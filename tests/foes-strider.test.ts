import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { stepEnemy, createEnemy, damagePart, ENEMIES, partPos, partRadius, type Enemy } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory } from '../src/core/inventory';
import { vec, type Vec3 } from '../src/core/math';
import { reachable } from '../src/core/melee';
import type { World } from '../src/core/world';
import { buildMech } from '../src/view/mechModel';
import { animateMech } from '../src/view/mechMotion';

const DT = 1 / 60;
const special = ENEMIES.strider.special as unknown as Record<string, number>;

/** 平らな場所で高脚楼と向き合う */
function meet(d: number): { g: Game; e: Enemy } {
  const g = createGame(1, { ...createInventory(), place: { map: 'valley', at: [0, 0, 0] } });
  g.world = { radius: 400, blocks: [] };
  const e = createEnemy(0, 'strider', 0, d);
  e.mode = 'fight';
  g.enemies = [e];
  g.lock.enabled = false;
  g.player.maxHp = g.player.hp = 1400;
  return { g, e };
}
/** move は毎コマの操作を決める。受けたダメージの合計を返す */
function play(g: Game, sec: number, move: (t: number) => Partial<Input> = () => ({}), stop: (list: GameEvent[]) => boolean = () => false) {
  let hurt = 0;
  const seen: GameEvent[] = [];
  for (let t = 0; t < sec; t += DT) {
    const list = stepGame(g, { ...emptyInput(), ...move(t) }, DT);
    seen.push(...list);
    for (const k of list) if (k.type === 'playerHit') hurt += k.damage;
    if (stop(list)) break;
  }
  return { hurt, seen, cues: seen.flatMap((k) => (k.type === 'foe' ? [k.cue] : [])) };
}
const fired = (list: GameEvent[]) => list.some((k) => k.type === 'foe' && k.cue === 'fire');

describe('高脚楼の光線', () => {
  it('予告の線を十分に見せてから撃ち、棒立ちだと350前後のダメージになる', () => {
    const { g } = meet(40);
    const warn = play(g, 6, undefined, fired);
    expect(warn.cues.filter((c) => c === 'mark').length * DT).toBeGreaterThan(1.2);
    expect(warn.hurt).toBe(0);
    const { hurt } = play(g, special.sweep + 0.3);
    expect(hurt).toBeGreaterThan(200);
    expect(hurt).toBeLessThanOrEqual(special.damage * special.hits);
  });
  it('跳ぶ、横へ抜ける、足元へ潜る、のどれでも避けられる', () => {
    const jump = meet(40);
    play(jump.g, 6, undefined, fired);
    // 線の上に光線が来る間だけ浮いている
    expect(play(jump.g, special.sweep + 0.2, (t) => ({ rise: t > 0.3 && t < 1.4 })).hurt).toBe(0);

    const side = meet(40);
    // 線が止まってから、光線の来る側へ加速してすれ違う
    const locked = (g: Game) => g.enemies[0].mem.phase === 1 && g.enemies[0].mem.clock < special.lock;
    const { hurt } = play(side.g, 6, () => ({ moveX: locked(side.g) || side.g.enemies[0].mem.phase === 2 ? -side.g.enemies[0].mem.way : 0, boost: true }), () => false);
    expect(hurt).toBeLessThan(special.damage * 2);

    const under = meet(26);
    play(under.g, 6, undefined, (l) => l.some((k) => k.type === 'foe' && k.cue === 'mark'));
    const dive = play(under.g, 3.4, () => ({ moveY: under.g.enemies[0].pos.z - under.g.player.pos.z > 4 ? 1 : 0, boost: true }), () => under.g.enemies[0].mem.phase === 0);
    expect(dive.cues).toContain('fire');
    expect(dive.hurt).toBe(0);
  });
  it('建物の陰では当たらないが、その建物は崩れる', () => {
    const { g, e } = meet(40);
    g.world.blocks = [{ id: 0, x: 0, z: 14, hx: 22, hz: 4, h: 12, hp: 2600 }];
    e.provoked = 99;
    const first = play(g, 9, undefined, fired);
    expect(first.hurt).toBe(0);
    const { seen } = play(g, 14);
    expect(seen.some((k) => k.type === 'blockDown')).toBe(true);
  });
  it('腹の光砲を壊すと撃たなくなり、踏みに来る', () => {
    const { g, e } = meet(45);
    damagePart(e, 'armR', 1e5, vec(0, 0, 1), []);
    const { cues } = play(g, 10);
    expect(cues).not.toContain('fire');
    expect(cues).toContain('raise');
  });
  it('予告の途中で止められると、撃たずにやり直す', () => {
    const { g, e } = meet(40);
    play(g, 6, undefined, (l) => l.some((k) => k.type === 'foe' && k.cue === 'mark'));
    e.stun = 0.5;
    expect(play(g, 1.6).cues).not.toContain('fire');
  });
});

describe('高脚楼の脚', () => {
  it('真下にいると足踏みされるが、輪を見てから離れれば当たらない', () => {
    const stay = meet(5);
    const hit = play(stay.g, 4);
    expect(hit.cues).toContain('land');
    expect(hit.hurt).toBeGreaterThan(100);
    const flee = meet(5);
    expect(play(flee.g, 2.4, () => ({ moveY: flee.g.zones.length ? -1 : 0, boost: true })).hurt).toBe(0);
  });
  it('立っている間は、地上の刃は脚にしか届かず、跳べば胴に届く', () => {
    const { g, e } = meet(10);
    expect(reachable(g, e, 'core')).toBe('legs');
    g.player.pos.y = 8;
    expect(reachable(g, e, 'core')).toBe('core');
  });
  it('脚を壊すと胴が下がり、しばらく動けず、刃が届く', () => {
    const { g, e } = meet(30);
    const high = partPos(e, 'core').y;
    damagePart(e, 'legs', 1e5, vec(0, 0, 1), []);
    expect(partPos(e, 'core').y).toBeLessThan(high - 6);
    expect(partPos(e, 'armR').y - partRadius(e, 'armR')).toBeGreaterThan(0);
    expect(reachable(g, e, 'core')).toBe('core');
    const { z } = e.pos;
    play(g, 3);
    expect(e.stun).toBeGreaterThan(2);
    expect(Math.abs(e.pos.z - z)).toBeLessThan(0.5);
    const later = play(g, 14);
    expect(later.cues).not.toContain('raise');
    expect(later.cues).toContain('fire');
  });
});

describe('高脚楼の歩き', () => {
  it('地面に着いた足は滑らず、2本ずつ運ぶ', () => {
    const world: World = { radius: 400, blocks: [] };
    const e = createEnemy(0, 'strider', 0, 0);
    Object.assign(e, { goal: vec(200, 0, 60), goalWait: 99, yaw: 0 });
    const m = buildMech(ENEMIES.strider.look);
    m.root.scale.setScalar(ENEMIES.strider.scale);
    m.root.rotation.order = 'YXZ';
    const feet = [m.legL.foot, m.legR.foot];
    const was: (Vec3 | null)[] = [null, null];
    let steps = 0;
    for (let i = 0; i < 600; i++) {
      stepEnemy(e, { pos: vec(0, 0, 390), vel: vec(), height: 4, active: false }, DT, world, Math.random, () => {}, []);
      m.root.position.set(e.pos.x, 0, e.pos.z);
      m.root.rotation.y = e.yaw;
      const s = Math.sin(e.yaw);
      const c = Math.cos(e.yaw);
      if (animateMech(m, { forward: e.vel.x * s + e.vel.z * c, right: -e.vel.x * c + e.vel.z * s, walkSpeed: 10, grounded: true, boosting: false, pitch: 0, scale: 2 }, DT)) steps++;
      m.root.updateMatrixWorld(true);
      feet.forEach((f, n) => {
        const p = f.getWorldPosition(new THREE.Vector3());
        const old = was[n];
        // 続けて地面にある間は、同じ所に留まる
        if (old && p.y < 1.02 && old.y < 1.02) expect(Math.hypot(p.x - old.x, p.z - old.z)).toBeLessThan(0.12);
        expect(p.y).toBeGreaterThan(0.9);
        was[n] = { x: p.x, y: p.y, z: p.z };
      });
    }
    expect(steps).toBeGreaterThan(5);
  });
});
