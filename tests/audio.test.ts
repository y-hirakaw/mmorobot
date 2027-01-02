import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RATE, resample, type Wave } from '../src/sound/dsp';
import type { Sound } from '../src/view/audio';
import { waterNear } from '../src/core/terrace';
import { createWorld } from '../src/core/world';

/** 本物と同じく、サンプルレートの違うバッファを渡すと例外を出す、にせの AudioContext */
class Buffer {
  readonly data: Float32Array[];
  constructor(readonly numberOfChannels: number, readonly length: number, readonly sampleRate: number) {
    this.data = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
  }
  getChannelData(i: number) { return this.data[i]; }
  copyToChannel(w: Float32Array, i: number) { this.data[i].set(w); }
}
const param = () => ({ value: 0, setTargetAtTime(v: number) { this.value = v; } });
const node = () => ({ gain: param(), connect: (to: unknown) => to, threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), curve: null });
let hz = RATE;
let broken = false;
let echoes: { normalize: boolean; buffer: Buffer | null }[] = [];
class Context {
  sampleRate = hz;
  currentTime = 0;
  state = 'running';
  destination = {};
  createGain = node;
  createDynamicsCompressor = node;
  createWaveShaper = node;
  createBuffer(n: number, len: number, rate: number) { return new Buffer(n, len, rate); }
  createConvolver() {
    const { sampleRate } = this;
    let has: Buffer | null = null;
    const n = {
      normalize: true,
      connect: (to: unknown) => to,
      get buffer() { return has; },
      set buffer(b: Buffer | null) {
        if (broken || (b && b.sampleRate !== sampleRate)) throw new DOMException('The buffer sample rate does not match', 'NotSupportedError');
        has = b;
      },
    };
    echoes.push(n);
    return n;
  }
}
/** 波形を作る別の処理。テストの好きな時に届ける */
let worker: { onmessage?(e: unknown): void };
vi.mock('../src/sound/worker?worker&inline', () => ({ default: class { constructor() { worker = this; } } }));

const IR = (): [Wave, Wave] => [0, 1].map((k) => Float32Array.from({ length: 4410 }, (_, i) => Math.exp(-i / 900) * Math.sin(i * (0.05 + k * 0.02)))) as [Wave, Wave];
const arrive = () => worker.onmessage!({ data: { echo: IR(), room: IR() } });
const inside = (s: Sound) => s as unknown as { echo: unknown; room: unknown; noise: Buffer | undefined };
const told = vi.fn();
const make = async () => new (await import('../src/view/audio')).Sound();

beforeEach(() => {
  hz = RATE;
  broken = false;
  echoes = [];
  told.mockClear();
  vi.stubGlobal('AudioContext', Context);
  vi.stubGlobal('document', { hidden: false, addEventListener() {} });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} });
  vi.stubGlobal('reportError', told);
});
afterEach(() => vi.unstubAllGlobals());

describe('反響の準備', () => {
  for (const rate of [44100, 48000]) for (const first of [true, false]) it(`${rate}Hz の端末で、反響が始まりより${first ? '先' : '後'}に届いても、全部そろう`, async () => {
    hz = rate;
    const s = await make();
    if (first) arrive();
    s.start();
    if (!first) arrive();
    expect(told).not.toHaveBeenCalled();
    expect(inside(s).echo).toBeTruthy();
    expect(inside(s).room).toBeTruthy();
    expect(inside(s).noise?.sampleRate).toBe(rate);
    expect(echoes.map((e) => e.buffer?.sampleRate)).toEqual([rate, rate]);
    // 畳み込みの大きさは、点の合計で決まる。端末が違っても変わらない
    const sum = (w: Float32Array) => w.reduce((a, v) => a + v, 0);
    for (const e of echoes) for (const c of [0, 1]) expect(sum(e.buffer!.data[c])).toBeCloseTo(sum(IR()[c]), 1);
  });
  for (const first of [true, false]) it(`作れなくても、始まりは最後まで進み、知らせは残る（反響が${first ? '先' : '後'}）`, async () => {
    broken = true;
    const s = await make();
    if (first) arrive();
    expect(() => s.start()).not.toThrow();
    if (!first) expect(arrive).not.toThrow();
    expect(told).toHaveBeenCalledTimes(1);
    expect(inside(s).noise).toBeTruthy();
    expect(inside(s).echo).toBeNull();
    expect(inside(s).room).toBeNull();
  });
});

