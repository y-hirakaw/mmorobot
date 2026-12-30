import * as THREE from 'three';
import { MAIN_ONLY } from '../../view/layers';
import { rnd, type Scene } from '../scene';
import type { Cue } from './index';

/** 敵1体ぶんの照準線。芯と、にじむ外側の2本を重ねる */
interface Beam { group: THREE.Group; core: THREE.Mesh; halo: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; beat: number }
const beams = new Map<number, Beam>();
/** 知らせが来なくなってから線を消すまで（秒） */
const LINGER = 0.07;
const from = new THREE.Vector3();

function beamOf(id: number): Beam {
  const old = beams.get(id);
  if (old) return old;
  const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5);
  const make = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  const mat = make('#ff3048', 0.9);
  const soft = make('#ff1030', 0.3);
  const core = new THREE.Mesh(geo, mat);
  const halo = new THREE.Mesh(geo, soft);
  const group = new THREE.Group().add(core, halo);
  group.traverse((o) => o.layers.set(MAIN_ONLY));
  const b: Beam = { group, core, halo, mat, soft, beat: 0 };
  beams.set(id, b);
  return b;
}

/** 狙撃機の演出。照準線は、core から毎コマ届く知らせで引き直す */
export function sniper(s: Scene, e: Cue) {
  const { mech } = s.enemies[e.enemy];
  const { fx, sound } = s;
  const u = mech.root.userData;
  if (e.cue === 'aim') {
    u.aim = 1;
    sound.play('sniperAim', { gain: 0.9, at: e.pos });
  } else if (e.cue === 'lock') {
    sound.play('sniperLock', { gain: 1, at: e.pos });
  } else if (e.cue === 'line' && e.to) {
    const b = beamOf(e.enemy);
    if (!b.group.parent) mech.root.parent?.add(b.group);
    // 見えている銃口から引く
    mech.muzzleR.getWorldPosition(from);
    b.group.position.copy(from);
    b.group.lookAt(e.to.x, e.to.y, e.to.z);
    const far = from.distanceTo(e.to as THREE.Vector3);
    const fixed = !!e.size;
    const beat = ++b.beat;
    // 向きが決まると、太く白く瞬く
    const wide = fixed ? 0.3 + (beat % 4 < 2 ? 0.14 : 0) : 0.13;
    b.core.scale.set(wide, wide, far);
    b.halo.scale.set(wide * 3.2, wide * 3.2, far);
    b.mat.color.set(fixed ? '#ffd0c8' : '#ff3048');
    b.soft.opacity = fixed ? 0.5 : 0.28;
    b.group.visible = true;
    fx.sparks.emit({ x: from.x, y: from.y, z: from.z, size: fixed ? 2.6 : 1.3, grow: 0.2, life: 0.05, color: '#ff3048' });
    if (beat % 3 === 0) fx.sparks.emit({ ...e.to, size: 0.9, grow: 0.2, life: 0.06, color: '#ff5a5a' });
    s.clock.after(LINGER, () => {
      if (b.beat !== beat) return;
      b.group.visible = false;
      // 撃たずに終わったときも、姿勢を戻す
      s.enemies[e.enemy]?.mech.root.userData && (s.enemies[e.enemy].mech.root.userData.aim = 0);
    });
  } else if (e.cue === 'shot' && e.to) {
    mech.recoilR = 1;
    mech.crouchVel += 6;
    mech.muzzleR.getWorldPosition(from);
    const p = { x: from.x, y: from.y, z: from.z };
    const d = { x: (e.to.x - e.pos.x) / 30, y: (e.to.y - e.pos.y) / 30, z: (e.to.z - e.pos.z) / 30 };
    sound.play('sniperShot', { gain: 1.25, at: p });
    fx.light(p, 5);
    s.rig.shake(0.3 * s.near(p));
    // 前へ抜ける火と、制退器から左右へ吹く火
    for (let i = 0; i < 26; i++) {
      const v = 16 + Math.random() * 46;
      const w = i % 2 ? 0 : (i % 4 ? 1 : -1) * 18;
      fx.sparks.emit({ ...p, vx: d.x * v * (w ? 0.2 : 1) + d.z * w + rnd(3), vy: d.y * v + rnd(4), vz: d.z * v * (w ? 0.2 : 1) - d.x * w + rnd(3), size: 1.9, grow: 0.3, life: 0.06 + Math.random() * 0.09, color: i % 3 ? '#ff7a4a' : '#fff3da' });
    }
    // 弾道に残る薄い煙の筋
    for (let i = 0; i < 34; i++) fx.smoke.emit({ x: p.x + d.x * i * 2.2, y: p.y + d.y * i * 2.2, z: p.z + d.z * i * 2.2, vy: 0.6, size: 0.5, grow: 2, life: 0.7, color: '#d8d2c4', alpha: 0.45 });
    fx.puffs(p, 5, 5, 1.4, '#a8a294', 0.8);
  }
}
