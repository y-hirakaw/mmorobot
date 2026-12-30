import './style.css';
import { track, trackOnce, trackPlay } from './track';
import * as THREE from 'three';
import playerCfg from './data/player.json';
import { alive, enemyDef, isDeadly, jamAt, partLabel } from './core/enemy';
import type { Cut, GameEvent } from './core/events';
import type { Vec3 } from './core/math';
import { act, actions, applyLoadout, createGame, droneOn, launchDrone, startAt, stepGame, type Action } from './core/game';
import { chipDef, createInventory, deserialize, dressUp, equipped, giveTrial, itemDef, picksOf, serialize, starters, type Cargo, type Slot } from './core/inventory';
import { loadOf } from './core/player';
import { loadEffect } from './core/weight';
import { floorAt, mapDef } from './core/world';
import { Controls } from './input/controls';
import { ArtButtons } from './ui/artButtons';
import { artDef } from './core/arts';
import { matName, matTotal } from './core/materials';
import { chipLines } from './core/describe';
import { DamageText } from './ui/damageText';
import { Garage } from './ui/garage';
import { Hud } from './ui/hud';
import { DONE, guidePlace, stepOf, STEPS } from './core/guide';
import { GuideView } from './ui/guideView';
import { Title } from './ui/title';
import { Outfitter } from './ui/outfitter';
import { Settings } from './ui/settings';
import { Sound } from './view/audio';
import { CameraRig } from './view/cameraRig';
import { Debris, dispose } from './view/debris';
import { DroneView } from './view/droneView';
import { Effects } from './view/effects';
import { EnemyView } from './view/enemyView';
import { buildCarried } from './view/carried';
import { asActor } from './view/layers';
import { LootView, setRim } from './view/lootView';
import { ArtView } from './view/artView';
import { Fencer, type Stroke } from './view/blade';
import { Halves } from './view/halves';
import { Wounds, woundSize } from './view/wounds';
import schemes from './data/schemes.json';
import { Booth, spin } from './view/booth';
import { buildPlayer, buildStatue, outfitOf, outfitOfPicks } from './view/machine';
import { animateMech } from './view/mechMotion';
import { poseArm } from './view/hold';
import { ShotsView } from './view/shotsView';
import { Painter, STYLE_IDS, STYLE_INFO, type StyleId } from './view/painter';
import { createStage } from './view/stage';

const app = document.getElementById('app')!;
const renderer = (() => {
  try {
    return new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    // 3Dを描けない環境で、真っさらな画面のままにしない
    track('no_webgl');
    app.innerHTML = '<div class="no-gl"><h1>ロボ狩り</h1><p>このブラウザでは3Dの画面を表示できませんでした。</p><p>Chrome や Safari の新しい版で開くか、ブラウザの設定で「ハードウェア アクセラレーション」を有効にしてから、もう一度開いてください。XなどのアプリのなかでURLを開いているときは、ふだんのブラウザで開き直すと動くことがあります。</p></div>';
    throw e;
  }
})();
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
app.append(renderer.domElement);
document.body.classList.toggle('uses-touch', matchMedia('(pointer: coarse)').matches);

const SAVE_KEY = 'mmorobot.save';
function load() {
  try {
    const text = localStorage.getItem(SAVE_KEY);
    const inv = deserialize(text);
    // 読めない保存を新しい記録で上書きしても、あとで取り戻せるように控えを残す
    if (text && !inv) {
      localStorage.setItem(`${SAVE_KEY}.unread`, text);
      trackOnce('save_unread');
    }
    return inv;
  } catch {
    return null;
  }
}
function save() {
  try {
    localStorage.setItem(SAVE_KEY, serialize(game.inv));
  } catch {
    // 保存できない環境でも、そのまま遊べるようにする
  }
}

const saved = load();
if (saved) {
  giveTrial(saved);
  if (saved.created) trackOnce('continue');
}
const game = createGame(Date.now(), saved ?? createInventory());
const player = game.player;
const stage = createStage();
const rig = new CameraRig(stage.scene);
const fx = new Effects(stage.scene);
/** 少しあとに起きること。止まっている間は進まない */
let later: { t: number; run: () => void }[] = [];
const after = (t: number, run: () => void) => later.push({ t, run });
function runLater(dt: number) {
  for (const k of later) k.t -= dt;
  const due = later.filter((k) => k.t <= 0);
  later = later.filter((k) => k.t > 0);
  due.forEach((k) => k.run());
}

const sound = new Sound();
const painter = new Painter(renderer);
const drone = new DroneView(stage.scene);
let jam = 0;
const artView = new ArtView(stage.scene, fx);
const debris = new Debris(stage.scene, fx, (p) => floorAt(game.world, p));
const halves = new Halves(stage.scene, fx);
const fencer = new Fencer(stage.scene);
/** 縮地の刃 */
const RUSH: Stroke = { move: 'rise', side: 'R', color: 'art', span: [1.4, 7.9], art: true };
const shotsView = new ShotsView(stage.scene, fx);
let enemies: EnemyView[] = [];
const lootView = new LootView(stage.scene);

/** いまいる場所の地形、敵、目印を並べる */
function loadPlace() {
  enemies.forEach((v) => v.dispose());
  debris.clear();
  halves.clear();
  fencer.clear();
  fx.smoke.clear();
  fx.sparks.clear();
  drone.clear();
  artView.clear();
  later.length = 0;
  stage.load(game.map, game.world);
  lootView.load(game.world, game.inv.sites.includes(game.map));
  enemies = game.enemies.map((e) => new EnemyView(stage.scene, fx, debris, e));
}
loadPlace();

