import * as THREE from 'three';
import type { Game } from '../core/game';
import { humanOf } from '../core/human';
import { berths } from '../core/pilots';
import { mapDef } from '../core/world';
import { kindOf, pilotType } from '../core/arts';
import { dispose } from './debris';
import { asActor } from './layers';
import { buildStatue, outfitOf, SCALE } from './machine';
import { HumanView } from './human';
import { ReuseView } from './reuseView';
import { box, solid, toon } from './shapes';

/** 街で出番を待つ、ほかの乗り手の機体。いま出ている人の場所は、台だけが空く */
export class BerthView {
  private readonly group = new THREE.Group();
  private key = '';
  private people: HumanView[] = [];
  private readonly reuse: ReuseView;
  constructor(scene: THREE.Scene) {
    scene.add(this.group);
    this.reuse = new ReuseView(scene);
  }

  load(g: Game) {
    this.reuse.load(g);
    const list = berths(g.inv);
    const show = g.world.safe && list.some((b) => !b.out);
    // 装備を1つ替えるたびに全員を組み直さない
    const key = show ? list.map((b) => `${b.slot}${b.out ? '-' : b.pilot.name + kindOf(b.pilot) + JSON.stringify([b.pilot.equip, b.pilot.human])}`).join() : '';
    if (key === this.key) return;
    this.key = key;
    this.people = [];
    for (const o of [...this.group.children]) {
      this.group.remove(o);
      dispose(o);
    }
    if (!show) return;
    for (const b of list) {
      const stand = new THREE.Group();
      const c = pilotType(b.pilot.type).color;
      const { size } = mapDef('town').berth!;
      // 整備台。四隅に、その人の色の灯り
      stand.add(solid([
        box('#4d5650', size * 2.3, 0.22, size * 2.3, 0, 0.11, 0),
        box('#39403c', size * 1.9, 0.1, size * 1.9, 0, 0.25, 0),
        ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box('#2c322f', 0.4, 0.9, 0.4, x * size * 1.12, 0.45, z * size * 1.12))),
      ], toon()));
      const lamps = solid([-1, 1].flatMap((x) => [-1, 1].map((z) => box(b.out ? '#59605b' : c, 0.5, 0.35, 0.5, x * size * 1.12, 1.05, z * size * 1.12))), new THREE.MeshBasicMaterial({ vertexColors: true }));
      lamps.castShadow = false;
      stand.add(lamps);
      if (!b.out) {
        const m = buildStatue(b.pilot.body, outfitOf(b.pilot), false, kindOf(b.pilot));
        m.scale.setScalar(SCALE);
        m.position.y = 0.3;
        stand.add(asActor(m));
        // 乗り手は、自分の機体の足元で待つ
        const who = new HumanView(humanOf(b.pilot, b.slot)).at(size * 0.75, size * 1.15 + 0.9, 0.2);
        this.people.push(who);
        stand.add(who.root);
      }
      stand.position.set(b.x, b.y, b.z);
      stand.rotation.y = b.yaw;
      this.group.add(stand);
    }
  }

  update(dt: number, time: number) {
    for (const p of this.people) p.update(dt, time);
    this.reuse.update(time);
  }
}
