import { wringOf } from '../../view/foes/wringer';
import { rnd, type Scene } from '../scene';
import type { Cue } from './index';

/** 絞り。水を吸う、圧し縮める、刃で薙ぐ、水の塊の中を走る */
export function cue(s: Scene, e: Cue) {
  const { fx, sound, rig, hud } = s;
  const { mech, enemy } = s.enemies[e.enemy];
  const w = wringOf(mech);
  w.mem = enemy.mem;
  const near = s.near(e.pos);
  /** 面から外へ噴き出す水 */
  const gush = (n: number, force: number, size = 0.7) => {
    const { x = 0, z = 0 } = e.to ?? {};
    for (let i = 0; i < n; i++) fx.sparks.emit({ x: e.pos.x + rnd(z ? 3 : 0.5), y: e.pos.y + rnd(3), z: e.pos.z + rnd(x ? 3 : 0.5), vx: x * force * Math.random() + rnd(force * 0.5), vy: 3 + Math.random() * force * 0.7, vz: z * force * Math.random() + rnd(force * 0.5), size: size * (0.5 + Math.random()), grow: 0.5, life: 0.35 + Math.random() * 0.45, color: i % 3 ? '#a6ebe2' : '#f4fffc', gravity: 34 });
  };
  if (e.cue === 'draw') w.draw(e.size!);
  else if (e.cue === 'press') {
    Object.assign(w.at, e.pos);
    w.press(e.size!);
    sound.play('wringPress', { gain: 1.1, at: e.pos });
    // 重くなって床へ落ちる
    fx.ring(e.pos, 14, 9, 2);
    mech.crouchVel += 5;
    rig.shake(0.35 * near);
  } else if (e.cue === 'cut') {
    w.cut();
    sound.play('wringCut', { gain: 1.25, at: e.pos });
    rig.shake(0.4 * near);
  } else if (e.cue === 'spray') fx.splash(e.pos, 3, 11);
  else if (e.cue === 'ease') w.ease();
  else if (e.cue === 'burst') {
    w.burst();
    sound.play('wringBurst', { gain: 1.3, at: e.pos });
    gush(70, 34, 1);
    fx.ring(e.pos, 30, 16, 3.2, '#bfeee6');
    rig.shake(0.7 * near);
    rig.punch(5 * near);
    hud.call('水が噴き出した', '圧が抜けて、立て直せない');
  } else if (e.cue === 'freeze') {
    sound.play('latch', { gain: 0.9, rate: 1.7, at: e.pos });
    hud.note('水が凍って、縮められない');
  } else if (e.cue === 'thaw') gush(10, 6, 0.4);
  else if (e.cue === 'shock') {
    w.burst();
    sound.play('zap', { gain: 1.2, at: e.pos });
    sound.play('wringBurst', { gain: e.size! > 1 ? 1.2 : 0.7, rate: 1.15, at: e.pos });
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * 6.3;
      const r = 3 + Math.random() * 4;
      fx.sparks.emit({ x: e.pos.x + Math.sin(a) * r, y: e.pos.y + 1 + Math.random() * 8, z: e.pos.z + Math.cos(a) * r, vx: rnd(16), vy: rnd(16), vz: rnd(16), size: 0.5 + Math.random() * 0.7, grow: 0.1, life: 0.12 + Math.random() * 0.3, color: i % 2 ? '#ffe14d' : '#ffffff' });
    }
    fx.light({ ...e.pos, y: 6 }, 6);
    rig.shake(0.5 * near);
    hud.call(e.size! > 1 ? '水の中で感電した' : '水を伝って全身に回った', e.size! > 1 ? '塊から弾き出された' : 'どの板も動かない');
  } else if (e.cue === 'spill') {
    w.press(e.size!);
    sound.play('wringPress', { gain: 0.8, rate: 1.3, at: e.pos });
  } else if (e.cue === 'dive') {
    sound.play('wringDive', { gain: 1.1, at: e.pos });
    gush(40, 18);
    fx.splash({ ...e.pos, y: 4 }, 8, 14);
  } else if (e.cue === 'wake') {
    // 壁の面に、白い航跡が立つ
    gush(4, 9, 0.8);
    const { x = 0, z = 0 } = e.to!;
    for (let i = 0; i < 4; i++) fx.sparks.emit({ x: e.pos.x + x * 0.5 + rnd(z ? 2 : 0), y: e.pos.y + rnd(2.6), z: e.pos.z + z * 0.5 + rnd(x ? 2 : 0), vx: x, vy: -1.5, vz: z, size: 1.5 + Math.random() * 1.3, grow: 0.25, life: 0.5 + Math.random() * 0.5, color: i % 2 ? '#e9fffb' : '#b5f0e8' });
    if (Math.random() < 0.2) sound.play('wringDive', { gain: 0.25, rate: 1.7, at: e.pos });
  } else if (e.cue === 'bulge') {
    sound.play('wringPress', { gain: 0.9, rate: 1.25, at: e.pos });
    for (let i = 0; i < 9; i++) s.clock.after(i * (e.size! / 9), () => {
      gush(8 + i * 3, 8 + i * 2, 1.1);
      // 出る所の面に、だんだん広がる白い輪が浮く
      const { x = 0, z = 0 } = e.to!;
      for (let n = 0; n < 14; n++) {
        const a = (n / 14) * Math.PI * 2;
        const r = 2 + i * 0.5;
        fx.sparks.emit({ x: e.pos.x + x * 0.6 + Math.sin(a) * r * Math.abs(z), y: e.pos.y + Math.cos(a) * r, z: e.pos.z + z * 0.6 + Math.sin(a) * r * Math.abs(x), size: 1.5, grow: 0.3, life: 0.28, color: '#f4fffc' });
      }
    });
  } else if (e.cue === 'leap') {
    sound.play('wringDive', { gain: 1.3, rate: 0.85, at: e.pos });
    gush(60, 30, 1);
    rig.shake(0.5 * near);
  }
}