/** 装備に合わせて自機を組む */
function assemble() {
  const m = buildPlayer(game.inv.body, outfitOf(game.inv));
  stage.scene.add(asActor(m.root));
  return m;
}
/** 左肩に担いでいる部品。敵からもいだ形のまま見せる */
let carried: THREE.Object3D | null = null;
let mech = assemble();
let wounds = new Wounds(mech.root);
/** 街を出てから、いちばん傷んだときの度合い。回復しても傷は残る */
let battered = 0;

/** 自機からの近さ。遠くの音と揺れを弱める */
const near = (p: { x: number; z: number }) => Math.max(0, 1 - Math.hypot(p.x - player.pos.x, p.z - player.pos.z) / 150);
halves.onThud = debris.onThud = (p, heavy) => {
  sound.thud(heavy, p);
  fx.ring(p, heavy ? 8 : 2, heavy ? 8 : 4, heavy ? 1.8 : 1);
  if (heavy) rig.shake(0.15 * near(p));
};

const controls = new Controls(app);
const nums = new DamageText(app);
const hud = new Hud(app);
const artButtons = new ArtButtons(app);
artButtons.onPress = (i) => controls.pressArt(i);
controls.onView = hud.onView = () => {
  rig.mode = rig.mode === 'chase' ? 'cockpit' : 'chase';
};
controls.onDrone = hud.onDrone = () => {
  if (droneOn(game)) hud.toggleDrone();
  else if (launchDrone(game)) sound.drone();
  else sound.deny();
};
hud.onAction = (a: Action) => act(game, a).forEach(handle);
controls.onAction = () => {
  const [first] = actions(game);
  if (first) act(game, first).forEach(handle);
};
const fade = document.createElement('div');
fade.className = 'fade';
app.append(fade);
const STYLE_KEY = 'mmorobot.style2';
try {
  const saved = localStorage.getItem(STYLE_KEY) as StyleId;
  if (STYLE_IDS.includes(saved)) painter.style = saved;
} catch {
  // 読めなければ最初の絵柄のまま
}
function rememberStyle() {
  try {
    localStorage.setItem(STYLE_KEY, painter.style);
  } catch {
    // 覚えられなくても切り替えはできる
  }
}
controls.onStyle = () => {
  painter.next();
  rememberStyle();
  hud.note(`絵柄 ${STYLE_INFO[painter.style].label}`);
};
hud.onLock = () => controls.pressLock();
hud.onPart = (part) => {
  const e = game.enemies.find((k) => k.id === game.lock.enemy);
  if (e && alive(e, part)) {
    game.lock.part = part;
    sound.tick();
  }
};
const garage = new Garage(app, game.inv);
const booth = new Booth();
spin(garage.window, booth);
const dress = () => booth.show(buildStatue(game.inv.body, outfitOf(game.inv)));
const settings = new Settings(app, () => ({ style: painter.style, sound: !sound.muted, view: rig.mode }));
controls.onGarage = hud.onGarage = () => {
  if (!settings.isOpen && !maker && !title) garage.toggle(!!game.world.safe);
};
controls.onSettings = hud.onSettings = () => {
  if (!garage.isOpen && !maker && !title) settings.toggle();
};
controls.onEscape = () => {
  if (garage.isOpen) garage.toggle(!!game.world.safe);
  else if (settings.isOpen) settings.toggle();
};
const pause = (open: boolean) => {
  controls.release();
  controls.paused = open;
};
settings.onToggle = pause;
garage.onToggle = (open) => {
  pause(open);
  document.body.classList.toggle('in-garage', open);
  if (open) dress();
};
settings.onChange = (c) => {
  if (c.style) {
    painter.style = c.style;
    rememberStyle();
  }
  if (c.view) rig.mode = c.view;
  if (c.sound !== undefined && c.sound === sound.muted) sound.toggle();
};
/** 付け替えた装備を、性能と見た目に反映する */
function refit() {
  applyLoadout(game);
  stage.scene.remove(mech.root);
  dispose(mech.root);
  mech = assemble();
  wounds = new Wounds(mech.root);
  battered = 0;
  carried = null;
  showCarry();
}
garage.onChange = () => {
  refit();
  dress();
  sound.bank();
  save();
};
garage.onSell = () => {
  sound.bank();
  save();
};
garage.onReset = () => {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // 保存がなければ消すものもない
  }
  location.reload();
};
settings.onReset = () => garage.onReset();
// 初めて遊ぶときは、機体を作るところから始める
let maker: Outfitter | null = null;
let title: Title | null = null;
const guide = new GuideView(app);
const showGuide = () => guide.show(stepOf(game.inv), game.inv.guide ?? 0, STEPS.length);
guide.onSkip = () => {
  track('guide_skip', { step: stepOf(game.inv) ?? 'end' });
  game.inv.guide = DONE;
  showGuide();
  save();
};
/** 機体が決まったあと、案内つきで荒野に立つ */
function sortie() {
  giveTrial(game.inv);
  refit();
  player.hp = player.maxHp;
  if (!saved) {
    game.inv.guide = 0;
    startAt(game, guidePlace());
    loadPlace();
  }
  save();
  pause(false);
  document.body.classList.remove('in-garage');
  trackOnce('sortie');
  sound.start();
  sound.bank();
  hud.call(mapDef(game.map).name);
  showGuide();
}
if (!game.inv.created) {
  pause(true);
  document.body.classList.add('in-garage');
  if (saved) make();
  else {
    title = new Title(app);
    spin(title.window, booth);
    dress();
    const close = () => {
      title!.root.remove();
      title = null;
    };
    title.onMake = () => {
      track('start_make');
      close();
      make();
    };
    title.onQuick = () => {
      track('start_quick');
      close();
      game.inv.created = true;
      sortie();
    };
  }
}
function make() {
  const worn = picksOf(game.inv);
  const ui = new Outfitter(app, game.inv.body, worn, {
    title: '機体をつくる',
    lead: saved ? '持ち物はそのまま残ります。' : '人が乗る機体「術甲」を組みます。素体は見た目、装備は性能、術は乗り手の技です。素体と術は街でいつでも変えられます。選ばなかった装備は、敵が落とすまで手に入りません。',
    finish: 'start',
    pool: (s) => [...new Set([...starters(s), ...(worn[s] ? [worn[s]] : [])])],
  });
  maker = ui;
  ui.arts = structuredClone(game.inv.arts);
  ui.onDress = () => booth.show(buildStatue(ui.body, outfitOfPicks(ui.picks), ui.aim));
  spin(ui.window, booth);
  ui.onDress();
  ui.onStart = () => {
    // 新しく始めるときは、選んだ装備だけを持たせる
    if (!saved) Object.assign(game.inv, createInventory(ui.body, ui.picks));
    dressUp(game.inv, ui.body, ui.picks);
    game.inv.arts = ui.arts;
    ui.root.remove();
    maker = null;
    sortie();
  };
}
showCarry();
showGuide();
controls.onFirstInput = () => sound.start();
controls.onHelp = () => hud.toggleHelp();

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();

