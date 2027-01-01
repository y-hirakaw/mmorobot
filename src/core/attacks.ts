import { alive, place, type Enemy, type EnemyDef, type EnemyTarget, type EnemyType } from './enemy';
import ruins from '../data/ruins.json';
import { FOE_STEERS, SPECIALS, type Params } from './foes';
import type { World } from './world';
import type { GameEvent } from './events';
import { vec, type Vec3 } from './math';
import { leadPoint, velocityTo, type Shot } from './shots';

/** 戦っている敵が、動きと攻撃を決めるときに見る物 */
export interface Fight {
  e: Enemy;
  def: EnemyDef;
  t: EnemyTarget;
  dt: number;
  /** 相手までの距離と向き */
  d: number;
  nx: number;
  nz: number;
  /** 相手の胴の位置と、そこが見えているか */
  aim: Vec3;
  sees: boolean;
  /** 建物を迂回する向き。まっすぐ行けるときは null */
  way: { x: number; z: number } | null;
  /** 撃てる武器が残っているか */
  armed: boolean;
  /** 弾の散らばり */
  spread: number;
  rng: () => number;
  shoot: (s: Omit<Shot, 'id'>) => void;
  events: GameEvent[];
  world: World;
  /** 相手へじかにダメージを与える。dir は攻撃の進む向き */
  hurt: (damage: number, dir: Vec3, blast?: boolean) => void;
  /** 少しあとに爆発する場所を予告する。避けられるよう、time は 0.7 秒より長くする */
  zone: (pos: Vec3, radius: number, time: number, damage: number) => void;
  /** 同じ群れの倒れている仲間を、その場所に出す。高い所なら飛び降りてくる。出せたら true */
  revive: (type: EnemyType, pos: Vec3) => boolean;
  /** 同じ群れの、出せる仲間の数 */
  fallen: (type: EnemyType) => number;
  /** 相手の機体を突き飛ばす。横は勢いで、重いほど動かない。y は上向きの速さ（m/秒）で、重さによらない */
  shove: (v: Vec3) => void;
  /** 同じ群れの、生きている同じ型の仲間。自分も入る */
  mates: () => Enemy[];
  /** play/foes の演出を起こす */
  cue: (cue: string, pos: Vec3, to?: Vec3, size?: number) => void;
}
/** 攻撃が外の世界へ及ぼすこと。試すときは一部だけ渡せばよい */
export type Reach = Pick<Fight, 'hurt' | 'zone' | 'revive' | 'fallen' | 'mates' | 'shove'>;

/** 詰める強さ（-1 で下がる、1 で寄る）と、横へ回る強さ */
export type Steer = (f: Fight) => { near: number; side: number };
const toward = (d: number, want: number) => Math.max(-1, Math.min(1, (d - want) / 12));

/** 動き方の部品。敵のデータの move.armed（撃てる間）と move.unarmed（撃てなくなった後）で選ぶ */
export const STEERS = {
  /** 撃ちやすい距離を保ち、左右へ回り込む。見えなければ、体当たりできる所まで寄る */
  keep: ({ e, def, d, sees }) => ({ near: toward(d, sees ? def.move.range : def.attacks.ram.range - 2), side: sees ? e.strafe * 0.75 : 0 }),
  /** 体当たりできる所まで、まっすぐ寄る */
  close: ({ def, d }) => ({ near: toward(d, def.attacks.ram.range - 2), side: 0 }),
} satisfies Record<string, Steer>;
/** 動き方の名前。敵ごとの物は core/foes に書く */
export type SteerId = keyof typeof STEERS | (string & {});
export const steerOf = (id: SteerId): Steer => (STEERS as Record<string, Steer>)[id] ?? FOE_STEERS[id];

/** 隠れられてしばらくたつと、見えなくても撃ち込んで建物ごと崩しにかかる */
const lost = (e: Enemy, d: number) => e.hidden > ruins.patience && d < ruins.blindRange;

/** 溜めてから撃つ砲。右腕を落とすと止まる */
function shell({ e, def, t, dt, d, aim, sees, spread, rng, shoot, events }: Fight) {
  const s = def.attacks.shell;
  if (!s || !alive(e, 'armR') || e.glitch.armR > 0) return;
  if (e.charge > 0) {
    e.charge -= dt;
    if (e.charge > 0) return;
    const from = place(e, s.muzzle);
    shoot({ kind: 'shell', pos: from, vel: velocityTo(from, leadPoint(from, aim, t.vel, s.speed), s.speed, spread, rng), life: s.life, damage: s.damage * e.power.damage, aim: null, homing: 0, size: s.size, arm: null, blast: 0 });
    events.push({ type: 'enemyFire', enemy: e.id, kind: 'shell', pos: from });
    e.charge = 0;
    e.shellWait = s.interval * (0.85 + rng() * 0.3);
  } else if ((e.shellWait -= dt) <= 0 && (sees || lost(e, d)) && d < def.attacks.range) {
    events.push({ type: 'enemyCharge', enemy: e.id });
    e.charge = s.charge;
  }
}

/** 続けて撃つ誘導弾。左腕を落とすと止まる */
function missile({ e, def, dt, d, aim, sees, rng, shoot, events }: Fight) {
  const m = def.attacks.missile;
  if (!m || !alive(e, 'armL') || e.glitch.armL > 0 || (e.missileWait -= dt) > 0 || !(((sees || lost(e, d)) && d < def.attacks.range) || e.missilesLeft > 0)) return;
  if (e.missilesLeft === 0) e.missilesLeft = m.count;
  const from = place(e, m.muzzle);
  const up = vec(aim.x, aim.y + d * 0.45, aim.z);
  shoot({ kind: 'missile', pos: from, vel: velocityTo(from, up, m.speed, 0.16, rng), life: m.life, damage: m.damage * e.power.damage, aim: null, homing: alive(e, 'head') && !e.glitch.head ? m.homing : m.homing * 0.35, size: 1, arm: null, blast: 0 });
  events.push({ type: 'enemyFire', enemy: e.id, kind: 'missile', pos: from });
  e.missilesLeft--;
  e.missileWait = e.missilesLeft > 0 ? m.gap : m.interval;
}

/** 撃つ武器がなくなったら体当たりする。当てたときは true */
function ram({ e, def, t, dt, d, armed, events }: Fight): boolean {
  const r = def.attacks.ram;
  e.ramWait = Math.max(0, e.ramWait - dt);
  if (armed || d >= r.range || t.pos.y - e.pos.y >= 5 + 3 * def.scale || e.ramWait > 0) return false;
  e.ramWait = r.cooldown;
  events.push({ type: 'enemyRam', enemy: e.id });
  return true;
}

/** 攻撃の部品。敵のデータの attacks に書いた物だけが働く */
export function attack(f: Fight): boolean {
  shell(f);
  missile(f);
  const { special } = f.def;
  if (special) SPECIALS[special.id](f, special as unknown as Params);
  return ram(f);
}

/** 戦っている間の速度。溜めている間は足を止め、撃つ前触れにする */
export function steer(f: Fight, speed: number): { vx: number; vz: number } {
  const { near, side } = steerOf(f.armed ? f.def.move.armed : f.def.move.unarmed)(f);
  const slow = f.e.charge > 0 ? 0.25 : 1;
  // 建物にじゃまされていたら、回り込んで急ぐ
  if (f.way && (!f.sees || !f.armed)) return { vx: f.way.x * speed * slow * ruins.hurry, vz: f.way.z * speed * slow * ruins.hurry };
  return { vx: (f.nx * near + f.nz * side) * speed * slow, vz: (f.nz * near - f.nx * side) * speed * slow };
}
