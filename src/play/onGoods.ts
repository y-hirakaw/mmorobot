import * as THREE from 'three';
import { mayAscend } from '../core/ascend';
import { chipLines } from '../core/describe';
import { STEPS } from '../core/guide';
import { chipDef, itemDef, type Cargo } from '../core/inventory';
import { matName, matTotal } from '../core/materials';
import { outdone } from '../core/storage';
import { lapGain, laps, mayLap } from '../core/streak';
import { supplyDef, supplyIds } from '../core/supplies';
import { mapDef } from '../core/world';
import { tr } from '../i18n';
import { track, trackOnce } from '../track';
import type { Handlers, Scene } from './scene';

const percent = (roll: number) => `+${Math.round(roll * 100)}%`;
const cargoText = (c: Cargo) =>
  [matTotal(c.mats) ? `素材 ${matTotal(c.mats)}` : '', c.parts.length ? `部品 ${c.parts.length}` : '', c.chips.length ? `チップ ${c.chips.length}` : '', supplyIds(c.supplies).length ? '消耗品' : '', c.hand ? itemDef(c.hand.item).name : ''].filter(Boolean).join('・');

/** 落とし物、荷物、移動、成長の知らせ */
export function onGoods(s: Scene) {
  const { game, player, fx, sound, hud, nums, lootView, clock } = s;
  /** 周の数を最後に見せた時の数。開き直した時に、また見せない */
  let lapShown = laps(game.inv);
  /** 上位タイプになる条件がそろったことを、落とし物の知らせが済んだころに出す */
  const tellPath = () => clock.after(3, () => hud.note('中央の塔で、上位タイプになれる', 'part'));
  return {
    story(e) {
      s.tell(e.id);
    },
    duelWord(e) {
      // かっこの中は、文ごと訳す。かっこと一緒に渡すと、読点で切れて訳せない
      const text = tr(e.text);
      hud.call(text === e.text ? `「${text}」` : `"${text}"`, e.who, true, e.text);
    },
    duelAid(e) {
      // 一緒に戦う人の1発。見えている銃口から、弾道に残る光を引く
      const { mech } = s.enemies[e.by];
      const p = mech.muzzleR.getWorldPosition(new THREE.Vector3());
      const d = new THREE.Vector3(e.to.x - p.x, e.to.y - p.y, e.to.z - p.z);
      const n = Math.ceil(d.length() / 1.6);
      sound.play('sniperShot', { gain: e.last ? 1.1 : 0.55, rate: 1.1, at: p });
      mech.recoilR = 1;
      fx.light(p, 4);
      for (let i = 0; i < n; i++) fx.sparks.emit({ x: p.x + (d.x * i) / n, y: p.y + (d.y * i) / n, z: p.z + (d.z * i) / n, size: e.last ? 1.1 : 0.7, grow: 0.1, life: 0.1 + 0.12 * (i / n), color: i % 3 ? '#8ff5c0' : '#f4fff4' });
      d.normalize();
      fx.hit(e.to, { x: d.x, y: d.y, z: d.z }, e.last);
    },
    duelEnd(e) {
      track('duel_end', { how: e.how, torn: e.torn, tale: e.id });
      s.tell(e.id, e.tags ?? [e.how, ...(e.torn ? ['torn' as const] : []), ...(e.worn ? ['worn' as const] : [])]);
    },
    lapAsk(e) {
      s.askLap(e.next, e.left);
    },
    gateAsk(e) {
      s.askGate(e.to, e.deadly);
    },
    cleared(e) {
      track('dungeon_clear', { map: e.map });
      if (mayAscend(game.inv)) tellPath();
      if (mayLap(game.inv) && !game.inv.lapTold) {
        // 落ちた物を見てから読めるよう、少し待つ。その前に部屋を出たら、次に倒した時に出す
        clock.after(5, () => {
          if (!mayLap(game.inv) || game.inv.lapTold || player.down > 0) return;
          game.inv.lapTold = true;
          s.tellLap(lapGain({ place: { ...game.inv.place, laps: 0 } }).next);
          s.save();
        });
      }
      clock.after(2.4, () => hud.call(`${mapDef(e.map).name} 制圧`, mayLap(game.inv) ? '帰るか、もう1周するかを選べます' : 'ダンジョンを出るまで、ボスは戻らない'));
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
      if (mayAscend(game.inv)) tellPath();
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
        lootView.marked.set(e.loot.id, 'want');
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
      const worn = e.loot.kind === 'part' ? outdone(game.inv, e.loot.part) : null;
      if (worn && e.loot.kind === 'part') {
        // いまの装備より良い物。金（ほしい物）、水色（チップ）と見分けられるよう、緑の輪を下から上へ3つ重ねる。強化の段は見ないので「良い物」とは書かない
        const { pos, part } = e.loot;
        lootView.marked.set(e.loot.id, 'better');
        sound.better();
        hud.call('高%装備出現', `${itemDef(part.item).name}　装備中 ${percent(worn.roll)} → ${percent(part.roll)}`);
        clock.slow(0.6);
        fx.light({ ...pos, y: pos.y + 3 }, 7);
        for (let k = 0; k < 3; k++) clock.after(k * 0.13, () => {
          // 煙にせず、縁のはっきりした細い輪を、上ほど小さく
          for (let i = 0; i < 40; i++) {
            const a = (i / 40) * Math.PI * 2;
            fx.sparks.emit({ x: pos.x + Math.sin(a) * (3.6 - k), y: pos.y + 0.6 + k * 2.6, z: pos.z + Math.cos(a) * (3.6 - k), vx: Math.sin(a) * 2, vy: 3, vz: Math.cos(a) * 2, size: 0.55, grow: 0, life: 0.55, color: '#7dffa8', gravity: 0 });
          }
          for (let i = 0; i < 26; i++) {
            const a = (i / 26) * Math.PI * 2;
            const r = 3.4 - k * 0.8;
            fx.sparks.emit({ x: pos.x + Math.sin(a) * r, y: pos.y + 0.4 + k * 2, z: pos.z + Math.cos(a) * r, vx: 0, vy: 20 + k * 9 + Math.random() * 5, vz: 0, size: 0.6, grow: 0.15, life: 0.5 + Math.random() * 0.45, color: i % 3 ? '#7dffa8' : '#f2fff5', gravity: 12 });
          }
        });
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
      // もう1周の始まりだけ、上がった率を見せる
      const lap = laps(game.inv);
      const fresh = lap > lapShown;
      lapShown = lap;
      hud.call(fresh ? `${lap + 1}周目` : mapDef(e.map).name, fresh ? `ドロップ率 +${Math.round(lapGain(game.inv).now * 100)}%` : '');
      if (fresh) track('dungeon_lap', { map: e.map, lap: lap + 1 });
      s.save();
    },
    droneDone(e) {
      if (e.next) sound.drone();
      hud.note(e.next ? `次のドローンを飛ばした　残り${e.left}` : 'ドローンが無くなった', e.next ? undefined : 'warn');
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
