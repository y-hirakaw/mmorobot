import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { GameEvent } from '../src/core/events';
import { createGame, type Game } from '../src/core/game';
import { createInventory } from '../src/core/inventory';
import { quickened } from '../src/core/quick';
import { Afterimage, MOST } from '../src/view/afterimage';
import { buildPlayer, outfitOf } from '../src/view/machine';

const shot: GameEvent[] = [{ type: 'fire', arm: 'armR', kind: 'rifle' }];
const game = (set: (g: Game) => void = () => {}) => {
  const g = createGame(1, createInventory());
  set(g);
  return g;
};

describe('速さが上がるスキルの残像', () => {
  it('軽身は動いている間だけ、早業は腕だけ、縮地と迅雷は抜ける間だけ', () => {
    const light = game((g) => (g.casting.feather = 5));
    expect(quickened(light)).toEqual({ body: null, arms: null });
    light.player.vel.z = 19;
    expect(quickened(light).body).toBe('feather');
    light.player.vel.z = 0;
    light.player.rising = true;
    expect(quickened(light).body).toBe('feather');
    light.player.down = 1;
    expect(quickened(light).body).toBe(null);
    expect(quickened(game((g) => (g.casting.volley = { left: 3, rate: 1.3 })))).toEqual({ body: null, arms: 'volley' });
    expect(quickened(game((g) => Object.assign(g.player, { dashTime: 0.1, dashFast: 190 }))).body).toBe('blink');
    const step = game((g) => (g.casting.rush = { enemy: null, part: 'core', level: 1, art: 'rush' }));
    expect(quickened(step).body).toBe(null);
    step.player.dashTime = 0.1;
    expect(quickened(step).body).toBe('rush');
  });
  it('スキルを使っていないダッシュやブーストでは出ない', () => {
    expect(quickened(game((g) => Object.assign(g.player, { dashTime: 0.1, boosting: true }))).body).toBe(null);
  });
  it('枚数に上限があり、止まると消え、形と材質は1つを使い回す', () => {
    const g = game((k) => (k.casting.feather = 99));
    const scene = new THREE.Scene();
    const mech = buildPlayer(g.inv.body, outfitOf(g.inv), 'tuner');
    scene.add(mech.root);
    const a = new Afterimage(scene);
    a.update(1 / 60, g, mech, [], true);
    expect(scene.children.length).toBe(1); // 使うまでは何も作らない
    g.player.vel.z = 88;
    for (let i = 0; i < 90; i++) {
      g.player.pos.z += 88 / 60;
      mech.root.position.z = g.player.pos.z;
      mech.root.updateMatrixWorld(true);
      a.update(1 / 60, g, mech, [], true);
      expect(a.count).toBeLessThanOrEqual(MOST);
    }
    expect(a.count).toBeGreaterThan(2);
    const drawn = scene.children.filter((o): o is THREE.SkinnedMesh => o instanceof THREE.SkinnedMesh);
    expect(drawn.length).toBe(MOST);
    expect(new Set(drawn.map((m) => m.geometry)).size).toBe(1);
    expect(new Set(drawn.map((m) => m.material)).size).toBe(1);
    expect(drawn.every((m) => !m.castShadow)).toBe(true);
    g.player.vel.z = 0;
    for (let i = 0; i < 30; i++) a.update(1 / 60, g, mech, [], true);
    expect(a.count).toBe(0);
  });
  it('早業は、撃った腕だけを残す。撃たなければ出ない', () => {
    const g = game((k) => (k.casting.volley = { left: 9, rate: 1.3 }));
    const scene = new THREE.Scene();
    const mech = buildPlayer(g.inv.body, outfitOf(g.inv), 'tuner');
    mech.root.updateMatrixWorld(true);
    const a = new Afterimage(scene);
    a.update(1 / 60, g, mech, [], true);
    expect(a.count).toBe(0);
    a.update(1 / 60, g, mech, shot, true);
    expect(a.count).toBe(1);
    const ghost = scene.children.find((o) => o.visible) as THREE.SkinnedMesh;
    const kept = ghost.skeleton.bones.filter((b) => b.matrixWorld.determinant() > 1e-6).length;
    expect(kept).toBeGreaterThan(0);
    expect(kept).toBeLessThan(ghost.skeleton.bones.length / 2);
  });
});
