import * as THREE from 'three';
import { createEnemy, type Enemy, type EnemyType } from '../core/enemy';
import { createGame, type Game } from '../core/game';
import { DONE } from '../core/guide';
import { emptyInput, type Input } from '../core/input';
import { ABILITY_IDS, noAbilities } from '../core/abilities';
import { branchesOf, createBook, learn, rootOf, type ArtBook, type ArtId } from '../core/arts';
import { createInventory, itemDef, type Inventory, type ItemId, type Part, type Slot } from '../core/inventory';
import { toWorld, vec } from '../core/math';
import weapons from '../data/weapons.json';
import { createSwings } from '../core/melee';
import type { Effects } from '../view/effects';
import { muteTrack } from '../track';
import type { Reel } from '../ui/reel';

/**
 * 最初の画面の後ろで流す見せ場。動画ではなく、ゲームをそのまま台本で動かす。
 * 小さな敵を斬り抜ける、もぐ、持ち帰る、付け替える、鍛える、また狩る、の輪を12秒ほどでくり返す（本人の案。テンポよく）
 */
export interface Stagehand {
  game: Game;
  fx: Effects;
  /** 場所と敵を並べ直す */
  load(): void;
  /** 敵だけを並べ直し、前の場面の残骸を片づける */
  cast(list: Enemy[]): void;
  refit(): void;
  shake(power: number): void;
  /** 止めもスローも無しで畳みかけるか */
  rush(on: boolean): void;
  /** 機体の横に出す画面 */
  reel: Reel;
}
/** 1秒にこれより少ないコマしか描けない端末では、動かない絵にする */
const SLOW = 16;
const GUN: ItemId = 'colossusArm';
/** 着替えの段。画面で押す順で、もいだ砲から付ける */
const DRESS: { slot: Slot; item: ItemId }[] = [{ slot: 'armL', item: GUN }, { slot: 'shoulder', item: 'wings' }, { slot: 'legs', item: 'colossusLegs' }];
const STAGES = DRESS.length;
/** 1つ付けるのにかける秒と、そのうち「装備する」を押すまで */
const FIT = 0.68;
const PUSH = 0.3;
/** 剣を持った姿の番号 */
const SWORD = 4;
/** 見せ場を撮る所の z。移動ポイントの柱が入らない、開けた所 */
const YARD = 24;
const HOME = { map: 'waste' as const, at: [0, -2, 0] };
/** 遠すぎて動かさない敵を置かないよう、出る敵はすべてここで作る */
const foe = (id: number, type: EnemyType, x: number, z: number, hp = 1): Enemy =>
  Object.assign(createEnemy(id, type, x, z, -1, { hp, damage: 0.02, grade: 0 }), { mode: 'fight' as const, provoked: 999, yaw: Math.PI });

interface Cut { time: number; say: string; enter(): void; tick(t: number, input: Input): void; film(t: number, cam: THREE.PerspectiveCamera, tall: boolean): void }

export class Attract {
  active = false;
  onSay = (_n: number) => {};
  /** 遅い端末だと分かった。静止した絵へ戻してもらう */
  onSlow = () => {};
  readonly lines: string[];
  private readonly kept: Inventory;
  private readonly cuts: Cut[];
  private at = -1;
  private t = 0;
  private pace = { from: 0, frames: 0, done: false };
  private readonly eye = new THREE.Vector3();
  private readonly look = new THREE.Vector3();