const muzzle = { armR: new THREE.Vector3(), armL: new THREE.Vector3() };
const tmp = new THREE.Vector3();
const rnd = (a: number) => (Math.random() - 0.5) * 2 * a;

/** 歩きより速く滑っている目安（m/s） */
const SCRAPE_SPEED = 12;
/** 浮揚器が効いている間、足元の砂粒がゆっくり浮き上がる */
function motes() {
  // 止まれないほどの勢いで切れたときは、足が地面を削る
  const slide = Math.hypot(player.vel.x, player.vel.z);
  if (player.overheated && player.grounded && slide > SCRAPE_SPEED) {
    for (let i = 0; i < 4; i++) {
      fx.sparks.emit({
        x: player.pos.x + rnd(1.3), y: player.pos.y + 0.2, z: player.pos.z + rnd(1.3),
        vx: player.vel.x * 0.35 + rnd(5), vy: 3 + Math.random() * 7, vz: player.vel.z * 0.35 + rnd(5),
        size: 0.7, grow: 0, life: 0.2 + Math.random() * 0.3, color: i % 2 ? '#ffb45a' : '#fff0c0',
      });
    }
    fx.ring(player.pos, 1, 5, 2.4);
    if (Math.random() < 0.2) sound.scrape();
    rig.shake(0.16);
  }
  if (player.overheated || !player.grounded || player.down > 0 || Math.random() > (player.boosting ? 0.5 : 0.14)) return;
  mote();
}
function mote(rise = 0) {
  const a = Math.random() * Math.PI * 2;
  const r = 1 + Math.random() * 2.4;
  fx.sparks.emit({
    x: player.pos.x + Math.sin(a) * r, y: player.pos.y + 0.2, z: player.pos.z + Math.cos(a) * r,
    vx: player.vel.x * 0.6, vy: 2.5 + rise + Math.random() * (3 + rise), vz: player.vel.z * 0.6,
    size: 0.35, grow: 0, life: 0.5 + Math.random() * 0.5, color: '#b9f5e4',
  });
}

function thrusters() {
  const power = player.dashTime > 0 ? 3 : player.boosting ? 1 : 0;
  if (power === 0 && !player.rising) return;
  for (const n of mech.nozzles) {
    n.getWorldPosition(tmp);
    const down = player.rising ? -26 : -5;
    const back = power * -9;
    for (let i = 0; i < 1 + power; i++) {
      fx.sparks.emit({
        x: tmp.x + rnd(0.2), y: tmp.y + rnd(0.2), z: tmp.z + rnd(0.2),
        vx: player.vel.x * 0.75 + Math.sin(player.yaw) * back + rnd(2),
        vy: player.vel.y + down + rnd(2),
        vz: player.vel.z * 0.75 + Math.cos(player.yaw) * back + rnd(2),
        size: 1.1 + power * 0.25, grow: 0.2, life: 0.12 + Math.random() * 0.12, color: i % 2 ? '#7ff2d8' : '#fff3c4',
      });
    }
  }
  if (player.grounded && player.boosting && Math.random() < 0.6) fx.ring(player.pos, 1, 4, 1.8);
}

/** 銃口の位置。操縦席では画面に見えている銃に合わせる */
function findMuzzles() {
  if (rig.mode === 'cockpit') {
    rig.camera.updateMatrixWorld(true);
    muzzle.armR.set(0, 0.02, -1).applyMatrix4(rig.gunR.matrixWorld);
    muzzle.armL.set(0, 0, -0.75).applyMatrix4(rig.gunL.matrixWorld);
  } else {
    mech.muzzleR.getWorldPosition(muzzle.armR);
    mech.muzzleL.getWorldPosition(muzzle.armL);
  }
}

// 部位が外れた瞬間に時間を止め、そのあと少しだけゆっくりにする
let freeze = 0;
let slow = 0;
function timeScale(dt: number): number {
  if (freeze > 0) {
    freeze -= dt;
    return 0.03;
  }
  if (slow > 0) {
    slow -= dt;
    return 0.35;
  }
  return 1;
}

