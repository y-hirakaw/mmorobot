import cfg from '../data/music.json';
import { add, blast, boom, clang, decay, drive, filter, iron, level, noise, shape, turbine, wave, weigh, type Rng, type Wave } from './dsp';
import { PITCHES, type VoiceId } from './voices';

/**
 * 場所や場面のBGM。狩り場は拍で押す。ふだんは低い打音と刻みだけで、戦うと同じ速さのまま、
 * 四つ打ちのキックと唸る低音が入り、合間に鉄や金管の短い音を刺す。旋律は、街と塔の話でだけ弾く。
 * 作りは1つで、場面（scenes）ごとに速さと、刺す音の楽器を変えて使い回す。
 * 1打ずつの短い波形を作っておき、music.json の部品（数小節ぶんの打つ位置）を乱数で選んで並べる。
 * 長い波形を持たないので、起動の計算とメモリが軽く、余韻はそのまま次の部品に重なる。
 */
export interface Layer {
  gain: number;
  /** 部品1つぶんの間、鳴る割合 */
  chance: number;
  takes: number;
  /** 戦っている間だけ聞こえる層 */
  tense?: boolean;
  /** 1文字が1刻み。数字が強さ（9が最強）、点は休み */
  parts: string[];
  /** 次の盛り上がりへ勢いをつける形と、一瞬だけ抜く形 */
  fill?: string;
  gap?: string;
  /** 主を追い込んだときだけ重なる層 */
  peak?: boolean;
}
export type LayerId = keyof typeof cfg.layers;
export const LAYER_IDS = Object.keys(cfg.layers) as LayerId[];
export const layerOf = (id: LayerId): Layer => cfg.layers[id];

export interface Scene {
  label: string;
  bpm: number;
  /** 旋律を弾く場面の曲と楽器。狩り場には書かない */
  song?: keyof typeof cfg.songs;
  lead?: VoiceId;
  /** 曲をひと回り弾いたあと、休む部品の数 */
  rest?: number;
  /** 戦いの合間に刺す音の楽器と、唸る低音の大きさ */
  stab?: VoiceId;
  growl?: number;
  /** 楽器の高さのずらし（半音）と大きさ */
  shift: number;
  gain: number;
  bass: number;
  pad: number;
  /** 低音の動き、唸る低音の刻み、刺す音の置き方。省くと、どの狩り場にも共通の形（beat） */
  roots?: number[];
  riffs?: string[];
  stabs?: string[];
  /** 拍の層ごとの強さ。0 なら鳴らさない */
  drums: Record<LayerId, number>;
}
export type SceneId = keyof typeof cfg.scenes;
export const SCENE_IDS = Object.keys(cfg.scenes) as SceneId[];
export const sceneOf = (id: SceneId) => cfg.scenes[id] as Scene;

export const PART_STEPS = cfg.beats * cfg.steps * cfg.bars;
const BAR = cfg.beats * cfg.steps;
/** 1刻みと、部品1つの長さ（秒） */
export const stepSec = (id: SceneId) => 60 / sceneOf(id).bpm / cfg.steps;
export const partSec = (id: SceneId) => PART_STEPS * stepSec(id);

