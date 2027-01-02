import { unseen } from '../core/ride';
import { callOf, capOf, expRatio } from '../core/arts';
import { mayAscend } from '../core/ascend';
import { berths } from '../core/pilots';
import { giveWay, textWidth, type Tag } from './giveWay';
import * as THREE from 'three';
import cfg from '../data/player.json';
import { enemyDef, isDeadly, lifeRatio, PART_IDS, weakOf, partLabel, partPos, partRadius, partRatio, type Enemy, type PartId } from '../core/enemy';
import { wantedPart } from '../core/atlas';
import { ATTRS, statesOf, stateDef } from '../core/damage';
import { attrIcon, unknownIcon } from './attrIcons';
import { actions, droneOn, dronesLeft, type Action, type Game } from '../core/game';
import { cargoWeight, itemDef, totalMass } from '../core/inventory';
import { matTotal, matValue, money } from '../core/materials';
import { storyOf, tower, type BoutId } from '../core/story';
import { covered } from '../core/unpick';
import { bodyOfVoice, faceOf, phrases, voiceOfBout, type VoiceId } from '../core/comms';
import { tr } from '../i18n';
import type { CommWindow } from './comm';
import { towerDoor, doorOf, isLair, mapDef, shopDef, SHOP_IDS, SITE_RADIUS } from '../core/world';
import { clamp, wrapAngle, type Vec3 } from '../core/math';

// 敵を正面から見た図。敵の右腕は画面の左にくる。人の形でない敵は、敵のデータの doll で替える
const SHAPES: Record<PartId, string> = {
  head: 'M25 3h10l3 9H22z',
  core: 'M20 15h20l-3 21H23z',
  armR: 'M7 15h11v13l-3 13H8z',
  armL: 'M42 15h11l-1 26h-7l-3-13z',
  legs: 'M22 39h16l5 24h-9l-4-15-4 15h-9z',
};

const KEYS: [string, string][] = [
  ['移動', 'W A S D'], ['加速', 'Shift'], ['上昇', 'Space'], ['攻撃', 'クリック・J'], ['敵を替える', 'Q'], ['狙う所', 'E・ホイール・矢印'], ['後ろの敵', 'X'], ['選んで狙う', '右クリック'], ['スキル', '1〜4'], ['消耗品', '5 6'],
  ['ロック', 'F'], ['視点', 'V'], ['ドローン', 'C'], ['メニュー', 'Tab'], ['地図', 'Tab のあと M'], ['拾う・建てる・入る', 'R'], ['絵柄', 'B'], ['設定', 'O'], ['この一覧', 'H'],
];
const FINGERS: [string, string][] = [['移動', '左半分をなぞる'], ['選んで狙う', '敵や縁の印に触る'], ['狙う所', '右側をはじく'], ['隣の敵', '右側を長くはらう'], ['見回す', 'ロックを切りなぞる'], ['後ろを向く', '下へ倒してロック']];
/** ほしい物の印を出す距離（m） */
const WANT_FAR = 230;
/** 耐久がこの割合を切ったら、画面の端を赤くする（本人、2027-01-02） */
const PERIL = 0.3;
const HELP_KEY = 'mmorobot.help';

/** 敵の硬さがこれ以上の土地は、街の門の前で知らせる */
const TOUGH = 3;

/** 区切りのある残量。減り始めた区切りは暗くなり、使い切ると消える */
function gauge(bar: HTMLElement, rate: number, n: number) {
  const left = Math.max(0, Math.min(1, rate)) * n;
  // 満タンの近くの小さな揺れで、最後の区切りがちらつかないようにする
  const full = Math.floor(left + 0.02);
  const set = (k: string, v: number) => bar.style.getPropertyValue(k) !== String(v) && bar.style.setProperty(k, String(v));
  set('--n', n);
  set('--full', full);
  set('--part', left - full > 0.02 ? 1 : 0);
}

/** 縁の印どうしの間（px） */
const MARK_GAP = 40;
/** 部位の札の大きさ（px） */
const TAG_W = 126;
const TAG_H = 40;
/** 声を出しておく秒数。長い台詞ほど、読む時間を足す */
const talkTime = (text: string) => Math.max(1.6, 0.7 + text.length * 0.11);
export class Hud {
  onView = () => {};
  onLock = () => {};
  onMenu = () => {};
  onDrone = () => {};
  onSettings = () => {};
  onAction = (_a: Action) => {};
  onPart = (_p: PartId) => {};
  /** 画面の外の敵の印に触れた */
  onFoe = (_enemy: number) => {};
  private readonly root = document.createElement('div');
  private readonly el: Record<string, HTMLElement> = {};
  private readonly shapes: Record<string, SVGPathElement> = {};
  private cam!: THREE.Camera;
  private readonly v = new THREE.Vector3();
  private callTimer = 0;
  /** 戦いながら話す人の、通信の窓 */
  comm: CommWindow | null = null;
  private bout: BoutId | undefined;
  private life = 1;
  private cargoHtml = '';
  private actsKey = '?';
  private nameKey = '';
  private readonly drone: HTMLElement;
  private readonly marks: HTMLElement[] = [];

