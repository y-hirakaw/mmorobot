import { alive, type Enemy } from '../core/enemy';
import { humanOf } from '../core/human';
import { turnToward, vec } from '../core/math';
import { ahead, beginDuel, closeDuel, duelSpot, finish, settleDuel, TALES, Teller, type Beat, type Tag, type TaleId } from '../core/story';
import type { StoryView } from '../ui/storyView';
import { track } from '../track';
import { animateMech } from '../view/mechMotion';
import type { Painter } from '../view/painter';
import { Film, type P3, type Shot, type StorySet } from '../view/story/film';
import { buildHall } from '../view/story/hall';
import { buildRoom } from '../view/story/room';
import { buildYard } from '../view/story/yard';
import { burn } from './foes/rival';
import { rnd, type Scene } from './scene';

/** 鐘を撞く間隔（秒） */
const BELL = 8.5;

/** 話を進める人。台詞の帯、舞台、カメラ、音を合わせて動かし、終わったらゲームへ戻す */
export class Director {
  active = false;
  /** 話が終わってゲームへ戻るとき。次の知らせは next で出す */
  onEnd = (_id: TaleId, next: () => void) => next();
  private teller: Teller | null = null;
  private set: StorySet | null = null;
  private setId = '';
  private shot: (() => Shot) | null = null;
  /** 主人公を写す前のカメラ */
  private back: (() => Shot) | null = null;
  private readonly film = new Film();
  private bell = 0;
  /** ゲームの土地の上で演じる間、歩かせる敵 */
  private movers: { e: Enemy; x: number; z: number; pace: number; gone: boolean }[] = [];
  private smoke = 0;

  constructor(private readonly s: Scene, private readonly view: StoryView, private readonly painter: Painter, private readonly pause: (on: boolean) => void) {
    view.onNext = () => this.show(this.teller!.next());
    // 返事を選ぶ間は、主人公を正面から写す
    view.onAsk = () => {
      const you = this.set?.shots.you;
      if (!you) return;
      this.back = this.shot;
      this.shot = you;
      this.film.cut();
    };
    view.onPick = (i) => {
      s.sound.tick();
      this.show(this.teller!.pick(i));
    };
    view.onSkip = () => {
      track('story_skip', { tale: this.teller!.id });
      this.end();
    };
  }

  start(id: TaleId, tags: Tag[] = []) {
    const { s } = this;
    if (this.active) return;
    this.active = true;
    track('story_start', { tale: id });
    this.pause(true);
    document.body.classList.add('in-story');
    for (const k of ['jet', 'hover'] as const) s.sound.hold(k, 0);
    s.sound.start();
    this.teller = new Teller(id, s.game.inv.type, tags);
    if (id === 'valleyEnd') {
      settleDuel(s.game);
      s.fencer.clear();
    }
    this.view.open(TALES[id].title);
    this.show(this.teller.now);
  }

  private show(b: Beat | null) {
    if (!b) return this.end();
    // 選んだ返事が別の話へ移る物なら、いまの話を閉じてから始める
    if (b.set !== this.setId) this.stageOn(b.set);
    if (this.back && !b.shot) {
      this.shot = this.back;
      this.film.cut();
    }
    this.back = null;
    if (b.shot) {
      this.shot = this.set!.shots[b.shot];
      this.film.cut();
    }
    if (b.cue) this.cue(b.cue);
    this.view.show(b);
  }

  private stageOn(id: string) {
    const { s } = this;
    this.set?.dispose();
    this.setId = id;
    this.bell = 0;
    this.set = id === 'room' ? buildRoom(humanOf(s.game.inv, s.game.inv.slot)) : id === 'hall' ? buildHall(s.game.inv) : id === 'yard' ? buildYard(s.game.inv, () => s.sound.step()) : this.field();
    this.view.veil('black', 0);
    // 覆いを置いてから外すので、1コマ待つ
    requestAnimationFrame(() => requestAnimationFrame(() => this.active && this.view.veil('none', 0.9)));
  }

  private cue(id: string) {
    const { sound } = this.s;
    if (id === 'bell') this.bell = 0.01;
    if (id === 'glitch') sound.play('storyGlitch', { gain: 0.8 });
    if (id === 'turn') sound.play('storyGlitch', { gain: 0.5, rate: 0.7 });
    if (id === 'white') {
      this.bell = 0;
      sound.play('storyWhite', { gain: 1 });
      this.view.veil('white', 1.1);
    }
    if (id === 'wake') {
      this.view.veil('white', 0);
      requestAnimationFrame(() => requestAnimationFrame(() => this.active && this.view.veil('none', 2.4)));
    }
    if (id.startsWith('gauge')) sound.play('storyGauge', { gain: id === 'gaugeMax' ? 1 : 0.6, rate: { gauge: 0.8, gaugeMore: 1, gaugeMax: 1.25 }[id] });
    if (id === 'map') sound.play('glint', { gain: 0.5, rate: 0.7 });
    if (id === 'run') sound.play('dash', { gain: 0.7 });
    this.set!.cues[id]?.();
  }

  private end() {
    const { s, view } = this;
    const { id, go } = this.teller!;
    const { game } = s;
    this.active = false;
    view.close();
    this.set?.dispose();
    this.set = null;
    this.setId = '';
    this.shot = this.back = null;
    this.movers = [];
    this.smoke = 0;
    document.body.classList.remove('in-story');
    this.pause(false);
    if (go) return this.start(go);
    finish(game.inv, id);
    if (id === 'valley') {
      beginDuel(game);
      s.rig.kickFov(14);
      return;
    }
    if (id === 'valleyEnd') {
      closeDuel(game);
      s.refit();
    }
    track('story_end', { tale: id });
    const { title, after } = TALES[id];
    s.save();
    this.onEnd(id, () => after && s.hud.call(title, after));
  }

