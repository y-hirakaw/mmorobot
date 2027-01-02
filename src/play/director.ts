import { Tuner, voiceOfTale } from '../core/comms';
import { humanOf } from '../core/human';
import { enemyDef } from '../core/enemy';
import { itemDef } from '../core/inventory';
import { afterTale, BOUTS, finish, settleDuel, TALES, Teller, type Beat, type Tag, type TaleId } from '../core/story';
import { CAPTIVE_PARTS } from '../core/unpick';
import type { StoryView } from '../ui/storyView';
import { track } from '../track';
import type { Painter } from '../view/painter';
import { Film, type Shot, type StorySet } from '../view/story/film';
import { buildHall } from '../view/story/hall';
import { buildRoom } from '../view/story/room';
import { buildRim } from '../view/story/rim';
import { buildShade } from '../view/story/shade';
import { buildYard } from '../view/story/yard';
import type { Scene } from './scene';
import { valley } from './valley';
import { unpick } from './unpick';
import { wreck } from './wreck';

/** 鐘を撞く間隔（秒） */
const BELL = 8.5;

/** 話を進める人。台詞の帯、舞台、カメラ、音を合わせて動かし、終わったらゲームへ戻す */
export class Director {
  active = false;
  /** 話が終わってゲームへ戻るとき。次の知らせは next で出す */
  onEnd = (_id: TaleId, next: () => void) => next();
  private teller: Teller | null = null;
  private tuner: Tuner | null = null;
  private set: StorySet | null = null;
  private setId = '';
  private shot: (() => Shot) | null = null;
  /** 主人公を写す前のカメラ */
  private back: (() => Shot) | null = null;
  private readonly film = new Film();
  private bell = 0;

  constructor(private readonly s: Scene, private readonly view: StoryView, private readonly painter: Painter, private readonly pause: (on: boolean) => void) {
    view.onNext = () => this.show(this.teller!.next());
    // 返事を選ぶ間は、主人公を正面から写す
    view.onAsk = () => {
      const you = this.set?.shots.you;
      if (!you || this.teller!.now?.keep) return;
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
    if (s.game.duel && id === BOUTS[s.game.duel.bout].end) {
      settleDuel(s.game);
      s.fencer.clear();
    }
    this.tuner = new Tuner(id);
    this.view.open(TALES[id].title, voiceOfTale(id));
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
    this.view.show(b, this.tuner!.hear(b));
  }

  private stageOn(id: string) {
    const { s } = this;
    this.set?.dispose();
    this.setId = id;
    this.bell = 0;
    this.set = id === 'room' ? buildRoom(humanOf(s.game.inv, s.game.inv.slot)) : id === 'hall' ? buildHall(s.game.inv) : id === 'yard' ? buildYard(s.game.inv, () => s.sound.step()) : id === 'wreck' ? wreck(s, this.painter, this.film) : id === 'belt' ? unpick(s, this.painter, this.film) : id === 'shade' ? buildShade(this.rescued()) : id === 'rim' ? buildRim(this.rescued()) : valley(s, this.painter, this.film);
    this.view.veil('black', 0);
    // 覆いを置いてから外すので、1コマ待つ
    requestAnimationFrame(() => requestAnimationFrame(() => this.active && this.view.veil('none', 0.9)));
  }

  /** 第4話の、助けたあとの舞台へ渡す物。外された部位は、戦いの終わりのまま */
  private rescued() {
    const { game, sound } = this.s;
    const off = CAPTIVE_PARTS.filter((k) => !game.duel?.captive || game.duel.captive.off[k]);
    const only = !game.duel?.captive || game.duel.how !== 'win';
    return { inv: game.inv, off, only, sound: (id: Parameters<typeof sound.play>[0], gain: number, rate: number) => void sound.play(id, { gain, rate }) };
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
    // 機体に付いた煙の、ジリジリという音
    if (id === 'buzz') sound.play('storyBuzz', { gain: 0.9 });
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
    document.body.classList.remove('in-story');
    this.pause(false);
    if (go) return this.start(go);
    finish(game.inv, id);
    const after = afterTale(game, id);
    if (after) s.refit();
    if (after?.fight) {
      s.rig.kickFov(14);
      return;
    }
    track('story_end', { tale: id });
    const { title, after: todo } = TALES[id];
    s.save();
    this.onEnd(id, () => {
      if (todo) s.hud.call(title, todo);
      if (!after?.gift) return;
      if (after.gift.item) s.hud.note(`部品 ${itemDef(after.gift.item).name}を倉庫に入れた`, 'part');
      s.hud.note(`${enemyDef({ type: after.gift.foe }).name}の落とし物が、地図に載った`, 'part');
    });
  }

  frame(dt: number, time: number) {
    const { s, film, painter } = this;
    if (this.bell > 0 && (this.bell -= dt) <= 0) {
      s.sound.play('storyBell', { gain: 0.8 });
      this.bell = BELL;
    }
    // 2027年の部屋は鐘だけ。谷で向き合う間は、土地の曲を小さく続ける
    s.sound.music(this.setId === 'room' ? { on: false } : this.setId === 'field' ? { on: true, scene: 'valley', quiet: true } : this.setId === 'wreck' ? { on: true, scene: 'graveyard', quiet: true } : ['belt', 'shade', 'rim'].includes(this.setId) ? { on: true, scene: 'yard', quiet: true } : { on: true, scene: 'hall' });
    this.set!.update(dt, time);
    if (this.shot) film.aim(this.shot(), dt, this.view.bands);
    s.fx.layered = painter.layered;
    // 人の顔が主役なので、ドットを細かくする
    painter.render(this.set!.scene, film.camera, 2.1);
  }
}