  constructor(app: HTMLElement) {
    this.root.className = 'hud';
    this.root.innerHTML = `
      <div class="hurt" data-e="hurt"></div>
      <div class="aim" data-e="aim"><div class="tag"><span data-e="aimName"></span><div class="bar"><i data-e="aimHp"></i></div></div></div>
      <div class="cross" data-e="cross"></div>
      <div class="doll" data-e="doll">
        <svg viewBox="0 0 60 66" aria-label="敵の部位">${PART_IDS.map((p) => `<path data-p="${p}" d="${SHAPES[p]}"/>`).join('')}</svg>
        <div><b data-e="name"></b><span data-e="range"></span><span class="weak" data-e="weak"></span><span class="state" data-e="state"></span><em data-e="deadly">一撃で大破</em></div>
      </div>
      <div class="boss" data-e="boss"><b data-e="bossName"></b><div class="bar"><i class="late" data-e="bossLate"></i><i data-e="bossHp"></i></div></div>
      <button class="drone" data-a="drone" aria-label="ドローンの映像を拡大"><span data-e="droneText">ドローン</span></button>
      <div class="signs" data-e="signs"></div>
      <div class="peril" data-e="peril" hidden></div>
      <div class="unseen-tag" data-e="unseen" hidden>気づかれていない</div>
      <div class="wants" data-e="wants"></div>
      <div class="acts-bar" data-e="acts"></div>
      <button class="cargo" data-a="menu" data-e="cargo"></button>
      <div class="log" data-e="log" aria-live="polite"></div>
      <div class="call" data-e="call"></div>
      <div class="nearly" data-e="nearly"></div>
      <div class="menu">
        <button data-a="off" hidden>降りる<kbd>R</kbd></button><button data-a="lock">ロック</button><button data-a="view">視点</button><button data-a="settings">設定</button>
      </div>
      <div class="help" data-e="help"></div>
      <div class="status">
        <em class="lift" data-e="lift" hidden>浮揚停止</em>
        <div class="speed"><span class="lv"><b data-e="lv"></b><em data-e="expText"></em></span><span><b data-e="speed">0</b> km/h</span></div>
        <div class="exp" role="img" aria-label="次のレベルまでの進み"><i data-e="exp"></i></div>
        <div class="bar hp"><i data-e="hp"></i></div>
        <div class="bar energy" data-e="energyBar"><i data-e="energy"></i></div>
      </div>`;
    app.append(this.root);
    this.root.querySelectorAll<HTMLElement>('[data-e]').forEach((n) => (this.el[n.dataset.e!] = n));
    this.root.querySelectorAll<SVGPathElement>('[data-p]').forEach((n) => {
      this.shapes[n.dataset.p!] = n;
      n.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this.onPart(n.dataset.p as PartId);
      });
    });
    const on = (a: string, f: () => void) => {
      const b = this.root.querySelector<HTMLButtonElement>(`[data-a=${a}]`)!;
      b.addEventListener('click', () => {
        b.blur(); // 残すと Space で押されてしまう
        f();
      });
    };
    this.showHelp();
    this.drone = this.root.querySelector('.drone')!;
    on('drone', () => this.onDrone());
    on('view', () => this.onView());
    on('settings', () => this.onSettings());
    on('menu', () => this.onMenu());
    on('lock', () => this.onLock());
    on('off', () => this.onAction({ do: 'getOff' }));
  }

  /** 操作の一覧。たたんだかどうかは次に開いたときも覚えておく */
  private helpOpen = (() => {
    try {
      return localStorage.getItem(HELP_KEY) !== 'closed';
    } catch {
      return true;
    }
  })();
  toggleHelp() {
    this.helpOpen = !this.helpOpen;
    try {
      localStorage.setItem(HELP_KEY, this.helpOpen ? 'open' : 'closed');
    } catch {
      // 覚えられなくても、たたむことはできる
    }
    this.showHelp();
  }
  private showHelp() {
    const list = (rows: [string, string][], kind: string) => `<dl class="${kind}">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
    this.el.help.classList.toggle('shut', !this.helpOpen);
    this.el.help.innerHTML = `<button aria-expanded="${this.helpOpen}">操作<span>${this.helpOpen ? 'しまう' : '開く'}</span></button>${this.helpOpen ? list(KEYS, 'keys') + list(FINGERS, 'fingers') : ''}`;
    this.el.help.querySelector('button')!.addEventListener('click', (e) => {
      (e.currentTarget as HTMLElement).blur();
      this.toggleHelp();
    });
  }

  /** 部位の札が、窓や枠に隠れるか。枠の場所は、ときどき測り直す */
  private covers(x: number, y: number, pad = 0): boolean {
    const now = performance.now();
    if (now - this.measured > 400) {
      this.measured = now;
      const over = [...document.querySelectorAll('.cargo, .drone, .doll, .help, .status, .art-bar button, .touch button')].map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0);
      this.panels = over;
    }
    if (x < 0 || x + TAG_W > innerWidth) return true;
    return this.panels.some((r) => x < r.right + pad && x + TAG_W > r.left - pad && y < r.bottom && y + TAG_H > r.top);
  }
  private panels: DOMRect[] = [];
  private measured = -1e9;

  /** 拾った物などを短く知らせる */
  note(text: string, kind = '') {
    const n = document.createElement('i');
    n.textContent = text;
    n.className = kind;
    this.el.log.append(n);
    while (this.el.log.children.length > 4) this.el.log.firstElementChild!.remove();
    setTimeout(() => n.remove(), 2600);
  }

  /** レベルと、次のレベルまでの進み。100%で1つ上がる */
  private expKey = '';
  private showExp(g: Game) {
    const ratio = expRatio(g.inv.arts);
    const key = `${g.inv.arts.level} ${Math.round(ratio * 1000)}`;
    if (key === this.expKey) return;
    this.expKey = key;
    const top = g.inv.arts.level >= capOf(g.inv.arts);
    this.el.lv.textContent = `Lv ${g.inv.arts.level}`;
    // 切り上げると、上がる前に100%と出てしまう
    this.el.expText.textContent = top ? 'MAX' : `${Math.floor(ratio * 100)}%`;
    this.el.exp.style.scale = `${ratio} 1`;
  }

  private showCargo(g: Game) {
    this.showExp(g);
    document.body.classList.toggle('in-town', !!g.world.safe);
    const { cargo } = g.inv;
    const w = cargoWeight(cargo);
    const more = [matTotal(cargo.mats) ? `素材 ${matTotal(cargo.mats).toLocaleString('ja-JP')}` : '', cargo.parts.length ? `部品 ${cargo.parts.length}` : '', cargo.chips.length ? `チップ ${cargo.chips.length}` : ''].filter(Boolean).join('・');
    const { name } = mapDef(g.map);
    const mass = g.world.safe ? totalMass(g.stats, cargo) : g.player.mass;
    const over = mass > g.stats.lift;
    const held = cargo.hand ? `<small>左手 ${itemDef(cargo.hand.item).name}</small>` : '';
    const html = g.world.safe
      ? `<b>メニューを開く</b>${money(g.inv.money)}${matValue(cargo.mats) ? `<small>交易所で売れる素材 +${matValue(cargo.mats).toLocaleString('ja-JP')}</small>` : ''}`
      : `<b>収納 ${Math.min(100, Math.floor((w / g.stats.capacity) * 100 + 0.01))}%</b>${more || name}<small>${over ? '重すぎる ' : ''}${mass.toFixed(1)} / ${g.stats.lift} t</small>${held}`;
    if (this.cargoHtml === html) return;
    this.cargoHtml = html;
    this.el.cargo.innerHTML = html;
    this.el.cargo.classList.toggle('ready', !!g.world.safe);
    this.el.cargo.classList.toggle('full', !g.world.safe && (over || w > g.stats.capacity - 0.02));
  }

  /** その場でできることをボタンで出す */
  private showActions(g: Game) {
    const all = actions(g);
    // 降りるボタンは、じゃまにならないよう上の列に出す。街ではロックを使わないので、その場所に入れ替える
    this.root.querySelector<HTMLElement>('[data-a=off]')!.hidden = !g.world.safe || !all.some((a) => a.do === 'getOff');
    this.root.querySelector<HTMLElement>('[data-a=lock]')!.hidden = !!g.world.safe;
    const list = all.filter((a): a is Exclude<Action, { do: 'getOff' }> => a.do !== 'getOff');
    const label = (a: (typeof list)[number]) =>
      a.do === 'carry' ? `${itemDef(a.item).name}を手で持つ${a.big ? '' : '（収納がいっぱい）'}` : a.do === 'putDown' ? `${itemDef(a.item).name}を下ろす` : a.do === 'home' ? 'コロニーへ帰る' : a.do === 'again' ? 'もう1周する' : a.do === 'enter' ? `${shopDef(a.shop).name}に入る` : a.do === 'story' ? (a.id === 'tower' ? 'ストーリーを始める' : `${tower.name}に入る`) : a.do === 'getOn' ? 'マガネに乗る' : a.do === 'swap' ? `${a.name}と交代する` : a.do === 'warp' ? `${mapDef(a.map).name}${list.length > 2 ? 'へ' : 'へ飛ぶ'}` : `帰還ポイントを建てる　${money(a.cost)}${a.ok ? '' : '（不足）'}`;
    const key = list.map(label).join('|');
    if (key === this.actsKey) return;
    this.actsKey = key;
    this.el.acts.classList.toggle('many', list.length > 2);
    this.at = 0;
    this.el.acts.replaceChildren(...list.map((a) => {
      const b = document.createElement('button');
      b.append(label(a), Object.assign(document.createElement('kbd'), { textContent: list.length > 1 && this.picks(g) ? '↑↓ R' : 'R' }));
      b.disabled = a.do === 'build' && !a.ok;
      b.addEventListener('click', () => {
        b.blur();
        this.onAction(a);
      });
      return b;
    }));
    // R で何が起きるかを、ボタンに書いておく
    this.root.querySelector('[data-a=off]')!.classList.toggle('first', !list.length);
    this.choose(0);
  }

  /** 上下の矢印で札を選べる所か。戦っている間は、矢印を部位の切り替えに使う */
  picks = (g: Game) => !!g.world.safe || actions(g).some((a) => a.do === 'again');
  /** R キーで使う札の番号 */
  private at = 0;
  choose(d: number): boolean {
    const all = [...this.el.acts.children];
    if (d && all.length < 2) return false;
    this.at = all.length ? (this.at + d + all.length) % all.length : 0;
    all.forEach((n, i) => n.classList.toggle('first', i === this.at));
    return true;
  }
  chosen(g: Game): Action | undefined {
    const all = actions(g);
    const list = all.filter((a) => a.do !== 'getOff');
    return list[this.at] ?? list[0] ?? all[0];
  }

  /** 街の段や宙に居る間。見下ろすと札が同じ高さに並ぶので、重なる物を譲り合わせる */
  private high = false;
  private shifts: (number | null)[] = [];
  /** ボタンなど、札を隠す物の場所。ときどき測り直す */
  private solid: { left: number; top: number; w: number; h: number }[] = [];
  private solidIn = 0;
  private yieldSigns(list: { x: number; z: number; danger?: boolean; plate?: boolean }[], at: Vec3) {
    if (--this.solidIn < 0) {
      this.solidIn = 30;
      this.solid = [this.el.cargo, ...this.root.querySelectorAll<HTMLElement>('button')].map((n) => n.getBoundingClientRect()).filter((r) => r.width && r.height < innerHeight / 3).map((r) => ({ left: r.left, top: r.top, w: r.width, h: r.height }));
    }
    const nodes = [...this.el.signs.children] as HTMLElement[];
    const tags = nodes.map((n, i): Tag | null => {
      if (n.style.display === 'none' || !list[i]) return null;
      const [x, y] = n.style.translate.split(' ').map(parseFloat);
      const wide = textWidth(n.textContent ?? '');
      const boxed = list[i].danger || list[i].plate;
      // 枠のある札は左端から、字だけの札は真ん中から広がる（style.css の .signs）
      return { left: boxed ? x - 80 : x - Math.max(80, wide / 2) + Math.max(0, 80 - wide / 2), top: y, w: boxed ? wide + 23 : wide, h: boxed ? 27 : 20, d: Math.hypot(list[i].x - at.x, list[i].z - at.z), first: list[i].danger };
    });
    this.shifts = giveWay(tags, this.solid, this.shifts);
    nodes.forEach((n, i) => {
      if (!tags[i]) return;
      n.style.marginTop = `${this.shifts[i] ?? 0}px`;
      if (this.shifts[i] === null) n.style.display = 'none';
    });
  }

  /** 移動ポイントなどの行き先と距離を、光の柱の上に出す */
  private showSigns(g: Game) {
    const list: { x: number; z: number; text: string; more?: string; y?: number; color?: string; tint?: string; danger?: boolean; plate?: boolean }[] = (g.world.portals ?? []).map((p) => ({ x: p.x, z: p.z, text: mapDef(p.to).name + (g.world.safe && mapDef(p.to).deadly ? '（敵がとても強い）' : g.world.safe && mapDef(p.to).power.hp >= TOUGH ? '（敵が強い）' : ''), tint: isLair(p.to) && !g.inv.place.felled ? '#ff8a78' : '', danger: !!(g.world.safe && mapDef(p.to).deadly) }));
    if (g.world.safe) for (const id of SHOP_IDS) {
      const { h } = mapDef('town').shops![id];
      list.push({ ...doorOf(id), y: h + (id === 'depot' ? 13.6 : 7.8), text: shopDef(id).name, more: `　${shopDef(id).desc}`, color: shopDef(id).color });
    }
    // 話の始まる塔
    if (g.world.safe) list.push({ ...towerDoor(), y: 15, text: tower.name, more: storyOf(g.inv) ? (mayAscend(g.inv) ? '　上位タイプになれる' : '　塔守と話す') : '　ストーリーが始まる', color: tower.color });
    // 街で待っている乗り手は、機体の上に名前を出す
    if (g.world.safe) for (const b of berths(g.inv)) if (!b.out) list.push({ x: b.x, z: b.z, y: b.y + 9.6, text: b.pilot.name, more: `　${callOf(b.pilot)} Lv ${b.pilot.arts.level}` });
    const hub = mapDef('town').hub!;
    if (g.world.safe && g.inv.sites.length && Math.hypot(hub.x - g.player.pos.x, hub.z - g.player.pos.z) > SITE_RADIUS) list.push({ ...hub, y: 8, text: '帰還ポイント', more: '　建てた土地へ飛ぶ', color: '#8ff5d8', plate: true });
    const { site } = g.world;
    if (site) list.push({ x: site.x, z: site.z, text: g.inv.sites.includes(g.map) ? '帰還ポイント' : '建設できる場所' });
    while (this.el.signs.children.length < list.length) this.el.signs.append(document.createElement('span'));
    // 大きな知らせの間も、文字が重なって読めないので隠す
    const busy = this.callTimer > 0 || g.enemies.some((e) => e.mode === 'fight');
    [...this.el.signs.children].forEach((n, i) => {
      const node = n as HTMLElement;
      // 同じ方向にあっても文字が重ならないよう、段をずらす
      const p = list[i];
      node.style.marginTop = `${p?.more ? 0 : i * -20}px`;
      node.style.color = p?.color ?? p?.tint ?? '';
      node.classList.toggle('danger', !!p?.danger);
      node.classList.toggle('plate', !!p?.plate);
      const d = p ? Math.hypot(p.x - g.player.pos.x, p.z - g.player.pos.z) : 0;
      // 戦っている間は、敵の情報と重なるので出さない
      if (!p || (d < 9 && !p.more) || busy) {
        node.style.display = 'none';
        return;
      }
      if (this.place(node, { x: p.x, y: p.y ?? (p.more ? 9.6 : 13 + d * 0.05), z: p.z }, this.cam)) node.textContent = p.more ? p.text + (d < (p.color ? 34 : 12) ? p.more : '') : `${p.text} ${Math.round(d)} m`;
    });
    this.high = !!g.world.terrace && g.player.pos.y > (this.high ? 2 : 5);
    if (this.high) this.yieldSigns(list, g.player.pos);
    else this.shifts = [];
  }

  /** ドローンの映像を出す枠 */
  get droneRect() {
    return this.drone.getBoundingClientRect();
  }

  get droneLarge() {
    return this.drone.classList.contains('large');
  }

  toggleDrone() {
    this.drone.classList.toggle('large');
  }

  /** 飛んでいないときは、枠を発進ボタンとして使う */
  setDrone(g: Game, level: number) {
    const on = droneOn(g);
    const { left } = g.drone;
    const stock = dronesLeft(g);
    const time = g.stats.wired ? '有線' : `${Math.floor(Math.ceil(left) / 60)}:${String(Math.ceil(left) % 60).padStart(2, '0')}`;
    const text = !on ? (stock > 0 ? `ドローン発進 ×${stock}` : 'ドローンなし') : level >= 1 ? 'ジャミング中' : level > 0 ? '電波が弱い' : `ドローン ${time}`;
    this.drone.hidden = !!g.world.safe;
    this.drone.classList.toggle('off', !on);
    if (!on) this.drone.classList.remove('large');
    if (this.el.droneText.textContent !== text) this.el.droneText.textContent = text;
    this.drone.classList.toggle('jammed', on && level >= 1);
  }

  /** 画面中央の大きな文字 */
  /** voice は、戦いながら話す人の声。数字や枠と重ならないよう、小さく上に出す */
  /** raw は、訳す前の台詞。窓の表情は、これで引く */
  call(text: string, sub = '', voice = false, raw = text) {
    const c = this.el.call;
    c.classList.toggle('voice', voice);
    c.textContent = text;
    const who = voice && this.comm ? voiceOfBout(this.bout) : null;
    c.classList.toggle('with-comm', !!who);
    if (who) this.onAir(c, raw, who);
    // 名前の分からない人は、窓だけで伝える
    if (sub && !(who && sub === '？？？')) {
      const s = document.createElement('small');
      s.textContent = sub;
      c.append(s);
    }
    c.classList.remove('show');
    void c.offsetWidth;
    c.classList.add('show');
    this.callTimer = who ? talkTime(raw) : 1.5;
  }

  /** 話す人の機体が傷つくほど、像が乱れる。当たった時は、しばらく強く乱れる */
  private scar(g: Game) {
    const id = bodyOfVoice(g.duel);
    const e = id === null ? undefined : g.enemies[id];
    if (!this.comm || !e) return;
    const life = lifeRatio(e);
    if (life < this.life) this.comm.jar(0.4);
    this.life = life;
    this.comm.worn = (1 - life) * 0.25;
  }

  /** 台詞の左に、通信の窓を付ける */
  private onAir(c: HTMLElement, text: string, voice: VoiceId) {
    const words = text.replace(/^[「"]|[」"]$/g, '');
    const said = tr(words);
    const say = document.createElement('span');
    // 文節で折り返す
    say.append(...(said === words ? phrases(`「${said}」`) : [`"${said}"`]).map((t) => {
      const s = document.createElement('u');
      s.textContent = t;
      return s;
    }));
    c.replaceChildren(this.comm!.root, say);
    this.comm!.onClosed = () => c.classList.remove('with-comm');
    this.comm!.show({ voice, face: faceOf(words) });
    this.comm!.talk(words.length * 95);
  }

  /** 大破したとき、狙っていた部位と胴体を、あとどれだけで壊せたか。まだ傷を付けていない相手なら出さない */
  nearly(g: Game) {
    const e = g.enemies.find((k) => k.id === g.lock.enemy);
    if (!e || e.mode === 'dead' || PART_IDS.every((id) => !enemyDef(e).parts[id] || partRatio(e, id) >= 1)) return;
    const ids: PartId[] = g.lock.part === 'core' ? ['core'] : [g.lock.part, 'core'];
    const n = this.el.nearly;
    n.innerHTML = `<b>${enemyDef(e).name}</b>${ids.map((id) => {
      const left = partRatio(e, id);
      return `<div><span>${partLabel(e, id)}</span><div class="bar"><i style="scale:${left} 1"></i></div><em>残り ${Math.max(1, Math.round(left * 100))}%</em></div>`;
    }).join('')}`;
    n.classList.remove('show');
    void n.offsetWidth;
    n.classList.add('show');
  }

  /** 小さい攻撃は薄く光らせる */
  hurt(damage: number) {
    const h = this.el.hurt;
    h.style.setProperty('--power', String(clamp(damage / 170, 0.22, 0.85)));
    h.classList.remove('show');
    void h.offsetWidth;
    h.classList.add('show');
  }

  private place(node: HTMLElement, p: Vec3, cam: THREE.Camera): boolean {
    this.v.set(p.x, p.y, p.z).project(cam);
    const ok = this.v.z < 1;
    node.style.display = ok ? '' : 'none';
    if (ok) node.style.translate = `${((this.v.x + 1) / 2) * innerWidth}px ${((1 - this.v.y) / 2) * innerHeight}px`;
    return ok;
  }

  /** ほしい物を持っている敵に、印と距離を出す。近い順に4つまで */
  private showWants(g: Game) {
    const p = g.player.pos;
    const list = !g.inv.want || g.world.safe ? [] : g.enemies
      .flatMap((e) => {
        const part = wantedPart(g.inv, e);
        return part ? [{ e, part, d: Math.hypot(e.pos.x - p.x, e.pos.z - p.z) }] : [];
      })
      .filter((k) => k.d < WANT_FAR)
      .sort((a, b) => a.d - b.d)
      .slice(0, 4);
    const { wants } = this.el;
    while (wants.children.length < list.length) wants.append(document.createElement('span'));
    [...wants.children].forEach((n, i) => {
      const node = n as HTMLElement;
      const k = list[i];
      if (!k) return void (node.style.display = 'none');
      if (this.place(node, partPos(k.e, k.part), this.cam)) {
        // 狙っている敵には、照準の札があるので字を出さない
        const text = k.e.id === g.lock.enemy ? '' : `${Math.round(k.d)} m`;
        if (node.textContent !== text) node.textContent = text;
      }
    });
  }

  /** 画面の外から向かってくる敵の方向を、画面の縁に出す。触れると、その敵を狙う */
  private pointOut(g: Game) {
    const p = g.player;
    const out = p.down > 0 ? [] : g.enemies.flatMap((e) => {
      if (e.mode !== 'fight') return [];
      const c = partPos(e, 'core');
      this.v.set(c.x, c.y, c.z).project(this.cam);
      if (this.v.z < 1 && Math.abs(this.v.x) < 1) return [];
      // 真後ろまでの角度。右が +
      const right = -wrapAngle(Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z) - p.yaw);
      return [{ e, side: Math.sign(right) || 1, turn: Math.abs(right), far: Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) }];
    });
    // 指で触るときは、スティックとボタンより上に収める
    const [top, end] = document.body.classList.contains('uses-touch') ? [0.38, 0.56] : [0.4, 0.75];
    let n = 0;
    for (const side of [-1, 1]) {
      // 近い順に4つまで。真後ろに近いほど下へ置き、指で押し分けられるだけ離す
      const list = out.filter((k) => k.side === side).sort((a, b) => a.far - b.far).slice(0, 4).sort((a, b) => a.turn - b.turn);
      let y = -Infinity;
      const ys = list.map((k) => (y = Math.max(y + MARK_GAP, innerHeight * (top + (end - top) * clamp((k.turn - 0.4) / (Math.PI - 0.4), 0, 1)))));
      const over = Math.max(0, y - innerHeight * end);
      list.forEach(({ e }, i) => {
        const m = (this.marks[n++] ??= this.newMark());
        m.style.display = '';
        m.dataset.foe = String(e.id);
        m.classList.toggle('big', isDeadly(e, p.maxHp));
        m.style.translate = `${side > 0 ? innerWidth - 24 : 8}px ${ys[i] - over}px`;
        m.style.scale = `${side} 1`;
      });
    }
    for (let i = n; i < this.marks.length; i++) this.marks[i].style.display = 'none';
  }
  private newMark(): HTMLElement {
    const m = document.createElement('button');
    m.className = 'mark';
    m.tabIndex = -1;
    m.setAttribute('aria-label', 'この敵を狙う');
    m.append(document.createElement('i'));
    m.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.onFoe(Number(m.dataset.foe));
    });
    this.root.append(m);
    return m;
  }

  /** 狙っている敵の名前と、見つけた弱点。まだの分は「？」にする */
  private showName(g: Game, { type, power }: Enemy) {
    const { name, weak } = this.el;
    const known = g.inv.known[type] ?? [];
    const title = enemyDef({ type, power }).name;
    const key = `${title}:${known.join()}`;
    if (key === this.nameKey) return;
    // 同じ敵を狙ったまま増えたときだけ、新しい印を弾ませる
    const before = this.nameKey.startsWith(`${title}:`) ? this.nameKey.slice(title.length + 1).split(',') : null;
    this.nameKey = key;
    name.textContent = title;
    const all = weakOf(type);
    const found = ATTRS.filter((a) => all.includes(a) && known.includes(a));
    weak.innerHTML = `弱点${found.map(attrIcon).join('')}${unknownIcon.repeat(all.length - found.length)}`;
    if (before) weak.querySelectorAll('.attr:not(.unknown)').forEach((n, i) => n.classList.toggle('fresh', !before.includes(found[i])));
  }

  update(g: Game, target: Enemy | null, cam: THREE.Camera, dt: number) {
    const p = g.player;
    const e = this.el;
    this.cam = cam;
    this.pointOut(g);
    this.showCargo(g);
    this.showActions(g);
    this.showSigns(g);
    this.showWants(g);
    e.speed.textContent = String(Math.round(Math.hypot(p.vel.x, p.vel.y, p.vel.z) * 3.6));
    gauge(e.energy, p.energy / p.maxEnergy, Math.max(3, Math.round((p.maxEnergy / cfg.energy.max) * 10)));
    e.energyBar.style.width = `${(p.maxEnergy / cfg.energy.max) * 100}%`;
    e.energyBar.classList.toggle('hot', p.overheated);
    e.lift.hidden = !p.overheated;
    gauge(e.hp, p.hp / p.maxHp, 10);
    // 残りが少ないほど濃くする。真ん中は空け、狙いを隠さない
    const peril = p.down > 0 || g.world.safe ? 0 : Math.max(0, 1 - p.hp / p.maxHp / PERIL);
    e.peril.hidden = peril <= 0;
    e.unseen.hidden = !unseen(g);
    e.peril.style.setProperty('--k', (0.45 + 0.55 * peril).toFixed(2));
    this.root.querySelector('[data-a=lock]')!.classList.toggle('off', !g.lock.enabled);
    if (this.callTimer > 0 && (this.callTimer -= dt) <= 0) {
      e.call.classList.remove('show');
      this.comm?.show(null);
    }
    this.scar(g);
    if (this.bout !== g.duel?.bout) {
      this.bout = g.duel?.bout;
      this.comm?.tune(voiceOfBout(this.bout));
    }

    // 主の体力。戦っている間と、倒した直後だけ出す
    const boss = g.enemies.find((k) => k.once);
    const on = !!boss && boss.mode === 'fight';
    e.boss.classList.toggle('on', on);
    this.root.classList.toggle('has-boss', on);
    if (boss) {
      if (on) e.bossName.textContent = enemyDef(boss).name;
      e.bossHp.style.scale = e.bossLate.style.scale = `${lifeRatio(boss)} 1`;
    }

    e.doll.classList.toggle('on', !!target);
    if (!target) {
      e.aim.style.display = 'none';
      const s = Math.sin(p.yaw);
      const c = Math.cos(p.yaw);
      this.place(e.cross, {
        x: p.pos.x + s * Math.cos(p.pitch) * 150,
        y: p.pos.y + cfg.eyeHeight + Math.sin(p.pitch) * 150,
        z: p.pos.z + c * Math.cos(p.pitch) * 150,
      }, cam);
      return;
    }
    e.cross.style.display = 'none';
    const def = enemyDef(target);
    const part = g.lock.part;
    const world = partPos(target, part);
    // 床へもぐっている間など、体が無いときは枠も出さない
    e.aim.style.opacity = target.mem.gone ? '0' : '';
    if (this.place(e.aim, world, cam)) {
      const d = cam.position.distanceTo(this.v.set(world.x, world.y, world.z));
      const px = ((partRadius(target, part) * 2.6) / d) * innerHeight * cam.projectionMatrix.elements[5] * 0.5;
      e.aim.style.setProperty('--s', `${Math.max(30, Math.min(220, px))}px`);
      // 札は敵の外側に出し、機体を隠さない
      const x = this.v.set(world.x, world.y, world.z).project(cam).x;
      // 第4話の戦いでは、組みかけの内側に居るヒナノの機体を隠さない
      const her = g.duel?.captive && target.type === 'halfling' ? g.enemies[g.duel.captive.id] : null;
      const mid = her ? her.pos : partPos(target, 'core');
      const outer = x < this.v.set(mid.x, mid.y, mid.z).project(cam).x - 0.01;
      // その側に枠や窓があれば、反対側へ出す。どちらもふさがっていれば外側のまま
      const y = this.v.set(world.x, world.y, world.z).project(cam).y;
      const size = Math.max(30, Math.min(220, px)) / 2;
      // 一度よけたら、枠から少し離れるまで戻さない。境目でちらつかせないため
      const flipped = e.aim.classList.contains('left') !== outer;
      const hit = (left: boolean) => this.covers(((x + 1) / 2) * innerWidth + (left ? -size - 8 - TAG_W : size + 8), ((1 - y) / 2) * innerHeight - size, flipped ? 14 : 0);
      e.aim.classList.toggle('left', hit(outer) && !hit(!outer) ? !outer : outer);
      e.aim.classList.toggle('covered', covered(g));
      e.aimName.textContent = partLabel(target, part);
      e.aimHp.style.scale = `${partRatio(target, part)} 1`;
    }
    this.showName(g, target);
    e.range.textContent = `${Math.round(Math.hypot(target.pos.x - p.pos.x, target.pos.z - p.pos.z))} m`;
    const text = (n: HTMLElement, t: string) => n.textContent !== t && (n.textContent = t);
    text(e.state, statesOf(target, part).map((k) => (k === 'float' && target.stored > 1 ? `${stateDef(k).name} 溜め ${Math.round(target.stored).toLocaleString('ja-JP')}` : stateDef(k).name)).join('・'));
    e.deadly.hidden = !isDeadly(target, p.maxHp) || target.parts.armR <= 0;
    // 背中側から見ているときは図も裏返す
    const facing = (p.pos.x - target.pos.x) * Math.sin(target.yaw) + (p.pos.z - target.pos.z) * Math.cos(target.yaw);
    e.doll.classList.toggle('back', facing < 0);
    const want = wantedPart(g.inv, target);
    for (const id of PART_IDS) {
      const r = partRatio(target, id);
      const n = this.shapes[id];
      const shape = def.doll?.[id] ?? SHAPES[id];
      if (n.getAttribute('d') !== shape) n.setAttribute('d', shape);
      n.style.display = def.parts[id] ? '' : 'none';
      n.classList.toggle('sel', id === part);
      n.classList.toggle('gone', r <= 0);
      n.classList.toggle('want', id === want);
      n.style.fill = r > 0.66 ? '#e6dfca' : r > 0.33 ? '#f2b04a' : '#ff5a36';
    }
  }
}