/** 倒した機体の弾薬と燃料が、時間差で誘爆して燃え残る */
function cookOff(p: { x: number; y: number; z: number }, scale: number) {
  const at = { ...p };
  const ground = floorAt(game.world, at);
  const n = scale < 0.9 ? 1 : scale > 1.5 ? 7 : 3;
  for (let i = 0; i < n; i++) {
    after(0.22 + i * 0.24 + Math.random() * 0.2, () => {
      const q = { x: at.x + rnd(4 * scale), y: ground + 1 + Math.random() * 4 * scale, z: at.z + rnd(4 * scale) };
      fx.burst(q, { x: 0, y: 1, z: 0 }, (0.35 + Math.random() * 0.4) * Math.min(1.8, scale));
      debris.chips(q, { x: 0, y: -1, z: 0 }, '#4a443c', 3, 0.8 * Math.min(1.5, scale));
      if (scale > 0.9) sound.play('pop', { gain: 0.6, at: q, late: true });
      rig.shake(0.16 * near(q));
    });
  }
  if (scale < 0.9) return;
  for (let i = 0; i < 46; i++) {
    after(0.5 + i * 0.11, () => {
      const k = 1 - i / 46;
      const q = { x: at.x + rnd(1.6 * scale), y: ground + 0.6, z: at.z + rnd(1.6 * scale) };
      fx.sparks.emit({ ...q, vx: rnd(1.5), vy: 5 + Math.random() * 6, vz: rnd(1.5), size: (1.6 + Math.random() * 1.8) * k * Math.min(1.6, scale), grow: 0.2, life: 0.45, color: i % 3 ? '#ff7a2b' : '#ffd27a' });
      if (i % 3 === 0) fx.puffs({ ...q, y: ground + 4 }, 1, 1, 1.7 * scale, '#2b2826', 1.9);
    });
  }
}

/** 自機の、弾が来た側に傷を付ける */
function woundPlayer(damage: number, dir: { x: number; y: number; z: number }) {
  const n = damage > 100 ? 3 : 1;
  for (let i = 0; i < n; i++) {
    const at = { x: player.pos.x + rnd(1.5), y: player.pos.y + 2 + Math.random() * 6, z: player.pos.z + rnd(1.5) };
    const p = wounds.strike(at, dir, woundSize(damage) * (i ? 0.6 : 1));
    if (!p || rig.mode === 'cockpit') continue;
    fx.hit(p, dir, damage > 60);
    debris.chips(p, dir, schemes[game.inv.body.scheme].main, damage > 60 ? 5 : 2, 0.6);
  }
}

/** 壊れた装備を機体から外して飛ばす */
function loseGear(slot: Slot, dir: { x: number; y: number; z: number }) {
  const part = equipped(game.inv, slot);
  const list = mech.gear?.[slot] ?? [];
  for (const m of list) {
    m.getWorldPosition(tmp);
    const side = { x: Math.cos(player.yaw), z: -Math.sin(player.yaw) };
    const out = Math.sign((tmp.x - player.pos.x) * side.x + (tmp.z - player.pos.z) * side.z) || rnd(1);
    if (rig.mode === 'cockpit') m.parent?.remove(m);
    else debris.throw(m, { x: dir.x * 9 + side.x * out * 9, y: 13 + Math.random() * 5, z: dir.z * 9 + side.z * out * 9 }, 7, 0.45);
  }
  mech.gear![slot] = [];
  for (let i = 0; i < 26; i++) fx.sparks.emit({ x: player.pos.x + rnd(1.5), y: player.pos.y + 4 + rnd(2.5), z: player.pos.z + rnd(1.5), vx: rnd(18), vy: rnd(12) + 6, vz: rnd(18), size: 0.4, grow: 0.3, life: 0.3 + Math.random() * 0.4, color: i % 3 ? '#ffb347' : '#fff6d8', gravity: 34 });
  sound.breakOff();
  rig.shake(0.6);
  slow = Math.max(slow, 0.25);
  if (part) hud.call(`${itemDef(part.item).name}が吹き飛んだ`, `${itemDef(part.item).weight} t 軽くなった。街で直せる`);
}

/** このコマに斬って倒した敵。外装は剥がさず、割れた形のまま見せる */
let severed = new Set<number>();
/** 斬って倒した。上下か左右に分かれて崩れ、少し遅れて燃える */
function cutDown(id: number, pos: Vec3, cut: Cut) {
  const v = enemies[id];
  const { scale } = enemyDef(v.enemy);
  const big = scale > 0.9;
  const tiny = scale < 0.6;
  v.bisect(cut.dir, cut.tilt, halves, floorAt(game.world, v.enemy.pos));
  sound.shed(pos);
  rig.shake(big ? 0.7 : 0.35);
  // 小さい敵を続けて斬るときは、流れを止めない
  freeze = Math.max(freeze, big ? 0.13 : 0.08);
  slow = Math.max(slow, big ? 0.7 : tiny ? 0.12 : 0.4);
  if (cut.clean && !tiny) hud.call('一刀両断', big ? '機体を修復した' : '');
  else if (big) hud.call('撃破', '機体を修復した');
  after(0.95, () => {
    sound.explode(pos, big);
    fx.burst({ ...pos, y: pos.y - 2 * scale }, { x: 0, y: 1, z: 0 }, big ? 0.9 : 0.4);
    rig.shake((big ? 0.5 : 0.2) * near(pos));
    cookOff(pos, scale);
  });
}

