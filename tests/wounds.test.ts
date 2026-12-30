import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createGame, stepGame } from '../src/core/game';
import { emptyInput } from '../src/core/input';
import { createInventory, startBody, startPicks } from '../src/core/inventory';
import { asActor } from '../src/view/layers';
import { buildPlayer, outfitOfPicks } from '../src/view/machine';
import { Wounds } from '../src/view/wounds';

const shoot = (g: ReturnType<typeof createGame>, damage: number) => {
  g.shots.push({ id: 1, kind: 'shell', arm: null, pos: { x: g.player.pos.x, y: 5, z: g.player.pos.z + 4 }, vel: { x: 0, y: 0, z: -200 }, life: 1, damage, homing: 0, blast: 0, size: 1, aim: null });
  return stepGame(g, emptyInput(), 1 / 60);
};
const out = () => {
  const inv = createInventory();
  inv.place = { map: 'waste', at: [0, 0, 0] };
  const g = createGame(1, inv);
  g.enemies = [];
  return g;
};

describe('自機の壊れ方', () => {
  it('傷みが進むと、肩から順に外れて軽くなる', () => {
    const g = out();
    stepGame(g, emptyInput(), 1 / 60);
    const mass = g.player.mass;
    expect(shoot(g, g.player.maxHp * 0.3)).toContainEqual(expect.objectContaining({ type: 'gearLost', slot: 'shoulder' }));
    stepGame(g, emptyInput(), 1 / 60);
    expect(g.player.mass).toBeCloseTo(mass - 3);
    shoot(g, g.player.maxHp * 0.15);
    expect(g.player.lost).toEqual(['shoulder', 'waist']);
  });
  it('回復しても戻らず、街で直りきると戻る', () => {
    const g = out();
    shoot(g, g.player.maxHp * 0.3);
    g.player.hp = g.player.maxHp;
    stepGame(g, emptyInput(), 1 / 60);
    expect(g.player.lost).toHaveLength(1);
    g.world = { ...g.world, safe: true };
    expect(stepGame(g, emptyInput(), 1 / 60)).toContainEqual({ type: 'repaired' });
    expect(g.player.lost).toHaveLength(0);
  });
  it('付けていない場所は外れない', () => {
    const g = out();
    g.inv.equip.shoulder = 0;
    expect(shoot(g, g.player.maxHp * 0.3).some((e) => e.type === 'gearLost')).toBe(false);
  });
});

describe('傷', () => {
  const make = () => {
    const m = buildPlayer(startBody(), outfitOfPicks(startPicks()));
    asActor(m.root);
    m.root.updateMatrixWorld(true);
    return m;
  };
  it('当たった部品だけが専用の材質になり、無傷の部品は共有のまま', () => {
    const m = make();
    const w = new Wounds(m.root);
    m.parts.legs.position.y = 4;
    m.root.updateMatrixWorld(true);
    const at = w.strike(m.parts.core.localToWorld(new THREE.Vector3(0, 0.5, 0)), { x: 0, y: 0, z: -1 }, 0.5);
    expect(at).not.toBeNull();
    const mats = new Set<THREE.Material>();
    m.root.traverse((o) => o instanceof THREE.Mesh && mats.add(o.material as THREE.Material));
    expect(mats.size).toBeGreaterThan(2);
    let shared = 0;
    m.root.traverse((o) => o instanceof THREE.Mesh && o.material === m.materials.core && shared++);
    expect(shared).toBeGreaterThan(8);
  });
  it('何発当てても傷の数は上限に収まる', () => {
    const m = make();
    const w = new Wounds(m.root);
    w.batter(120, 0.4);
    m.root.traverse((o) => {
      const s = o instanceof THREE.Mesh && (o.material as THREE.Material).userData.scars;
      if (s) expect(s.count.value).toBeLessThanOrEqual(14);
    });
  });
  it('外れる装備は、素体と別の部品になっている', () => {
    const m = make();
    for (const s of ['shoulder', 'waist', 'chest', 'back'] as const) expect(m.gear![s]!.length, s).toBeGreaterThan(0);
  });
});
