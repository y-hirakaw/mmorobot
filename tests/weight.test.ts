import drops from '../src/data/drops.json';
import { describe, expect, it } from 'vitest';
import type { GameEvent } from '../src/core/events';
import { stepGame, createGame } from '../src/core/game';
import { createInventory, deriveStats, dressUp, itemDef, picksOf, SLOTS, startBody, starters, startPicks, totalMass } from '../src/core/inventory';
import { emptyInput, type Input } from '../src/core/input';
import { createPlayer, loadOf, stepPlayer, type Player } from '../src/core/player';
import { loadEffect } from '../src/core/weight';

const run = (p: Player, seconds: number, input: Partial<Input>) => {
  for (let i = 0; i < seconds * 60; i++) stepPlayer(p, { ...emptyInput(), ...input }, 1 / 60, { radius: 9999, blocks: [] }, []);
  return p;
};
const at = (load: number) => Object.assign(createPlayer(), { mass: 30 * load, lift: 30 });

describe('重さと浮揚', () => {
  it('負荷が増えるほど、鈍く、遅く、燃費が悪くなる', () => {
    for (const k of ['response', 'speed', 'rise', 'regen'] as const) {
      for (let l = 0.4; l < 1.7; l += 0.1) expect(loadEffect(k, l + 0.1), k).toBeLessThan(loadEffect(k, l));
    }
    expect(loadEffect('drain', 1.3)).toBeGreaterThan(loadEffect('drain', 0.8));
  });
  it('浮揚力の範囲なら最高速はほとんど落ちず、超えると大きく落ちる', () => {
    const v = (l: number) => run(at(l), 1.5, { moveY: 1, boost: true }).vel.z;
    expect(v(1)).toBeGreaterThan(v(0.8) * 0.93);
    expect(v(1.3)).toBeLessThan(v(0.8) * 0.75);
  });
  it('重いほど止まるまでに滑る', () => {
    const slide = (l: number) => {
      const p = Object.assign(at(l), { vel: { x: 0, y: 0, z: 30 } });
      return run(p, 2, {}).pos.z;
    };
    expect(slide(1.2)).toBeGreaterThan(slide(0.6) * 1.4);
  });
  it('重いほど飛べる時間が短い', () => {
    const top = (l: number) => run(at(l), 2, { rise: true }).pos.y;
    expect(top(0.5)).toBeGreaterThan(top(1.2) * 1.3);
  });
  it('エネルギーが切れると浮揚が弱まり、回復すると戻る', () => {
    const p = at(0.8);
    p.energy = 0;
    p.overheated = true;
    expect(loadOf(p)).toBeGreaterThan(1);
    run(p, 3, {});
    expect(loadOf(p)).toBeCloseTo(0.8);
  });
  it('浮揚が切れたまま落ちると、速く落ちて勢いが止まる', () => {
    const drop = (overheated: boolean) => {
      const p = Object.assign(at(0.8), { pos: { x: 0, y: 40, z: 0 }, vel: { x: 0, y: 0, z: 30 }, grounded: false, overheated, energy: 5 });
      const events: GameEvent[] = [];
      let t = 0;
      while (!p.grounded && t++ < 600) stepPlayer(p, emptyInput(), 1 / 60, { radius: 9999, blocks: [] }, events);
      return { t, vz: p.vel.z, land: events.find((e) => e.type === 'land') };
    };
    const cut = drop(true);
    const usual = drop(false);
    expect(cut.t).toBeLessThan(usual.t * 0.8);
    expect(cut.vz).toBeLessThan(8);
    expect(cut.land).toMatchObject({ slam: true });
    expect(usual.land).toMatchObject({ slam: false });
  });
  it('切れてから戻るまで、地上なら2秒前後', () => {
    const p = Object.assign(at(0.8), { overheated: true, energy: 0 });
    let t = 0;
    while (p.overheated && t < 600) { stepPlayer(p, emptyInput(), 1 / 60, { radius: 9999, blocks: [] }, []); t++; }
    expect(t / 60).toBeGreaterThan(1.3);
    expect(t / 60).toBeLessThan(2.6);
  });
  it('積荷を拾うと重くなり、最初の機体は満載でちょうど支えきれる', () => {
    const g = createGame(1);
    const empty = totalMass(g.stats, g.inv.cargo);
    g.inv.cargo.mats = { 'crawler.0': g.stats.capacity / drops.matWeight };
    stepGame(g, emptyInput(), 1 / 60);
    expect(totalMass(g.stats, { mats: { 'crawler.0': g.stats.capacity / drops.matWeight }, parts: [], chips: [], supplies: {}, hand: null })).toBeGreaterThan(empty + 3);
    expect(empty / g.stats.lift).toBeLessThan(0.9);
    expect((empty + g.stats.capacity * 0.04) / g.stats.lift).toBeLessThan(1.02);
  });
  it('最初に選べる装備は、どう組んでも動けないほどにはならない', () => {
    const heavy = Object.fromEntries(SLOTS.map((s) => [s, [...starters(s)].sort((a, b) => itemDef(b).weight - itemDef(a).weight)[0]])) as ReturnType<typeof startPicks>;
    for (const legs of starters('legs')) {
      const s = deriveStats(createInventory(startBody(), { ...heavy, legs }));
      expect(s.mass / s.lift, legs).toBeLessThan(1.15);
    }
  });
  it('巨砲は普通の脚では持て余し、巨砲のすね当てなら支えられる', () => {
    const load = (legs: 'legs' | 'colossusLegs') => {
      const inv = createInventory();
      dressUp(inv, startBody(), { ...picksOf(inv), armL: 'colossusArm', legs });
      const s = deriveStats(inv);
      return s.mass / s.lift;
    };
    expect(load('legs')).toBeGreaterThan(1.1);
    expect(load('colossusLegs')).toBeLessThan(0.9);
  });
});
