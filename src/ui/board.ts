import { artDef, artLevel, artShort, branchesOf, maxOf, passiveOf, roadOf, rootOf, unlocked, type ArtBook, type ArtId } from '../core/arts';
import { MARKS } from './marks';
import { SCHOOL } from '../view/artView';

/**
 * スキルツリーを、集積回路の基板として描く。
 * 使うスキルは四角い石、覚えるだけで効くスキルは「常時」の札が付いた丸い部品、派生は銅の配線。覚えた所まで電気が流れる。
 * 位置はここですべて計算する（配線を45度で曲げるため）。
 */
const CORE = { w: 132, h: 58, y: 16 };
/** 1段目の石の中心の高さと、段の間隔 */
const TOP = 196;
const ROW = 142;
const CHIP = 29;
const PART = 22;

interface Spot { id: ArtId; x: number; y: number }
type P = [number, number];

/** 葉を左から並べ、親は子の真ん中に置く。top は最初の列の番号 */
function place(id: ArtId, depth: number, from: number, out: Spot[], COL: number): number {
  const kids = branchesOf(id);
  let next = from;
  const xs: number[] = [];
  for (const k of kids) {
    const at = out.length;
    next = place(k, depth + 1, next, out, COL);
    xs.push(out.slice(at).find((s) => s.id === k)!.x);
  }
  if (!kids.length) next++;
  out.push({ id, x: xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : (from + 0.5) * COL, y: TOP + depth * ROW });
  return next;
}

/** 縦、横、縦とつなぐ配線。角は45度で落とす */
function wire([x0, y0]: P, [x1, y1]: P, turn: number): string {
  const d = x1 - x0;
  if (Math.abs(d) < 1) return `M${x0} ${y0}V${y1}`;
  const c = Math.min(11, Math.abs(d) / 2);
  const s = Math.sign(d);
  return `M${x0} ${y0}V${turn - c}L${x0 + s * c} ${turn}H${x1 - s * c}L${x1} ${turn + c}V${y1}`;
}

/** 基板に走る飾りの配線。石の脇から出て、小さな穴で終わる。毎回同じ形になる */
function stubs(s: Spot, n: number, thin: number): string {
  let seed = n * 7919 + 13;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const half = passiveOf(s.id) ? PART + 4 : CHIP + 5;
  let d = '';
  let via = '';
  for (const side of [-1, 1]) for (const dy of [-15, -5, 5, 15]) {
    if (r() < thin || (passiveOf(s.id) && Math.abs(dy) > 5)) continue;
    const x = s.x + side * half;
    const y = s.y + dy;
    const k = 3 + r() * 4;
    const up = dy < 0 ? -1 : 1;
    const run = 3 + r() * 12;
    d += `M${x} ${y}h${side * k}l${side * 4} ${up * 4}v${up * run}`;
    via += `<circle cx="${x + side * (k + 4)}" cy="${y + up * (4 + run + 2)}" r="2"/>`;
  }
  return `<path d="${d}"/>${via}`;
}

