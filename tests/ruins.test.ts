import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Block } from '../src/core/world';
import { Ruins, type Pane } from '../src/view/ruins';
import { box, solid, toon } from '../src/view/shapes';

const count = (g: THREE.BufferGeometry[]) => g.reduce((n, k) => n + k.getAttribute('position').count, 0);
function build(b: Block) {
  const panes: Pane[] = [{ front: true, side: -1, col: 0, row: 0, tall: 1.7, color: '#222222' }, { front: false, side: 1, col: 1, row: 1, tall: 1.7, color: '#222222' }];
  const walls = Array.from({ length: 60 }, () => box('#777777', b.hx * 2, b.h, b.hz * 2, b.x, b.h / 2, b.z));
  const roof = [box('#777777', 1, 1, 1, b.x, b.h, b.z)];
  const r = new Ruins(toon());
  r.walls = solid([...walls, ...roof], toon()).geometry;
  r.ranges.set(1, { from: 0, n: count([...walls, ...roof]), core: count(walls), wall: '#777777', panes });
  return r;
}
const block = (): Block => ({ id: 1, x: 10, z: 40, hx: 7, hz: 6, h: 16 });

describe('廃墟の崩れ方', () => {
  it.each([['撃って崩す', undefined], ['突き破る', { at: { x: 10, y: 4.8, z: 34 }, dir: { x: 0, y: 0, z: 1 } }]])('%s と、板が落ちきって、元の形の中に収まる', (_, blow) => {
    const r = build(block());
    r.fall(block(), blow);
    expect(r.group.children.length).toBe(1);
    for (let i = 0; i < 300; i++) r.update(1 / 60);
    expect(r.group.children.length).toBe(0);
    const p = r.walls!.getAttribute('position').array as Float32Array;
    expect(p.every(Number.isFinite)).toBe(true);
    let top = 0;
    for (let i = 1; i < p.length; i += 3) top = Math.max(top, p[i]);
    expect(top).toBeLessThan(6);
  });
  it('突き破ると、自機の通る筋の正面の壁は、足元までその瞬間に開く', () => {
    const r = build(block());
    r.fall(block(), { at: { x: 10, y: 4.8, z: 34 }, dir: { x: 0, y: 0, z: 1 } });
    for (let i = 0; i < 9; i++) r.update(1 / 60);
    const mesh = r.group.children[0] as THREE.InstancedMesh;
    const m = new THREE.Matrix4();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      const at = new THREE.Vector3().setFromMatrixPosition(m);
      expect(Math.abs(at.x - 10) < 1.2 && at.y < 7 && Math.abs(at.z - 34.3) < 0.3, `${at.toArray()}`).toBe(false);
    }
  });
  it('崩せなかった跡は、崩れると一緒に消える', () => {
    const r = build(block());
    r.dent(block(), { x: 10, y: 4.8, z: 34 }, false);
    r.dent(block(), { x: 3, y: 4.8, z: 41 }, true);
    expect(r.group.children.length).toBe(2);
    r.fall(block());
    expect(r.group.children.length).toBe(1);
    r.reset();
    expect(r.group.children.length).toBe(0);
  });
});