  frame(dt: number, time: number) {
    const { s, film, painter } = this;
    if (this.bell > 0 && (this.bell -= dt) <= 0) {
      s.sound.play('storyBell', { gain: 0.8 });
      this.bell = BELL;
    }
    // 2027年の部屋は鐘だけ。谷で向き合う間は、土地の曲を小さく続ける
    s.sound.music(this.setId === 'room' ? { on: false } : this.setId === 'field' ? { on: true, scene: 'valley', quiet: true } : { on: true, scene: 'hall' });
    this.set!.update(dt, time);
    if (this.shot) film.aim(this.shot(), dt, this.view.bands);
    s.fx.layered = painter.layered;
    painter.render(this.set!.scene, film.camera);
  }

  /** ゲームの土地をそのまま舞台にする。灰の谷の、2機が向き合う場面 */
  private field(): StorySet {
    const { s } = this;
    const { game, player, stage, fx, sound } = s;
    const d = game.duel!;
    const foe = game.enemies[d.foe];
    const escorts = d.escorts.map((i) => game.enemies[i]);
    const view = s.enemies[d.foe];
    const mine = (far: number, side: number, y: number): P3 => {
      const p = ahead(d.at, far, side);
      return [p.x, y, p.z];
    };
    /** 相手から見て、こちら側へ far、横へ side */
    const his = (far: number, side: number, y: number): P3 => {
      const p = ahead({ x: foe.pos.x, z: foe.pos.z, yaw: foe.yaw }, far, side);
      return [p.x, y, p.z];
    };
    const mid = ahead(d.at, 12);
    const beside = ahead(d.at, 7, 22);
    const send = (e: Enemy, p: { x: number; z: number }, pace: number, gone = false) => this.movers.push({ e, ...p, pace, gone });
    const showMine = () => {
      s.rig.hideFrame();
      s.mech.root.visible = true;
      s.mech.root.position.set(player.pos.x, player.pos.y, player.pos.z);
      s.mech.root.rotation.y = player.yaw;
    };
    showMine();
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
        come: () => send(foe, duelSpot(d, 'near'), 11),
        away: () => {
          sound.play('houndGrowl', { gain: 0.6, rate: 0.9, at: foe.pos });
          escorts.forEach((e, k) => send(e, ahead(d.at, 130, (k ? 1 : -1) * 60), 26, true));
        },
        draw: () => {
          view.mech.root.userData.armed = true;
          sound.play('charge', { gain: 0.7, rate: 1.9, at: foe.pos });
          fx.light({ x: foe.pos.x, y: 5, z: foe.pos.z }, 5);
        },
        stop: () => (view.mech.root.userData.armed = false),
        smoke: () => {
          this.smoke = 1;
          sound.play('liftOff', { gain: 0.8, rate: 0.9, at: foe.pos });
        },
        leave: () => {
          sound.play('dash', { gain: 1, rate: 0.85, at: foe.pos });
          send(foe, ahead(d.at, 190, 24), 44, true);
          escorts.forEach((e, k) => send(e, ahead(d.at, 190, (k ? 1 : -1) * 40), 34, true));
        },
      },
      update: (dt, time) => {
        for (const m of this.movers) {
          const { e } = m;
          const [x, z] = [m.x - e.pos.x, m.z - e.pos.z];
          const l = Math.hypot(x, z);
          if (l < 0.6) {
            e.vel = vec();
            if (m.gone) Object.assign(e, { mode: 'dead', respawn: Infinity });
            // 着いたら、こちらを向く
            else e.yaw = turnToward(e.yaw, Math.atan2(player.pos.x - e.pos.x, player.pos.z - e.pos.z), 5 * dt);
            continue;
          }
          const v = Math.min(m.pace, l / dt);
          e.vel = vec((x / l) * v, 0, (z / l) * v);
          e.pos.x += e.vel.x * dt;
          e.pos.z += e.vel.z * dt;
          e.yaw = turnToward(e.yaw, Math.atan2(x, z), 6 * dt);
          if (e === foe && m.pace > 30) burn(s, view.mech, { x: x / l, z: z / l }, 3);
        }
        showMine();
        animateMech(s.mech, { forward: 0, right: 0, walkSpeed: 16, grounded: true, boosting: false, pitch: 0, aiming: false }, dt);
        for (const v of s.enemies) if (v.update(dt, time, null, player.pos) && v.enemy === foe) sound.play('step', { gain: 0.8, rate: 0.85, at: foe.pos });
        if (this.smoke && alive(foe, 'core') && foe.mode !== 'dead') {
          this.smoke += dt * 11;
          for (; this.smoke > 2; this.smoke--) {
            const p = ahead({ x: foe.pos.x, z: foe.pos.z, yaw: foe.yaw }, -1.8, rnd(0.8));
            fx.puffs({ x: p.x, y: 7.2, z: p.z }, 1, 1.4, 1.5, '#1f1b1a', 1.8);
            if (Math.random() < 0.4) fx.sparks.emit({ x: p.x, y: 7, z: p.z, vx: rnd(5), vy: 5 + Math.random() * 5, vz: rnd(5), size: 0.4, grow: 0.3, life: 0.5, color: '#ff6a2c', gravity: 22 });
          }
        }
        s.debris.update(dt);
        s.halves.update(dt);
        s.crushed.update(dt);
        fx.update(dt, this.painter.height);
        stage.update(this.film.camera.position, time, this.painter.height, player.pos);
      },
      dispose: () => {},
    };
  }
}