const cargoText = (c: Cargo) =>
  [matTotal(c.mats) ? `素材 ${matTotal(c.mats)}` : '', c.parts.length ? `部品 ${c.parts.length}` : '', c.chips.length ? `チップ ${c.chips.length}` : '', c.hand ? itemDef(c.hand.item).name : ''].filter(Boolean).join('・');

function showCarry() {
  if (carried) {
    carried.parent?.remove(carried);
    dispose(carried);
    carried = null;
  }
  const part = game.inv.cargo.hand;
  if (!part) return;
  carried = asActor(buildCarried(part.item));
  mech.upper.add(carried);
}

function handle(e: GameEvent) {
  switch (e.type) {
    case 'dash':
      rig.kickFov(13);
      rig.shake(0.22);
      sound.dash();
      if (player.grounded) fx.ring(player.pos, 12, 13, 2.2);
      break;
    case 'land':
      if (e.slam) {
        // 浮揚なしの着地。地面が割れるほどの重さで落ちる
        rig.punch(24 + e.impact * 14);
        rig.shake(0.55 + e.impact * 0.45);
        sound.slam();
        mech.crouchVel += 20;
        fx.ring(player.pos, 44, 24, 4);
        fx.ring(player.pos, 16, 9, 3, '#5f5746');
        break;
      }
      rig.punch(4 + e.impact * 17);
      rig.shake(e.impact * 0.75);
      sound.land(e.impact);
      mech.crouchVel += 6 + e.impact * 15;
      fx.ring(player.pos, 8 + Math.round(e.impact * 24), 8 + e.impact * 16, 2.4);
      break;
    case 'overheat':
      sound.liftOff();
      rig.punch(player.grounded ? 13 : 5);
      rig.shake(0.35);
      if (player.grounded) {
        mech.crouchVel += 13;
        fx.ring(player.pos, 18, 13, 2.8);
      }
      break;
    case 'liftBack':
      sound.liftOn();
      rig.punch(-6);
      mech.crouchVel -= 5;
      for (let i = 0; i < 26; i++) mote(5);
      break;
    case 'cast': {
      const { school } = artDef(e.art);
      artView.cast(e.art, e.pos, e.radius, player.pos);
      sound.art(e.art, e.pos);
      rig.shake(school === '重' ? 0.3 : 0.12);
      if (e.art === 'rush') {
        rig.kickFov(16);
        fencer.ready(RUSH);
      }
      if (e.art === 'drop' && player.vel.y > 5) fx.ring(player.pos, 20, 14, 2.6);
      if (e.art === 'press') rig.punch(6);
      mech.crouchVel += 5;
      break;
    }
    case 'guide':
      // できた段の名前で送る。どの段でやめた人が多いかを見る
      track(`guide_${STEPS[(e.step ? STEPS.indexOf(e.step) : STEPS.length) - 1]}`);
      showGuide();
      sound.guide(!e.step);
      if (!e.step) hud.call('これで一人前', '腕を担いだら、また狩りに出よう。設定から感想を送れます');
      save();
      break;
    case 'castFail':
      sound.deny();
      break;
    case 'quake':
      artView.quake(e.pos, e.radius);
      rig.shake(0.7);
      freeze = Math.max(freeze, 0.05);
      break;
    case 'slash':
      if (e.by === 'rush') {
        fencer.strike(mech, true);
        sound.slash(e.pos);
        freeze = Math.max(freeze, 0.07);
      }
      // 群れを剣で薙いだとき、煙で切り口が隠れないようにする
      fx.hit(e.pos, e.dir, e.by === 'armL');
      enemies[e.enemy].hit(game.lock.part, true);
      enemies[e.enemy].wound(game.lock.part, e.pos, e.dir, 60);
      break;
    case 'swing': {
      const heavy = e.arm === 'armL';
      fencer.ready({ move: e.move as Stroke['move'], side: heavy ? 'L' : 'R', color: heavy ? 'heavy' : 'steel', span: heavy ? [2.6, 5.4] : [1, 6.2], wind: e.time });
      if (player.dashTime > 0) rig.kickFov(8);
      break;
    }
    case 'swingHit': {
      const heavy = e.arm === 'armL';
      const { last } = e;
      fencer.strike(mech, e.hits > 0);
      sound.swing(heavy, e.hits > 0, e.move === 'chop');
      if (e.move === 'chop') {
        // 空振りしても、斧は地面を叩く
        rig.shake(0.5);
        rig.punch(8);
        mech.crouchVel += 10;
        fx.ring({ x: player.pos.x + Math.sin(player.yaw) * 7, y: player.pos.y, z: player.pos.z + Math.cos(player.yaw) * 7 }, 16, 11, 2.6);
      } else if (e.hits) rig.shake(heavy ? 0.45 : last ? 0.35 : 0.2);
      if (e.hits) freeze = Math.max(freeze, heavy ? 0.13 : last ? 0.09 : 0.05);
      break;
    }
    case 'reflect':
      sound.reflect();
      fx.light(e.pos, 2);
      fx.sparks.emit({ ...e.pos, size: 4, grow: 0.4, life: 0.14, color: '#f1dcff' });
      break;
    case 'enemyLand':
      fx.ring(e.pos, e.hard ? 22 : 9, e.hard ? 16 : 8, e.hard ? 3 : 2);
      rig.shake((e.hard ? 0.5 : 0.2) * near(e.pos));
      if (e.hard) sound.slam(e.pos);
      else sound.thud(true, e.pos);
      enemies[e.enemy].hit('core', true);
      break;
    case 'burst': {
      // 量が多いほど派手にする
      const k = Math.min(1, e.amount / 700);
      artView.burst(e.pos, 6 + 9 * k, k);
      fx.burst({ ...e.pos, y: e.pos.y + 2 }, { x: 0, y: 1, z: 0 }, 0.4 + k);
      rig.shake((0.2 + 0.5 * k) * near(e.pos));
      freeze = Math.max(freeze, 0.03 + 0.07 * k);
      if (k > 0.4) slow = Math.max(slow, 0.3);
      sound.burst(e.pos, k);
      break;
    }
    case 'levelUp':
      sound.levelUp();
      hud.call(`乗り手 Lv ${e.level}`, '術の点を1つ得た。街の格納庫で振れる');
      save();
      break;
    case 'fire': {
      const heavy = e.arm === 'armL';
      const v = muzzle[e.arm];
      if (rig.mode === 'chase') fx.muzzle(v, player.yaw, heavy);
      else fx.light(v, heavy ? 5 : 1);
      if (heavy) {
        sound.gun(equipped(game.inv, 'armL')!.item);
        rig.shake(0.3);
        rig.punch(2.5);
        mech.recoilL = 1;
        rig.recoilL = 1;
      } else {
        if (e.kind === 'missile') sound.missile();
        else sound.gun(equipped(game.inv, 'armR')!.item);
        rig.shake(0.035);
        mech.recoilR = 1;
        rig.recoilR = 1;
      }
      break;
    }
    case 'hit': {
      const { heavy } = e;
      fx.hit(e.pos, e.dir, heavy);
      enemies[e.enemy].hit(e.part, heavy);
      enemies[e.enemy].wound(e.part, e.pos, e.dir, e.damage);
      if (heavy) {
        sound.heavyHit(e.pos);
        freeze = Math.max(freeze, 0.03);
      } else {
        sound.hit(e.pos);
      }
      break;
    }
    case 'damage':
      nums.add(e);
      if (e.crit) {
        // 当たった所で鋭く光る。文字の飾りではなく、当たりの手応えで伝える
        for (let i = 0; i < 9; i++) {
          const a = Math.random() * Math.PI * 2;
          fx.sparks.emit({ ...e.pos, vx: Math.cos(a) * (14 + Math.random() * 16), vy: rnd(18) + 4, vz: Math.sin(a) * (14 + Math.random() * 16), size: 0.5, grow: 0.1, life: 0.16 + Math.random() * 0.14, color: i % 3 ? '#ffe9a0' : '#ffffff' });
        }
        sound.crit(e.pos);
      }
      break;
    case 'spark':
      // 自機に当たったときは、壊れた所が見えるよう煙を抑える
      if (Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) < 5 && e.kind !== 'rifle') fx.light(e.pos, 3);
      else fx.impact(e.pos, e.kind);
      if (e.kind === 'shell') {
        sound.heavyHit(e.pos);
        rig.shake(0.5 * near(e.pos));
      }
      break;
    case 'blast':
      fx.burst(e.pos, { x: 0, y: 1, z: 0 }, Math.min(1.5, e.radius / 11));
      sound.blast(e.pos);
      rig.shake(0.3 * near(e.pos));
      break;
    case 'loot':
      if (e.loot.kind !== 'mat') sound.drop(e.loot.kind, e.loot.pos);
      if (e.loot.kind === 'chip') {
        const { pos } = e.loot;
        hud.call('ICチップが出た', chipDef(e.loot.chip).name);
        slow = Math.max(slow, 0.5);
        fx.light({ ...pos, y: pos.y + 3 }, 6);
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * Math.PI * 2;
          fx.sparks.emit({ ...pos, y: pos.y + 0.5, vx: Math.sin(a) * 13, vy: 8 + Math.random() * 26, vz: Math.cos(a) * 13, size: 0.6, grow: 0.2, life: 0.5 + Math.random() * 0.6, color: i % 3 ? '#4fe3ff' : '#ffffff', gravity: 22 });
        }
      }
      break;
    case 'pickup': {
      const l = e.loot;
      sound.pick(l.kind);
      if (l.kind === 'mat') hud.note(`${matName(l.mat)} ×${l.amount}`);
      else if (l.kind === 'part') hud.note(`部品 ${itemDef(l.part.item).name}${l.part.roll ? ` +${Math.round(l.part.roll * 100)}%` : ''}`, 'part');
      else hud.call(chipDef(l.chip).name, chipLines(l.chip).join('、'));
      save();
      break;
    }
    case 'carry':
      showCarry();
      if (e.item) hud.call(`${itemDef(e.item).name}を抱えた`, `${itemDef(e.item).weight} t。左腕の武器は使えない`);
      save();
      break;
    case 'cargoFull':
      sound.deny();
      hud.call('収納がいっぱい', '部品は、あと1つだけ手で持てる');
      break;
    case 'built':
      sound.breakOff();
      fx.ring(player.pos, 40, 22, 3);
      lootView.load(game.world, true);
      hud.call('帰還ポイントを建てた', '街といつでも行き来できる');
      save();
      break;
    case 'travel':
      trackOnce(`visit_${e.map}`);
      loadPlace();
      nums.clear();
      sound.travel();
      fade.classList.remove('show');
      void fade.offsetWidth;
      fade.classList.add('show');
      hud.call(mapDef(e.map).name);
      save();
      break;
    case 'bank':
      sound.bank();
      hud.note(`倉庫へ ${cargoText(e.cargo)}`, 'part');
      showCarry();
      save();
      break;
    case 'cargoLost':
      hud.note(`失った ${cargoText(e.cargo)}`);
      showCarry();
      save();
      break;
    case 'damageStage':
      if (severed.has(e.enemy)) break;
      enemies[e.enemy].shed(e.part, e.stage, e.dir);
      sound.shed(enemies[e.enemy].enemy.pos);
      break;
    case 'partBreak': {
      const jammer = enemyDef(enemies[e.enemy].enemy).jam && e.part === 'head';
      const effect = jammer ? 'ドローンの映像が戻った' : { armR: '砲撃が止まった', armL: 'ミサイルが止まった', head: '照準が乱れた', legs: '動きが鈍った', core: '' }[e.part];
      enemies[e.enemy].break(e.part, e.dir);
      sound.breakOff(e.pos);
      rig.shake(0.75);
      rig.punch(5);
      hud.call(`${partLabel(enemies[e.enemy].enemy, e.part)} 破壊`, effect);
      freeze = 0.09;
      slow = 0.42;
      break;
    }
    case 'enemyDown':
      trackOnce('first_kill');
      if (e.cut) trackOnce('first_cut');
      if (e.cut) {
        cutDown(e.enemy, e.pos, e.cut);
        break;
      }
      enemies[e.enemy].explode();
      sound.explode(e.pos, enemyDef(enemies[e.enemy].enemy).scale > 0.9);
      cookOff(e.pos, enemyDef(enemies[e.enemy].enemy).scale);
      // 小さい敵は続けて倒すので、演出を短くして流れを止めない
      if (enemyDef(enemies[e.enemy].enemy).scale < 0.9) {
        rig.shake(0.24);
        freeze = Math.max(freeze, 0.025);
      } else {
        rig.shake(1);
        hud.call('撃破', '機体を修復した');
        freeze = 0.12;
        slow = 0.6;
      }
      break;
    case 'enemySpawn':
      enemies[e.enemy].reset();
      break;
    case 'enemyAlert':
      if (!e.quiet) sound.alert();
      if (isDeadly(enemies[e.enemy].enemy, player.maxHp)) hud.call('格上に見つかった', '一撃で大破する。離れれば振り切れる');
      break;
    case 'enemyArrive':
      fx.ring(enemies[e.enemy].enemy.pos, 8, 7, 1.8);
      break;
    case 'enemyGiveUp':
      if (player.down <= 0 && !game.enemies.some((k) => k.mode === 'fight')) hud.call('振り切った');
      break;
    case 'enemyCharge':
      if (isDeadly(enemies[e.enemy].enemy, player.maxHp)) sound.charge(enemies[e.enemy].enemy.pos);
      break;
    case 'enemyFire':
      if (e.kind === 'shell') {
        sound.incoming(e.pos, enemyDef(enemies[e.enemy].enemy).scale);
        fx.burst(e.pos, { x: 0, y: 0, z: 0 }, enemyDef(enemies[e.enemy].enemy).scale > 0.9 ? 0.3 : 0.08);
      } else {
        sound.missile(e.pos);
        fx.puffs(e.pos, 4, 3, 1.2, '#cfc3a5', 0.7);
      }
      break;
    case 'enemyRam':
      break;
    case 'playerHit':
      sound.hurt(e.damage);
      mech.crouchVel += Math.min(14, e.damage / 22);
      hud.hurt(e.damage);
      woundPlayer(e.damage, e.dir);
      rig.shake(0.18 + e.damage / 220);
      rig.punch(Math.min(4, 0.6 + e.damage / 40));
      break;
    case 'playerDown':
      track('down', { map: game.map });
      sound.explode();
      fx.burst({ x: player.pos.x, y: player.pos.y + 5, z: player.pos.z }, { x: 0, y: 1, z: 0 }, 1.6);
      hud.call('大破', '街へ運ばれる');
      slow = 0.8;
      break;
    case 'playerSpawn':
    case 'repaired':
      refit();
      break;
    case 'gearLost':
      loseGear(e.slot, e.dir);
      break;
  }
}

