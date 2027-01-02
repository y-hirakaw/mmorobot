import { isCrate } from '../core/crates';
import { NEAR } from '../view/artView';
import { armsFire } from './arms';
import { FOE_CUES } from './foes';
import { gaugeCue } from './foes/gauger';
import { pressAside, pressBreak, pressDown, pressShed } from './mikaboshi';
import { plateCue } from './foes/layer';
import { pilotType } from '../core/arts';
import * as THREE from 'three';
import { sinkInto } from '../view/still';
import { enemyDef, isBig, isDeadly, partLabel, type Enemy } from '../core/enemy';
import { attrName } from '../core/damage';
import type { Crush, Cut } from '../core/events';
import { equipped, itemDef, type Slot } from '../core/inventory';
import { tornBonus, tornCount } from '../core/loot';
import type { Vec3 } from '../core/math';
import { floorAt } from '../core/world';
import { track, trackOnce } from '../track';
import { ATTR_COLOR } from '../ui/damageText';
import { woundSize } from '../view/wounds';
import { hueOf } from '../view/arms/hue';
import { rnd, type Handlers, type Scene } from './scene';
import schemes from '../data/schemes.json';
import weapons from '../data/weapons.json';

const tmp = new THREE.Vector3();

/** これより小さいスキルのダメージでは、当たる音を鳴らさない */
const ART_HIT = 70;

/** 最後に、クリティカルで画面を止めた時刻 */
let lastCrit = 0;

/** もいでから倒した得を伝える */
const spoils = (e: Enemy) => {
  const n = tornCount(e);
  return n ? `${n}か所もいだ　レア ×${tornBonus(n)}` : '機体を修復した';
};

