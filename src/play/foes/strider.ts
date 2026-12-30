import type { GameEvent } from '../../core/events';
import { showOf } from '../../view/foes/strider';
import { rnd, type Scene } from '../scene';

type Cue = Extract<GameEvent, { type: 'foe' }>;
/** 知らせが途切れてから、線や光線が消えるまで（秒） */
const HOLD = 0.09;

/** 高脚楼。予告の線、光線、足踏みを、体と音と揺れで見せる */
export function strider(s: Scene, e: Cue) {
  const { fx, rig, sound } = s;
  const v = s.enemies[e.enemy];
  const show = showOf(v.mech);
  const near = s.near(e.pos);
  if (e.cue === 'charge') sound.play('charge', { gain: 1.2, rate: 0.98, at: e.pos });
  else if (e.cue === 'mark') {
    show.mark = { mem: v.enemy.mem, left: HOLD };
    // 砲口へ光が集まる
    const p = v.mech.muzzleR.getWorldPosition(v.mech.muzzleR.position.clone());
    const k = 2 + Math.random() * 3;
    const a = Math.random() * Math.PI * 2;
    const y = rnd(k);
    fx.sparks.emit({ x: p.x + Math.sin(a) * k, y: p.y + y, z: p.z + Math.cos(a) * k, vx: -Math.sin(a) * k * 4, vy: -y * 4, vz: -Math.cos(a) * k * 4, size: 0.55, grow: 0.3, life: 0.24, color: '#ff9a5a' });
  } else if (e.cue === 'fire') {
    show.mark = undefined;
    sound.play('striderBeam', { gain: 1.25, at: e.pos });
    rig.shake(0.5 * near);
    rig.punch(3 * near);
  } else if (e.cue === 'beam' && e.to) {
    const { to } = e;
    show.beam = { to, left: HOLD };
    rig.shake(0.2 * s.near(to));
    fx.light({ ...to, y: 2 }, 3);
    // 地面が焼けて噴き上がる
    for (let i = 0; i < 3; i++) fx.sparks.emit({ x: to.x + rnd(1), y: to.y + 0.3, z: to.z + rnd(1), vx: rnd(11), vy: 8 + Math.random() * 20, vz: rnd(11), size: 0.4 + Math.random() * 0.5, grow: 0.2, life: 0.3 + Math.random() * 0.4, color: i % 2 ? '#ff8a3c' : '#fff0c8', gravity: 40 });
    fx.sparks.emit({ ...to, y: to.y + 0.6, size: 4.6, grow: 0.5, life: 0.08, color: '#ffcf90' });
    // 通ったあとが赤く残り、煙が立つ
    fx.sparks.emit({ x: to.x + rnd(0.7), y: to.y, z: to.z + rnd(0.7), size: 1.7, grow: 0.3, life: 1.3, color: '#ff4a1e' });
    if (Math.random() < 0.5) fx.puffs({ ...to, y: to.y + 1 }, 1, 2, 2.2, '#3a3330', 1.6);
  } else if (e.cue === 'raise') {
    show.raise = { t: 0, time: e.size! };
    sound.play('liftOn', { gain: 0.9, rate: 0.6, at: e.pos });
  } else if (e.cue === 'land') {
    sound.slam(e.pos);
    rig.shake(0.9 * near);
    rig.punch(9 * near);
    v.mech.crouchVel += 5;
    fx.ring(e.pos, 46, e.size! * 1.9, 3.4);
    fx.ring(e.pos, 20, e.size! * 1.1, 2.6, '#6b604c');
  } else if (e.cue === 'kneel') {
    s.clock.after(0.4, () => {
      sound.slam(e.pos);
      sound.play('tear', { gain: 0.9, rate: 0.7, at: e.pos });
      rig.shake(0.9 * near);
      fx.ring(e.pos, 40, 26, 4.2);
    });
  }
}