/** act は、いまポイントを振れるか（街の外では振れない）。name を渡すと、真ん中の石にレベルの代わりに出す */
export function board(b: ArtBook, mine: ArtId[], picked: ArtId, free: number, spark: ArtId | null, act: boolean, name = ''): string {
  const roots = mine.filter((id) => !rootOf(id));
  // 狭い画面では詰めて、横に送らずに見えるようにする。広い画面では余白を使って広げる
  const leaves = mine.filter((id) => !branchesOf(id).length).length;
  const COL = Math.max(70, Math.min(innerWidth <= 760 ? 104 : 132, Math.floor(((innerWidth <= 760 ? innerWidth - 36 : innerHeight <= 460 ? innerWidth - 434 : innerWidth <= 1240 ? innerWidth - 170 : innerWidth - 590) - 2) / leaves)));
  const spots: Spot[] = [];
  let cols = 0;
  const zones: { road: string; from: number; to: number }[] = [];
  const shared = mine.some(roadOf) ? '共通' : '';
  for (const id of roots) {
    const from = cols;
    cols = place(id, 0, cols, spots, COL);
    const road = roadOf(id) || shared;
    const last = zones[zones.length - 1];
    if (last && last.road === road) last.to = cols;
    else zones.push({ road, from, to: cols });
  }
  const w = Math.max(cols * COL, 280);
  const pad = (w - cols * COL) / 2;
  for (const s of spots) s.x += pad;
  const h = Math.max(...spots.map((s) => s.y)) + 84;
  const at = (id: ArtId) => spots.find((s) => s.id === id)!;
  const color = (id: ArtId) => SCHOOL[artDef(id).school][0];
  const mid = w / 2;

  const cold: string[] = [];
  const live: string[] = [];
  const gates: string[] = [];
  // 流れる光は、選んだ石から中央までの道だけに付ける
  const path = new Set<ArtId>();
  for (let k: ArtId | undefined = picked; k; k = rootOf(k)?.from) path.add(k);
  const run = (d: string, id: ArtId) => {
    cold.push(d);
    if (artLevel(b, id) > 0) live.push(`<g class="${id === spark ? 'surge' : ''}" style="--c:${color(id)}"><path class="halo" d="${d}"/><path class="hot" d="${d}"/>${path.has(id) ? `<path class="flow" d="${d}"/>` : ''}</g>`);
  };
  // 中央の石から1段目へ。外側ほど上で曲げると、配線どうしが交わらない
  const out = (id: ArtId) => Math.abs(at(id).x - mid);
  const order = [...roots].sort((a, z) => out(z) - out(a));
  roots.forEach((id, i) => {
    const s = at(id);
    const pin = mid + (i - (roots.length - 1) / 2) * Math.min(18, (CORE.w - 24) / roots.length);
    run(wire([pin, CORE.y + CORE.h + 5], [s.x, s.y - CHIP - 6], CORE.y + CORE.h + 18 + order.indexOf(id) * 7), id);
  });
  for (const s of spots) {
    const r = rootOf(s.id);
    if (!r) continue;
    const p = at(r.from);
    const kids = branchesOf(r.from);
    const pin = p.x + (kids.indexOf(s.id) - (kids.length - 1) / 2) * 14;
    const top = s.y - (passiveOf(s.id) ? PART - 1 : CHIP + 5);
    // 名前と段の印の下から出す
    run(wire([pin, p.y + (passiveOf(p.id) ? 51 : 62)], [s.x, top], p.y + 76), s.id);
    gates.push(`<span class="gate ${unlocked(b, s.id) ? 'met' : ''}" style="left:${s.x}px;top:${s.y - 48}px;--c:${color(s.id)}">要 Lv${r.need}</span>`);
  }

  const chips = [...spots].sort((p, q) => mine.indexOf(p.id) - mine.indexOf(q.id)).map(({ id, x, y }) => {
    const lv = artLevel(b, id);
    const open = unlocked(b, id);
    const slot = b.set.indexOf(id);
    // 「+」は、まだ覚えていない石だけ。覚えた石は、次の段の印を明滅させる
    const can = act && !lv && open && free > 0;
    const next = act && lv > 0 && free > 0 && lv < maxOf(id);
    const state = lv ? `レベル${lv}` : open ? '覚えられる' : '未解放';
    return `<button class="stone ${passiveOf(id) ? 'part' : ''} ${lv ? 'on' : ''} ${open ? '' : 'shut'} ${slot >= 0 ? 'set' : ''} ${can ? 'can' : ''} ${id === spark ? 'surge' : ''}" style="left:${x}px;top:${y}px;--c:${color(id)}" data-do="artPick" data-arg="${id}" aria-pressed="${picked === id}" aria-label="${artDef(id).name}${passiveOf(id) ? '（常時）' : ''}、${state}${slot >= 0 ? `、${slot + 1}番に持ち込み中` : ''}">
      <span class="body"><q aria-hidden="true">${passiveOf(id) ? 'R' : 'U'}${mine.indexOf(id) + 1}</q><i><svg viewBox="0 0 24 24"><path pathLength="1" d="${MARKS[id]}"/></svg></i>${passiveOf(id) ? '<u class="ever">常時</u>' : slot >= 0 ? `<u>${slot + 1}</u>` : ''}</span>
      <b>${artShort(id)}</b>
      <span class="leds">${Array.from({ length: maxOf(id) }, (_, i) => `<s class="${i < lv ? 'lit' : next && i === lv ? 'next' : ''}"></s>`).join('')}</span>
    </button>`;
  }).join('');

  return `<div class="pcb${name ? ' high' : ''}"><span class="print" aria-hidden="true">MAIN BOARD REV.02</span><div class="sheet" style="width:${w}px;height:${h}px">
    <svg width="${w}" height="${h}" aria-hidden="true">
      <g class="zones">${zones.filter((z) => z.road).map((z) => {
    const [l, r, t] = [pad + z.from * COL + 5, pad + z.to * COL - 5, TOP - 66];
    return `<path d="M${l} ${t + 12}V${t + 6}L${l + 6} ${t}H${l + 14}M${r} ${t + 12}V${t + 6}L${r - 6} ${t}H${r - 14}M${l} ${h - 22}V${h - 16}L${l + 6} ${h - 10}H${l + 14}M${r} ${h - 22}V${h - 16}L${r - 6} ${h - 10}H${r - 14}"/>`;
  }).join('')}</g>
      <g class="stubs">${spots.map((s, i) => stubs(s, i, COL < 92 ? 0.65 : 0.35)).join('')}</g>
      <path class="cold" d="${cold.join('')}"/>
      ${live.join('')}
    </svg>
    ${zones.filter((z) => z.road).map((z) => `<span class="zone" style="left:${pad + z.from * COL + 10}px;top:${TOP - 63}px">${z.road}</span>`).join('')}
    <div class="core" style="left:${mid}px;top:${CORE.y}px;width:${CORE.w}px;height:${CORE.h}px"><b>${name || `Lv ${b.level}`}</b><em class="${free ? 'some' : ''}">残り <b>${free}</b> 点</em></div>
    ${gates.join('')}${chips}
  </div></div>`;
}
