import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/core/math';
import cfg from '../src/data/music.json';
import { Band } from '../src/sound/band';
import { RATE, wave } from '../src/sound/dsp';
import { LAYER_IDS, layerOf, makeHits, PART_SEC, PART_STEPS, Score, STEP_SAMPLES, type LayerId } from '../src/sound/music';

const hits = Object.fromEntries(LAYER_IDS.map((id, i) => [id, makeHits(id, makeRng(701 + i * 31))])) as Record<LayerId, Float32Array[]>;
/** 部品を続けて並べた音。ゲームの中と同じ選び方と時刻で重ねる */
function perform(parts: number, tense: boolean) {
  const score = new Score(makeRng(9));
  const out = wave(PART_SEC * parts + 2);
  for (let p = 0; p < parts; p++) {
    for (const h of score.next()) {
      if (layerOf(h.layer).tense && !tense) continue;
      const w = hits[h.layer][h.take];
      const o = Math.round((p * PART_SEC + h.at) * RATE);
      for (let i = 0; i * h.rate < w.length - 1; i++) out[o + i] += w[Math.floor(i * h.rate)] * h.gain * cfg.volume;
    }
  }
  return out;
}

describe('BGMの波形と部品', () => {
  it.each(LAYER_IDS)('%s の1打は、壊れた値や音割れがなく、無音から始まり無音で終わる', (id) => {
    for (const w of hits[id]) {
      expect(w.every((v) => Number.isFinite(v) && Math.abs(v) <= 1.0001)).toBe(true);
      expect(Math.abs(w[0])).toBeLessThan(0.001);
      expect(Math.abs(w[w.length - 1])).toBeLessThan(0.001);
    }
  });
  it('部品の長さは拍にぴったり合い、1刻みにサンプルの端数が出ない', () => {
    expect(Number.isInteger(STEP_SAMPLES)).toBe(true);
    expect(PART_SEC).toBeCloseTo((cfg.bars * cfg.beats * 60) / cfg.bpm, 9);
    for (const id of LAYER_IDS) for (const p of layerOf(id).parts) expect(p).toMatch(new RegExp(`^[1-9.]{${PART_STEPS}}$`));
  });
  it('同じ部品は続かず、低い拍は休まない', () => {
    const score = new Score(makeRng(4));
    let was = '';
    for (let i = 0; i < 200; i++) {
      const steps = score.next().filter((h) => h.layer === 'pulse').map((h) => Math.floor((h.at * RATE) / STEP_SAMPLES)).join();
      expect(steps).not.toBe('');
      expect(steps).not.toBe(was);
      was = steps;
    }
  });
  it.each([false, true])('10分並べても、音割れも、継ぎ目の段差も、長い無音もない（戦闘中 %s）', (tense) => {
    const n = Math.ceil(600 / PART_SEC);
    const w = perform(n, tense);
    let peak = 0;
    let jump = 0;
    for (let i = 1; i < w.length; i++) {
      peak = Math.max(peak, Math.abs(w[i]));
      jump = Math.max(jump, Math.abs(w[i] - w[i - 1]));
    }
    expect(peak).toBeLessThan(0.25);
    let seam = 0;
    for (let p = 1; p < n; p++) {
      const at = Math.round(p * PART_SEC * RATE);
      for (let i = at - 20; i < at + 20; i++) seam = Math.max(seam, Math.abs(w[i] - w[i - 1]));
    }
    expect(seam).toBeLessThan(jump * 0.5);
    // 聞こえる音が途切れるのは、長くても2拍まで
    let hush = 0;
    let longest = 0;
    for (let i = 0; i < n * PART_SEC * RATE; i++) {
      hush = Math.abs(w[i]) < peak * 0.02 ? hush + 1 : 0;
      longest = Math.max(longest, hush);
    }
    expect(longest / RATE).toBeLessThan(120 / cfg.bpm);
  });
});

/** 予約と音量の変化を書き留めるだけの、にせの AudioContext */
function stage() {
  const srcs: { from: number; to: number; onended: () => void }[] = [];
  const gains: { value: number; calls: [number, number, number][] }[] = [];
  const ctx = {
    currentTime: 0,
    createGain() {
      const gain = { value: 1, calls: [] as [number, number, number][], setTargetAtTime: (...a: [number, number, number]) => gain.calls.push(a) };
      gains.push(gain);
      return { gain, connect: (n: unknown) => n, disconnect() {} };
    },
    createBuffer: () => ({ copyToChannel() {} }),
    createBufferSource() {
      const s = { from: -1, to: Infinity, playbackRate: { value: 1 }, onended: () => {}, connect: (n: unknown) => n, start: (t: number) => (s.from = t), stop: (t: number) => (s.to = t) };
      srcs.push(s);
      return s;
    },
  };
  return { ctx, srcs, gains, band: new Band(ctx as unknown as BaseAudioContext, {} as AudioNode, hits, makeRng(2)) };
}

describe('BGMを流す仕組み', () => {
  it('コマの間隔が乱れても、拍の時刻は揺れず、いつも先まで予約がある', () => {
    const { ctx, srcs, band } = stage();
    const r = makeRng(1);
    while (ctx.currentTime < 60) {
      band.update({ on: true }, 1);
      expect(Math.max(...srcs.map((s) => s.from))).toBeGreaterThan(ctx.currentTime + 0.5);
      ctx.currentTime += 0.01 + r() * 0.3;
    }
    for (const s of srcs) {
      const step = ((s.from - 0.1) * RATE) / STEP_SAMPLES;
      const late = ((step - Math.floor(step + 1e-6)) * STEP_SAMPLES) / RATE;
      expect(late).toBeLessThan(cfg.loose + 1e-4);
    }
  });
  it('止めると小さくなりながら終わり、先の予約が残らない', () => {
    const { ctx, srcs, gains, band } = stage();
    band.update({ on: true }, 1);
    ctx.currentTime = 1;
    band.update({ on: false }, 2);
    expect(band.waiting).toBe(0);
    expect(gains[0].calls.at(-1)![0]).toBe(0);
    expect(srcs.every((s) => s.to <= 5)).toBe(true);
    const n = srcs.length;
    ctx.currentTime = 20;
    band.update({ on: false }, 2);
    expect(srcs.length).toBe(n);
  });
  it('戦いが途切れても、しばらくは層を残してから下げる', () => {
    const { ctx, gains, band } = stage();
    const tense = () => gains[1].calls.map((c) => c[0]);
    band.update({ on: true }, 1);
    band.update({ on: true, tense: true }, 1);
    band.update({ on: true, tense: true }, 1);
    expect(tense()).toEqual([1]);
    ctx.currentTime = cfg.linger - 0.5;
    band.update({ on: true }, 1);
    expect(tense()).toEqual([1]);
    ctx.currentTime = cfg.linger + 0.5;
    band.update({ on: true }, 1);
    expect(tense()).toEqual([1, 0]);
  });
  it('長く固まったあとは、過ぎた分をまとめて鳴らさない', () => {
    const { ctx, srcs, band } = stage();
    band.update({ on: true }, 1);
    const n = srcs.length;
    ctx.currentTime = 100;
    band.update({ on: true }, 1);
    expect(srcs.slice(n).every((s) => s.from >= 100)).toBe(true);
    expect(srcs.length - n).toBeLessThan(80);
  });
});
