import type { Fight, Steer } from '../attacks';
import { alive, place, type EnemyType } from '../enemy';
import { clamp } from '../math';
import type { Params } from './index';

/**
 * 母工廠。背の扉を開け、倒された群れの代わりを甲板から送り出す。
 * mem の中身：wait（次に扉を開けるまで）、open（開いてから飛び出すまで）、puff（煙突の煙の間）
 */
export function carrier({ e, def, dt, fallen, revive, cue }: Fight, p: Params) {
  const m = e.mem;
  const brood = def.special!.brood as EnemyType;
  if (m.held) {
    if (m.open > 0) m.wait = p.wait * 0.5;
    Object.assign(m, { held: 0, open: 0 });
  }
  m.puff = (m.puff ?? 0) - dt;
  if (m.puff <= 0) {
    m.puff = p.puff;
    cue('smoke', { ...e.pos });
  }
  if (!alive(e, 'armL') || e.glitch.armL > 0) return void (m.open = 0);
  if (m.open > 0) {
    m.open -= dt;
    if (m.open > 0) return;
    // 左右の舷側から飛び降りる
    for (let i = 0; i < p.wave; i++) {
      const side = i % 2 ? -1 : 1;
      const pos = place(e, [side * p.side, p.deck, p.back + Math.floor(i / 2) * p.gap]);
      if (revive(brood, pos)) cue('leap', pos);
    }
    m.wait = p.wait;
    return;
  }
  m.wait = Math.max(0, (m.wait ?? p.first) - dt);
  if (m.wait > 0 || fallen(brood) === 0) return;
  m.open = p.open;
  cue('open', place(e, def.parts.armL!.offset), undefined, p.open);
}

/** 距離を保って砲で応戦する。砲も扉も失うと、履帯を全開にして轢きに来る */
export function crawl({ def, d, armed }: Fight): ReturnType<Steer> {
  return armed ? { near: clamp((d - def.move.range) / 15, -1, 1), side: 0 } : { near: d > 4 ? (def.special!.rush as number) : 0, side: 0 };
}

/** この敵が持つ攻撃（special.id）と動き方（move） */
export const specials = { carrier };
export const steers = { crawl };
