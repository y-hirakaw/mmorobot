import * as THREE from 'three';
import type { Game } from '../core/game';
import type { Human } from '../core/human';
import { clamp, damp, wrapAngle } from '../core/math';
import { dispose } from './debris';
import { HumanView } from './human';
import { asActor } from './layers';

/** 操縦席の出口の高さ（m） */
const HATCH = 7.4;

/** 街で機体を降りて歩いている自分。綱も一緒に見せる */
export class Walker {
  readonly root = new THREE.Group();
  private view: HumanView | null = null;
  private key = '';
  private face = 0;
  private bank = 0;
  private readonly rope = asActor(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 5).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#1f2426' })));

  constructor(scene: THREE.Scene) {
    this.root.visible = this.rope.visible = false;
    scene.add(this.root, this.rope);
  }

  dress(h: Human) {
    const key = JSON.stringify(h);
    if (key === this.key) return;
    this.key = key;
    if (this.view) {
      this.root.remove(this.view.root);
      dispose(this.view.root);
    }
    this.view = new HumanView(h);
    this.root.add(this.view.root);
  }

  /** 足が地面に着いたら true */
  update(g: Game, dt: number, time: number): boolean {
    const { foot, player } = g;
    this.root.visible = !!foot;
    this.rope.visible = !!foot?.hang;
    if (!foot || !this.view) return false;
    const { x, y, z } = player.pos;
    this.root.position.set(x, y, z);
    // 曲がるときは、内側へ体を傾ける
    const speed = foot.hang ? 0 : Math.hypot(player.vel.x, player.vel.z);
    const turn = dt > 0 ? wrapAngle(foot.face - this.face) / dt : 0;
    this.face = foot.face;
    this.bank += (clamp(-turn * speed * 0.011, -0.24, 0.24) - this.bank) * damp(9, dt);
    this.root.rotation.set(0, foot.face, this.bank, 'YXZ');
    this.view.pose = foot.hang ? 'hang' : 'stand';
    if (foot.hang) {
      // 右手でつかんだ所から、胸の出口まで
      const s = Math.sin(foot.face);
      const c = Math.cos(foot.face);
      const hand = new THREE.Vector3(x - c * 0.16, y + 1.72, z + s * 0.16);
      const top = new THREE.Vector3(foot.mech.x + Math.sin(foot.mech.yaw) * 1.3, (foot.mech.y ?? 0) + HATCH, foot.mech.z + Math.cos(foot.mech.yaw) * 1.3);
      this.rope.position.copy(hand);
      this.rope.scale.y = hand.distanceTo(top);
      this.rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.sub(hand).normalize());
    }
    return this.view.update(dt, time, speed);
  }
}
