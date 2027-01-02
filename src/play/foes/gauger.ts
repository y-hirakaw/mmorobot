import gauger from '../../data/enemies/gauger.json';
import type { GameEvent } from '../../core/events';
import { gaugeOf, PassView } from '../../view/foes/gauger';
import { rnd, type Scene } from '../scene';
import type { Cue } from './index';

const DUST = '#8b9886';
const HOT = ['#ffb347', '#fff6d8'];
const POST = 17;
const views = new WeakMap<Scene, PassView>();

/** 自機の「引き寄せ腕」と「通し枠」 */
export function gaugeCue(s: Scene, e: Extract<GameEvent, { type: 'gauge' }>) {
  const { fx, sound, rig, clock } = s;
  if (!views.has(s)) views.set(s, new PassView(() => s.game.world));
  const v = views.get(s)!;
  if (!v.parent) s.stage.scene.add(v);
  if (e.how === 'send') {
    s.mech.recoilR = rig.recoilR = 1;
    sound.play('latch', { gain: 0.9, rate: 0.6, at: e.pos });
    sound.play('dash', { gain: 0.5, rate: 0.7, at: e.pos });
    fx.ring(e.pos, 10, 10, 1.6, DUST);
    return;
  }
  s.mech.recoilL = rig.recoilL = 1;
  sound.play('latch', { gain: 1, rate: 0.5, at: e.pos });
  sound.play('servo', { gain: 0.8, rate: 1.3, at: s.player.pos });
  // 腕の先から、つかんだ所まで張った筒。引いている間、毎コマ引き直す
  for (let i = 0; i < 26; i++) clock.after(i / 48, () => {
    const foe = s.enemies[e.enemy!];
    if (!foe || foe.enemy.mode === 'dead') return;
    const at = foe.mech.parts[e.part!].getWorldPosition(s.muzzle.armL.clone());
    const from = s.muzzle.armL;
    for (let n = 1; n < 12; n++) fx.sparks.emit({ x: from.x + (at.x - from.x) * n / 12, y: from.y + (at.y - from.y) * n / 12, z: from.z + (at.z - from.z) * n / 12, size: 0.75, grow: 0, life: 0.05, color: n % 2 ? '#e08a34' : '#dfe6cf' });
  });
  fx.hit(e.pos, { x: 0, y: 0, z: 0 }, true);
  rig.shake(0.25);
}

