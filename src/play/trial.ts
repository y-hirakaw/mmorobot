import { abilityTotal } from '../core/abilities';
import { applyLoadout, startAt } from '../core/game';
import { DONE } from '../core/guide';
import { PRESETS } from '../core/human';
import { createInventory, deriveStats, dressUp, startBody, startPicks, type Inventory, type ItemId } from '../core/inventory';
import { afterTale, stand, type Tag } from '../core/story';
import { CAPTIVE_PARTS, kept, tagsOf } from '../core/unpick';
import type { Scene } from './scene';

/** 第4話の、直接行ける所。part は始め、fight は戦い、end は助けた直後（残った部位の数で、kept、few、bare、none の4通り） */
export type Spot = 'part' | 'fight' | 'end' | 'tower';
const LEFT = { kept: ['earL', 'fan'], few: ['earL', 'fan', 'earR', 'armL', 'armR'], bare: [...CAPTIVE_PARTS], none: [...CAPTIVE_PARTS] } as const;

/** 第4話のその場面へ移る。試しのページと、撮影の道具（tools/shot.mjs）が使う。持ち物は変えない */
export function jump(s: Scene, to: Spot, how: keyof typeof LEFT = 'kept') {
  const { game } = s;
  game.inv.story = to === 'tower' ? 4 : 3;
  if (to === 'tower') {
    startAt(game, { map: 'town', at: [0, -30, Math.PI] });
    s.enter();
    s.refit();
    return s.tell('rest4', []);
  }
  startAt(game, { map: 'yard', at: [12, 214, Math.PI] });
  s.enter();
  s.refit();
  game.player.hp = game.player.maxHp;
  // 始めからなら、次のコマで話が始まる
  if (to === 'part') return;
  const d = game.duel!;
  d.phase = 'talk';
  afterTale(game, 'part');
  if (to === 'fight') return;
  const c = d.captive!;
  for (const k of LEFT[how]) c.off[k] = true;
  c.drumTorn = how !== 'none';
  for (const h of c.hands) {
    h.torn = c.drumTorn;
    const e = game.enemies[h.foe];
    if (c.drumTorn) Object.assign(e.parts, { armR: 0 });
    Object.assign(e, { mode: 'dead', respawn: Infinity, aside: true });
  }
  const drum = game.enemies[c.drum];
  if (c.drumTorn) drum.parts.armR = 0;
  stand(game.enemies[c.id], { x: game.enemies[c.id].pos.x, z: -46 }, Math.PI);
  c.z = -46;
  Object.assign(drum, { mode: 'dead', respawn: Infinity, aside: true });
  Object.assign(game.enemies[c.id], { mode: 'dead', respawn: Infinity, aside: true });
  s.enter();
  d.how = how === 'none' ? 'time' : 'win';
  d.phase = 'over';
  s.tell('partEnd', tagsOf(d.how, kept(c), true) as Tag[]);
}

/** 試しのページで選べる機体。grown は本人の機体（2027-01-02 の画面の火力966）に合わせた物 */
export const MECHS = { grown: '育った機体（シラベ・剣 Lv 26）', fresh: '始めて間もない機体（銃と砲 Lv 6）', guns: '銃だけの機体（Lv 12）' } as const;
export type MechId = keyof typeof MECHS;
export function trialInv(id: MechId): Inventory {
  const picks = { ...startPicks(), ...(id === 'grown' ? { armR: 'sword' as ItemId } : id === 'guns' ? { armL: 'smg' as ItemId } : {}) };
  const inv = createInventory(startBody(), picks, id === 'grown' ? 'tuner' : undefined);
  dressUp(inv, startBody(), picks);
  const level = { grown: 26, fresh: 6, guns: 12 }[id];
  inv.arts.level = level;
  if (id === 'grown') {
    inv.arts.abilities = { magic: 0, handling: 38, sense: 25, tough: 0 };
    inv.arts.learned = { rush: 4, volley: 5, scan: 2, feather: 2, strip: 1, reachOut: 10, aimed: 2 };
    (['rush', 'volley', 'scan', 'feather'] as const).forEach((a, i) => (inv.arts.set[i] = a));
    const sword = inv.parts.find((p) => p.uid === inv.equip.armR)!;
    sword.level = 10;
    for (sword.roll = 0; sword.roll < 2 && deriveStats(inv).fire.any < 966; sword.roll += 0.02);
  } else {
    inv.arts.abilities.handling = abilityTotal(level);
    if (id === 'guns') for (const p of inv.parts) p.level = 4;
  }
  return Object.assign(inv, { created: true, guide: DONE, human: { ...PRESETS[0] }, story: 3 });
}

/** 場面と機体を選ぶ画面。話が終わると、また出る */
export function trialDoor(app: HTMLElement, s: Scene, pause: (on: boolean) => void): () => void {
  const root = document.createElement('div');
  root.className = 'ask tale-door';
  const SPOTS: [string, Spot, (keyof typeof LEFT)?][] = [['始めから', 'part'], ['戦いから', 'fight'], ['助けた直後（4つ以上残った）', 'end', 'kept'], ['助けた直後（1〜3つ残った）', 'end', 'few'], ['助けた直後（胴だけ残った）', 'end', 'bare'], ['助けた直後（間に合わず、操縦席だけ）', 'end', 'none'], ['戦いのあとの塔', 'tower']];
  let mech: MechId = 'grown';
  root.innerHTML = `<div><h2>第4話の試し</h2><small>ふだんの記録には触りません。読み込み直すと、ここへ戻ります。</small><b>機体</b>${Object.entries(MECHS).map(([k, t]) => `<button data-mech="${k}">${t}</button>`).join('')}<b>場面</b>${SPOTS.map(([t], i) => `<button data-spot="${i}">${t}</button>`).join('')}</div>`;
  const mark = () => root.querySelectorAll<HTMLElement>('[data-mech]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mech === mech)));
  mark();
  root.addEventListener('click', (e) => {
    const { mech: m, spot } = (e.target as HTMLElement).closest('button')?.dataset ?? {};
    if (m) {
      mech = m as MechId;
      mark();
    }
    if (!spot) return;
    root.hidden = true;
    pause(false);
    s.sound.start();
    Object.assign(s.game.inv, trialInv(mech));
    applyLoadout(s.game);
    const [, to, how] = SPOTS[Number(spot)];
    jump(s, to, how);
  });
  for (const t of ['pointerdown', 'pointermove', 'pointerup'] as const) root.addEventListener(t, (e) => e.stopPropagation());
  app.append(root);
  return () => {
    root.hidden = false;
    pause(true);
  };
}
