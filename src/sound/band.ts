import cfg from '../data/music.json';
import { RATE, type Rng, type Wave } from './dsp';
import { LAYER_IDS, layerOf, PART_SEC, Score, type LayerId } from './music';

export interface Mood {
  /** 流す場所にいるか */
  on: boolean;
  /** 戦っている敵がいるか */
  tense?: boolean;
  /** 画面を開いているなど、小さくするとき */
  quiet?: boolean;
}
interface Run {
  bus: GainNode;
  score: Score;
  /** 次の部品を始める時刻 */
  next: number;
  live: Set<AudioBufferSourceNode>;
  tense: GainNode;
}
/** setTargetAtTime は時定数で動くので、変わり終わるまでの秒に直して使う。時定数の3倍で95%まで進む */
const glide = (p: AudioParam, to: number, now: number, sec: number) => p.setTargetAtTime(to, now, sec / 3);

/** 拍を流す。打つ時刻は部品ごとにまとめて先に予約するので、画面が重くても揺れない */
export class Band {
  private run: Run | null = null;
  private bufs: Partial<Record<LayerId, AudioBuffer[]>> = {};
  private quiet = false;
  private tense = false;
  /** この時刻までは、戦いが途切れても層を残す */
  private until = 0;

  constructor(
    private readonly ctx: BaseAudioContext,
    private readonly out: AudioNode,
    private readonly hits: Partial<Record<LayerId, Wave[]>>,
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
  update({ on, tense = false, quiet = false }: Mood, fade: number) {
    if (!on) return this.stop(fade);
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    if (tense) this.until = now + cfg.linger;
    const hot = now < this.until;
    const run = (this.run ??= this.begin(now, hot, quiet, fade));
    if (quiet !== this.quiet) glide(run.bus.gain, this.volume(quiet), now, cfg.fade.level);
    if (hot !== this.tense) glide(run.tense.gain, hot ? 1 : 0, now, cfg.fade.tense);
    this.quiet = quiet;
    this.tense = hot;
    // 長く止まっていたら、過ぎた分は飛ばして始め直す
    if (run.next < now) run.next = now + 0.1;
    while (run.next < now + cfg.ahead) {
      this.book(run);
      run.next += PART_SEC;
    }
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
    for (const src of run.live) src.stop(now + fade * 2);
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
    this.quiet = quiet;
    this.tense = hot;
    return { bus, tense, score: new Score(this.rng), next: now + 0.1, live: new Set() };
  }

  private book(run: Run) {
    for (const h of run.score.next()) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers(h.layer)[h.take];
      src.playbackRate.value = h.rate;
      const vol = this.ctx.createGain();
      vol.gain.value = h.gain;
      src.connect(vol).connect(layerOf(h.layer).tense ? run.tense : run.bus);
      run.live.add(src);
      src.onended = () => {
        run.live.delete(src);
        vol.disconnect();
        // 止めた回は、最後の1打が終わったら通り道ごと片付ける
        if (run !== this.run && !run.live.size) run.bus.disconnect();
      };
      src.start(run.next + h.at);
    }
  }

  private buffers(id: LayerId) {
    return (this.bufs[id] ??= this.hits[id]!.map((w) => {
      const b = this.ctx.createBuffer(1, w.length, RATE);
      b.copyToChannel(w as Float32Array<ArrayBuffer>, 0);
      return b;
    }));
  }
}
