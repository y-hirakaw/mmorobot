import { describe, expect, it } from 'vitest';
import { damp, makeRng, toWorld, turnToward, vec, wrapAngle } from '../src/core/math';

describe('math', () => {
  it('角度を -π〜π に収める', () => {
    expect(wrapAngle(Math.PI * 3.5)).toBeCloseTo(-Math.PI / 2);
    expect(wrapAngle(-Math.PI * 2.25)).toBeCloseTo(-Math.PI / 4);
  });
  it('±π をまたぐときも短い側へ回る', () => {
    expect(turnToward(3.1, -3.1, 1)).toBeCloseTo(-3.1);
  });
  it('ヨー角 0 の正面は +Z、90度で +X を向く', () => {
    const p = toWorld(vec(), Math.PI / 2, vec(0, 0, 1));
    expect(p.x).toBeCloseTo(1);
    expect(p.z).toBeCloseTo(0);
  });
  it('追従は刻み幅によらず同じ所に着く', () => {
    const one = damp(5, 0.1);
    const half = damp(5, 0.05);
    expect(1 - (1 - half) ** 2).toBeCloseTo(one);
  });
  it('乱数は種が同じなら同じ列になる', () => {
    const a = makeRng(7);
    const b = makeRng(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});
