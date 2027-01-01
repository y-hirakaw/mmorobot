import { bailOf } from '../../view/foes/bailer';
import { rnd, type Scene } from '../scene';
import type { Cue } from './index';

const WATER = ['#a6ebe2', '#f4fffc', '#5fc4bd'];
/** 釣瓶。床の下の湧き立ち、昇る水、床を払う輪、落ちる枠を見せる */
export function cue(s: Scene, e: Cue) {
  const { fx, rig, sound, clock, hud } = s;
  const { mech, enemy } = s.enemies[e.enemy];
  const b = bailOf(mech);
  b.mem = enemy.mem;
  const near = s.near(e.pos);
  const { x, y, z } = e.pos;
  const spray = (n: number, out: number, up: number, size: number, r = 3) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28;
      const q = Math.random() * r;
      fx.sparks.emit({ x: x + Math.sin(a) * q, y: y + 0.4, z: z + Math.cos(a) * q, vx: Math.sin(a) * out * Math.random(), vy: up * (0.4 + Math.random() * 0.8), vz: Math.cos(a) * out * Math.random(), size: size * (0.5 + Math.random()), grow: 0.5, life: 0.4 + Math.random() * 0.6, color: WATER[i % 3], gravity: 34 });
    }
  };
  if (e.cue === 'well') {
    const time = e.size!;
    b.ready();
    sound.play('bailWell', { gain: 0.7, at: e.pos });
    for (let i = 0; i < 12; i++) clock.after((i / 12) * time, () => spray(2 + i / 2, 2, 3 + i, 0.5, 4.6));
  } else if (e.cue === 'gush') {
    const time = e.size!;
    sound.play('bailGush', { gain: 1, at: e.pos });
    spray(46, 20, 40, 1.3, 4.6);
    fx.ring(e.pos, 22, 15, 3, '#bfeee6');
    rig.shake(0.55 * near);
    b.haul(0);
    for (let i = 1; i < time * 14; i++) clock.after(i / 14, () => spray(3, 9, 7, 0.9, 5.4));
  } else if (e.cue === 'tide') {
    b.haul(1);
    sound.play('bailTide', { gain: 1.2, at: e.pos });
    spray(60, 46, 10, 1.3, 6);
    rig.shake(0.7 * near);
    rig.punch(5 * near);
  } else if (e.cue === 'glint') {
    b.haul(2);
    sound.play('bailHaul', { gain: 1, rate: 1.2, at: e.pos });
  } else if (e.cue === 'spit') {
    sound.play('wringBurst', { gain: 0.8, rate: 1.2, at: e.pos });
    spray(24, 18, 8, 0.9);
  } else if (e.cue === 'loose') {
    b.loose = 1;
    sound.play('tear', { gain: 1.1, rate: 0.55, at: e.pos });
    clock.after(0.45, () => {
      sound.slam(e.pos);
      rig.shake(near);
      rig.punch(8 * near);
      spray(70, 30, 20, 1.4, 6);
      fx.ring(e.pos, 40, 26, 4, '#bfeee6');
    });
    hud.call('枠の拍子が乱れた', 'しばらく動けない');
  } else if (e.cue === 'shock') {
    sound.play('zap', { gain: 1.3, at: e.pos });
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * 6.28;
      const r = 4 + Math.random() * 5;
      fx.sparks.emit({ x: x + Math.sin(a) * r, y: 1 + Math.random() * 20, z: z + Math.cos(a) * r, vx: rnd(18), vy: rnd(18), vz: rnd(18), size: 0.6 + Math.random() * 0.8, grow: 0.1, life: 0.15 + Math.random() * 0.35, color: i % 2 ? '#ffe14d' : '#ffffff' });
    }
    fx.light({ x, y: 9, z }, 10);
    rig.shake(0.7 * near);
    hud.call('昇る水を伝って感電した', 'どの枠も動かない');
  } else if (e.cue === 'leap') {
    sound.play('wringDive', { gain: 1.1, at: e.pos });
    spray(30, 16, 14, 1);
  }
}
