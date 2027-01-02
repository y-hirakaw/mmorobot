import type { Fight, Steer } from '../attacks';
import { alive, enemyDef, partRatio, type Enemy, type PartId } from '../enemy';
import { clamp, vec, type Vec3 } from '../math';
import type { World } from '../world';
import type { Params, Special } from './index';

/** レールを走る、確かめる、止まって次を待つ */
export const SLIDE = 0;
export const ACT = 1;
export const REST = 2;
/** 確かめの種類と、それを担う部位。寸法、引き、流し */
export const SIZE = 0;
export const PULL = 1;
export const FLOW = 2;
const DUTY: PartId[] = ['armR', 'armL', 'legs'];
/** 枠の空いた所。機体の左（+X）、右、上、下 */
export const HOLES = 4;

const P = (e: Enemy) => enemyDef(e).special as unknown as Params;

/** 枠の空いた所の四角 [x の端、x の端、y の下、y の上]。判定と見た目で同じ物を使う */
export function holeOf(p: Params, k: number): [number, number, number, number] {
  if (k === 2) return [-p.edge, p.edge, p.sill, p.top];
  if (k === 3) return [-p.edge, p.edge, 0, p.beam];
  const s = k === 1 ? -1 : 1;
  return [s * p.side - p.open, s * p.side + p.open, 0, p.head];
}
/** 機体が、空いた所を通れる位置に居るか。縁には少しゆとりを持たせる */
export function passes(p: Params, k: number, at: Vec3): boolean {
  const [x0, x1, y0, y1] = holeOf(p, k);
  return at.x > x0 + p.slim && at.x < x1 - p.slim && at.y > y0 - p.ease && at.y + p.tall < y1 + p.ease;
}

/** 床のレールに乗ったまま、相手との間合いを取り直すときだけ走る */
const rail: Steer = ({ e, t, nx, nz }: Fight) => {
  const p = P(e);
  let vz = 0;
  if ((e.mem.phase ?? SLIDE) === SLIDE && e.mem.to !== undefined) vz = clamp((e.mem.to - e.pos.z) / 6, -1, 1);
  // 確かめる部位が無くなると、前後に走り続けて押しのける
  if (!DUTY.some((k) => alive(e, k))) vz = clamp((t.pos.z - e.pos.z) / 8, -0.5, 0.5);
  const x = clamp(-e.pos.x, -1, 1);
  if ((e.pos.z > p.far && vz > 0) || (e.pos.z < p.near && vz < 0)) vz = 0;
  return { near: x * nx + vz * nz, side: x * nz - vz * nx };
};

/** 床の帯の速さを、この機械が決める。止められている間と、倒れたあとは、ふだんの速さに戻る */
function drive(world: World, e: Enemy) {
  if (!world.belts?.length || e.mem.owns) return;
  e.mem.owns = 1;
  world.belts = world.belts.map((b) => {
    const { vz } = b;
    return Object.defineProperty({ ...b }, 'vz', { get: () => (e.mode === 'dead' ? vz : !alive(e, 'legs') ? 0 : e.mode === 'fight' && e.stun <= 0 && e.float <= 0 && e.mem.run ? e.mem.run : vz) });
  });
}

/**
 * 検め手。出来た体の寸法と強さを、1体ずつ確かめる門。狙っているのではなく、次の1体として扱っている。
 * 寸法は、空いた所の違う枠を、床に沿って通す。引きは、両わきの腕を相手の横まで伸ばしてつかむ。流しは、床の帯を急に速くして、端の当て板まで運ぶ。
 * 終わると止まって次を待つ。もいだ部位の番が来ると空振りになり、もっと長く止まる。胴が減ると2つ重ねる。
 * mem の中身：phase と left（段と残り秒数）、to（走る先）、last と hole（前の確かめと枠）、a0〜a2（番が来ていない回数）、got（この番で当たったか）、dry（空振り）、
 * beat（長い休みからの回数）、lull（長い休みの間か）、
 * s と st（枠が出ているか、出てからの秒数。負の間は待ち）と sz と sd（枠の場所と向き）と sh（通り過ぎたか）、
 * g と gt と gz と gy（腕の、出ているか、秒数、つかむ場所）、f と ft と fd と fh（帯の、速いか、秒数、向き、当たったか）、run（帯の速さ）
 */
