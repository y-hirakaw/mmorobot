import { Vector3, type Camera } from 'three';
import type { Game } from '../core/game';
import { CAPTIVE_PARTS, nearness, nextOff, type CaptivePart } from '../core/unpick';

/** 画面の左右を、彼女の機体の左右とそろえた図（96×88）。彼女の頭の側から見て、左肩の扇が左に来る。反対側へ回ると裏返す */
const SHAPES: Record<CaptivePart, string> = {
  earL: 'M43 15L25 1l5 9 10 10z',
  earR: 'M53 15L71 1l-5 9-10 10z',
  fan: 'M35 33L16 10l4 16zM33 35L5 20l11 13zM32 37L2 34l15 7z',
  armL: 'M29 36l8-2-1 14-2 14h-7l1-14z',
  armR: 'M59 34l8 2 1 12 1 14h-7l-2-14zM70 44h3.5v34H70z',
  legL: 'M37 57h10l-1 14-1 16H36l1-16z',
  legR: 'M49 57h10v14l1 16h-9l-1-16z',
};
const HAMMER = 'M-7-8H7v8H-7zM-2 0h4v12h-4z';

/**
 * 第4話の戦いで出す、ヒナノの機体の図。付いている部位は黄色、外されかけている部位は縁が点滅、外された部位は暗くなる。
 * 左右の槌の印は、外す手が動いている間だけ出る。下の棒は、口までの近さ
 */
export class CaptiveDoll {
  private readonly root = document.createElement('div');
  private readonly parts: Record<CaptivePart, SVGPathElement>;
  private readonly hammers: Record<'left' | 'right', SVGElement>;
  private readonly svg: SVGSVGElement;
  private readonly bar: HTMLElement;
  /** 帯の上の機体に付ける、名前の札 */
  private readonly tag = document.createElement('div');
  private readonly at = new Vector3();
  private on = false;
  private back = false;

  constructor(app: HTMLElement) {
    this.root.className = 'captive-doll';
    this.root.hidden = true;
    this.root.innerHTML = `<b>ヒナノ</b><svg viewBox="-6 0 108 90" aria-label="ヒナノの機体"><path class="body" d="M36 29h24l-2 27H38z"/><path class="body" d="M42 12h12l-1 12H43z"/>${CAPTIVE_PARTS.map((k) => `<path data-c="${k}" d="${SHAPES[k]}"/>`).join('')}<rect class="seat" x="41" y="33" width="14" height="16" rx="3"/><g data-h="left" transform="translate(8 62)"><path d="${HAMMER}"/></g><g data-h="right" transform="translate(88 62)"><path d="${HAMMER}"/></g></svg><div class="mouth"><i></i><svg viewBox="-10 -10 20 20" aria-hidden="true"><circle r="9"/><path d="M-5-5.5h10M-5 0h10M-5 5.5h10"/></svg></div>`;
    app.append(this.root, this.tag);
    this.tag.className = 'captive-tag';
    this.tag.textContent = 'ヒナノ';
    this.tag.hidden = true;
    const at = <T extends Element>(q: string) => this.root.querySelector<T>(q)!;
    this.svg = at('svg');
    this.parts = Object.fromEntries(CAPTIVE_PARTS.map((k) => [k, at(`[data-c=${k}]`)])) as typeof this.parts;
    this.hammers = { left: at('[data-h=left]'), right: at('[data-h=right]') };
    this.bar = at('.mouth i');
  }

  update(g: Game, cam: Camera) {
    const d = g.duel?.captive && g.duel.phase === 'fight' ? g.duel : null;
    if (!!d !== this.on) {
      this.on = !!d;
      this.root.hidden = this.tag.hidden = !d;
      document.body.classList.toggle('has-captive', !!d);
    }
    if (!d) return;
    const c = d.captive!;
    // 札は頭の上。画面の外なら出さない
    const her = g.enemies[c.id];
    // 巻き胴を狙う間は、その札と重ならないよう、手前の足場の側へ下げる
    const reel = g.lock.enemy === c.drum;
    this.at.set(her.pos.x, reel ? 2.4 : 5.6, her.pos.z + (reel ? 6.4 : 2.4)).project(cam);
    const seen = this.at.z < 1 && Math.abs(this.at.x) < 0.96 && Math.abs(this.at.y) < 0.9 && !c.bitten;
    this.tag.classList.toggle('out', !seen);
    if (seen) this.tag.style.transform = `translate(${Math.round(((this.at.x + 1) / 2) * innerWidth)}px, ${Math.round(((1 - this.at.y) / 2) * innerHeight)}px) translate(-50%, -100%)`;
    // 機体の向きで裏返す。真横のあたりでは、行き来してちらつかないよう、そのままにする
    const way = Math.cos(g.player.yaw);
    if (Math.abs(way) > 0.25) this.back = way > 0;
    this.svg.classList.toggle('back', this.back);
    const soon = new Set<CaptivePart>();
    for (const h of c.hands) {
      const n = d.how ? null : nextOff(d, h);
      const busy = !!n && h.wait <= 0;
      this.hammers[h.side].classList.toggle('on', busy);
      this.hammers[h.side].classList.toggle('fast', busy && n.left < 6);
      if (n && n.left < 6) soon.add(n.part);
    }
    for (const k of CAPTIVE_PARTS) {
      this.parts[k].classList.toggle('gone', c.off[k]);
      this.parts[k].classList.toggle('soon', soon.has(k));
    }
    const near = nearness(d);
    this.bar.style.scale = `${Math.round(near * 200) / 200} 1`;
    this.bar.parentElement!.classList.toggle('done', c.drumTorn);
    this.bar.parentElement!.classList.toggle('close', near > 0.65);
  }
}
