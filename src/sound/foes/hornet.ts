import { add, drive, filter, growl, level, noise, RATE, shape, wave, type Rng } from '../dsp';
import type { Recipe } from '../recipes';

export const hornetDive: Recipe = {
  label: '羽音が降りてくる', group: '敵', takes: 4, echo: 0.35,
  // ブゥゥンと濁った羽の震えが、近づくにつれて高く、荒くなる
  make: (r: Rng) => {
    const sec = 1.15;
    const w = wave(sec);
    const k = 0.94 + r() * 0.12;
    const hz = (t: number) => (112 + 120 * Math.min(1, t / 0.85) ** 1.6) * k;
    const env = (t: number) => Math.min(1, t / 0.12) * (0.45 + 0.55 * Math.min(1, t / 0.7)) * Math.min(1, Math.max(0, (sec - t) / 0.28)) ** 1.5;
    // 羽が空気を叩く回数で、音の粗さを刻む
    let p = 0;
    const beat = wave(sec).map((_, i) => 0.5 + 0.5 * Math.sin((p += (Math.PI * 2 * hz(i / RATE) * 0.5) / RATE)));
    const buzz = growl(r, sec, hz, (t) => 900 + 2300 * Math.min(1, t / 0.8), 0.7);
    add(w, shape(buzz, env), 0, 1);
    const air = filter(noise(sec, r), 'bp', (t) => hz(t) * 7, 0.8).map((v, i) => v * beat[i]);
    add(w, shape(air, env), 0, 1.5);
    return level(drive(filter(w, 'hp', 90), 1.4), 0.8);
  },
};

export const sounds = { hornetDive };