/** 拾える物の縁の太さ（ドット） */
const RIM = 1.3;
const SOOT = new THREE.Color('#5c5048');
/** 撃ったあと、しばらく構えを保つ残り秒数 */
const AIM_HOLD = 1.6;
let aimLeft = 0;
/** 体にかかる重さ。浮揚が止まると 1 に近づく */
let burden = 0;
/** 前のコマの噴射の強さ。点いた瞬間を見つけるため */
let thrustWas = 0;
let last = performance.now();
let time = 0;
function frame(now: number) {
  const real = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  const bay = title ?? maker ?? (garage.isOpen ? garage : null);
  if (bay) {
    sound.hold('jet', 0);
    sound.hold('hover', 0);
    booth.render(renderer, painter, bay.window.getBoundingClientRect());
    return;
  }
  const dt = settings.isOpen ? 0 : real * timeScale(real);
  if (!settings.isOpen) trackPlay(real, () => ({ map: game.map, right: equipped(game.inv, 'armR')?.item ?? '', left: equipped(game.inv, 'armL')?.item ?? '', style: painter.style }));
  time += dt;

  controls.locked = game.lock.enemy !== null;
  const part = game.lock.part;
  const input = controls.read(real);
  const events = settings.isOpen ? [] : stepGame(game, input, dt);
  if (part !== game.lock.part && (input.partX || input.partY)) sound.tick();
  severed = new Set(events.flatMap((e) => (e.type === 'enemyDown' && e.cut ? [e.enemy] : [])));
  events.forEach(handle);

  mech.root.visible = rig.mode === 'chase' && player.down <= 0;
  mech.root.position.set(player.pos.x, player.pos.y, player.pos.z);
  mech.root.rotation.y = player.yaw;
  const s = Math.sin(player.yaw);
  const c = Math.cos(player.yaw);
  aimLeft = input.fire || game.lock.enemy !== null ? AIM_HOLD : aimLeft - dt;
  burden += ((player.overheated ? 1 : Math.min(0.6, Math.max(0, loadOf(player) - 1))) - burden) * Math.min(1, dt * 7);
  const stepped = animateMech(mech, {
    forward: player.vel.x * s + player.vel.z * c,
    right: -player.vel.x * c + player.vel.z * s,
    // 遅くなっても歩幅は縮めず、一歩ずつ踏みしめる
    walkSpeed: playerCfg.walkSpeed * player.speed * loadEffect('speed', loadOf(player)),
    grounded: player.grounded,
    boosting: player.boosting,
    pitch: player.pitch,
    aiming: aimLeft > 0,
    // 打ち消しきれない重さがあるほど、足取りが重くなる
    tempo: Math.min(1.08, Math.max(0.62, 1.35 - loadOf(player) * 0.42)),
    burden,
  }, dt);
  if (carried && mech.arms) {
    // 左手を上げて、肩に担いだ荷を支える
    poseArm(mech.arms.L, 1, -1.25);
  }
  if (fencer.waiting && !game.casting.rush) fencer.strike(mech, false);
  fencer.update(mech, dt, player.grounded);
  if (stepped && burden > 0.4) {
    rig.punch(3 + burden * 5);
    rig.shake(0.12 + burden * 0.22);
    sound.heavyStep();
    fx.ring(player.pos, 9, 8, 2.4);
  } else if (stepped) {
    rig.punch(0.9);
    sound.step();
    fx.ring(player.pos, 2, 3, 1.4);
  }
  mech.root.updateWorldMatrix(true, true);
  if (player.down <= 0) thrusters();
  motes();
  battered = Math.max(battered, 1 - player.hp / player.maxHp);
  mech.materials.core.color.setScalar(1).lerp(SOOT, battered * 0.45);
  wounds.update(dt);
  // 傷口から、傷みに応じて煙と火花を出す
  if (rig.mode === 'chase' && player.down <= 0 && Math.random() < dt * 6 * Math.max(0, battered - 0.3)) {
    const p = wounds.vent();
    if (p) {
      fx.puffs(p, 1, 0.8, 0.6, '#3a3632', 0.9);
      if (Math.random() < 0.4) for (let i = 0; i < 5; i++) fx.sparks.emit({ x: p.x, y: p.y, z: p.z, vx: rnd(6), vy: 2 + Math.random() * 5, vz: rnd(6), size: 0.28, grow: 0.3, life: 0.4, color: '#ffc46a', gravity: 30 });
    }
  }
  sound.listen(player.pos, player.yaw);
  const thrust = settings.isOpen || player.down > 0 ? 0 : player.dashTime > 0 ? 1 : Math.max(player.boosting ? 0.62 : 0, player.rising ? 0.75 : 0);
  if (thrust > 0 && thrustWas === 0 && player.dashTime <= 0) sound.ignite();
  thrustWas = thrust;
  sound.hold('jet', thrust * 0.42, thrust);
  sound.hold('hover', game.drone.left > 0 && !settings.isOpen ? 0.03 : 0, 0.6);
  runLater(dt);
  artView.update(dt, game.casting, player.pos, time);
  artButtons.update(game);

  for (const v of enemies) {
    const aimed = v.enemy.id === game.lock.enemy ? game.lock.part : null;
    if (!v.update(dt, time, aimed, player.pos)) continue;
    const { scale } = enemyDef(v.enemy);
    if (scale > 0.9) fx.ring(v.enemy.pos, 3 * scale, 4 * scale, 1.6);
    // 大きい敵は、姿が霧に隠れていても足音と揺れで分かる
    const k = near(v.enemy.pos);
    if (scale > 2 && k > 0) {
      sound.stomp(k, v.enemy.pos);
      rig.shake(0.3 * k);
    }
  }

  rig.update(player, dt, real, time, game.lock.enemy !== null);
  findMuzzles();
  shotsView.update(game.shots, muzzle);
  debris.update(dt);
  halves.update(dt);
  setRim(painter.dot * RIM, rig.camera.aspect);
  lootView.update(game.loot, player.pos, dt, time);
  fx.update(dt, painter.height);
  stage.update(rig.camera.position, time, painter.height, player.pos);
  nums.update(rig.camera, dt);
  hud.update(game, game.enemies.find((e) => e.id === game.lock.enemy) ?? null, rig.camera, real);
  fx.layered = painter.layered;
  painter.render(stage.scene, rig.camera);

  const level = game.stats.jamProof || !droneOn(game) ? 0 : jamAt(game.enemies, player.pos);
  if (level >= 1 !== jam >= 1) sound.jam(level >= 1);
  jam = level;
  hud.setDrone(game, jam);
  if (droneOn(game)) drone.render(renderer, game, hud.droneRect, hud.droneLarge, jam, real, time);
}
renderer.setAnimationLoop(frame);

// 開発中だけ、確認用にコンソールから触れるようにする
if (import.meta.env.DEV) Object.assign(window, { game, renderer, garage, painter, booth, save, frame, sound, controls, rig, hud, refit, loadPlace, stage, player, fx, halves, fencer });