export const prove: Special = (f, p) => {
  const { e, t, dt, rng, world } = f;
  const m = e.mem;
  drive(world, e);
  m.brace = 1;
  e.yaw = 0;
  const go = (phase: number, left: number) => Object.assign(m, { phase, left });
  const works = (k: number) => alive(e, DUTY[k]) && e.glitch[DUTY[k]] <= 0;
  const any = DUTY.some((k) => alive(e, k));
  const wild = partRatio(e, 'core') < p.wild;
  const clear = () => Object.assign(m, { s: 0, g: 0, f: 0, run: 0 });
  const rest = (k = 1) => {
    // 緩急。短い休みで続けて確かめたあとは、次の体が来るまで長く待つ。ここが攻めどき（本人、2027-01-02）
    m.beat = (m.beat ?? 0) + 1;
    const long = m.beat >= p.burst;
    if (long) m.beat = 0;
    go(REST, long ? p.breath : (m.dry ? p.dry : m.got ? p.rest * 0.7 : p.rest) * k);
    m.lull = long ? 1 : 0;
    f.cue('ease', { ...e.pos }, undefined, m.left);
  };
  const slide = () => {
    // 相手の居る側の、決まった間合いへ走る。端では、近いまま止まる
    const side = t.pos.z < e.pos.z ? 1 : -1;
    m.to = clamp(t.pos.z + side * p.gap, p.near, p.far);
    go(SLIDE, p.slide);
    if (Math.abs(m.to - e.pos.z) > 6) f.cue('roll', { ...e.pos });
  };
  if (m.phase === undefined) Object.assign(m, { last: -1, hole: -1, a0: 0, a1: 1, a2: 1, to: e.pos.z, got: 0, dry: 0, ...{ phase: SLIDE, left: p.first } });
  if (m.held) {
    m.held = 0;
    clear();
    rest(0.5);
  }
  m.left -= dt;

  const start = (kind: number, wait: number) => {
    if (!works(kind)) {
      m.dry = 1;
      return f.cue('dry', { ...e.pos }, undefined, kind);
    }
    if (kind === SIZE) {
      // 空いた所は毎回変える。初めから通れる所に居れば、ほかを選びやすくする
      const list = Array.from({ length: HOLES }, (_, k) => ({ k, w: k === m.hole ? 0 : (k === 3 ? p.low : 1) * (passes(p, k, t.pos) && k !== 3 ? 0.35 : 1) }));
      let r = rng() * list.reduce((v, q) => v + q.w, 0);
      m.hole = (list.find((q) => (r -= q.w) < 0) ?? list[0]).k;
      Object.assign(m, { s: 1, st: -wait, sd: t.pos.z < e.pos.z ? -1 : 1, sh: 0 });
      // 真下に潜った相手も枠の前に来るよう、反対の面から出す
      m.sz = e.pos.z - m.sd * p.out;
      if (!wait) f.cue('frame', vec(0, 0, m.sz), undefined, m.hole);
    } else if (kind === PULL) {
      Object.assign(m, { g: 1, gt: -wait, gz: t.pos.z, gy: clamp(t.pos.y, 0, p.high), gh: 0 });
      f.cue('reach', vec(0, 0, m.gz), undefined, p.follow + p.set);
    } else {
      Object.assign(m, { f: 1, ft: -wait, fd: rng() < p.away ? Math.sign(t.pos.z - e.pos.z) || -1 : Math.sign(e.pos.z - t.pos.z) || 1, fh: 0 });
      f.cue('stir', vec(0, 0, e.pos.z), vec(0, 0, m.fd), p.stir);
    }
  };

  switch (m.phase) {
    case SLIDE: {
      if (m.left > 0 && Math.abs(m.to - e.pos.z) > 1.5) break;
      if (m.left > p.slide - p.settle && m.last >= 0) break;
      if (!any || !t.active) { slide(); break; }
      // 久しく番の来ていない確かめほど選びやすい。同じ物は続けない
      const pick = (skip: number[]) => {
        const list = [SIZE, PULL, FLOW].filter((k) => !skip.includes(k)).map((k) => ({ k, w: (1 + m[`a${k}`]) ** 2 }));
        let r = rng() * list.reduce((v, q) => v + q.w, 0);
        return (list.find((q) => (r -= q.w) < 0) ?? list[0]).k;
      };
      const kind = pick([m.last]);
      for (const k of [SIZE, PULL, FLOW]) m[`a${k}`] = k === kind ? 0 : m[`a${k}`] + 1;
      Object.assign(m, { last: kind, got: 0, dry: 0 });
      go(ACT, 9);
      // 枠は後から出す。引きと重なっても、つかむ腕を抜けてから枠の空いた所へ走れる
      const two = wild ? pick([kind]) : -1;
      if (two >= 0) m[`a${two}`] = 0;
      for (const k of [kind, two]) if (k >= 0) start(k, k === SIZE && two >= 0 && (kind === PULL || two === PULL) && works(PULL) ? p.lag : 0);
      if (!m.s && !m.g && !m.f) rest();
      break;
    }
    case ACT:
      // 枠は相手を通り過ぎたら、走り終わるのを待たない
      if ((!m.s || m.sh) && !m.g && !m.f) rest();
      break;
    default:
      if (m.left <= 0) slide();
  }

  if (m.s) {
    const was = m.st;
    m.st += dt;
    if (was < 0 && m.st >= 0) {
      m.sz = e.pos.z - m.sd * p.out;
      f.cue('frame', vec(0, 0, m.sz), undefined, m.hole);
    }
    if (!works(SIZE) && m.st < p.warn) m.s = 0;
    else if (m.st >= p.warn) {
      if (was < p.warn) f.cue('send', vec(0, 0, m.sz), undefined, m.sd);
      const from = m.sz;
      m.sz += m.sd * p.speed * Math.min(1, 0.25 + (m.st - p.warn) * 3) * dt;
      if (!m.sh && (t.pos.z - from) * m.sd >= 0 && (t.pos.z - m.sz) * m.sd < 0) {
        m.sh = 1;
        if (passes(p, m.hole, t.pos)) f.cue('pass', { ...t.pos });
        else if (t.active) {
          m.got = 1;
          f.hurt(p.size, vec(0, 0, m.sd));
          f.shove(vec(0, 6, m.sd * p.push));
          f.cue('bump', { ...t.pos });
        }
      }
      if (m.sz < p.low0 || m.sz > p.low1) {
        m.s = 0;
        f.cue('fold', vec(0, 0, m.sz));
      }
    }
  }

  if (m.g) {
    const was = m.gt;
    m.gt += dt;
    if (!works(PULL)) m.g = 0;
    else {
      // 初めは相手の横へ付いていき、決まった所で止まってから閉じる
      if (m.gt < p.follow) Object.assign(m, { gz: m.gz + clamp(t.pos.z - m.gz, -p.chase * dt, p.chase * dt), gy: clamp(t.pos.y, 0, p.high) });
      else if (was < p.follow) f.cue('set', vec(0, m.gy, m.gz), undefined, p.set);
      if (was < p.follow + p.set && m.gt >= p.follow + p.set) {
        f.cue('grab', vec(0, m.gy, m.gz));
        if (t.active && Math.abs(t.pos.z - m.gz) < p.jaw && Math.abs(t.pos.y - m.gy) < p.reach) {
          m.got = m.gh = 1;
          f.hurt(p.pull, vec(0, 0.4, Math.sign(t.pos.z - e.pos.z) || -1));
          f.shove(vec(0, 9, 0));
          f.cue('caught', { ...t.pos });
        }
      }
      if (m.gt > p.follow + p.set + p.grip) m.g = 0;
    }
  }

  if (m.f) {
    const was = m.ft;
    m.ft += dt;
    if (!works(FLOW)) Object.assign(m, { f: 0, run: 0 });
    else if (m.ft >= p.stir) {
      if (was < p.stir) f.cue('rush', vec(0, 0, e.pos.z), vec(0, 0, m.fd), p.flow);
      const k = Math.min(1, (m.ft - p.stir) / 0.35);
      m.run = m.fd * p.haul * k;
      const end = m.fd < 0 ? p.stop0 : p.stop1;
      const on = Math.abs(t.pos.x) < p.belt && t.pos.y < 1.2;
      if (!m.fh && on && t.active && (t.pos.z - end) * m.fd > -p.wall) {
        m.fh = m.got = 1;
        f.hurt(p.press, vec(0, 0, m.fd));
        f.shove(vec((Math.sign(t.pos.x) || 1) * p.push * 1.6, 8, -m.fd * p.push));
        f.cue('crash', vec(t.pos.x, 0, end));
      }
      if (m.ft > p.stir + p.flow) {
        Object.assign(m, { f: 0, run: 0 });
        f.cue('calm', vec(0, 0, e.pos.z));
      }
    } else m.run = -m.fd * 1.2;
  }
};

export const specials = { prove };
export const steers = { rail };