  constructor(private readonly s: Stagehand) {
    this.kept = s.game.inv;
    const { game } = s;
    const p = game.player;
    const place = (x: number, z: number, yaw = 0) => Object.assign(p, { pos: vec(x, 0, z), vel: vec(), yaw, pitch: 0, hp: 1e6, maxHp: 1e6, energy: p.maxEnergy, overheated: false });
    const aim = (id: number, part: Enemy extends { parts: Record<infer P, number> } ? P : never) => Object.assign(game.lock, { enabled: true, enemy: id, part });
    const spark = (x: number, y: number) => {
      const at = { x: p.pos.x + x, y, z: p.pos.z + 1.2 };
      for (let i = 0; i < 26; i++) s.fx.sparks.emit({ x: at.x, y: at.y, z: at.z, vx: (Math.random() - 0.5) * 26, vy: Math.random() * 16, vz: (Math.random() - 0.5) * 26, size: 0.5, grow: 0.1, life: 0.35, color: i % 2 ? '#fff3c4' : '#ffb45a', gravity: 30 });
      s.fx.light(at, 4);
      s.shake(0.3);
    };
    let worn = 0;
    /** 突っ込む秒 */
    const RUSH = 0.62;
    let drawn = 0;
    let trail = 0;
    let seen = 0;
    let book: ArtBook;
    let taught = -1;
    /** スキルツリーを見せる秒。残りは能力値 */
    const TREE = 1.44;
    /** レベルが上がるたびに、機体の足元から光をのぼらせる */
    const pulse = () => {
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        s.fx.sparks.emit({ x: p.pos.x + Math.sin(a) * 3, y: 0.5 + (i % 4), z: p.pos.z + Math.cos(a) * 3, vx: 0, vy: 12 + (i % 5) * 2, vz: 0, size: 0.55, grow: 0.1, life: 0.6, color: i % 3 ? '#c79bff' : '#fff3c4' });
      }
    };
    this.cuts = [
      {
        // ブーストで小さな敵の群れへ突っ込み、そのまま斬りかかる（本人の案）
        time: 2.2, say: '狩る',
        enter: () => {
          this.dress(SWORD);
          place(0, YARD - 22);
          s.rush(true);
          trail = p.pos.z;
          seen = 0;
          s.cast(Array.from({ length: 15 }, (_, i) => foe(i, i % 5 === 3 ? 'hound' : 'crawler', ((i % 5) - 2) * 5 + (Math.floor(i / 5) % 2) * 2, YARD + 12 + Math.floor(i / 5) * 10, 0.01)));
          game.lock.enemy = null;
          game.wait = { armR: 0, armL: 9 };
        },
        tick: (t, input) => {
          p.energy = p.maxEnergy;
          Object.assign(input, { moveY: 1, boost: t < RUSH, fire: t > RUSH - 0.1 });
        },
        film: (t, cam, tall) => {
          // 走り出しで少し置いていかれ、斬りかかる所で追いつく。倒した敵に隠れないよう、だんだん上から
          trail += (p.pos.z - trail) * (1 - Math.exp(-5 * (t - seen)));
          seen = t;
          const rise = Math.min(1, t / (RUSH + 0.3));
          this.eye.set(p.pos.x + (tall ? 5 : 7), 4 + 5.5 * rise, trail - (tall ? 16 : 12));
          this.look.set(p.pos.x + (tall ? 0 : -3.5), 4, p.pos.z + 12);
          cam.fov = tall ? 66 : 60;
        },
      },
      {
        time: 2.4, say: 'もぐ',
        enter: () => {
          this.dress(0);
          place(-4, YARD - 2);
          s.cast([foe(0, 'colossus', -2, YARD + 36)]);
          aim(0, 'armR');
          drawn = 0;
          // 右手の機関銃だけで撃ち続ける。砲は撃たない
          game.wait = { armR: 0, armL: 9 };
        },
        tick: (t, input) => {
          const [big] = game.enemies;
          const torn = big.parts.armR <= 0;
          if (!torn) game.lock.part = 'armR';
          // 何度流しても、同じころにもげるようにする
          big.parts.armR = torn ? 0 : Math.min(big.parts.armR, t < 1 ? 1e4 : 1);
          Object.assign(input, { moveX: -0.75, moveY: t < 1 ? 0.55 : 0.1, boost: t < 0.35, fire: !torn });
          // 弾の筋と当たる火花を太くして、機関銃を撃ち込んでいると縮めた画面でも分かるようにする
          for (const k of game.shots) {
            if (k.arm !== 'armR' || k.id <= drawn) continue;
            drawn = k.id;
            const v = 1 / Math.hypot(k.vel.x, k.vel.y, k.vel.z);
            for (let i = 0; i < 8; i++) {
              const back = i * 1.1 * v;
              s.fx.sparks.emit({ x: k.pos.x - k.vel.x * back, y: k.pos.y - k.vel.y * back, z: k.pos.z - k.vel.z * back, vx: k.vel.x * 0.55, vy: k.vel.y * 0.55, vz: k.vel.z * 0.55, size: 1, grow: 0, life: 0.22, color: i ? '#ffb54a' : '#fff6d8' });
            }
            const [mx, my, mz] = weapons.muzzle.armR;
            const m = toWorld(p.pos, p.yaw, vec(mx, my, mz));
            for (let i = 0; i < 2; i++) s.fx.sparks.emit({ ...m, vx: p.vel.x, vy: p.vel.y, vz: p.vel.z, size: i ? 3.4 : 2, grow: 0.5, life: 0.1, color: i ? '#ffb54a' : '#fff0c2' });
          }
        },
        film: (t, cam, tall) => {
          // 自機の後ろ低くから、大きな相手を見上げる。自機は左手前、相手は真ん中
          const [big] = game.enemies;
          const [dx, dz] = [big.pos.x - p.pos.x, big.pos.z - p.pos.z];
          const far = Math.hypot(dx, dz) || 1;
          const [nx, nz] = [dx / far, dz / far];
          const d = tall ? 19 : 14;
          // 縦長の画面では右手前に回し、もげる腕を自機で隠さない
          const side = tall ? -6 : 5.4;
          this.eye.set(p.pos.x - nx * d - nz * side, 2.2, p.pos.z - nz * d + nx * side);
          this.look.set(big.pos.x + (tall ? 3 : 0), 11.5 - t * 0.5, big.pos.z);
          cam.fov = tall ? 62 : 52;
        },
      },
      {
        time: 1.2, say: '持ち帰る',
        enter: () => {
          game.inv.cargo.hand = this.prize;
          this.dress(0);
          place(-10, YARD - 6, 0.25);
          s.cast([]);
          game.lock.enemy = null;
        },
        tick: (_t, input) => Object.assign(input, { moveY: 1, boost: true }),
        film: (_t, cam, tall) => {
          // 担いで走ってくるのを、前から並んで写す
          const [sx, cz] = [Math.sin(p.yaw), Math.cos(p.yaw)];
          const d = tall ? 21 : 17;
          this.eye.set(p.pos.x + sx * d - cz * 8, 2.6, p.pos.z + cz * d + sx * 8);
          this.look.set(p.pos.x + 0.8, 7.6, p.pos.z);
          cam.fov = tall ? 66 : 58;
        },
      },
      {
        // 装備の画面で「装備する」を押すたびに、横の機体が替わる（本人の案）
        time: FIT * STAGES + 0.3, say: '付け替える',
        enter: () => {
          game.inv.cargo.hand = null;
          place(0, YARD, 0.2);
          s.cast([]);
          worn = -1;
          this.dress(0);
        },
        tick: (t) => {
          // 偶数の段で品物を見せ、奇数の段で付ける
          const i = Math.min(STAGES - 1, Math.floor(t / FIT));
          const on = t - i * FIT >= PUSH;
          const step = i * 2 + Number(on);
          if (step === worn) return;
          worn = step;
          const { slot, item } = DRESS[i];
          if (on) {
            this.dress(i + 1);
            spark(slot === 'armL' ? 2.6 : slot === 'shoulder' ? -1.6 : 0.8, slot === 'legs' ? 2.2 : 6.4);
          }
          const rows = (['armR', 'armL', 'shoulder', 'legs'] as Slot[]).map((k): [Slot, ItemId | null] => [k, game.inv.parts.find((p) => p.uid === game.inv.equip[k])?.item ?? null]);
          s.reel.gear(rows, slot, item, itemDef(item).name, on);
        },
        film: (t, cam, tall) => {
          const a = 0.85 - t * 0.3;
          const d = (tall ? 21 : 17) - t * 0.8;
          this.aside = tall ? 0.28 : -0.03;
          this.eye.set(p.pos.x + Math.sin(a) * d, 3.4, p.pos.z + Math.cos(a) * d);
          this.look.set(p.pos.x + 0.6, 5.6, p.pos.z);
          cam.fov = tall ? 58 : 50;
        },
      },
      {
        // スキルツリーでレベルを上げ、派生を覚え、能力値を上げる（本人の案）
        time: 2.5, say: '鍛える',
        enter: () => {
          this.dress(STAGES);
          place(0, YARD, 0.2);
          s.cast([]);
          game.lock.enemy = null;
          book = Object.assign(createBook(game.inv.type), { level: 30 });
          // 派生はまだ覚えていない所から見せる
          for (const k of Object.keys(book.learned) as ArtId[]) if (rootOf(k)) delete book.learned[k];
          taught = -1;
          s.fx.ring(p.pos, 30, 18, 3);
          for (let i = 0; i < 60; i++) {
            const a = (i / 60) * Math.PI * 2;
            s.fx.sparks.emit({ x: p.pos.x + Math.sin(a) * 3, y: 0.5 + (i % 5), z: p.pos.z + Math.cos(a) * 3, vx: 0, vy: 9 + (i % 7) * 2, vz: 0, size: 0.6, grow: 0.1, life: 0.9, color: i % 3 ? '#c79bff' : '#fff3c4' });
          }
        },
        tick: (t) => {
          const root = book.set.find((k) => k && branchesOf(k).length)!;
          const kid = branchesOf(root)[0];
          const need = rootOf(kid)!.need;
          const n = Math.floor(t / 0.24);
          if (t < TREE) {
            if (n === taught) return;
            taught = n;
            // 初めの1拍は見せるだけ。あとは1拍に1つずつ上げる
            let fresh: ArtId | null = null;
            if (n > 0) {
              fresh = (book.learned[root] ?? 0) <= need ? root : kid;
              learn(book, fresh);
              pulse();
            }
            s.reel.type = game.inv.type;
            s.reel.arts(book, [root, kid], fresh);
            return;
          }
          const k = Math.min(1, (t - TREE) / (this.cuts[this.at].time - TREE - 0.2));
          const v = noAbilities();
          // 上から順に伸びる
          ABILITY_IDS.forEach((id, i) => (v[id] = [46, 38, 30, 24][i] * Math.min(1, Math.max(0, k * 4 - i))));
          const now = Math.min(3, Math.floor(k * 4));
          if (now !== taught - 100) pulse();
          taught = 100 + now;
          s.reel.abilities(v, ABILITY_IDS[now]);
        },
        film: (t, cam, tall) => {
          const a = -0.5 + t * 0.2;
          const d = tall ? 20 : 16;
          this.aside = tall ? 0.28 : -0.03;
          this.eye.set(p.pos.x + Math.sin(a) * d, 3.2, p.pos.z + Math.cos(a) * d);
          this.look.set(p.pos.x, 5.8, p.pos.z);
          cam.fov = tall ? 58 : 50;
        },
      },
      {
        time: 2.7, say: '狩る',
        // 上げたスキルで群れを浮かせ、付けた砲で吹き飛ばす
        enter: () => {
          place(0, YARD);
          s.cast(herd());
          aim(0, 'core');
          game.casting.wait = {};
          game.wait = { armR: 0.8, armL: 1 };
        },
        tick: (t, input) => {
          p.energy = p.maxEnergy;
          if (t > 0.1 && !game.casting.wait[game.inv.arts.set[1]!]) input.art = 1;
          input.fire = t > 0.8 && t < 2.6;
        },
        film: (t, cam, tall) => behind(t + 0.4, cam, tall),
      },
    ];
    const herd = () => [foe(0, 'howitzer', 4, YARD + 42, 0.5), ...Array.from({ length: 9 }, (_, i) => foe(i + 1, 'crawler', ((i % 3) - 1) * 8 + 4 + (i > 5 ? 3 : 0), YARD + 35 + Math.floor(i / 3) * 8, 0.6))];
    /** 付けた砲のある左側の斜め後ろから。手前に砲、奥に着弾を写す */
    const behind = (t: number, cam: THREE.PerspectiveCamera, tall: boolean) => {
      this.eye.set(tall ? 7 : 9, 3.2 + t * 0.2, YARD - (tall ? 19 : 14));
      this.look.set(tall ? -2 : -4.5, 7.5, YARD + 17);
      cam.fov = tall ? 62 : 54;
    };
    // 最後は初めの「狩る」へ戻る。輪になっていることを見せる
    this.lines = [...new Set(this.cuts.map((c) => c.say))];
  }
  private prize: Part | null = null;
  /** 着替えの段ごとの装備 */
  private sets: Inventory['equip'][] = [];
  private worn = -1;
  /** 機体を画面の横へずらす割合。横に出す画面のために空ける */
  private aside = 0;
  private dress(n: number) {
    const { game } = this.s;
    const carrying = !!game.inv.cargo.hand;
    if (this.worn !== n || carrying || n === 0) {
      game.inv.equip = { ...this.sets[n] };
      this.s.refit();
    }
    this.worn = n;
    Object.assign(game.player, { hp: 1e6, maxHp: 1e6 });
  }

  /** 本人の持ち物には触れず、見せ場用の機体に差し替える */
  begin() {
    const inv = Object.assign(createInventory(), { created: true, guide: DONE, place: { ...HOME, at: [...HOME.at] } });
    const add = (item: ItemId) => {
      const uid = inv.nextUid++;
      inv.parts.push({ uid, item, roll: 0, level: 0, sockets: 0, chips: [] });
      return uid;
    };
    const base = { ...inv.equip };
    const gun = add(GUN);
    const armed = { ...base, armL: gun };
    const broad = { ...armed, shoulder: add('wings'), chest: add('prow'), back: add('boosters') };
    this.sets = [base, armed, broad, { ...broad, legs: add('colossusLegs'), waist: add('tails') }, { ...base, armR: add('sword') }];
    this.s.reel.warm([...new Set(inv.parts.map((k) => k.item))]);
    this.prize = inv.parts.find((k) => k.uid === gun)!;
    inv.arts.level = 30;
    this.swap(inv);
    this.active = true;
    muteTrack(true);
    this.s.load();
    this.next();
  }
  /** 本人の持ち物へ戻す。このあと場所を並べ直すのは、始める側 */
  end() {
    if (!this.active) return;
    this.active = false;
    muteTrack(false);
    this.s.rush(false);
    this.s.reel.hide();
    this.swap(this.kept);
  }
  /** player と game は、あちこちが握っているので、入れ物は替えずに中身だけ移す */
  private swap(inv: Inventory) {
    const { game } = this.s;
    const { player } = game;
    const made = createGame(20270102, inv);
    Object.assign(player, made.player);
    Object.assign(game, made, { player });
  }

  private next() {
    this.at = (this.at + 1) % this.cuts.length;
    this.t = 0;
    const { game } = this.s;
    // 前の場面で振りかけた剣や、撃つまでの待ちを持ち越さない
    Object.assign(game, { shots: [], zones: [], loot: [], swing: createSwings(), wait: { armR: 0, armL: 0 } });
    this.s.reel.hide();
    this.s.rush(false);
    this.aside = 0;
    this.cuts[this.at].enter();
    this.onSay(this.lines.indexOf(this.cuts[this.at].say));
  }

  /** 文を並べない時（告知の動画）は、機体を画面の真ん中に写す */
  centered = false;
  get saying() {
    return this.cuts[this.at].say;
  }
  /** 1周の秒数 */
  get length() {
    return this.cuts.reduce((v, c) => v + c.time, 0);
  }

  read(dt: number): Input {
    // 読み込みの引っかかりを除いて、1〜4秒の間の速さを見る。dt は遅い端末だと頭打ちになるので、時計で測る
    const now = performance.now();
    this.pace.from ||= now;
    const gone = (now - this.pace.from) / 1000;
    if (!this.pace.done && gone > 1) {
      this.pace.frames++;
      if (gone > 4) {
        this.pace.done = true;
        if (this.pace.frames / (gone - 1) < SLOW && !('__tool' in window)) {
          this.onSlow();
          return emptyInput();
        }
      }
    }
    this.t += dt;
    if (this.t >= this.cuts[this.at].time) this.next();
    const input = emptyInput();
    this.cuts[this.at].tick(this.t, input);
    return input;
  }

  /** ゲームのカメラの後で、見せ場のカメラに置き換える。文の並ぶ側を空けて、残りの真ん中に写す */
  film(cam: THREE.PerspectiveCamera) {
    const [w, h] = [innerWidth, innerHeight];
    const tall = w < 760 && h > w;
    const shake = { x: cam.rotation.x, z: cam.rotation.z };
    this.cuts[this.at].film(this.t, cam, tall);
    cam.position.copy(this.eye);
    cam.lookAt(this.look);
    cam.rotateZ(shake.z * 0.5);
    cam.aspect = w / h;
    if (tall) cam.setViewOffset(w, h, -w * this.aside, this.centered ? 0 : h * 0.2, w, h);
    else cam.setViewOffset(w, h, this.aside ? -w * this.aside : this.centered ? 0 : w * 0.17, 0, w, h);
    cam.updateProjectionMatrix();
  }
}