/** 検め手。枠の板が下りる、走り出す、腕が伸びて閉じる、帯が走る、空振りして止まる */
export function cue(s: Scene, e: Cue) {
  const { fx, sound, rig, clock } = s;
  const { mech, enemy } = s.enemies[e.enemy];
  const g = gaugeOf(mech);
  Object.assign(g, { mem: enemy.mem, me: s.player.pos, camera: rig.camera });
  const near = s.near(e.pos);
  const { x, y, z } = e.pos;
  const spark = (px: number, py: number, pz: number, n: number, v: number) => {
    for (let i = 0; i < n; i++) fx.sparks.emit({ x: px + rnd(0.8), y: py, z: pz + rnd(0.8), vx: rnd(v), vy: Math.random() * v * 0.7, vz: rnd(v), size: 0.5, grow: 0.2, life: 0.3, color: HOT[i % 2], gravity: 34 });
  };
  if (e.cue === 'roll') {
    sound.play('servo', { gain: 0.9, rate: 0.55, at: e.pos });
    for (const q of [-1, 1]) spark(q * POST, 0.5, z, 8, 12);
  } else if (e.cue === 'frame') {
    // 板が1段ずつ噛み合う音。止まってから走り出す
    for (const [t, r] of [[0.02, 0.5], [0.16, 0.6], [0.3, 0.45]]) clock.after(t, () => sound.play('latch', { gain: 0.9, rate: r, at: { x, y: 12, z } }));
    clock.after(0.3, () => {
      sound.play('thud', { gain: 0.7, rate: 0.8, at: e.pos });
      for (const q of [-1, 1]) fx.puffs({ x: q * 19, y: 0.6, z }, 2, 3, 1.6, DUST, 0.7);
    });
  } else if (e.cue === 'send') {
    sound.play('dash', { gain: 1, rate: 0.5, at: e.pos });
    rig.shake(0.3 * near);
    for (const q of [-1, 1]) spark(q * 20, 0.6, z, 14, 18);
  } else if (e.cue === 'pass') {
    sound.play('dash', { gain: 0.6, rate: 1.1, at: e.pos });
    rig.shake(0.22);
    fx.ring({ x, y: 0, z }, 8, 12, 1.4, DUST);
  } else if (e.cue === 'bump') {
    sound.slam(e.pos);
    sound.play('clash', { gain: 0.7, rate: 0.6, at: e.pos });
    rig.shake(0.6);
    spark(x, y + 5, z, 20, 20);
  } else if (e.cue === 'fold') {
    sound.play('thud', { gain: 0.4, rate: 0.7, at: e.pos });
  } else if (e.cue === 'reach') {
    sound.play('servo', { gain: 1, rate: 0.8, at: e.pos });
    for (const q of [-1, 1]) spark(q * POST, 13, enemy.pos.z, 6, 9);
  } else if (e.cue === 'set') {
    for (const q of [-1, 1]) {
      sound.play('latch', { gain: 0.9, rate: 0.7, at: { x: q * 18, y: 5, z } });
      spark(q * 18, y + 5, z, 6, 9);
    }
  } else if (e.cue === 'grab') {
    clock.after(0.06, () => {
      sound.play('clash', { gain: 0.8, rate: 0.5, at: { x: 0, y: y + 5, z } });
      sound.slam(e.pos);
      rig.shake(0.4 * near);
      spark(0, y + 5, z, 16, 16);
      fx.ring({ x: 0, y: 0, z }, 12, 12, 2, DUST);
    });
  } else if (e.cue === 'caught') {
    rig.punch(7);
  } else if (e.cue === 'stir') {
    sound.play('charge', { gain: 0.7, rate: 0.6, at: e.pos });
    for (const t of [0.1, 0.4, 0.7]) clock.after(t * e.size!, () => sound.play('latch', { gain: 0.6, rate: 0.7 + t, at: { x: -POST, y: 5, z } }));
  } else if (e.cue === 'rush') {
    sound.play('dash', { gain: 1, rate: 0.42, at: e.pos });
    for (let t = 0; t < e.size!; t += 0.45) clock.after(t, () => enemy.mem.f && sound.play('servo', { gain: 0.6, rate: 1.5, at: s.player.pos }));
    for (let i = 0; i < e.size! * 18; i++) clock.after(i / 18, () => enemy.mem.f && fx.puffs({ x: rnd(6.5), y: 0.4, z: s.player.pos.z + rnd(26) }, 1, 1.5, 1.1, DUST, 0.45));
    rig.shake(0.3 * near);
  } else if (e.cue === 'crash') {
    sound.slam(e.pos);
    sound.play('clash', { gain: 0.7, rate: 0.55, at: e.pos });
    rig.shake(0.7);
    spark(x, 4, z, 24, 20);
  } else if (e.cue === 'calm') {
    sound.play('thud', { gain: 0.5, rate: 0.6, at: e.pos });
  } else if (e.cue === 'dry') {
    // もいだ部位の番。残った所だけが動いて、何も出てこない
    g.dry = { kind: e.size!, left: 1.6 };
    const at = [{ x: -8.6, y: 16, z }, { x: POST, y: 13, z }, { x: -POST, y: 5, z }][e.size!];
    for (const t of [0, 0.3, 0.55, 0.9, 1.3]) clock.after(t, () => {
      if (enemy.mode === 'dead') return;
      sound.play('latch', { gain: 0.9, rate: 1.1 - t * 0.35, at });
      spark(at.x, at.y, at.z, 10, 12);
    });
  } else if (e.cue === 'ease') {
    sound.play('thud', { gain: 0.5, rate: 0.9, at: e.pos });
    const long = e.size! >= gauger.special.breath;
    for (const q of [-1, 1]) fx.puffs({ x: q * POST, y: 0.8, z }, long ? 7 : 2, long ? 6 : 3, long ? 2.4 : 1.5, '#a9b39c', long ? 0.85 : 0.6);
    // 長い休み。回っていた物が止まり、胴が下りてくる。ここが攻めどきだと、音と姿で分かるようにする
    if (long) for (const [t, r] of [[0.1, 0.8], [0.45, 0.62], [0.8, 0.5]]) clock.after(t, () => enemy.mode !== 'dead' && sound.play('servo', { gain: 0.8, rate: r, at: e.pos }));
  }
}