/** 撃ち合いの手応え。当たり、部位の破壊、撃破、被弾 */
export function onFight(s: Scene) {
  const { game, player, fx, rig, sound, hud, nums, debris, halves, artView, clock, muzzle } = s;
  /** 斬って倒した。上下か左右に分かれて崩れ、少し遅れて燃える */
  function cutDown(id: number, pos: Vec3, cut: Cut) {
    const v = s.enemies[id];
    const { scale, size } = enemyDef(v.enemy);
    const big = isBig(v.enemy);
    const tiny = size === 'tiny';
    v.bisect(cut.dir, cut.tilt, halves, floorAt(game.world, v.enemy.pos));
    sound.cleave(pos, big);
    rig.shake(big ? 0.7 : 0.35);
    // 小さい敵を続けて斬るときは、流れを止めない
    clock.stop(big ? 0.11 : 0.07);
    clock.slow(big ? 0.32 : tiny ? 0 : 0.15);
    if (cut.clean && !tiny) hud.call('一刀両断', tornCount(v.enemy) || big ? spoils(v.enemy) : '');
    else if (big) hud.call('撃破', spoils(v.enemy));
    clock.after(0.95, () => {
      sound.explode(pos, big);
      fx.burst({ ...pos, y: pos.y - 2 * scale }, { x: 0, y: 1, z: 0 }, big ? 0.9 : 0.4);
      rig.shake((big ? 0.5 : 0.2) * s.near(pos));
      cookOff(pos, v.enemy);
    });
  }

  /** 叩き潰して倒した。機体がひしゃげ、装甲の欠片が四方へ飛ぶ。燃えるのは少し遅れて */
  function crushDown(id: number, pos: Vec3, crush: Crush) {
    const v = s.enemies[id];
    const { scale, size, look } = enemyDef(v.enemy);
    const big = isBig(v.enemy);
    const tiny = size === 'tiny';
    const floor = floorAt(game.world, v.enemy.pos);
    const at = { x: v.enemy.pos.x, y: floor, z: v.enemy.pos.z };
    v.flatten(crush.dir, crush.flat, s.crushed, floor);
    sound.crush(pos, big, crush.flat);
    rig.shake(big ? 0.9 : 0.45);
    rig.punch(big ? 12 : 6);
    clock.stop(big ? 0.13 : 0.07);
    clock.slow(big ? 0.28 : tiny ? 0 : 0.12);
    if (crush.flat) {
      fx.ring(at, Math.round(9 * Math.sqrt(scale)), 26 * Math.sqrt(scale), 1.4);
    }
    for (let i = 0; i < (big ? 6 : 3); i++) {
      const a = Math.random() * Math.PI * 2;
      debris.chips({ x: at.x + Math.sin(a) * scale, y: floor + 4 * scale, z: at.z + Math.cos(a) * scale }, { x: Math.sin(a), y: 0.25, z: Math.cos(a) }, look.colors.main, 4, 0.7 * Math.min(1.6, scale));
    }
    fx.light({ ...at, y: floor + 5 * scale }, 7);
    fx.spill({ ...at, y: floor + 4 * scale }, crush.dir, 12);
    if (crush.clean && !tiny) hud.call('一撃粉砕', tornCount(v.enemy) || big ? spoils(v.enemy) : '');
    else if (big) hud.call('撃破', spoils(v.enemy));
    clock.after(crush.flat ? 1.5 : 0.95, () => cookOff({ ...at, y: floor + 1 }, v.enemy));
  }

  /** 倒した機体の弾薬と燃料が、時間差で誘爆して燃え残る */
  function cookOff(p: Vec3, e: Pick<Enemy, 'type'>) {
    const at = { ...p };
    const { scale, size } = enemyDef(e);
    const big = isBig(e);
    const ground = floorAt(game.world, at);
    const n = size === 'large' ? 7 : big ? 3 : 1;
    for (let i = 0; i < n; i++) {
      clock.after(0.22 + i * 0.24 + Math.random() * 0.2, () => {
        const q = { x: at.x + rnd(4 * scale), y: ground + 1 + Math.random() * 4 * scale, z: at.z + rnd(4 * scale) };
        fx.burst(q, { x: 0, y: 1, z: 0 }, (0.35 + Math.random() * 0.4) * Math.min(1.8, scale));
        debris.chips(q, { x: 0, y: -1, z: 0 }, '#4a443c', 3, 0.8 * Math.min(1.5, scale));
        if (big) sound.play('pop', { gain: 0.6, at: q, late: true });
        rig.shake(0.16 * s.near(q));
      });
    }
    if (!big) return;
    for (let i = 0; i < 46; i++) {
      clock.after(0.5 + i * 0.11, () => {
        const k = 1 - i / 46;
        const q = { x: at.x + rnd(1.6 * scale), y: ground + 0.6, z: at.z + rnd(1.6 * scale) };
        fx.sparks.emit({ ...q, vx: rnd(1.5), vy: 5 + Math.random() * 6, vz: rnd(1.5), size: (1.6 + Math.random() * 1.8) * k * Math.min(1.6, scale), grow: 0.2, life: 0.45, color: i % 3 ? '#ff7a2b' : '#ffd27a' });
        if (i % 3 === 0) fx.puffs({ ...q, y: ground + 4 }, 1, 1, 1.7 * scale, '#2b2826', 1.9);
      });
    }
  }

  /** 自機の、弾が来た側に傷を付ける */
  function woundPlayer(damage: number, dir: { x: number; y: number; z: number }) {
    const n = damage > 100 ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const at = { x: player.pos.x + rnd(1.5), y: player.pos.y + 2 + Math.random() * 6, z: player.pos.z + rnd(1.5) };
      const p = s.wounds.strike(at, dir, woundSize(damage) * (i ? 0.6 : 1));
      if (!p || rig.mode === 'cockpit') continue;
      fx.hit(p, dir, damage > 60);
      debris.chips(p, dir, schemes[game.inv.body.scheme].main, damage > 60 ? 5 : 2, 0.6);
    }
  }

  /** 壊れた装備を機体から外して飛ばす */
  function loseGear(slot: Slot, dir: { x: number; y: number; z: number }) {
    const part = equipped(game.inv, slot);
    const list = s.mech.gear?.[slot] ?? [];
    for (const m of list) {
      m.getWorldPosition(tmp);
      const side = { x: Math.cos(player.yaw), z: -Math.sin(player.yaw) };
      const out = Math.sign((tmp.x - player.pos.x) * side.x + (tmp.z - player.pos.z) * side.z) || rnd(1);
      if (rig.mode === 'cockpit') m.parent?.remove(m);
      else debris.throw(m, { x: dir.x * 9 + side.x * out * 9, y: 13 + Math.random() * 5, z: dir.z * 9 + side.z * out * 9 }, 7, 0.45);
    }
    s.mech.gear![slot] = [];
    for (let i = 0; i < 26; i++) fx.sparks.emit({ x: player.pos.x + rnd(1.5), y: player.pos.y + 4 + rnd(2.5), z: player.pos.z + rnd(1.5), vx: rnd(18), vy: rnd(12) + 6, vz: rnd(18), size: 0.4, grow: 0.3, life: 0.3 + Math.random() * 0.4, color: i % 3 ? '#ffb347' : '#fff6d8', gravity: 34 });
    sound.breakOff();
    rig.shake(0.6);
    clock.slow(0.25);
    if (part) hud.call(`${itemDef(part.item).name}が吹き飛んだ`, `${itemDef(part.item).weight} t 軽くなった。街で直せる`);
  }

  /** その腕の武器の、光の色。術や敵の弾は無し */
  const hue = (arm?: 'armR' | 'armL' | 'art' | null) => hueOf(arm && arm !== 'art' ? game.stats[arm] : null);

  return {
    reflect(e) {
      sound.reflect();
      fx.light(e.pos, 2);
      fx.sparks.emit({ ...e.pos, size: 4, grow: 0.4, life: 0.14, color: '#f1dcff' });
    },
    enemyLand(e) {
      fx.ring(e.pos, e.hard ? 22 : 9, e.hard ? 16 : 8, e.hard ? 3 : 2);
      rig.shake((e.hard ? 0.5 : 0.2) * s.near(e.pos));
      if (e.hard) sound.slam(e.pos);
      else sound.thud(true, e.pos);
      s.enemies[e.enemy].hit('core', true);
    },
    arc(e) {
      const eye = rig.camera.position;
      if (e.how !== 'storm' || Math.hypot(e.to.x - eye.x, e.to.z - eye.z) > NEAR) artView.arc(e.from, e.to, e.how === 'sky' ? 0.8 : 0.4, e.how === 'sky' ? 0.26 : 0.2);
      sound.arc(e.how, e.to);
      fx.light(e.to, e.how === 'sky' ? 7 : 4);
      for (let i = 0; i < (e.how === 'hop' ? 12 : 26); i++) fx.sparks.emit({ ...e.to, vx: rnd(24), vy: rnd(16) + 8, vz: rnd(24), size: 0.45, grow: 0.2, life: 0.15 + Math.random() * 0.3, color: i % 3 ? '#fff27a' : '#ffffff', gravity: 40 });
      if (e.how !== 'hop' && e.how !== 'storm') {
        rig.shake((e.how === 'sky' ? 0.8 : 0.45) * s.near(e.to));
        clock.stop(e.how === 'sky' ? 0.07 : 0.04);
      }
    },
    storm(e) {
      artView.storm(e.pos, e.radius, e.last, rig.camera.position);
      sound.storm(e.pos, e.last);
      rig.shake(e.last ? 1.5 : 0.7);
      if (e.last) clock.stop(0.08);
    },
    temper(e) {
      artView.temper(e.attr, e.how, e.pos, e.radius);
      sound.temper(e.attr, e.how, e.pos);
      if (e.how === 'tick') return;
      if (e.attr === 'fire' && e.how === 'burst') fx.burst({ ...e.pos, y: e.pos.y + 2 }, { x: 0, y: 1, z: 0 }, 0.8);
      rig.shake((e.attr === 'fire' ? 0.4 : 0.22) * s.near(e.pos));
    },
    shock(e) {
      artView.shock(e.pos);
      sound.shock(e.pos);
      const v = s.enemies[e.enemy];
      debris.chips(e.pos, { x: 0, y: 1, z: 0 }, enemyDef(v.enemy).look.colors.main, 9, 1);
      v.hit(e.part, true);
      rig.shake(0.35 * s.near(e.pos));
      clock.stop(0.045);
    },
    blockHit(e) {
      const { block: b } = e;
      if (isCrate(b)) {
        s.stage.knock(b);
        debris.chips(e.pos, { x: 0, y: 0.4, z: 0 }, '#8d9a86', 1, 0.5);
        sound.crateHit(e.pos);
        return;
      }
      const most = b.most ??= b.hp! + e.amount;
      if (!b.scarred && b.hp! < most / 2) {
        b.scarred = true;
        s.stage.scar(b);
        fx.ring({ x: b.x, y: 0, z: b.z }, 18, 9, 3.4);
      }
      if (e.amount < 60) return;
      fx.puffs(e.pos, 5, 4, 2, '#8d8674', 1.2);
      debris.chips(e.pos, { x: 0, y: 0.4, z: 0 }, '#7d745c', 3, 0.9);
    },
    blockDown({ block: b, blow }) {
      s.stage.fall(b, blow);
      const at = { x: b.x, y: 0, z: b.z };
      if (isCrate(b)) {
        // 桟が四方へはじけ、詰まっていた部品がこぼれる
        const mid = { ...at, y: b.h * 0.6 };
        debris.chips(mid, { x: 0, y: 0, z: 0 }, '#8d9a86', 7, 0.9);
        debris.chips(mid, { x: 0, y: 0, z: 0 }, '#39453d', 4, 1.2);
        debris.chips(mid, { x: 0, y: 0, z: 0 }, '#e08a34', 5, 0.8);
        fx.ring(at, 14, 8, 2.4, '#ffc978');
        fx.puffs(mid, 5, 4, 1.8, '#948b74', 0.8);
        sound.crateBreak(mid);
        rig.shake(0.18 * s.near(at));
        return;
      }
      const near = s.near(at);
      sound.collapse({ ...at, y: 4 }, Math.min(1, b.h / 22));
      rig.shake((0.35 + 0.5 * Math.min(1, b.h / 22)) * near);
      const wide = Math.max(b.hx, b.hz);
      // 土煙が足元から吹き出し、しばらく立ちこめる
      // 突き破ったときは、自機とカメラが抜けてから立てる。前が見えなくならないようにする
      const late = blow ? 0.6 : 0;
      for (let i = 0; i < 5; i++) clock.after(late + i * 0.24, () => {
        fx.ring(at, 16, wide * 2.4, 5.5, '#a39a80');
        for (let k = 0; k < (blow ? 2 : 5); k++) fx.puffs({ x: b.x + rnd(b.hx), y: 1 + Math.random() * b.h * (1 - i / 5), z: b.z + rnd(b.hz) }, 2, 4, blow ? 3 : 4.4, '#948b74', 2.4);
      });
      for (let i = 0; i < (blow ? 4 : 7); i++) debris.chips({ x: b.x + rnd(b.hx), y: b.h * Math.random(), z: b.z + rnd(b.hz) }, { x: 0, y: 0, z: 0 }, i % 2 ? '#7d745c' : '#5f6257', 1, blow ? 1.5 : 2.6);
    },
    release(e) {
      artView.release(e.pos, e.radius, e.power);
      sound.release(e.pos, e.power);
      fx.ring(e.pos, 34, e.radius * 1.6, 3.6);
      fx.light({ ...e.pos, y: e.pos.y + 4 }, 5 + 6 * e.power);
      rig.shake(0.5 + 0.5 * e.power);
      rig.punch(8 + 10 * e.power);
      clock.stop(0.05 + 0.07 * e.power);
    },
    fissure(e) {
      artView.fissure(e.from, e.to, (t, run) => clock.after(t, run));
      sound.fissure(e.from);
      rig.shake(0.55);
      rig.punch(9);
    },
    domeHit(e) {
      fx.light(e.pos, 3);
      artView.hex('strip', e.pos);
      sound.guard(true, 80);
    },
    hex(e) {
      artView.hex(e.how, e.pos);
    },
    wallHit(e) {
      fx.light(e.pos, 3);
      artView.temper('ice', 'tick', e.pos, 2);
      sound.temper('ice', 'tick', e.pos);
    },
    glitch(e) {
      if (!e.misfire) return;
      const label = partLabel(s.enemies[e.enemy].enemy, e.part);
      fx.burst(e.pos, { x: 0, y: 1, z: 0 }, 0.7);
      sound.misfire(e.pos);
      rig.shake(0.4 * s.near(e.pos));
      hud.call('暴発', `${label}が撃てなくなった`);
    },
    burst(e) {
      // 量が多いほど派手にする
      const k = Math.min(1, e.amount / 700);
      artView.burst(e.pos, 6 + 9 * k, k);
      fx.burst({ ...e.pos, y: e.pos.y + 2 }, { x: 0, y: 1, z: 0 }, 0.4 + k);
      rig.shake((0.2 + 0.5 * k) * s.near(e.pos));
      clock.stop(0.03 + 0.07 * k);
      if (k > 0.4) clock.slow(0.3);
      sound.burst(e.pos, k);
    },
    fire(e) {
      if (armsFire(s, e)) return;
      const heavy = e.arm === 'armL';
      const v = muzzle[e.arm];
      if (e.kind === 'water') fx.splash(v, 1, 3);
      else if (rig.mode === 'chase') fx.muzzle(v, player.yaw, heavy, hue(e.arm));
      else fx.light(v, heavy ? 5 : 1, hue(e.arm)?.main);
      if (heavy) {
        sound.gun(equipped(game.inv, 'armL')!.item);
        rig.shake(0.3);
        rig.punch(2.5);
        s.mech.recoilL = 1;
        rig.recoilL = 1;
      } else {
        if (e.kind === 'missile') sound.missile();
        else sound.gun(equipped(game.inv, 'armR')!.item);
        // 重い一発や散弾は、右腕でも手応えを出す
        const { damage, pellets = 1 } = game.stats.armR;
        const big = e.kind === 'rifle' && damage * pellets >= weapons.heavyDamage;
        rig.shake(big ? 0.18 : 0.035);
        if (big) rig.punch(1.5);
        s.mech.recoilR = 1;
        rig.recoilR = 1;
      }
    },
    hit(e) {
      const { heavy } = e;
      if (!heavy && game.stats.armR.kind === 'water') fx.splash(e.pos, 2 + Math.round(3 * (game.bore?.deep ?? 0)), 8 + 8 * (game.bore?.deep ?? 0));
      else fx.hit(e.pos, e.dir, heavy, hue(e.arm));
      s.enemies[e.enemy].hit(e.part, heavy);
      s.enemies[e.enemy].wound(e.part, e.pos, e.dir, e.damage);
      if (heavy) {
        sound.heavyHit(e.pos);
        clock.stop(0.03);
      } else {
        sound.hit(e.pos);
      }
    },
    damage(e) {
      // 圧縮で主の部位が潰れるところを、数字と放射の線で隠さない
      nums.add(s.stars && e.attr === 'gravity' ? pressAside(s, e) : e);
      // 武器に乗せた付与や火柱の細かな分は、鳴らすとうるさい
      if (e.echo) return;
      // ミカボシの技は、軋みや星の音を自分で鳴らす
      if (e.amount >= ART_HIT && !(s.stars && e.attr === 'gravity')) sound.artHit(e.attr, e.amount, e.pos);
      if (e.crit) {
        // 当たった所を、細い刃の光が横切って裂ける。威力が大きいほど長い
        const big = Math.min(1, Math.log10(Math.max(1, e.amount / 40)) / 2);
        const tilt = rnd(1.1) + (Math.random() < 0.5 ? 0.5 : -0.5);
        const [rx, rz] = [-Math.cos(player.yaw), Math.sin(player.yaw)];
        const n = 12 + Math.round(big * 16);
        // カナデは斬り跡が続くので、白い筋は足さない
        // 圧し縮めた時も、潰れる体が隠れるので足さない
        if (!s.ensemble && !(s.stars && e.attr === 'gravity')) for (let i = -n; i <= n; i++) {
          const f = i / n;
          const l = f * (2.4 + big * 6.5);
          const at = { x: e.pos.x + rx * l * Math.cos(tilt), y: e.pos.y + l * Math.sin(tilt), z: e.pos.z + rz * l * Math.cos(tilt) };
          fx.sparks.emit({ ...at, size: (1 - Math.abs(f)) * (0.9 + big * 1.1) + 0.12, grow: 0.05, life: 0.1 + 0.1 * (1 - Math.abs(f)), color: Math.abs(f) < 0.6 ? '#ffffff' : ATTR_COLOR[e.attr] });
        }
        for (let i = 0; i < 8 + big * 16; i++) {
          const v = (rnd(1) > 0 ? 1 : -1) * (14 + Math.random() * 30);
          fx.sparks.emit({ ...e.pos, vx: rx * v * Math.cos(tilt) + rnd(5), vy: v * Math.sin(tilt) + rnd(5), vz: rz * v * Math.cos(tilt) + rnd(5), size: 0.5, grow: 0.1, life: 0.14 + Math.random() * 0.2, color: i % 3 ? ATTR_COLOR[e.attr] : '#ffffff', gravity: 20 });
        }
        // 続けて出ても画面が止まり続けないよう、間を空けた重い一発だけ止める
        if (e.amount >= 240 && performance.now() - lastCrit > 280) {
          lastCrit = performance.now();
          clock.stop(0.035 + 0.045 * big);
          rig.punch(2 + 5 * big);
          fx.light(e.pos, 2 + 4 * big);
        }
        sound.crit(e.pos, big);
      }
    },
    foeKnown(e) {
      hud.note(`${enemyDef(s.enemies[e.enemy].enemy).name}の落とし物が、地図に載った`, 'part');
      s.save();
    },
    weakFound(e) {
      hud.note(`弱点を見つけた：${attrName(e.attr)}`);
      s.save();
    },
    spark(e) {
      // 自機に当たったときは、壊れた所が見えるよう煙を抑える
      if (Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) < 5 && e.kind !== 'rifle') fx.light(e.pos, 3);
      else fx.impact(e.pos, e.kind, hue(e.arm));
      if (e.kind === 'shell') {
        sound.heavyHit(e.pos);
        rig.shake(0.5 * s.near(e.pos));
      }
    },
    blast(e) {
      fx.burst(e.pos, { x: 0, y: 1, z: 0 }, Math.min(1.5, e.radius / 11), hue(e.arm));
      sound.blast(e.pos);
      rig.shake(0.3 * s.near(e.pos));
    },
    damageStage(e) {
      if (s.severed.has(e.enemy) || s.pressed.has(`${e.enemy}:core`)) return;
      if (s.stars && pressShed(s, e.enemy, e.part, e.stage)) return;
      const v = s.enemies[e.enemy];
      v.shed(e.part, e.stage, e.dir);
      // 胴しか狙えない話の相手は、手足の外装も一緒に傷める
      if (e.stage === 2 && v.enemy.spare && Object.keys(enemyDef(v.enemy).parts).length === 1) v.strip();
      sound.shed(s.enemies[e.enemy].enemy.pos);
    },
    partBreak(e) {
      const jammer = enemyDef(s.enemies[e.enemy].enemy).jam && e.part === 'head';
      const effect = enemyDef(s.enemies[e.enemy].enemy).parts[e.part]?.lost ?? (jammer ? 'ドローンの映像が戻った' : { armR: '砲撃が止まった', armL: 'ミサイルが止まった', head: '照準が乱れた', legs: '動きが鈍った', core: '' }[e.part]);
      const packed = s.pressed.has(`${e.enemy}:${e.part}`);
      if (packed) pressBreak(s, e.enemy, e.part);
      else s.enemies[e.enemy].break(e.part, e.dir);
      sound.breakOff(e.pos);
      rig.shake(0.75);
      rig.punch(5);
      hud.call(`${partLabel(s.enemies[e.enemy].enemy, e.part)} 破壊`, effect);
      // 圧縮の途中は軋みが続くので、止めると流れが切れる
      if (packed) return clock.stop(0.04);
      clock.stop(0.09);
      clock.slow(0.42);
    },
    enemyDown(e) {
      trackOnce('first_kill');
      if (s.pressed.has(`${e.enemy}:core`)) {
        pressDown(s, e.enemy, e.pos);
        if (isBig(s.enemies[e.enemy].enemy)) hud.call('撃破', spoils(s.enemies[e.enemy].enemy));
        return;
      }
      if (e.cut) {
        trackOnce('first_cut');
        cutDown(e.enemy, e.pos, e.cut);
        return;
      }
      if (e.crush) return crushDown(e.enemy, e.pos, e.crush);
      const v = s.enemies[e.enemy];
      v.explode();
      sound.explode(e.pos, isBig(v.enemy));
      cookOff(e.pos, v.enemy);
      // 小さい敵は続けて倒すので、演出を短くして流れを止めない
      if (!isBig(v.enemy)) {
        rig.shake(0.24);
        clock.stop(0.025);
      } else {
        rig.shake(1);
        hud.call('撃破', spoils(v.enemy));
        clock.stop(0.12);
        clock.slow(0.6);
      }
    },
    enemySpawn(e) {
      s.enemies[e.enemy].reset();
    },
    heatNotice() {
      // 床の光が広がり切る前に、冷ます時間を残して知らせる
      hud.note('床が熱を追い始めた', 'warn');
      sound.play('charge', { gain: 0.5, rate: 0.45 });
    },
    heatGather(e) {
      sound.play('levelerPass', { gain: 1.2, rate: 0.8, at: e.pos });
      sound.play('latch', { gain: 1, rate: 0.45, at: e.pos });
      rig.shake(0.2 * s.near(e.pos));
    },
    ride(e) {
      if (e.first) hud.note('帯の上で動かなければ、部品に紛れて気づかれない');
    },
    enemySink(e) {
      s.enemies[e.enemy].sink(e.time);
      sinkInto(s.enemies[e.enemy].enemy.pos, e.time);
      if (e.tell) hud.note(`冷えて、${enemyDef(s.enemies[e.enemy].enemy).name}が床へ戻る`);
    },
    enemyAlert(e) {
      if (!e.quiet) sound.alert();
      if (isDeadly(s.enemies[e.enemy].enemy, player.maxHp)) hud.call('格上に見つかった', '一撃で大破する。離れれば振り切れる');
    },
    enemyArrive(e) {
      fx.ring(s.enemies[e.enemy].enemy.pos, 8, 7, 1.8);
    },
    enemyGiveUp() {
      if (player.down <= 0 && !game.enemies.some((k) => k.mode === 'fight')) hud.call('振り切った');
    },
    enemyCharge(e) {
      if (isDeadly(s.enemies[e.enemy].enemy, player.maxHp)) sound.charge(s.enemies[e.enemy].enemy.pos);
    },
    enemyFire(e) {
      if (e.kind === 'shell') {
        sound.incoming(e.pos, enemyDef(s.enemies[e.enemy].enemy).size);
        fx.burst(e.pos, { x: 0, y: 0, z: 0 }, isBig(s.enemies[e.enemy].enemy) ? 0.3 : 0.08);
      } else {
        sound.missile(e.pos);
        fx.puffs(e.pos, 4, 3, 1.2, '#cfc3a5', 0.7);
      }
    },
    enemyRam() {},
    plate: (e) => plateCue(s, e),
    gauge: (e) => gaugeCue(s, e),
    foe(e) {
      const { type } = s.enemies[e.enemy].enemy;
      if (FOE_CUES[type]) return FOE_CUES[type](s, e);
      if (e.cue === 'block') sound.guard(false, 60);
    },
    guard(e) {
      const at = { x: player.pos.x - e.dir.x * 3, y: player.pos.y + 5, z: player.pos.z - e.dir.z * 3 };
      const c = hue('armL')?.main ?? (e.beam ? pilotType(game.inv.type).glow : '#ffd79a');
      sound.guard(e.beam, e.damage);
      if (e.beam) s.shieldView.strike(e.dir, c, e.damage);
      fx.light(at, hue('armL') ? 7.2 : 3, hue('armL')?.main);
      for (let i = 0; i < 14 + Math.min(30, e.damage / 12); i++) fx.sparks.emit({ ...at, vx: rnd(20) - e.dir.x * 8, vy: rnd(14) + 6, vz: rnd(20) - e.dir.z * 8, size: 0.5, grow: 0.2, life: 0.15 + Math.random() * 0.3, color: i % 3 ? c : '#ffffff', gravity: 30 });
    },
    playerHit(e) {
      sound.hurt(e.damage);
      s.mech.crouchVel += Math.min(14, e.damage / 22);
      hud.hurt(e.damage);
      woundPlayer(e.damage, e.dir);
      rig.shake(0.18 + e.damage / 220);
      rig.punch(Math.min(4, 0.6 + e.damage / 40));
    },
    playerDown() {
      track('down', { map: game.map });
      sound.explode();
      fx.burst({ x: player.pos.x, y: player.pos.y + 5, z: player.pos.z }, { x: 0, y: 1, z: 0 }, 1.6);
      hud.call('大破', game.stage ? '少し待つと、戻ります' : '街へ運ばれる');
      hud.nearly(game);
      clock.slow(0.8);
    },
    gearLost(e) {
      loseGear(e.slot, e.dir);
    },
  } satisfies Partial<Handlers>;
}
