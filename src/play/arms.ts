import type { GameEvent } from '../core/events';
import { tieOf } from '../core/arms/thread';
import { pilotType } from '../core/arts';
import { ArmsView } from '../view/arms';
import { rnd, type Handlers, type Scene } from './scene';

const HOT = ['#ffb347', '#fff6d8'];

/** 使い方の違う武器（core/arms/）の、音と火花と揺れ */
export function onArms(s: Scene, view: ArmsView) {
  const { fx, sound, rig, game, player, clock } = s;
  const spark = (p: { x: number; y: number; z: number }, n: number, v: number, size = 0.5, colors = HOT) => {
    for (let i = 0; i < n; i++) fx.sparks.emit({ ...p, vx: rnd(v), vy: Math.random() * v * 0.7, vz: rnd(v), size, grow: 0.2, life: 0.16 + Math.random() * 0.24, color: colors[i % colors.length], gravity: 34 });
  };
  return {
    hook(e) {
      if (e.how === 'throw') {
        s.mech.recoilR = rig.recoilR = 1;
        sound.play('hookThrow', { gain: 0.85 });
        rig.shake(0.16);
        fx.puffs(s.muzzle.armR, 3, 4, 0.9, '#a59a86', 0.4);
      } else if (e.how === 'bite') {
        view.bite();
        sound.play('hookBite', { gain: 1, at: e.pos });
        sound.play('hookReel', { gain: 0.8 });
        rig.shake(0.3);
        rig.kickFov(15);
        clock.stop(0.05);
        spark(e.pos, 18, 20);
        s.mech.crouchVel -= 6;
        if (player.grounded) fx.ring(player.pos, 18, 14, 2.6);
      } else if (e.how === 'clang') {
        sound.play('clash', { gain: 0.5, rate: 0.8, at: e.pos });
        spark(e.pos, 12, 15);
      } else if (e.how === 'short') sound.play('latch', { gain: 0.5, rate: 0.7, at: e.pos });
      else if (e.how === 'home') {
        sound.play('latch', { gain: 0.6, rate: 0.62 });
        s.mech.recoilR = 0.6;
      }
    },
    hatch(e) {
      const at = s.muzzle.armR;
      sound.play('nestPop', { gain: 0.34, rate: 0.9 + ((e.n * 7) % 5) * 0.06 });
      fx.sparks.emit({ x: at.x, y: at.y, z: at.z, size: 1.3, grow: 0.3, life: 0.06, color: '#ffd59a' });
      s.mech.recoilR = Math.max(s.mech.recoilR, 0.5);
      rig.recoilR = Math.max(rig.recoilR, 0.4);
    },
    thread(e) {
      const c = pilotType(game.inv.type).glow;
      if (e.how === 'tie') {
        view.tug();
        sound.play('threadTie', { gain: 0.75, at: e.to });
        for (const p of [e.from, e.to]) spark(p, 8, 11, 0.5, [c, '#ffffff']);
      } else if (e.how === 'pass') {
        const t = tieOf(game);
        const a = t && game.enemies[t.a.enemy].pos;
        view.pass(!a || Math.hypot(a.x - e.from.x, a.z - e.from.z) <= Math.hypot(game.enemies[t.b.enemy].pos.x - e.from.x, game.enemies[t.b.enemy].pos.z - e.from.z), e.amount ?? 0);
        if ((e.amount ?? 0) > 25) {
          sound.play('threadPass', { gain: Math.min(0.5, 0.16 + e.amount! / 500), at: e.to });
          spark(e.to, 4, 9, 0.4, [c, '#ffffff']);
        }
      } else if (e.how === 'cut') sound.play('threadPass', { gain: 0.3, rate: 0.7, at: e.to });
    },
  } satisfies Partial<Handlers>;
}

/** 撃った音と手応え。ここで済ませたら true */
export function armsFire(s: Scene, e: Extract<GameEvent, { type: 'fire' }>): boolean {
  const { game, sound, rig, fx, muzzle } = s;
  const w = game.stats[e.arm];
  if (w.swarm) {
    sound.play('nestOpen', { gain: 0.7 });
    rig.shake(0.1);
    return true;
  }
  if (w.choke) {
    const t = game.tight;
    sound.play(t > 0.9 ? 'chokeTight' : 'chokeWide', { gain: 0.8 });
    rig.shake(0.18 + 0.14 * t);
    rig.punch(1.5 + 2 * t);
    s.mech.recoilR = rig.recoilR = 1;
    fx.light(muzzle.armR, 2);
    const { yaw } = s.player;
    // 開いているときは横へ広い火、絞っているときは前へ細長い火
    for (let i = 0; i < 9; i++) {
      const k = Math.random();
      const wide = 9 * (1 - t) + 1;
      const far = 8 + 34 * t;
      fx.sparks.emit({ x: muzzle.armR.x, y: muzzle.armR.y, z: muzzle.armR.z, vx: Math.sin(yaw) * far * k + rnd(wide), vy: rnd(wide), vz: Math.cos(yaw) * far * k + rnd(wide), size: 1.8 - 0.7 * t, grow: 0.3, life: 0.06 + Math.random() * 0.06, color: i % 2 ? '#ffb54a' : '#fff0c2' });
    }
    return true;
  }
  if (w.thread) {
    sound.play('orb', { gain: 0.5, rate: 1.3 });
    sound.play('threadPass', { gain: 0.3, rate: 1.2 });
    rig.shake(0.1);
    s.mech.recoilL = rig.recoilL = 0.6;
    fx.light(muzzle.armL, 1);
    return true;
  }
  return false;
}
