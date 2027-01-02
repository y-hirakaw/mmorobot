import { describe, expect, it } from 'vitest';
import { act, actions, createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory, startBody, startPicks } from '../src/core/inventory';
import { addPilot, swapPilot } from '../src/core/pilots';
import { surfaceAt, terraceAt, waterNear } from '../src/core/terrace';
import { createWorld, doorOf, mapDef } from '../src/core/world';
import player from '../src/data/player.json';

/** コロニーの外側の段（docs/memo/colony.md） */
const world = createWorld('town');
const t = world.terrace!;
const start = (x: number, z: number, yaw = 0) => createGame(1, { ...createInventory(), created: true, place: { map: 'town', at: [x, z, yaw] } });
const run = (g: Game, sec: number, input: Partial<Input> = {}) => { for (let i = 0; i < sec * 60; i++) stepGame(g, { ...emptyInput(), ...input }, 1 / 60); };
const on = (a: number, r: number): [number, number] => [Math.sin(a) * r, Math.cos(a) * r];
const inBlock = (x: number, z: number) => world.blocks.some((b) => Math.abs(x - b.x) < b.hx && Math.abs(z - b.z) < b.hz);
/** 坂に沿って、向きを合わせながら進む。from から to へ */
function along(g: Game, k: { a: number[]; r: number[] }, up: boolean, input: Partial<Input>, each: () => void) {
  const [from, to] = up ? k.a : [k.a[1], k.a[0]];
  const way = Math.sign(to - from);
  const goal = to;
  for (let i = 0; i < 1800; i++) {
    const a = Math.atan2(g.player.pos.x, g.player.pos.z);
    if ((goal - a) * way <= 0) return true;
    const [x, z] = on(a + way * 0.04, (k.r[0] + k.r[1]) / 2);
    g.player.yaw = Math.atan2(x - g.player.pos.x, z - g.player.pos.z);
    stepGame(g, { ...emptyInput(), moveY: 1, ...input }, 1 / 60);
    each();
  }
  return false;
}