const NAMES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 「Bb4」「C#5」を、MIDIの番号にする */
export const midiOf = (name: string) => {
  const [, n, sign, oct] = /^([A-G])([b#]?)(\d)$/.exec(name)!;
  return NAMES[n] + (sign === 'b' ? -1 : sign === '#' ? 1 : 0) + (Number(oct) + 1) * 12;
};
export interface Note { step: number; len: number; midi: number }
export interface Bar { root: number; third: number; notes: Note[] }
/** 曲を、小節ごとの和音と音に開く。書き方は「高さ:長さ（刻み）」で、- は休み */
export const SONGS = Object.fromEntries(Object.entries(cfg.songs).map(([id, bars]) => [id, bars.map(([chord, line]): Bar => {
  const [root, third] = (cfg.chords as Record<string, number[]>)[chord];
  let step = 0;
  const notes = line.split(' ').flatMap((k): Note[] => {
    const [name, len] = k.split(':');
    const at = step;
    step += Number(len);
    return name === '-' ? [] : [{ step: at, len: Number(len), midi: midiOf(name) }];
  });
  return { root, third, notes };
})])) as Record<keyof typeof cfg.songs, Bar[]>;
/** いちばん近い高さの波形と、合わせるための速さ */
export function pick(voice: VoiceId, midi: number): { take: number; rate: number } {
  const list = PITCHES[voice];
  const take = list.reduce((b, m, i) => (Math.abs(m - midi) < Math.abs(list[b] - midi) ? i : b), 0);
  return { take, rate: 2 ** ((midi - list[take]) / 12) };
}

/** 低音の動き。8つの部品でひと回り */
const ROOTS = cfg.beat.roots;
/** 部品ごとの盛り上がり。plain は拍と低音だけ、stab で刺す音が入り、full で詰め、gap で抜き、fill で次へつなぐ */
type Mood = 'plain' | 'stab' | 'full' | 'gap' | 'fill';
export const ARC = cfg.beat.arc as Mood[];
const GAP = '................9...............';
/** 高まる音の長さ（秒） */
const RISE = 1.5;
const vary = (r: Rng, k: number) => 1 + (r() * 2 - 1) * k;
/** 層ごとの1打。どれも角を丸め、銃声や足音より遠くに聞こえるようにする */
const HITS: Record<LayerId, (r: Rng) => Wave> = {
  // 遠くの大きな機械が打つ、低くこもった音
  pulse: (r) => {
    const w = wave(0.75);
    add(w, boom(84 * vary(r, 0.03), 46, 0.12), 0, 0.75);
    add(w, filter(decay(noise(0.2, r), 0.03, 0.006), 'lp', 900), 0, 1.6);
    add(w, iron(r, { base: 96, top: 1100, tau: 0.07, sec: 0.5, n: 26, rough: 0.008 }), 0.002, 0.8);
    return level(shape(weigh(w, 0.4, 1.8), (t) => Math.min(1, t / 0.006)), 1);
  },
  // 鎖や留め金が触れるくらいの細かい刻み
  tick: (r) => {
    const w = wave(0.14);
    add(w, iron(r, { base: 780 * vary(r, 0.12), top: 4200, tau: 0.018, sec: 0.12, n: 24, rough: 0.002 }), 0, 0.8);
    add(w, filter(decay(noise(0.06, r), 0.009, 0.002), 'bp', 2300, 0.8), 0, 0.5);
    return level(shape(filter(w, 'lp', 4200), (t) => Math.min(1, t / 0.002)), 1);
  },
  // まれに返る、離れた鉄骨の響き
  clank: (r) => {
    const w = iron(r, { base: 210 * vary(r, 0.1), top: 2300, tau: 0.17, sec: 1.1, n: 40, rough: 0.008 });
    return level(shape(filter(w, 'lp', 1700), (t) => Math.min(1, t / 0.005)), 1);
  },
  // 戦いの芯になる「ドッ」。胸を打つ低音に、小さなスピーカーでも聞こえる硬い角を付ける
  kick: (r) => {
    const w = wave(0.34);
    add(w, boom(210, 52, 0.075), 0, 2);
    add(w, blast(0.006), 0, 0.9);
    add(w, filter(decay(noise(0.03, r), 0.004, 0.0003), 'bp', 2600 * vary(r, 0.05), 0.7), 0, 0.9);
    return level(shape(drive(level(w, 1), 2.6), (t) => Math.min(1, t / 0.001) * Math.min(1, (0.34 - t) / 0.08)), 1);
  },
  // 鉄板を叩きつける裏拍
  snare: (r) => {
    const w = wave(0.32);
    add(w, filter(decay(noise(0.3, r), 0.055, 0.0004), 'bp', 1900, 0.5), 0, 2.2);
    add(w, filter(decay(noise(0.2, r), 0.022, 0.0003), 'hp', 3800), 0, 0.8);
    add(w, boom(260, 170, 0.035), 0, 1);
    add(w, iron(r, { base: 240 * vary(r, 0.05), top: 3800, tau: 0.045, sec: 0.3, n: 40, rough: 0.006 }), 0, 0.8);
    return level(shape(drive(level(w, 1), 1.9), (t) => Math.min(1, t / 0.0008) * Math.min(1, (0.32 - t) / 0.05)), 1);
  },
  // 蒸気の抜ける刻み
  hat: (r) => level(shape(filter(decay(noise(0.09, r), 0.017 * vary(r, 0.2), 0.0006), 'hp', 6200), (t) => Math.min(1, t / 0.001) * Math.min(1, (0.09 - t) / 0.02)), 1),
  // ときどき落ちてくる、大きな鉄の一撃
  smash: (r) => {
    const w = wave(1.5);
    add(w, clang(r, 300 * vary(r, 0.12), 0.3, 1.4), 0, 1);
    add(w, iron(r, { base: 85, top: 3000, tau: 0.22, sec: 1.3, n: 80, rough: 0.009 }), 0, 1.2);
    add(w, boom(120, 44, 0.12), 0, 1.4);
    add(w, filter(decay(noise(0.2, r), 0.02, 0.0004), 'bp', 2400, 0.6), 0, 1);
    return level(shape(drive(level(w, 1), 1.6), (t) => Math.min(1, t / 0.001) * Math.min(1, (1.5 - t) / 0.3)), 1);
  },
  // 追い込んだときの、低い胴の連打
  toms: (r) => {
    const w = wave(0.3);
    add(w, boom(190 * vary(r, 0.12), 88, 0.06), 0, 1.6);
    add(w, filter(decay(noise(0.1, r), 0.012, 0.0004), 'bp', 900, 0.6), 0, 1);
    return level(shape(drive(level(w, 1), 1.8), (t) => Math.min(1, t / 0.001) * Math.min(1, (0.3 - t) / 0.06)), 1);
  },
  // 息を吸うように高まり、頭の一撃で切れる
  riser: (r) => {
    const sec = RISE;
    const w = shape(filter(noise(sec, r), 'bp', (t) => 300 + 5200 * (t / sec) ** 2.2, 1.6), (t) => (t / sec) ** 2.4);
    add(w, shape(turbine(r, sec, (t) => 70 + 260 * (t / sec) ** 2, 0.7), (t) => (t / sec) ** 2), 0, 0.5);
    return level(shape(w, (t) => Math.min(1, (sec - t) / 0.012)), 1);
  },
};
export const makeHits = (id: LayerId, r: Rng): Wave[] => Array.from({ length: layerOf(id).takes }, () => HITS[id](r));

/** 予約する1打。at は部品の頭からの秒 */
export interface Hit {
  layer: LayerId | VoiceId;
  /** 伸びる音を止める秒数。省くと鳴り終わるまで */
  len?: number;
  take: number;
  at: number;
  gain: number;
  rate: number;
  /** 戦っている間だけ、追い込んだときだけ聞こえる */
  hot?: boolean;
  peak?: boolean;
  /** やまびこを付けるか、左右の位置（-1〜1） */
  echo?: boolean;
  pan?: number;
}

/** 拍は部品を選んで並べ、曲は頭から順に弾く。同じ部品は続けず、層もときどき休ませる */
export class Score {
  private readonly last: Partial<Record<LayerId, number>> = {};
  /** 曲の何番目の部品か */
  private at = 0;
  constructor(private readonly r: Rng, readonly scene: SceneId) {}

  next(): Hit[] {
    const n = this.at++;
    const s = sceneOf(this.scene);
    const mood = s.song ? 'plain' : ARC[n % ARC.length];
    return [...this.beat(mood), ...(s.song ? this.play(s, n) : this.push(s, n, mood))];
  }

  /** 戦いが始まったので、頭の一撃から鳴らし直す */
  restart() {
    this.at = 0;
  }

  /** 狩り場。唸る低音をキックの合間に詰める。刺す音は、少しずつ増やし、一度抜いてから頭へ戻る */
  private push(s: Scene, n: number, mood: Mood): Hit[] {
    const { r } = this;
    const { key } = cfg.beat;
    const { roots = ROOTS, riffs = cfg.beat.riffs, stabs = cfg.beat.stabs } = s;
    const step = stepSec(this.scene);
    const root = key + roots[n % roots.length];
    const out: Hit[] = [];
    const add = (voice: VoiceId, midi: number, at: number, gain: number, len: number | undefined, hot: boolean, more: Partial<Hit> = {}) => out.push({ layer: voice, ...pick(voice, midi), at: at * step + r() * cfg.tight, gain, len, hot, ...more });
    const one = (layer: LayerId, at: number, gain: number) => s.drums[layer] && out.push({ layer, take: 0, at, gain: gain * layerOf(layer).gain * s.drums[layer], rate: 1, hot: true });
    // ひと回りと、後半の頭に、大きな一撃を置く
    if (n % ARC.length === 0 || n % ARC.length === 8) one('smash', 0, 1);
    if (n % ARC.length === ARC.length - 1) one('riser', Math.floor(PART_STEPS - RISE / step) * step, 1);
    for (const at of [0, 16]) if (s.bass) add('bass', root, at, s.bass * vary(r, 0.06), 8 * step, false);
    if (s.pad) for (const up of [12, 19]) add('pad', root + up, 0, s.pad, undefined, false);
    const line = riffs[Math.floor(n / 2) % riffs.length];
    if (s.growl) [...line].forEach((c, i) => c !== '.' && (mood !== 'gap' || i < 14) && add('growl', root + parseInt(c, 16), i, s.growl! * (i % 4 === 2 ? 1 : 0.8) * vary(r, 0.05), 0.85 * step, true));
    if (s.stab && (mood === 'full' || mood === 'gap' || (mood === 'stab' && n % 2 === 0))) {
      // 抜く所では、1回だけ長く伸ばして、やまびこを聞かせる
      const hits = [...(mood === 'gap' ? GAP : stabs[Math.floor(r() * stabs.length)])];
      hits.forEach((c, i) => {
        if (c === '.') return;
        // 続けて鳴らす間は短く切り、最後の1つだけ伸ばす
        const last = !hits.slice(i + 1).some((k) => k !== '.');
        for (const [up, k, pan] of [[0, 1, 0], [7, 0.75, -0.45], [12, 0.6, 0.45]]) add(s.stab!, root + s.shift + up, i, (s.gain * k * Number(c)) / 9, (mood === 'gap' ? 10 : last ? 5 : 1.4) * step, true, { echo: true, pan });
      });
    }
    return out;
  }

  /** 街と塔の話。曲を頭から弾く */
  private play(s: Scene, turn: number): Hit[] {
    const { r } = this;
    const step = stepSec(this.scene);
    const song = SONGS[s.song!];
    const parts = song.length / cfg.bars;
    const n = turn % (parts + (s.rest ?? 0));
    const resting = n >= parts;
    const out: Hit[] = [];
    for (let b = 0; b < cfg.bars; b++) {
      const bar = song[((n % parts) * cfg.bars + b) % song.length];
      const from = b * BAR;
      const add = (voice: VoiceId, midi: number, at: number, gain: number, len?: number) => out.push({ layer: voice, ...pick(voice, midi), at: (from + at) * step + r() * cfg.loose, gain, len });
      // 低い弦は、低い打音と同じ拍に置く。2つ目は5度上へ逃がす
      if (s.bass) for (const [at, up, k] of [[0, 0, 1], [8, 0, 0.75], [14, 7, 0.5]]) add('bass', bar.root + up, at, s.bass * k * vary(r, 0.06), 5 * step);
      if (s.pad) for (const up of [12, 12 + bar.third, 19]) add('pad', bar.root + up, 0, s.pad * vary(r, 0.05));
      if (!resting) for (const k of bar.notes) add(s.lead!, k.midi + s.shift, k.step, s.gain * (k.step % 8 ? 0.85 : 1) * vary(r, 0.07), k.len * step);
    }
    return out;
  }

  private beat(mood: Mood): Hit[] {
    const { r } = this;
    const { drums } = sceneOf(this.scene);
    const step_ = stepSec(this.scene);
    return LAYER_IDS.flatMap((layer) => {
      const { chance, parts, takes, gain } = layerOf(layer);
      if (r() >= chance || !drums[layer]) return [];
      const was = this.last[layer];
      let i = Math.floor(r() * (was === undefined ? parts.length : parts.length - 1));
      if (was !== undefined && i >= was) i++;
      this.last[layer] = i;
      const { tense, peak, fill, gap } = layerOf(layer);
      const line = (mood === 'fill' && fill) || (mood === 'gap' && gap) || parts[i];
      const loud = drums[layer] * gain * vary(r, cfg.sway);
      return [...line].flatMap((c, step): Hit[] => c === '.' ? [] : [{
        layer,
        take: Math.floor(r() * takes),
        at: step * step_ + r() * (tense ? cfg.tight : cfg.loose),
        hot: tense,
        peak,
        // 刻みは左右に振り、芯の拍は真ん中に残す
        ...(layer === 'hat' ? { pan: step % 4 === 2 ? 0.35 : -0.35 } : {}),
        gain: loud * (Number(c) / 9) * vary(r, cfg.sway / 2),
        rate: vary(r, cfg.detune),
      }]);
    });
  }
}
