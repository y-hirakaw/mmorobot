import { artDef } from '../core/arts';
import { isKanade } from '../core/kanade';
import { isStarArt } from '../core/mikaboshi';
import { starCast, starCue } from './mikaboshi';
import { kanadeCast, kanadeCue, kanadeSlash } from './kanade';
import type { Stroke } from '../view/blade';
import { hueOf } from '../view/arms/hue';
import * as THREE from 'three';
import { rnd, type Handlers, type Scene } from './scene';

let warned = 0;
/** 縮地の刃 */
const RUSH: Stroke = { move: 'rise', side: 'R', color: 'art', span: [1.4, 7.9], art: true };

/** 自機の動きと術と斬撃に、揺れと音と煙を付ける */
export function onMove(s: Scene) {
  const great = () => game.stats.armR.melee?.great;
  /** 大剣を持っているときは、スキルの斬撃も加速器を噴かして大剣で振る */
  const GREAT: Stroke = { move: 'mow', side: 'R', color: 'burner', span: [2.2, 11.2], jets: true };
  const { game, player, fx, rig, sound, fencer, artView, clock } = s;
  return {
    dash() {
      rig.kickFov(13);
      rig.shake(0.22);
      sound.dash();
      if (player.grounded) fx.ring(player.pos, 12, 13, 2.2);
    },
    about() {
      sound.play('servo', { gain: 0.8, rate: 1.25 });
      rig.kickFov(7);
      rig.shake(0.12);
      s.mech.crouchVel += 5;
      if (player.grounded) fx.ring(player.pos, 12, 9, 2);
    },
    through(e) {
      // 崩れる音と土煙、飛ぶ壁板は blockDown が出す。ここでは、細かい破片を左右と後ろへ流し、前をふさがない
      if (!e.broke) {
        s.stage.dent(e.block, e.pos, e.weak);
        s.debris.chips(e.pos, e.dir, '#7d745c', 5, 0.9);
        fx.puffs(e.pos, 4, 7, 2.2, '#948b74', 0.9);
      }
      for (let i = 0; i < 44; i++) {
        const side = (i % 2 ? 1 : -1) * (7 + Math.random() * 20);
        const back = 2 + Math.random() * 12;
        fx.smoke.emit({
          x: e.pos.x + e.dir.z * rnd(4), y: e.pos.y + rnd(4.5), z: e.pos.z - e.dir.x * rnd(4),
          vx: e.dir.z * side - e.dir.x * back, vy: 2 + Math.random() * 12, vz: -e.dir.x * side - e.dir.z * back,
          size: 0.3 + Math.random() * 0.5, grow: 1, life: 0.45 + Math.random() * 0.5, color: ['#a2957a', '#6f6a58', '#c9bd9c'][i % 3], alpha: 1, gravity: 30,
        });
      }
      sound.thud(true, e.pos);
      rig.shake(e.broke ? 0.45 : 0.35);
      rig.punch(e.broke ? 4 : 9);
      s.mech.crouchVel += e.broke ? 4 : 9;
    },
    blink(e) {
      artView.blink(e.from, e.to);
      sound.blink();
      rig.kickFov(24);
      rig.shake(0.35);
      if (player.grounded) fx.ring(e.from, 22, 15, 2.6);
    },
    land(e) {
      if (e.slam) {
        // 浮揚なしの着地。地面が割れるほどの重さで落ちる
        rig.punch(24 + e.impact * 14);
        rig.shake(0.55 + e.impact * 0.45);
        sound.slam();
        s.mech.crouchVel += 20;
        fx.ring(player.pos, 44, 24, 4);
        fx.ring(player.pos, 16, 9, 3, '#5f5746');
        return;
      }
      rig.punch(4 + e.impact * 17);
      rig.shake(e.impact * 0.75);
      sound.land(e.impact);
      s.mech.crouchVel += 6 + e.impact * 15;
      fx.ring(player.pos, 8 + Math.round(e.impact * 24), 8 + e.impact * 16, 2.4);
    },
    overheat() {
      sound.liftOff();
      rig.punch(player.grounded ? 13 : 5);
      rig.shake(0.35);
      if (player.grounded) {
        s.mech.crouchVel += 13;
        fx.ring(player.pos, 18, 13, 2.8);
      }
    },
    liftBack() {
      sound.liftOn();
      rig.punch(-6);
      s.mech.crouchVel -= 5;
      for (let i = 0; i < 26; i++) s.mote(5);
    },
    cast(e) {
      const { school } = artDef(e.art);
      // カナデとミカボシは、残像と輪、星と敵のひしゃげが主役なので、足元の陣は出さない
      if (!isKanade(e.art) && !isStarArt(e.art)) artView.cast(e.art, e.pos, e.radius, player.pos);
      sound.art(e.art, e.pos);
      rig.shake(school === '重' ? 0.3 : 0.12);
      if (isKanade(e.art)) kanadeCast(s, e);
      if (isStarArt(e.art)) starCast(s, e);
      if (e.art === 'rush') {
        rig.kickFov(16);
        fencer.ready(great() ? GREAT : RUSH);
        if (great()) sound.greatWind();
      }
      if (e.art === 'blaze' || e.art === 'cross') {
        // 実際に持っている刃で斬る。右手の剣を優先する
        const right = !!game.stats.armR.melee;
        rig.kickFov(14);
        if (great()) {
          sound.greatWind();
          fencer.ready({ ...GREAT, color: e.art === 'cross' ? 'ice' : 'fire' });
        } else fencer.ready({ move: 'sweep', side: right ? 'R' : 'L', color: e.art === 'cross' ? 'ice' : 'fire', span: right ? [1, 7.4] : [2.2, 6.4] });
      }
      if (e.art === 'drop' && player.vel.y > 5) fx.ring(player.pos, 20, 14, 2.6);
      if (e.art === 'press') rig.punch(6);
      s.mech.crouchVel += 5;
    },
    kanade: (e) => kanadeCue(s, e),
    mikaboshi: (e) => starCue(s, e),
    castFail() {
      sound.deny();
    },
    quake(e) {
      artView.quake(e.pos, e.radius);
      rig.shake(0.7);
      clock.stop(0.05);
    },
    slash(e) {
      if (e.by === 'chainRush' || e.by === 'rondo' || e.by === 'rush' || e.by === 'blaze' || e.by === 'cross') {
        fencer.strike(s.mech, true);
        if (e.by === 'chainRush') kanadeSlash(s, e.pos, e.dir);
        sound.slash(e.pos);
        clock.stop(e.by === 'chainRush' || e.by === 'rondo' ? 0.05 : 0.07);
      }
      // 群れを剣で薙いだとき、煙で切り口が隠れないようにする
      fx.hit(e.pos, e.dir, e.by === 'armL', e.by === 'armR' || e.by === 'armL' ? hueOf(game.stats[e.by]) : null);
      // 槌は、倒しきらなくても当たった所から火花が扇に散る
      if (e.by === 'armL' && game.stats.armL.melee?.blunt) s.crushed.shower(e.pos, 0.6, 46, 0.8);
      s.enemies[e.enemy].hit(s.ensemble && e.enemy !== game.lock.enemy ? 'core' : game.lock.part, true);
      s.enemies[e.enemy].wound(game.lock.part, e.pos, e.dir, 60);
    },
    strain(e) {
      // 肩とひじから火花が散り、腕の装甲が割れる
      const { fore, shoulder } = s.mech.arms!.R;
      for (const o of [shoulder, fore]) {
        const p = o.getWorldPosition(new THREE.Vector3());
        for (let i = 0; i < 9; i++) fx.sparks.emit({ x: p.x, y: p.y, z: p.z, vx: rnd(9), vy: 2 + Math.random() * 8, vz: rnd(9), size: 0.4, grow: 0.2, life: 0.45, color: i % 3 ? '#ffb45a' : '#fff0c0', gravity: 26 });
        fx.puffs(p, 2, 1, 0.8, '#3a3632', 1);
      }
      const at = fore.getWorldPosition(new THREE.Vector3());
      s.wounds.strike({ x: at.x + rnd(0.6) - Math.sin(player.yaw) * 6, y: at.y + rnd(0.8), z: at.z + rnd(0.6) - Math.cos(player.yaw) * 6 }, { x: Math.sin(player.yaw), y: 0, z: Math.cos(player.yaw) }, 0.7, s.mech.parts.armR);
      sound.strain(false);
      rig.punch(16);
      rig.shake(0.4);
      s.mech.crouchVel += 12;
      fx.ring({ x: player.pos.x + Math.sin(player.yaw) * 8, y: player.pos.y, z: player.pos.z + Math.cos(player.yaw) * 8 }, 14, 9, 2.6);
      if (performance.now() - warned > 6000) s.hud.note(`大剣が重すぎる　腕に ${Math.round(e.damage)}`, 'bad');
      warned = performance.now();
    },
    swing(e) {
      if (great()) {
        fencer.ready({ ...GREAT, move: e.move as Stroke['move'], color: e.tired ? 'steel' : game.casting.enchant?.attr ?? 'burner', wind: e.time, jets: !e.tired, tired: e.tired });
        if (e.tired) return sound.strain(true);
        sound.greatWind();
        if (e.move === 'leap' && player.grounded) fx.ring(player.pos, 24, 15, 2.8);
        if (player.dashTime > 0) rig.kickFov(12);
        return;
      }
      const heavy = e.arm === 'armL';
      fencer.ready({ move: e.move as Stroke['move'], side: heavy ? 'L' : 'R', color: game.casting.enchant?.attr ?? (heavy ? 'heavy' : 'steel'), span: game.stats[e.arm].melee?.span ?? (heavy ? [2.6, 5.4] : [1, 6.2]), wind: e.time, hue: game.casting.enchant ? null : hueOf(game.stats[e.arm]) });
      if (e.move === 'leap') {
        // 地面を蹴って跳ぶ
        if (player.grounded) fx.ring(player.pos, 20, 14, 2.8);
        sound.dash();
        s.mech.crouchVel += 9;
      }
      if (player.dashTime > 0) rig.kickFov(8);
    },
    swingHit(e) {
      const heavy = e.arm === 'armL';
      const { last } = e;
      if (great()) {
        fencer.strike(s.mech, e.hits > 0);
        if (e.tired) return;
        sound.greatSwing(e.hits > 0, e.move === 'quake');
        rig.shake(e.move === 'quake' ? 0.65 : e.hits ? 0.5 : 0.2);
        if (e.move === 'quake') {
          rig.punch(10);
          s.mech.crouchVel += 10;
          fx.ring({ x: player.pos.x + Math.sin(player.yaw) * 10, y: player.pos.y, z: player.pos.z + Math.cos(player.yaw) * 10 }, 26, 16, 3);
        }
        if (e.hits) clock.stop(0.12);
        return;
      }
      fencer.strike(s.mech, e.hits > 0);
      // 真っ二つにしたときは、当たる音の代わりに断ち切る音（onFight の cutDown）を鳴らす
      const { blunt } = game.stats[e.arm].melee ?? {};
      if (blunt && e.hits && !s.severed.size) sound.bash(e.move === 'bash');
      else sound.swing(heavy, e.hits > 0 && !s.severed.size, e.move === 'chop' && !e.hits);
      if (e.move === 'chop') {
        // 空振りしても、斧は地面を叩く
        rig.shake(0.5);
        rig.punch(8);
        s.mech.crouchVel += 10;
        fx.ring({ x: player.pos.x + Math.sin(player.yaw) * 7, y: player.pos.y, z: player.pos.z + Math.cos(player.yaw) * 7 }, 16, 11, 2.6);
      } else if (e.hits) rig.shake(heavy ? 0.45 : last ? 0.35 : 0.2);
      if (e.hits) clock.stop(heavy ? 0.13 : last ? 0.09 : 0.05);
    },
  } satisfies Partial<Handlers>;
}