describe('サンプルレートの変換', () => {
  const tone = (rate: number, f: number, sec = 0.2) => Float32Array.from({ length: Math.round(rate * sec) }, (_, i) => Math.sin((2 * Math.PI * f * i) / rate));
  it('長さ（秒）、高さ、大きさが変わらない', () => {
    for (const to of [48000, 96000, 22050, 44099.5]) for (const f of [110, 1000, 7000]) {
      const [got, want] = [resample(tone(RATE, f), to), tone(to, f)];
      expect(Math.abs(got.length - want.length)).toBeLessThanOrEqual(1);
      for (let i = 400; i < want.length - 400; i += 7) expect(Math.abs(got[i] - want[i]), `${to}Hz の ${f}Hz`).toBeLessThan(0.02);
    }
  });
  it('入りきらない高さは、折り返さずに消える', () => {
    const w = resample(tone(RATE, 15000), 16000);
    expect(Math.max(...w.slice(200, -200).map(Math.abs))).toBeLessThan(0.02);
  });
});

describe('水路と滝の音', () => {
  const near = { x: Math.sin(2.9) * 80, y: 0, z: Math.cos(2.9) * 80 };
  /** 鳴り続ける音だけを入れた Sound */
  const ready = async () => {
    vi.stubGlobal('AudioContext', class extends Context {
      createBiquadFilter() { return { ...node(), type: '', frequency: param() }; }
      createBufferSource() { return { ...node(), buffer: null, loop: false, playbackRate: param(), start() {} }; }
    });
    const s = await make();
    s.start();
    (s as unknown as { bank_: { waves: object } }).bank_.waves = { stream: [new Float32Array(100)], jet: [new Float32Array(100)] };
    const loud = (id: string) => (s as unknown as { loops: Record<string, { vol: { gain: { value: number } } }> }).loops[id]?.vol.gain.value ?? 0;
    return { s, loud };
  };
  it('そばで鳴り、歩いて離れるか街を出ると止まる', async () => {
    const { s, loud } = await ready();
    const town = createWorld('town');
    const at = (w: typeof town, p: typeof near) => { s.hold('stream', waterNear(w, p) * 0.07, 0.5); return loud('stream'); };
    expect(at(town, near)).toBeGreaterThan(0.05);
    // 滝から広場へ歩くあいだ、だんだん小さくなる
    const walk = Array.from({ length: 9 }, (_, i) => at(town, { x: near.x * (1 - i / 8), y: 0, z: near.z * (1 - i / 8) }));
    walk.slice(1).forEach((v, i) => expect(v).toBeLessThanOrEqual(walk[i]));
    expect(walk[8]).toBe(0);
    expect(at(town, near)).toBeGreaterThan(0);
    expect(at(createWorld('waste'), near)).toBe(0);
  });
  it('別の画面や話に入ると、鳴り続ける音がすべて止まる', async () => {
    const { s, loud } = await ready();
    s.hold('stream', 0.07);
    s.hold('jet', 0.4);
    s.still();
    expect([loud('stream'), loud('jet')]).toEqual([0, 0]);
  });
});

describe('不具合の知らせ', () => {
  it('文面ごとに1回、5種類まで送る', async () => {
    const on: Record<string, (e: unknown) => void> = {};
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('dataLayer', []);
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('location', { hostname: (await import('../src/data/track.json')).default.host });
    vi.stubGlobal('document', { createElement: () => ({}), head: { append() {} } });
    vi.stubGlobal('addEventListener', (k: string, f: (e: unknown) => void) => (on[k] = f));
    vi.resetModules();
    await import('../src/track');
    for (const m of ['a', 'a', 'b', 'c', 'a', 'd', 'e', 'f', 'g']) on.error({ message: m });
    const sent = (globalThis as unknown as { dataLayer: ArrayLike<unknown>[] }).dataLayer.filter((k) => k[1] === 'js_error').map((k) => (k[2] as { message: string }).message);
    expect(sent).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
});
