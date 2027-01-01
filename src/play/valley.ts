import { alive } from '../core/enemy';
import { ahead, duelSpot } from '../core/story';
import type { Painter } from '../view/painter';
import type { Film, StorySet } from '../view/story/film';
import { Field } from './field';
import { burn } from './foes/rival';
import { rnd, type Scene } from './scene';

/** 第2話の舞台。灰の谷で、2機が向き合う */
export function valley(s: Scene, painter: Painter, film: Film): StorySet {
  const f = new Field(s, painter, film);
  const { game, stage, fx, sound } = s;
  const { d, mine } = f;
  const foe = game.enemies[d.foe];
  const escorts = d.escorts.map((i) => game.enemies[i]);
  const view = s.enemies[d.foe];
  const his = (far: number, side: number, y: number) => f.his(foe, far, side, y);
  const mid = ahead(d.at, 12);
  const beside = ahead(d.at, 7, 22);
  let smoke = 0;
  /** こちらの機体を包む煙の、残り秒数 */
  let soot = 0;
  f.onStep = (e) => e === foe && sound.play('step', { gain: 0.8, rate: 0.85, at: foe.pos });
  f.onRush = (e, dir) => e === foe && burn(s, view.mech, dir, 3);
  return {
    scene: stage.scene,
    shots: {
      gate: () => ({ from: mine(-13, 5, 7.5), to: mine(24, -1, 3.6), drift: [0, -0.05, 0], fov: 46 }),
      hounds: () => ({ from: mine(13, 1.5, 1.7), to: mine(24, 9, 3.6), fov: 40 }),
      come: () => ({ from: mine(12, 2.4, 1.9), to: [foe.pos.x, 5.4, foe.pos.z], fov: 30 }),
      foe: () => ({ from: his(9.5, 3, 3.6), to: his(0, 0.2, 6.2), fov: 36 }),
      blade: () => ({ from: his(6.5, -5.5, 1.5), to: his(0.5, -0.6, 4.7), fov: 44 }),
      both: () => ({ from: [beside.x, 4.4, beside.z], to: [mid.x, 4.8, mid.z], fov: 48 }),
      me: () => ({ from: mine(10, -3.4, 3.4), to: mine(0, 0, 6), fov: 38 }),
    },
    cues: {
      come: () => f.send(foe, duelSpot(d, 'near'), 11),
      away: () => {
        sound.play('houndGrowl', { gain: 0.6, rate: 0.9, at: foe.pos });
        escorts.forEach((e, k) => f.send(e, ahead(d.at, 130, (k ? 1 : -1) * 60), 26, true));
      },
      draw: () => {
        view.mech.root.userData.armed = true;
        sound.play('charge', { gain: 0.7, rate: 1.9, at: foe.pos });
        fx.light({ x: foe.pos.x, y: 5, z: foe.pos.z }, 5);
      },
      stop: () => (view.mech.root.userData.armed = false),
      smoke: () => {
        smoke = 1;
        sound.play('liftOff', { gain: 0.8, rate: 0.9, at: foe.pos });
      },
      soot: () => {
        soot = 2.4;
        sound.play('liftOff', { gain: 0.35, rate: 0.7, at: s.player.pos });
      },
      leave: () => {
        sound.play('dash', { gain: 1, rate: 0.85, at: foe.pos });
        f.send(foe, ahead(d.at, 190, 24), 44, true);
        escorts.forEach((e, k) => f.send(e, ahead(d.at, 190, (k ? 1 : -1) * 40), 34, true));
      },
    },
    update: (dt, time) => {
      f.update(dt, time);
      if (smoke && alive(foe, 'core') && foe.mode !== 'dead') {
        smoke += dt * 11;
        for (; smoke > 2; smoke--) {
          const p = ahead({ x: foe.pos.x, z: foe.pos.z, yaw: foe.yaw }, -1.8, rnd(0.8));
          fx.puffs({ x: p.x, y: 7.2, z: p.z }, 1, 1.4, 1.5, '#1f1b1a', 1.8);
          if (Math.random() < 0.4) fx.sparks.emit({ x: p.x, y: 7, z: p.z, vx: rnd(5), vy: 5 + Math.random() * 5, vz: rnd(5), size: 0.4, grow: 0.3, life: 0.5, color: '#ff6a2c', gravity: 22 });
        }
      }
      if (soot > 0) {
        soot -= dt;
        const { x, z } = s.player.pos;
        fx.puffs({ x: x + rnd(3), y: 2 + Math.random() * 6, z: z + rnd(3) }, 1, 1.6, 1.8, '#1f1b1a', 1.8);
      }
      f.settle(dt, time);
    },
    dispose: () => {},
  };
}
