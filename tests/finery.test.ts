import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createInventory, rollPart, startBody, type Body } from '../src/core/inventory';
import { spoilsOf } from '../src/core/loot';
import { makeRng } from '../src/core/math';
import type { Game } from '../src/core/game';
import { hosts } from '../src/core/reuse';
import { ReuseView } from '../src/view/reuseView';
import { buildPlayer } from '../src/view/machine';
import { animateMech } from '../src/view/mechMotion';
import type { Mech } from '../src/view/mechModel';

const wear = { armR: 'sword', armL: 'cannon', shoulder: 'drape@indigo', back: 'stream@lacquer' };
const DT = 1 / 60;
/** 機体を進めながら揺らす。speed は前への速さ、up は上への速さ */
function run(m: Mech, time: number, { speed = 0, up = 0, boosting = false, aiming = true, yaw = 0 } = {}) {
  for (let t = 0; t < time; t += DT) {
    m.root.position.z += speed * DT;
    m.root.position.y += up * DT;
    m.root.rotation.y += yaw * DT;
    animateMech(m, { right: 0, forward: speed, walkSpeed: 16, grounded: !up, boosting, pitch: 0, aiming }, DT);
    m.root.updateMatrixWorld(true);
  }
}
/** 布の点の、機体から見た場所の端 */
function edge(m: Mech, slot: 'shoulder' | 'back') {
  const mesh = m.gear![slot]!.find((g) => (g.material as THREE.MeshToonMaterial).map)!;
  const p = mesh.geometry.getAttribute('position');
  const b = new THREE.Box3();
  const back = m.root.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  for (let i = 0; i < p.count; i++) b.expandByPoint(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(back));
  return b;
}

