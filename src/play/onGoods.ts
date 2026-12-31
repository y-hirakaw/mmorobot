import { chipLines } from '../core/describe';
import { STEPS } from '../core/guide';
import { chipDef, itemDef, type Cargo } from '../core/inventory';
import { matName, matTotal } from '../core/materials';
import { supplyDef, supplyIds } from '../core/supplies';
import { mapDef } from '../core/world';
import { track, trackOnce } from '../track';
import type { Handlers, Scene } from './scene';

const cargoText = (c: Cargo) =>
  [matTotal(c.mats) ? `素材 ${matTotal(c.mats)}` : '', c.parts.length ? `部品 ${c.parts.length}` : '', c.chips.length ? `チップ ${c.chips.length}` : '', supplyIds(c.supplies).length ? '消耗品' : '', c.hand ? itemDef(c.hand.item).name : ''].filter(Boolean).join('・');

/** 落とし物、荷物、移動、成長の知らせ */
export function onGoods(s: Scene) {
  const { game, player, fx, sound, hud, nums, lootView, clock } = s;
  return {
    story(e) {
      s.tell(e.id);
    },
    duelWord(e) {
      hud.call(`「${e.text}」`, '？？？');
    },
    duelEnd(e) {
      track('duel_end', { how: e.how, torn: e.torn });
      s.tell('valleyEnd', [e.how, ...(e.torn ? ['torn' as const] : [])]);
    },
    gateAsk(e) {
      s.askGate(e.to);
    },
    cleared(e) {
      track('dungeon_clear', { map: e.map });
      clock.after(2.4, () => hud.call(`${mapDef(e.map).name} 制圧`, 'ダンジョンを出るまで、主は戻らない'));
      s.save();
    },
    enterShop(e) {
      sound.tick();
      s.openShop(e.shop);
    },
    swap() {
      s.board();
    },
    climb() {
      s.rig.glideFrom(s.walker.root.position);
      sound.play('servo', { gain: 0.5 });
    },
    foot(e) {
      sound.play('servo', { gain: 0.7, rate: e.on ? 1 : 0.8 });
      s.rig.glideFrom(e.on ? s.mech.root.position : s.walker.root.position, e.on ? undefined : s.facing());
      if (e.on) s.meetSelf();
      else {
        s.mech.crouchVel += 5;
        track('mech_walked');
      }
    },
    levelUp(e) {
      sound.levelUp();
      hud.call(`${game.inv.name} Lv ${e.level}`, '能力値に3点振れる。スキルの1点は街で');
      s.save();
    },
    guide(e) {
      // できた段の名前で送る。どの段でやめた人が多いかを見る
      track(`guide_${STEPS[(e.step ? STEPS.indexOf(e.step) : STEPS.length) - 1]}`);
      s.showGuide();
      sound.guide(!e.step);
      if (!e.step) hud.call('これで一人前', '腕を担いだら、また狩りに出よう。設定から感想を送れます');
      s.save();
    },
    loot(e) {
      if (e.loot.kind === 'part' && e.loot.part.item === game.inv.want) {
        // 狙っていた物。ほかの音や知らせに埋もれないよう、時間をゆるめて金色の光を立てる
        const { pos } = e.loot;
        sound.wanted();
        hud.call('ほしい物が出た！', itemDef(e.loot.part.item).name);
        clock.slow(1.1);
        fx.light({ ...pos, y: pos.y + 4 }, 9);
        fx.ring(pos, 34, 16, 2.6, '#ffd34d');
        for (let i = 0; i < 130; i++) {
          const a = Math.random() * Math.PI * 2;
          const v = 4 + Math.random() * 15;
          fx.sparks.emit({ ...pos, y: pos.y + 0.6, vx: Math.sin(a) * v, vy: 14 + Math.random() * 38, vz: Math.cos(a) * v, size: 0.5 + Math.random() * 0.6, grow: 0.2, life: 0.8 + Math.random() * 0.9, color: i % 3 ? '#ffd34d' : '#fffbe0', gravity: 26 });
        }
        return;
      }
      if (e.loot.kind === 'part' || e.loot.kind === 'chip') sound.drop(e.loot.kind, e.loot.pos);
      if (e.loot.kind === 'chip') {
        const { pos } = e.loot;
        hud.call('ICチップが出た', chipDef(e.loot.chip).name);
        clock.slow(0.5);
        fx.light({ ...pos, y: pos.y + 3 }, 6);
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * Math.PI * 2;
          fx.sparks.emit({ ...pos, y: pos.y + 0.5, vx: Math.sin(a) * 13, vy: 8 + Math.random() * 26, vz: Math.cos(a) * 13, size: 0.6, grow: 0.2, life: 0.5 + Math.random() * 0.6, color: i % 3 ? '#4fe3ff' : '#ffffff', gravity: 22 });
        }
      }
    },
    pickup(e) {
      const l = e.loot;
      sound.pick(l.kind);
      // 手に入ったら、狙いの印を外す
      if (l.kind === 'part' && l.part.item === game.inv.want) {
        game.inv.want = null;
        track('want_got', { item: l.part.item });
      }
      if (l.kind === 'mat') hud.note(`${matName(l.mat)} ×${l.amount}`);
      else if (l.kind === 'part') hud.note(`部品 ${itemDef(l.part.item).name}${l.part.roll ? ` +${Math.round(l.part.roll * 100)}%` : ''}`, 'part');
      else if (l.kind === 'supply') hud.note(supplyDef(l.supply).name, 'part');
      else hud.call(chipDef(l.chip).name, chipLines(l.chip).join('、'));
      s.save();
    },
    carry(e) {
      s.showCarry();
      if (e.item) hud.call(`${itemDef(e.item).name}を抱えた`, `${itemDef(e.item).weight} t。左腕の武器は使えない`);
      s.save();
    },
    cargoFull() {
      sound.deny();
      hud.call('収納がいっぱい', '部品は、あと1つだけ手で持てる');
    },
    built() {
      sound.breakOff();
      fx.ring(player.pos, 40, 22, 3);
      lootView.load(game.world, true);
      hud.call('帰還ポイントを建てた', '街といつでも行き来できる');
      s.save();
    },
    travel(e) {
      trackOnce(`visit_${e.map}`);
      s.enter();
      nums.clear();
      sound.travel();
      hud.call(mapDef(e.map).name);
      s.save();
    },
    supply(e) {
      const d = supplyDef(e.id);
      sound.supply(!!d.heal);
      hud.note(`${d.name} 残り${game.inv.cargo.supplies[e.id] ?? 0}`);
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * Math.PI * 2;
        fx.sparks.emit({ x: player.pos.x + Math.sin(a) * 2.4, y: player.pos.y + 1 + Math.random() * 6, z: player.pos.z + Math.cos(a) * 2.4, vx: 0, vy: 5 + Math.random() * 6, vz: 0, size: 0.45, grow: 0.2, life: 0.4 + Math.random() * 0.4, color: d.heal ? '#ffd79a' : '#7ff2d8' });
      }
      s.save();
    },
    cargoLost(e) {
      if (cargoText(e.cargo)) hud.note(`失った ${cargoText(e.cargo)}`);
      s.showCarry();
      s.save();
    },
    playerSpawn() {
      s.refit();
    },
    repaired() {
      s.refit();
    },
  } satisfies Partial<Handlers>;
}
