import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/core/math';
import cfg from '../src/data/music.json';
import { Band } from '../src/sound/band';
import maps from '../src/data/maps';
import { RATE, wave } from '../src/sound/dsp';
import { ARC, LAYER_IDS, layerOf, makeHits, partSec, PART_STEPS, pick, SCENE_IDS, sceneOf, Score, SONGS, stepSec, type LayerId, type SceneId } from '../src/sound/music';
import { gainOf, PARTS } from '../src/sound/volume';
import { makeVoice, VOICE_IDS, type VoiceId } from '../src/sound/voices';

const hits = Object.fromEntries([...LAYER_IDS.map((id, i) => [id, makeHits(id, makeRng(701 + i * 31))]), ...VOICE_IDS.map((id, i) => [id, makeVoice(id, makeRng(907 + i * 31))])]) as Record<LayerId | VoiceId, Float32Array[]>;
/** 部品を続けて並べた音。ゲームの中と同じ選び方と時刻で重ねる */
function perform(scene: SceneId, parts: number, tense: boolean) {
  const score = new Score(makeRng(9), scene);
  const sec = partSec(scene);
  const out = wave(sec * parts + 6);
  for (let p = 0; p < parts; p++) {
    for (const h of score.next()) {
      if (h.hot && !tense) continue;
      const duck = tense && !h.hot ? cfg.duck : 1;
      const w = hits[h.layer][h.take];
      const o = Math.round((p * sec + h.at) * RATE);
      // 何千万回も回るので、変わらない値は外へ出す。切った音は、聞こえなくなった所でやめる
      const gain = h.gain * duck * cfg.volume;
      const { rate } = h;
      const cut = h.len ? h.len * RATE : Infinity;
      const end = Math.min((w.length - 1) / rate, cut + RATE * 0.7);
      const fade = Math.exp(-1 / (RATE * 0.07));
      for (let i = 0, k = gain; i < end; i++) {
        if (i > cut) k *= fade;
        out[o + i] += w[(i * rate) | 0] * k;
      }
    }
  }
  return out;
}

describe('BGMの波形と部品', () => {
  it.each([...LAYER_IDS, ...VOICE_IDS])('%s の1打は、壊れた値や音割れがなく、無音から始まり無音で終わる', (id) => {
    for (const w of hits[id]) {
      expect(w.every((v) => Number.isFinite(v) && Math.abs(v) <= 1.0001)).toBe(true);
      expect(Math.abs(w[0])).toBeLessThan(0.001);
      expect(Math.abs(w[w.length - 1])).toBeLessThan(0.001);
    }
  });
  it('拍の部品も、曲の小節も、長さがそろっている', () => {
    for (const id of SCENE_IDS) expect(partSec(id)).toBeCloseTo((cfg.bars * cfg.beats * 60) / sceneOf(id).bpm, 9);
    for (const [id, bars] of Object.entries(cfg.songs)) {
      expect(bars.length % cfg.bars, id).toBe(0);
      for (const [, line] of bars) expect(line.split(' ').reduce((n, k) => n + Number(k.split(':')[1]), 0), line).toBe(cfg.beats * cfg.steps);
    }
    for (const id of LAYER_IDS) for (const p of layerOf(id).parts) expect(p).toMatch(new RegExp(`^[1-9.]{${PART_STEPS}}$`));
  });
  it('どの土地にも曲の場面があり、主旋律は楽器の無理のない高さに収まる', () => {
    for (const m of Object.values(maps)) if ('music' in m) expect(SCENE_IDS as string[]).toContain(m.music);
    for (const id of SCENE_IDS) {
      const s = sceneOf(id);
      expect(!!s.song, id).toBe(!s.stab); // 狩り場は拍で押し、旋律を弾くのは街と話だけ
      if (s.song) for (const b of SONGS[s.song]) for (const n of b.notes) {
        const { rate } = pick(s.lead!, n.midi + s.shift);
        expect(Math.abs(Math.log2(rate) * 12), `${id} ${n.midi}`).toBeLessThanOrEqual(8);
      }
    }
  });
  it('ダンジョンと主の部屋は、どれも別の曲で、同じ方角の土地と楽器か速さを1つ分け合う', () => {
    const music = (id: string) => (maps as unknown as Record<string, { music: SceneId }>)[id].music;
    const own = ['works', 'foundry', 'gap', 'spring', 'lane', 'proof'].map(music);
    expect(new Set([...own, ...['waste', 'valley', 'graveyard', 'brine', 'yard', 'still'].map(music)]).size).toBe(12);
    expect(music('weave')).toBe(music('lane'));
    for (const [room, field, boss] of [['gap', 'brine', 'spring'], ['lane', 'yard', 'proof'], ['works', 'graveyard', 'foundry']]) {
      const [r, f, b] = [room, field, boss].map((id) => sceneOf(music(id)));
      expect([r.stab, b.stab], field).toContain(f.stab);
      // 主の部屋は、手前の部屋より速く、低音が重い
      expect(b.bpm, boss).toBeGreaterThan(r.bpm);
      expect(b.growl!, boss).toBeGreaterThan(r.growl!);
    }
  });
  it('場面ごとの低音と刺す音の譜も、長さがそろっている', () => {
    for (const id of SCENE_IDS) for (const line of [...(sceneOf(id).riffs ?? []), ...(sceneOf(id).stabs ?? [])]) expect(line, id).toMatch(new RegExp(`^[0-9a-c.]{${PART_STEPS}}$`));
  });
  it('戦っている間は、どの拍の頭でもキックが鳴り、低音はその合間を埋める', () => {
    for (const id of SCENE_IDS.filter((k) => sceneOf(k).stab)) {
      const score = new Score(makeRng(6), id);
      const at = (h: { at: number }) => Math.floor(h.at / stepSec(id) + 1e-6);
      for (let i = 0; i < 24; i++) {
        const list = score.next().filter((h) => h.hot);
        const kick = new Set(list.filter((h) => h.layer === 'kick').map(at));
        if (!['gap', 'fill'].includes(ARC[i % ARC.length])) for (let k = 0; k < PART_STEPS; k += 4) expect(kick.has(k)).toBe(true);
        expect(list.filter((h) => h.layer === 'growl').every((h) => at(h) % 4 !== 0)).toBe(true);
      }
    }
  });
  it('同じ部品は続かず、低い拍は休まない', () => {
    const score = new Score(makeRng(4), 'waste');
    let was = '';
    for (let i = 0; i < 200; i++) {
      const steps = score.next().filter((h) => h.layer === 'pulse').map((h) => Math.floor(h.at / stepSec('waste') + 1e-6)).join();
      expect(steps).not.toBe('');
      expect(steps).not.toBe(was);
      was = steps;
    }
  });
  it.each(SCENE_IDS.flatMap((id) => (sceneOf(id).drums.kick ? [[id, false], [id, true]] : [[id, false]]) as [SceneId, boolean][]))('%s を1分並べても、音割れも、継ぎ目の段差も、長い無音もない（戦闘中 %s）', (id, tense) => {
    const sec = partSec(id);
    const n = Math.ceil(60 / sec);
    const w = perform(id, n, tense);
    let peak = 0;
    let jump = 0;
    for (let i = 1; i < w.length; i++) {
      peak = Math.max(peak, Math.abs(w[i]));
      jump = Math.max(jump, Math.abs(w[i] - w[i - 1]));
    }
    expect(peak).toBeLessThan(cfg.volume * 4);
    // 拍の無い静かな場面は、段差も小さすぎて比べられない
    if (!sceneOf(id).drums.pulse) return;
    let seam = 0;
    for (let p = 1; p < n; p++) {
      const at = Math.round(p * sec * RATE);
      for (let i = at - 20; i < at + 20; i++) seam = Math.max(seam, Math.abs(w[i] - w[i - 1]));
    }
    expect(seam).toBeLessThan(jump * 0.9);
    // 聞こえる音が途切れるのは、長くても2拍まで
    let hush = 0;
    let longest = 0;
    for (let i = 0; i < n * sec * RATE; i++) {
      hush = Math.abs(w[i]) < peak * 0.02 ? hush + 1 : 0;
      longest = Math.max(longest, hush);
    }
    expect(longest / RATE).toBeLessThan(120 / sceneOf(id).bpm);
  }, 20000);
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
    createDelay: () => ({ delayTime: { value: 0 }, connect: (n: unknown) => n }),
    createBiquadFilter: () => ({ type: '', frequency: { value: 0 }, connect: (n: unknown) => n }),
    createStereoPanner: () => ({ pan: { value: 0 }, connect: (n: unknown) => n }),
    createBuffer: () => ({ copyToChannel() {} }),
    createBufferSource() {
      const s = { from: -1, to: Infinity, playbackRate: { value: 1 }, onended: () => {}, connect: (n: unknown) => n, start: (t: number) => (s.from = t), stop: (t: number) => (s.to = t) };
      srcs.push(s);
      return s;
    },
  };
  return { ctx, srcs, gains, band: new Band(ctx as unknown as BaseAudioContext, {} as AudioNode, hits, makeRng(2)) };
}