describe('見た目で選ぶ装い', () => {
  it('長布は、止まれば肩から垂れ、走れば後ろへ流れ、落ちればふくらむ', () => {
    // 体つきと脚は別々に効くので、総当たりにせず1つずつ組む（総当たりは10秒かかった）
    for (const [build, legs] of [['slim', 'human'], ['middle', 'reverse'], ['heavy', 'pillar']] as const) for (const aiming of [false, true]) {
      const m = buildPlayer({ ...startBody(), build, legs } as Body, { ...wear, back: undefined });
      run(m, 2, { aiming });
      const still = edge(m, 'shoulder');
      const name = `${build} ${legs} ${aiming}`;
      expect(still.min.y, name).toBeGreaterThan(0.3);
      expect(still.min.y, name).toBeLessThan(3.5);
      expect(still.max.x, name).toBeLessThan(4.3);
      run(m, 0.8, { speed: 46, boosting: true, aiming });
      expect(edge(m, 'shoulder').min.z, name).toBeLessThan(still.min.z - 0.3);
      run(m, 2, { aiming });
      const again = edge(m, 'shoulder');
      expect(Math.abs(again.min.y - still.min.y), name).toBeLessThan(1);
      expect(Math.abs(again.max.x - still.max.x), name).toBeLessThan(1);
      run(m, 0.6, { up: -40 });
      // ふくらむのは横への広がりで見る。裾の高さは、空中で脚が伸びる分だけ変わるため
      const wide = (b: THREE.Box3) => b.max.x - b.min.x + b.max.z - b.min.z;
      expect(wide(edge(m, 'shoulder')), name).toBeGreaterThan(wide(still) + 0.3);
    }
  });
  it('歩きと立ちで、布が腕を突き抜けない', () => {
    const ray = new THREE.Raycaster();
    ray.layers.enableAll();
    const counts: string[] = [];
    for (const build of ['slim', 'middle', 'heavy'] as const) for (const arms of ['plain', 'gauntlet', 'bare', 'claw'] as const) for (const aiming of [false, true]) for (const speed of [0, 16]) {
      const m = buildPlayer({ ...startBody(), build, arms } as Body, wear);
      let hits = 0;
      for (let n = 0; n < 4; n++) {
        run(m, n ? 0.23 : 1.2, { aiming, speed });
        const sheet = m.gear!.shoulder!.find((g) => (g.material as THREE.MeshToonMaterial).map)!;
        // 武器を除く、二の腕と前腕
        const limb = [m.parts.armL, m.parts.armL.children.find((c) => c.type === 'Group')!].flatMap((o) => o.children).filter((c): c is THREE.Mesh => c instanceof THREE.Mesh && !m.gear!.shoulder!.includes(c));
        const p = sheet.geometry.getAttribute('position');
        const [nu, nv] = [36, 22];
        const at = (i: number, j: number) => new THREE.Vector3().fromBufferAttribute(p, i * nv + j).applyMatrix4(sheet.matrixWorld);
        for (let i = 0; i < nu; i++) for (let j = 4; j < nv; j++) for (const [a, b] of [[i + 1, j], [i, j + 1]]) {
          if (a >= nu || b >= nv) continue;
          const from = at(i, j);
          const way = at(a, b).sub(from);
          ray.far = way.length();
          ray.set(from, way.normalize());
          hits += ray.intersectObjects(limb, false).length ? 1 : 0;
        }
      }
      if (hits) counts.push(`${build} ${arms} ${aiming ? '構え' : '休め'} ${speed ? '歩き' : '立ち'} ${hits}`);
    }
    expect(counts).toEqual([]);
  }, 60000);
  it('急に向きを変えても、離れた所へ飛んでも、布が伸びたり壊れたりしない', () => {
    const m = buildPlayer(startBody(), wear);
    for (const dt of [1 / 144, 1 / 20]) for (let i = 0; i < 200; i++) {
      if (i === 90) m.root.position.set(300, 0, -200);
      m.root.rotation.y += i % 40 < 12 ? 9 * dt : 0;
      m.root.position.x += (i % 50 < 10 ? 88 : 0) * dt;
      animateMech(m, { right: 0, forward: 0, walkSpeed: 16, grounded: true, boosting: i % 30 < 15, pitch: 0 }, dt);
      m.root.updateMatrixWorld(true);
      for (const s of ['shoulder', 'back'] as const) {
        const b = edge(m, s);
        expect(b.getSize(new THREE.Vector3()).length(), `${s} ${i}`).toBeLessThan(13);
      }
    }
  });
  it('吹き流しは、噴かしている間だけ後ろへ開く', () => {
    const m = buildPlayer(startBody(), wear);
    run(m, 1, { speed: 0 });
    const size = () => edge(m, 'back');
    const shut = size();
    run(m, 0.9, { speed: 46, boosting: true });
    expect(size().min.z).toBeLessThan(shut.min.z - 1.5);
    expect(size().max.x).toBeGreaterThan(shut.max.x + 0.8);
    run(m, 2.5, { speed: 0 });
    expect(size().min.z).toBeGreaterThan(shut.min.z - 0.4);
    expect(size().max.x).toBeLessThan(shut.max.x + 0.4);
    // 持ち上げられただけでは開かない
    run(m, 0.5, { up: 12 });
    expect(size().max.x).toBeLessThan(shut.max.x + 1);
  });
  it('売ると、街の機体が付けても形が作れる', () => {
    const scene = new THREE.Scene();
    const used = hosts().flatMap((_, at) => [{ item: 'longCloth', scheme: 'bone', type: 'gravity', at }, { item: 'streamers', scheme: 'bone', type: 'gravity', at }]);
    new ReuseView(scene).load({ world: { safe: true }, inv: { used } } as unknown as Game);
    let cloth = 0;
    scene.traverse((o) => { if (((o as THREE.Mesh).material as THREE.MeshToonMaterial | undefined)?.map) cloth++; });
    expect(cloth).toBe(hosts().length * 2);
  });
  it('チップの差し込み口は、必ず2つ', () => {
    const inv = createInventory();
    const rng = makeRng(4);
    for (let i = 0; i < 60; i++) for (const id of ['longCloth', 'streamers'] as const) expect(rollPart(inv, id, rng).sockets).toBe(2);
    expect(new Set(Array.from({ length: 60 }, () => rollPart(inv, 'lames', rng).sockets)).size).toBeGreaterThan(1);
  });
  it('灰の谷と積み潮の、精鋭とリーダーだけが落とす', () => {
    const has = (item: string, power: object) => spoilsOf({ type: 'hound', power: { hp: 1, damage: 1, ...power } }).some((s) => (s.items as string[]).includes(item));
    for (const rank of ['elite', 'leader'] as const) {
      expect(has('longCloth', { land: 'valley', rank })).toBe(true);
      expect(has('streamers', { grade: 2, kin: 'salt', rank })).toBe(true);
      for (const land of ['waste', 'graveyard', 'works', 'foundry']) expect(has('longCloth', { land, rank })).toBe(false);
      expect(has('streamers', { grade: 2, rank })).toBe(false);
    }
    expect(has('longCloth', { land: 'valley' })).toBe(false);
    expect(has('streamers', { grade: 2, kin: 'salt' })).toBe(false);
  });
});
