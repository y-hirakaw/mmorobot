import * as THREE from 'three';
import type { Enemy } from '../core/enemy';
import { turnToward, vec } from '../core/math';
import { ahead, type Duel } from '../core/story';
import { animateMech } from '../view/mechMotion';
import type { Painter } from '../view/painter';
import type { Film, P3 } from '../view/story/film';
import type { Scene } from './scene';

const way = new THREE.Vector3();
interface Walk { e: Enemy; x: number; z: number; pace: number; gone: boolean; /** 高い所から飛び降りるときの、初めの高さと距離 */ fall?: { y: number; far: number } }

/** ゲームの土地をそのまま舞台にする。機体を歩かせ、傷や残骸や光もそのまま動かす */
export class Field {
  readonly d: Duel;
  /** 歩いている敵の、足が着いたとき */
  onStep = (_e: Enemy) => {};
  /** 噴射しながら進んでいる間 */
  onRush = (_e: Enemy, _dir: { x: number; z: number }) => {};
  /** 飛び降りて、着いたとき */
  onLand = (_e: Enemy) => {};
  private walks: Walk[] = [];

  constructor(readonly s: Scene, private readonly painter: Painter, private readonly film: Film) {
    this.d = s.game.duel!;
    this.showMine();
  }

  /** 自分の立つ所から、前へ far、横へ side */
  mine = (far: number, side: number, y: number): P3 => {
    const p = ahead(this.d.at, far, side);
    return [p.x, y, p.z];
  };
  /** 相手から見て、こちら側へ far、横へ side。高さは足元から */
  his = (e: Enemy, far: number, side: number, y: number): P3 => {
    const p = ahead({ x: e.pos.x, z: e.pos.z, yaw: e.yaw }, far, side);
    return [p.x, e.pos.y + y, p.z];
  };

  send(e: Enemy, p: { x: number; z: number }, pace: number, gone = false) {
    this.walks = this.walks.filter((w) => w.e !== e);
    this.walks.push({ e, x: p.x, z: p.z, pace, gone, ...(e.pos.y > 1 ? { fall: { y: e.pos.y, far: Math.hypot(p.x - e.pos.x, p.z - e.pos.z) } } : {}) });
  }
  halt(e: Enemy) {
    this.walks = this.walks.filter((w) => w.e !== e);
    e.vel = vec();
  }

  private showMine() {
    const { rig, mech, player } = this.s;
    rig.hideFrame();
    mech.root.visible = true;
    mech.root.position.set(player.pos.x, player.pos.y, player.pos.z);
    mech.root.rotation.y = player.yaw;
  }

  update(dt: number, time: number) {
    const { s } = this;
    const { player } = s;
    for (const m of [...this.walks]) {
      const { e } = m;
      const [x, z] = [m.x - e.pos.x, m.z - e.pos.z];
      const l = Math.hypot(x, z);
      if (l < 0.6) {
        e.vel = vec();
        if (m.fall) {
          Object.assign(e, { alt: 0 });
          e.pos.y = 0;
          m.fall = undefined;
          this.onLand(e);
        }
        if (m.gone) Object.assign(e, { mode: 'dead', respawn: Infinity, aside: false });
        // 着いたら、こちらを向く
        else e.yaw = turnToward(e.yaw, Math.atan2(player.pos.x - e.pos.x, player.pos.z - e.pos.z), 5 * dt);
        continue;
      }
      const v = Math.min(m.pace, l / dt);
      e.vel = vec((x / l) * v, 0, (z / l) * v);
      e.pos.x += e.vel.x * dt;
      e.pos.z += e.vel.z * dt;
      if (m.fall) {
        // 踏み切って少し上がってから落ちる
        const k = 1 - l / m.fall.far;
        e.pos.y = Math.max(0, m.fall.y * (1 - k * k) + 5 * Math.sin(Math.PI * k));
        e.alt = 1;
      }
      e.yaw = turnToward(e.yaw, Math.atan2(x, z), 6 * dt);
      if (m.pace > 30) this.onRush(e, { x: x / l, z: z / l });
    }
    this.showMine();
    animateMech(s.mech, { forward: 0, right: 0, walkSpeed: 16, grounded: true, boosting: false, pitch: 0, aiming: false }, dt);
    for (const v of s.enemies) if (v.update(dt, time, null, player.pos)) this.onStep(v.enemy);
  }

  /** 残骸、光、土地。機体を動かしたあとに呼ぶ */
  settle(dt: number, time: number) {
    const { s, painter, film } = this;
    s.debris.update(dt);
    s.halves.update(dt);
    s.crushed.update(dt);
    s.fx.update(dt, painter.height);
    // 建物は、カメラと自機の間をくり抜いて描く。話の間はくり抜かないよう、行き先をカメラのすぐ前に置く
    const { position: p } = film.camera;
    const [x, , z] = film.camera.getWorldDirection(way).toArray();
    s.stage.update(p, time, painter.height, { x: p.x + x * 0.02, y: p.y - 4.5, z: p.z + z * 0.02 });
  }
}
