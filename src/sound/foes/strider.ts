import { add, blast, boom, brown, decay, drive, filter, level, noise, scatter, shape, sizzle, turbine, wave, weigh, type Rng } from '../dsp';

/** 高脚楼の光線。空気を焼く唸りが薙ぐ間続き、地面が弾け続ける */
export const striderBeam = { label: '高脚楼の光線', group: '敵', takes: 2, echo: 0.8, make: (r: Rng) => {
  const w = wave(2.9);
  const hold = (t: number) => Math.min(1, t / 0.04) * (t < 2 ? 1 : Math.exp(-(t - 2) / 0.12));
  add(w, blast(0.014), 0, 1.8);
  add(w, boom(120, 38, 0.16), 0, 1.8);
  add(w, shape(turbine(r, 2.7, (t) => 92 + 26 * Math.min(1, t / 0.3) + 10 * Math.sin(t * 5), 0.6), hold), 0, 1);
  // 焼けた空気の、ざらついた帯
  const rough = filter(noise(2.7, r), 'lp', 55);
  add(w, shape(filter(noise(2.7, r), 'bp', (t) => 1500 + 500 * Math.sin(t * 7), 0.7), (t) => hold(t) * (0.35 + 9 * Math.abs(rough[Math.floor(t * 44100 * 0.5) % rough.length]))), 0, 0.9);
  add(w, shape(filter(brown(2.7, r), 'lp', 130), hold), 0, 2.2);
  add(w, scatter(2.3, r, () => 34, () => filter(decay(noise(0.05, r), 0.006 + r() * 0.012), 'bp', 500 + r() * 1700, 0.8)), 0.05, 0.9);
  add(w, sizzle(r, 0.8, 0.25), 2.0, 0.5);
  return level(drive(weigh(w, 0.8, 0.5), 1.4), 0.85);
} };

export const sounds = { striderBeam };
