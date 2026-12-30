import cfg from '../data/music.json';
import { add, boom, decay, filter, iron, level, noise, RATE, shape, wave, weigh, type Rng, type Wave } from './dsp';

/**
 * 敵のいる場所で、後ろに小さく流れる拍。旋律も和音も持たない。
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

/** 1刻みのサンプル数。端数が出ないテンポを選ぶ */
export const STEP_SAMPLES = (RATE * 60) / cfg.bpm / cfg.steps;
export const PART_STEPS = cfg.beats * cfg.steps * cfg.bars;
/** 部品1つの長さ（秒） */
export const PART_SEC = (PART_STEPS * STEP_SAMPLES) / RATE;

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
  layer: LayerId;
  take: number;
  at: number;
  gain: number;
  rate: number;
}

/** 部品を選んで並べる。同じ部品は続けず、層もときどき休ませる */
export class Score {
  private readonly last: Partial<Record<LayerId, number>> = {};
  constructor(private readonly r: Rng) {}

  next(): Hit[] {
    const { r } = this;
    return LAYER_IDS.flatMap((layer) => {
      const { chance, parts, takes, gain } = layerOf(layer);
      if (r() >= chance) return [];
      const was = this.last[layer];
      let i = Math.floor(r() * (was === undefined ? parts.length : parts.length - 1));
      if (was !== undefined && i >= was) i++;
      this.last[layer] = i;
      const loud = gain * vary(r, cfg.sway);
      return [...parts[i]].flatMap((c, step): Hit[] => c === '.' ? [] : [{
        layer,
        take: Math.floor(r() * takes),
        at: (step * STEP_SAMPLES) / RATE + r() * cfg.loose,
        gain: loud * (Number(c) / 9) * vary(r, cfg.sway / 2),
        rate: vary(r, cfg.detune),
      }]);
    });
  }
}
