import { describe, expect, it } from 'vitest';
import { hipAt, legAt, strideOf } from '../src/view/gait';

const [TH, SH, SOLE] = [0.42, 0.4, 0.07];
const SPEEDS = [1.2, 2.5, 3, 4.6, 6.5, 8.6];
/** 地面から見た足首の高さと、腰から見た前後 */
const ankle = (v: number, p: number) => {
  const s = strideOf(v, TH + SH);
  const hip = hipAt(p, s, TH + SH, SOLE);
  const l = legAt(p, s, hip, TH, SH, SOLE);
  return { l, s, tilt: l.thigh + l.knee + l.foot, y: hip - TH * Math.cos(l.thigh) - SH * Math.cos(l.thigh + l.knee), z: -TH * Math.sin(l.thigh) - SH * Math.sin(l.thigh + l.knee) };
};

describe('乗り手の歩きと走り', () => {
  it('地面に着いた足は、体が進む分だけ後ろへ流れ、滑らない', () => {
    for (const v of SPEEDS) {
      const { s } = ankle(v, 0);
      // 足の裏が地面に平らに着いている間を見る
      for (let u = 0.15; u < 0.5; u += 0.05) {
        const [a, b] = [ankle(v, u * s.stance), ankle(v, (u + 0.04) * s.stance)];
        const moved = a.z - b.z;
        expect(moved / ((0.04 * s.stance) / s.rate), `${v}m/秒 ${u.toFixed(2)}`).toBeCloseTo(v, -Math.log10(v * 0.16));
        expect(a.y, `${v}m/秒の高さ`).toBeCloseTo(SOLE, 1);
      }
    }
  });
  it('足は地面に潜らず、膝は逆に曲がらず、動きは途切れない', () => {
    for (const v of SPEEDS) for (let i = 0; i < 200; i++) {
      const [a, b] = [ankle(v, i / 200), ankle(v, (i + 1) / 200)];
      expect(a.y, `${v} ${i}`).toBeGreaterThan(SOLE - 0.035);
      expect(a.l.knee).toBeGreaterThanOrEqual(0);
      expect(a.l.knee).toBeLessThan(2.4);
      for (const k of ['thigh', 'knee', 'foot'] as const) expect(Math.abs(a.l[k] - b.l[k]), `${v} ${i} ${k}`).toBeLessThan(0.3);
    }
  });
  it('歩くと必ずどちらかの足が着き、走ると両足が離れる時がある', () => {
    expect(strideOf(1.2, TH + SH).stance).toBeGreaterThan(0.5);
    expect(strideOf(8.6, TH + SH).stance).toBeLessThan(0.35);
  });
});