it('音の大きさは、はじめの位置で1倍、0で無音、上げるほど大きい', () => {
  for (const p of PARTS) {
    expect(gainOf(p)).toBe(1);
    expect(gainOf(p, 0)).toBe(0);
    for (let v = 5; v <= 100; v += 5) expect(gainOf(p, v)).toBeGreaterThan(gainOf(p, v - 5));
  }
});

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
      const step = (s.from - 0.1) / stepSec('waste');
      const late = (step - Math.floor(step + 1e-6)) * stepSec('waste');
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
  it('場面が変わると、前の曲を引いて、次の曲を頭から始める', () => {
    const { ctx, srcs, band } = stage();
    band.update({ on: true, scene: 'waste' }, 1);
    ctx.currentTime = 1;
    const n = srcs.length;
    band.update({ on: true, scene: 'duel' }, 1);
    expect(srcs.slice(0, n).every((s) => s.to <= 1 + cfg.fade.change * 2 + 0.01)).toBe(true);
    expect(srcs.length).toBeGreaterThan(n);
    expect(Math.min(...srcs.slice(n).map((s) => s.from))).toBeLessThan(1.3);
  });
  it('戦いが始まると、先の予約を捨てて、すぐ頭の一撃から入る', () => {
    const { ctx, srcs, band } = stage();
    band.update({ on: true }, 1);
    ctx.currentTime = 1;
    const n = srcs.length;
    band.update({ on: true, tense: true }, 1);
    for (const s of srcs.slice(0, n)) if (s.from >= 1) expect(s.to).toBeLessThanOrEqual(1);
    expect(Math.min(...srcs.slice(n).map((s) => s.from))).toBeLessThan(1.1);
  });
  it('長く固まったあとは、過ぎた分をまとめて鳴らさない', () => {
    const { ctx, srcs, band } = stage();
    band.update({ on: true }, 1);
    const n = srcs.length;
    ctx.currentTime = 100;
    band.update({ on: true }, 1);
    expect(srcs.slice(n).every((s) => s.from >= 100)).toBe(true);
    expect(srcs.length - n).toBeLessThan(200);
  });
});
