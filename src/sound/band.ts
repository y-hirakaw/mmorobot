import cfg from '../data/music.json';
import { RATE, type Rng, type Wave } from './dsp';
import { LAYER_IDS, partSec, Score, stepSec, type LayerId, type SceneId } from './music';
import type { VoiceId } from './voices';

export interface Mood {
  /** 流す場所にいるか */
  on: boolean;
  /** 場面。省くと、いまのまま（初めは荒野） */
  scene?: SceneId;
  /** 戦っている敵がいるか */
  tense?: boolean;
  /** 主を追い込んだ、または自分が危ない */
  peak?: boolean;
  /** 画面を開いているなど、小さくするとき */
  quiet?: boolean;
}
interface Run {
  bus: GainNode;
  score: Score;
  /** 次の部品を始める時刻 */
  next: number;
  /** 鳴っている、または予約した打と、その時刻 */
  live: Map<AudioBufferSourceNode, number>;
  tense: GainNode;
  /** ふだんの拍。戦っている間は下げて、キックに場所を空ける */
  calm: GainNode;
  /** 追い込んだときの層と、刺す音のやまびこ */
  peak: GainNode;
  echo: AudioNode;
}
/** setTargetAtTime は時定数で動くので、変わり終わるまでの秒に直して使う。時定数の3倍で95%まで進む */
const glide = (p: AudioParam, to: number, now: number, sec: number) => p.setTargetAtTime(to, now, sec / 3);

/** 拍を流す。打つ時刻は部品ごとにまとめて先に予約するので、画面が重くても揺れない */
export class Band {
  private run: Run | null = null;
  private scene: SceneId = 'waste';
  private bufs: Partial<Record<LayerId | VoiceId, AudioBuffer[]>> = {};
  private quiet = false;
  private tense = false;
  private peak = false;
  /** この時刻までは、戦いが途切れても層を残す */
  private until = 0;

  constructor(
    private readonly ctx: BaseAudioContext,
    private readonly out: AudioNode,
    private readonly hits: Partial<Record<LayerId | VoiceId, Wave[]>>,
    private readonly rng: Rng = Math.random,
  ) {}

  /** 打音がそろったか */
  get ready() {
    return LAYER_IDS.every((id) => this.hits[id]?.length);
  }

  /** 予約したまま、まだ鳴り終わっていない打の数 */
  get waiting() {
    return this.run?.live.size ?? 0;
  }

  /** 毎コマ呼ぶ。fade は、流し始めと止めるときに掛ける秒 */
  update({ on, scene, tense = false, peak = false, quiet = false }: Mood, fade: number) {
    // 場面が変わったら、いまの曲を下げながら次の曲を始める
    if (scene && scene !== this.scene) {
      const linked = !!this.run;
      this.stop(cfg.fade.change);
      this.scene = scene;
      if (linked) fade = cfg.fade.change;
    }
    if (!on) return this.stop(fade);
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    if (tense) this.until = now + cfg.linger;
    const hot = now < this.until;
    const run = (this.run ??= this.begin(now, hot, quiet, fade));
    if (quiet !== this.quiet) glide(run.bus.gain, this.volume(quiet), now, cfg.fade.level);
    if (hot && !this.tense) this.drop(run, now);
    else if (!hot && this.tense) {
      glide(run.tense.gain, 0, now, cfg.fade.cool);
      glide(run.calm.gain, 1, now, cfg.fade.cool);
    }
    const high = hot && peak;
    if (high !== this.peak) glide(run.peak.gain, high ? 1 : 0, now, high ? cfg.peak : cfg.fade.cool);
    this.peak = high;
    this.quiet = quiet;
    this.tense = hot;
    // 長く止まっていたら、過ぎた分は飛ばして始め直す
    if (run.next < now) run.next = now + 0.1;
    while (run.next < now + cfg.ahead) {
      this.book(run);
      run.next += partSec(this.scene);
    }
  }

