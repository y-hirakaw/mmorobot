import cfg from '../data/music.json';
import { add, boom, decay, filter, iron, level, noise, shape, wave, weigh, type Rng, type Wave } from './dsp';
import { PITCHES, type VoiceId } from './voices';

/**
 * 場所や場面のBGM。拍（低い打音、刻み、鉄骨、戦いの拍）に、曲（低い弦、和音、主旋律）を重ねる。
 * 曲は songs の2つだけで、場面（scenes）ごとに速さ、主旋律の楽器、拍の強さを変えて使い回す。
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
}
export type LayerId = keyof typeof cfg.layers;
export const LAYER_IDS = Object.keys(cfg.layers) as LayerId[];
export const layerOf = (id: LayerId): Layer => cfg.layers[id];

export interface Scene {
  label: string;
  bpm: number;
  song: keyof typeof cfg.songs;
  /** 主旋律の楽器、高さのずらし（半音）、大きさ */
  lead: VoiceId;
  shift: number;
  gain: number;
  bass: number;
  pad: number;
  /** 曲をひと回り弾いたあと、拍だけにして休む部品の数 */
  rest: number;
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
})])) as Record<Scene['song'], Bar[]>;
/** いちばん近い高さの波形と、合わせるための速さ */
export function pick(voice: VoiceId, midi: number): { take: number; rate: number } {
  const list = PITCHES[voice];
  const take = list.reduce((b, m, i) => (Math.abs(m - midi) < Math.abs(list[b] - midi) ? i : b), 0);
  return { take, rate: 2 ** ((midi - list[take]) / 12) };
}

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
  // 戦っている間に足す、弁が開け閉めするような中ほどの拍
  drive: (r) => {
    const w = wave(0.24);
    add(w, boom(165 * vary(r, 0.03), 98, 0.035), 0, 1);
    add(w, filter(decay(noise(0.16, r), 0.022, 0.004), 'bp', 620, 0.7), 0, 2.4);
    return level(shape(filter(w, 'lp', 1500), (t) => Math.min(1, t / 0.004)), 1);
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
}

/** 拍は部品を選んで並べ、曲は頭から順に弾く。同じ部品は続けず、層もときどき休ませる */
export class Score {
  private readonly last: Partial<Record<LayerId, number>> = {};
  /** 曲の何番目の部品か */
  private at = 0;
  constructor(private readonly r: Rng, readonly scene: SceneId) {}

  next(): Hit[] {
    return [...this.beat(), ...this.play()];
  }

  private play(): Hit[] {
    const { r } = this;
    const s = sceneOf(this.scene);
    const step = stepSec(this.scene);
    const song = SONGS[s.song];
    const parts = song.length / cfg.bars;
    const n = this.at++ % (parts + s.rest);
    const resting = n >= parts;
    const out: Hit[] = [];
    for (let b = 0; b < cfg.bars; b++) {
      const bar = song[((n % parts) * cfg.bars + b) % song.length];
      const from = b * BAR;
      const add = (voice: VoiceId, midi: number, at: number, gain: number, len?: number) => out.push({ layer: voice, ...pick(voice, midi), at: (from + at) * step + r() * cfg.loose, gain, len });
      // 低い弦は、低い打音と同じ拍に置く。2つ目は5度上へ逃がす
      if (s.bass) for (const [at, up, k] of [[0, 0, 1], [8, 0, 0.75], [14, 7, 0.5]]) add('bass', bar.root + up, at, s.bass * k * vary(r, 0.06), 5 * step);
      if (s.pad) for (const up of [12, 12 + bar.third, 19]) add('pad', bar.root + up, 0, s.pad * vary(r, 0.05));
      if (!resting) for (const k of bar.notes) add(s.lead, k.midi + s.shift, k.step, s.gain * (k.step % 8 ? 0.85 : 1) * vary(r, 0.07), k.len * step);
    }
    return out;
  }

  private beat(): Hit[] {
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
      const loud = drums[layer] * gain * vary(r, cfg.sway);
      return [...parts[i]].flatMap((c, step): Hit[] => c === '.' ? [] : [{
        layer,
        take: Math.floor(r() * takes),
        at: step * step_ + r() * cfg.loose,
        gain: loud * (Number(c) / 9) * vary(r, cfg.sway / 2),
        rate: vary(r, cfg.detune),
      }]);
    });
  }
}