describe('街の外側の段', () => {
  it('前の版のどこで終えた保存でも、壁や建物の中に残らない', () => {
    // 段を足す前の街は半径78m
    for (let x = -78; x <= 78; x += 3) for (let z = -78; z <= 78; z += 3) {
      // 前から建っていた建物の中には、もともと立てない
      if (Math.hypot(x, z) > 78 || world.blocks.some((b) => b.kind !== 'farm' && Math.abs(x - b.x) < b.hx + 2 && Math.abs(z - b.z) < b.hz + 2)) continue;
      const g = start(x, z);
      run(g, 0.05);
      const { pos } = g.player;
      expect(inBlock(pos.x, pos.z) && pos.y < 1, `${x},${z}`).toBe(false);
      expect(terraceAt(world, pos.x, pos.z), `${x},${z}`).toBe(0);
    }
  });
  it('段の上で終えて開き直すと、段の上に立つ', () => {
    for (const s of t.steps) {
      const g = start(...on(1.8, s.from + 5));
      run(g, 0.5);
      expect(g.player.pos.y).toBe(s.h);
      expect(g.player.grounded).toBe(true);
    }
  });
  it('機体でも、降りた人でも、坂を上って下りられ、床から離れない', () => {
    for (const foot of [false, true]) for (const k of t.ramps) {
      const g = start(...on(k.a[0] - Math.sign(k.a[1] - k.a[0]) * 0.02, (k.r[0] + k.r[1]) / 2));
      run(g, 0.1);
      if (foot) {
        act(g, { do: 'getOff' });
        run(g, 4);
        expect(g.foot?.hang).toBe(null);
        Object.assign(g.foot!.mech, { x: 0, z: 0 });
        const [x, z] = on(k.a[0] - Math.sign(k.a[1] - k.a[0]) * 0.02, (k.r[0] + k.r[1]) / 2);
        Object.assign(g.player.pos, { x, z, y: k.h[0] });
      }
      const name = `${foot ? '人' : '機体'} ${k.a}`;
      let off = 0;
      const look = () => void (off += g.player.grounded ? 0 : 1);
      expect(along(g, k, true, {}, look), `${name} 上り`).toBe(true);
      expect(g.player.pos.y, name).toBeCloseTo(k.h[1], 1);
      // 坂の下り口へ戻る
      const [x, z] = on(k.a[1] - Math.sign(k.a[1] - k.a[0]) * 0.02, (k.r[0] + k.r[1]) / 2);
      Object.assign(g.player.pos, { x, z });
      off = 0;
      expect(along(g, k, false, {}, look), `${name} 下り`).toBe(true);
      expect(off, `${name} 下り`).toBe(0);
      expect(g.player.pos.y, name).toBeLessThan(k.h[0] + 0.5);
    }
  });
  it('機体は、1回の浮揚で段へ跳び乗れ、縁から歩いて降りられる', () => {
    for (const [i, s] of t.steps.entries()) {
      const g = start(...on(1.75, s.from - 5), 1.75);
      run(g, 0.2);
      expect(g.player.pos.y).toBe(i ? t.steps[0].h : 0);
      run(g, 1, { rise: true });
      run(g, 0.6, { rise: true, moveY: 1 });
      run(g, 3);
      expect(g.player.pos.y).toBe(s.h);
      g.player.yaw = 1.75 + Math.PI;
      run(g, 1.5, { moveY: 1 });
      run(g, 1);
      expect(g.player.pos.y).toBeLessThan(s.h);
      expect(g.player.grounded).toBe(true);
    }
  });
  it('降りた人は、縁から落ちず、段の壁も抜けない', () => {
    const g = start(...on(1.75, 93), 1.75 + Math.PI);
    run(g, 0.2);
    act(g, { do: 'getOff' });
    run(g, 4);
    expect(g.player.pos.y).toBe(6);
    g.player.yaw = 1.75 + Math.PI;
    run(g, 4, { moveY: 1 });
    expect(g.player.pos.y).toBe(6);
    expect(Math.hypot(g.player.pos.x, g.player.pos.z)).toBeGreaterThan(87.9);
    g.player.yaw = 1.75;
    run(g, 6, { moveY: 1 });
    expect(g.player.pos.y).toBe(6);
    expect(Math.hypot(g.player.pos.x, g.player.pos.z)).toBeLessThan(100);
    Object.assign(g.player.pos, { x: g.foot!.mech.x + 1, z: g.foot!.mech.z });
    act(g, { do: 'getOn' });
    run(g, 5);
    expect(g.foot).toBe(null);
    expect(g.player.pos.y).toBe(6);
  });
  it('外の段の待機場所でも、交代して段の上に出る', () => {
    const at = mapDef('town').berth!.at;
    for (const slot of [3, 4]) {
      const inv = { ...createInventory(), created: true };
      addPilot(inv, slot, 'thunder', startBody(), startPicks());
      swapPilot(inv, 0);
      const g = createGame(1, inv);
      const [x, z] = at[slot];
      Object.assign(g.player.pos, { x: x * 0.99 + 5 * Math.sign(x), y: 6, z: z });
      run(g, 0.2);
      expect(g.player.pos.y).toBe(6);
      expect(act(g, actions(g).find((a) => a.do === 'swap')!)).toEqual([{ type: 'swap', slot }]);
      const h = createGame(1, g.inv);
      run(h, 0.3);
      expect(h.player.pos.y).toBe(6);
    }
  });
  it('門までの道のりは、段を足す前より32mまでしか延びない。施設は今まで通り近い', () => {
    const old: Record<string, number> = { waste: 62, brine: 61.2, still: 61.2, yard: 64 };
    for (const p of world.portals!) expect(Math.hypot(p.x, p.z) - old[p.to], p.to).toBeLessThan(33);
    expect(33 / player.boostSpeed).toBeLessThan(0.72);
    expect(Math.hypot(doorOf('trade').x - 0, doorOf('trade').z - 40)).toBeLessThan(25);
  });
  it('足音は、畑が土、門の前の水路が橋、ほかは石。水の音は、水路と滝のそばだけ', () => {
    expect(surfaceAt(world, 0, 0)).toBe('stone');
    expect(surfaceAt(world, 0, 80)).toBe('bridge');
    expect(surfaceAt(world, ...on(1.75, 92))).toBe('soil');
    expect(surfaceAt(world, ...on(1.75, 89))).toBe('stone');
    expect(waterNear(world, { x: 0, y: 0, z: 0 })).toBe(0);
    const [x, z] = on(t.falls[0], 85);
    expect(waterNear(world, { x, y: 0, z })).toBeGreaterThan(0.8);
  });
});