  /** 戦いが始まった。先の予約を捨て、すぐに頭の一撃から入り直す */
  private drop(run: Run, now: number) {
    const at = now + 0.06;
    for (const [src, from] of run.live) if (from >= now) src.stop(now);
    run.score.restart();
    run.next = at;
    glide(run.calm.gain, cfg.duck, now, 0.15);
    glide(run.tense.gain, 1, now, 0.03);
  }

  /** 小さくして止め、先の予約も取り消す */
  stop(fade: number) {
    const run = this.run;
    if (!run) return;
    this.run = null;
    this.until = 0;
    const now = this.ctx.currentTime;
    glide(run.bus.gain, 0, now, fade);
    // 95%まで下がったあとの残りも、聞こえなくなってから切る
    for (const src of run.live.keys()) src.stop(now + fade * 2);
  }

  private volume(quiet: boolean) {
    return cfg.volume * (quiet ? cfg.quiet : 1);
  }

  private begin(now: number, hot: boolean, quiet: boolean, fade: number): Run {
    // 止まりかけの前の回と混ざらないよう、流し始めるたびに通り道を分ける
    const bus = this.ctx.createGain();
    bus.gain.value = 0;
    glide(bus.gain, this.volume(quiet), now, fade);
    bus.connect(this.out);
    const tense = this.ctx.createGain();
    tense.gain.value = hot ? 1 : 0;
    tense.connect(bus);
    const calm = this.ctx.createGain();
    calm.gain.value = hot ? cfg.duck : 1;
    calm.connect(bus);
    const peak = this.ctx.createGain();
    peak.gain.value = 0;
    peak.connect(tense);
    this.quiet = quiet;
    this.tense = hot;
    this.peak = false;
    return { bus, tense, calm, peak, echo: this.echo(tense), score: new Score(this.rng, this.scene), next: now + 0.1, live: new Map() };
  }

  /** 拍に合わせて返るやまびこ。返るたびにこもり、すぐ消える */
  private echo(to: AudioNode): AudioNode {
    const { ctx } = this;
    const { steps, again, wet, cut } = cfg.echo;
    const send = ctx.createGain();
    send.gain.value = wet;
    const delay = ctx.createDelay(1);
    delay.delayTime.value = steps * stepSec(this.scene);
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = cut;
    const back = ctx.createGain();
    back.gain.value = again;
    send.connect(delay).connect(tone).connect(to);
    tone.connect(back).connect(delay);
    return send;
  }

  private book(run: Run) {
    for (const h of run.score.next()) {
      // 楽器の用意が済むまでは、拍だけで始める
      if (!this.hits[h.layer]) continue;
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers(h.layer)[h.take];
      src.playbackRate.value = h.rate;
      const vol = this.ctx.createGain();
      vol.gain.value = h.gain;
      const from = run.next + h.at;
      if (h.len) {
        // 音の長さが来たら、次の音へつながるように引く
        vol.gain.setTargetAtTime(0, from + h.len, h.hot ? 0.025 : 0.07);
      }
      let last: AudioNode = src.connect(vol);
      if (h.pan) {
        const side = this.ctx.createStereoPanner();
        side.pan.value = h.pan;
        last = last.connect(side);
      }
      last.connect(h.peak ? run.peak : h.hot ? run.tense : run.calm);
      if (h.echo) last.connect(run.echo);
      run.live.set(src, from);
      src.onended = () => {
        run.live.delete(src);
        vol.disconnect();
        // 止めた回は、最後の1打が終わったら通り道ごと片付ける
        if (run !== this.run && !run.live.size) run.bus.disconnect();
      };
      src.start(from);
      if (h.len) src.stop(from + h.len + 0.5);
    }
  }

  private buffers(id: LayerId | VoiceId) {
    return (this.bufs[id] ??= this.hits[id]!.map((w) => {
      const b = this.ctx.createBuffer(1, w.length, RATE);
      b.copyToChannel(w as Float32Array<ArrayBuffer>, 0);
      return b;
    }));
  }
}
