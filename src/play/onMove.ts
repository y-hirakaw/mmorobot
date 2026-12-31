import { artDef } from '../core/arts';
import type { Stroke } from '../view/blade';
import type { Handlers, Scene } from './scene';

/** 縮地の刃 */
const RUSH: Stroke = { move: 'rise', side: 'R', color: 'art', span: [1.4, 7.9], art: true };

/** 自機の動きと術と斬撃に、揺れと音と煙を付ける */
export function onMove(s: Scene) {
  const { game, player, fx, rig, sound, fencer, artView, clock } = s;
  return {
    dash() {
      rig.kickFov(13);
      rig.shake(0.22);
      sound.dash();
      if (player.grounded) fx.ring(player.pos, 12, 13, 2.2);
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
      artView.cast(e.art, e.pos, e.radius, player.pos);
      sound.art(e.art, e.pos);
      rig.shake(school === '重' ? 0.3 : 0.12);
      if (e.art === 'rush') {
        rig.kickFov(16);
        fencer.ready(RUSH);
      }
      if (e.art === 'blaze' || e.art === 'cross') {
        // 実際に持っている刃で斬る。右手の剣を優先する
        const right = !!game.stats.armR.melee;
        rig.kickFov(14);
        fencer.ready({ move: 'sweep', side: right ? 'R' : 'L', color: e.art === 'cross' ? 'ice' : 'fire', span: right ? [1, 7.4] : [2.2, 6.4] });
      }
      if (e.art === 'drop' && player.vel.y > 5) fx.ring(player.pos, 20, 14, 2.6);
      if (e.art === 'press') rig.punch(6);
      s.mech.crouchVel += 5;
    },
    castFail() {
      sound.deny();
    },
    quake(e) {
      artView.quake(e.pos, e.radius);
      rig.shake(0.7);
      clock.stop(0.05);
    },
    slash(e) {
      if (e.by === 'rush' || e.by === 'blaze' || e.by === 'cross') {
        fencer.strike(s.mech, true);
        sound.slash(e.pos);
        clock.stop(0.07);
      }
      // 群れを剣で薙いだとき、煙で切り口が隠れないようにする
      fx.hit(e.pos, e.dir, e.by === 'armL');
      // 槌は、倒しきらなくても当たった所から火花が扇に散る
      if (e.by === 'armL' && game.stats.armL.melee?.blunt) s.crushed.shower(e.pos, 0.6, 46, 0.8);
      s.enemies[e.enemy].hit(game.lock.part, true);
      s.enemies[e.enemy].wound(game.lock.part, e.pos, e.dir, 60);
    },
    swing(e) {
      const heavy = e.arm === 'armL';
      fencer.ready({ move: e.move as Stroke['move'], side: heavy ? 'L' : 'R', color: game.casting.enchant?.attr ?? (heavy ? 'heavy' : 'steel'), span: game.stats[e.arm].melee?.span ?? (heavy ? [2.6, 5.4] : [1, 6.2]), wind: e.time });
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
