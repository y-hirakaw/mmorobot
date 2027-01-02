import { Attract } from './play/attract';
import { Reel } from './ui/reel';
import { pickAt } from './play/pick';
import './style.css';
import './skin.css';
import { tr, watchWords } from './i18n';
import { hangSkin, wearSkin } from './ui/skin';
import { track, trackOnce, trackPlay } from './track';
import * as THREE from 'three';
import playerCfg from './data/player.json';
import { alive, enemyDef, isBig, jamAt, lifeRatio } from './core/enemy';
import type { GameEvent } from './core/events';
import { act, applyLoadout, createGame, droneOn, lapAgain, launchDrone, startAt, stepGame, type Action } from './core/game';
import { createInventory, deserialize, dressUp, equipped, giveTrial, picksOf, serialize, starters, startPicks, type ItemId } from './core/inventory';
import { loadOf } from './core/player';
import { loadEffect } from './core/weight';
import { surfaceAt, waterNear } from './core/terrace';
import { floorAt, mapDef, towerDoor, type MapId } from './core/world';
import { emptyInput } from './core/input';
import { Controls } from './input/controls';
import { ArtButtons } from './ui/artButtons';
import { SumText } from './ui/sumText';
import { peepAt, peephole, VEILED } from './view/peephole';
import { Menu, type Page } from './ui/menu';
import { SupplyButtons } from './ui/supplyButtons';
import { Hud } from './ui/hud';
import { artDef, artsOf, callOf, createBook, kindOf, pilotType, PILOT_TYPES, upperDef, upperFor } from './core/arts';
import { ascend } from './core/ascend';
import { CaptiveDoll } from './ui/captiveDoll';
import { captiveOf } from './play/captive';
import { jump, trialDoor, trialInv } from './play/trial';
import { freshName } from './core/names';
import { climb, humanOf, PRESETS, randomHuman, statureOf, type Human } from './core/human';
import { addPilot, namesOf, pilotAt, PILOT_SLOTS, setHuman } from './core/pilots';
import { DONE, drillOf, guidePlace, stepOf, STEPS } from './core/guide';
import { GuideView } from './ui/guideView';
import { Title } from './ui/title';
import { Mirror, type MirrorOptions } from './ui/mirror';
import { Outfitter } from './ui/outfitter';
import { Ask } from './ui/ask';
import { StoryView } from './ui/storyView';
import { storyOf, taleAt, type TaleId } from './core/story';
import { Tower } from './ui/tower';
import { Samples } from './ui/samples';
import { SAMPLES } from './core/ascendTrial';
import { Rite } from './play/ascend';
import './tower.css';
import { RateCard } from './ui/rate';
import { Director } from './play/director';
import { deedsOf } from './core/deeds';
import { liveFeedback } from './ui/feedback';
import { Settings } from './ui/settings';
import { Clock } from './play/clock';
import { onFight } from './play/onFight';
import { onGoods } from './play/onGoods';
import { onMove } from './play/onMove';
import { rnd, type Handlers, type Scene } from './play/scene';
import type { SceneId } from './sound/music';
import { Sound } from './view/audio';
import { CameraRig } from './view/cameraRig';
import { ShieldView } from './view/shieldView';
import { ZoneView } from './view/zoneView';
import { BerthView } from './view/berthView';
import { Debris, dispose } from './view/debris';
import { DroneView } from './view/droneView';
import { Effects } from './view/effects';
import { EnemyView } from './view/enemyView';
import { buildCarried } from './view/carried';
import { ACTOR, asActor } from './view/layers';
import { Lumps } from './view/lump';
import { LootView, setRim } from './view/lootView';
import { blinkTo, paceOf } from './core/cast';
import { ArtView } from './view/artView';
import { Afterimage } from './view/afterimage';
import { Ensemble } from './view/ensemble';
import { kanadeTrial, TRIAL } from './core/kanadeTrial';
import { mikaboshiTrial, SKY } from './core/mikaboshiTrial';
import type { Arms } from './core/upperTrial';
import { StarView } from './view/stars';
import { warm } from './view/crumple';
import { skin } from './view/sculpt';
import { toon } from './view/shapes';
import { hurtable } from './view/wounds';
import { starReset } from './play/mikaboshi';
import { ghostsOf } from './core/kanade';
import { kanadeReset } from './play/kanade';
import { TrialPanel } from './ui/trialPanel';
import { KANADE_CARD } from './ui/kanadeCard';
import { MIKABOSHI_CARD } from './ui/mikaboshiCard';
import { addMarks, TempoMeter } from './ui/tempoMeter';
import './trial.css';
import { Fencer } from './view/blade';
import { HumanView } from './view/human';
import { CommWindow } from './ui/comm';
import { CommFaces } from './view/commFace';
import { Icons } from './view/icons';
import { Walker } from './view/walker';
import { Crushed } from './view/crushed';
import { Halves } from './view/halves';
import { Wounds } from './view/wounds';
import { Booth, spin } from './view/booth';
import { buildPlayer, buildStatue, outfitOf, outfitOfPicks } from './view/machine';
import { animateMech } from './view/mechMotion';
import { poseArm } from './view/hold';
import { ArmsView } from './view/arms';
import { onArms } from './play/arms';
import { SpreadMark } from './ui/spreadMark';
import { ShotsView } from './view/shotsView';
import { hueOf } from './view/arms/hue';
import { Quality } from './view/quality';
import { Painter, STYLE_IDS, STYLE_INFO, type StyleId } from './view/painter';
import { createStage } from './view/stage';
import { feelHeat } from './view/still';
import heatCfg from './data/heat.json';

declare const __LAND__: string;
/** TALE=4 を付けて作ると、第4話の好きな場面から始められるページになる */
declare const __TALE__: string;
const app = document.getElementById('app')!;
watchWords();
const renderer = (() => {
  try {
    // 絵はいったん別の画面に描いてから写すので、スマホでは画面そのものの縁取りを省く
    return new THREE.WebGLRenderer({ antialias: !matchMedia('(pointer: coarse)').matches, powerPreference: 'high-performance' });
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

/** LAND=名前 を付けて作ると、その土地にすぐ立つ。景色を試すためのページ用で、ふだんの記録には触らない */
const visit = __LAND__;
/** LAND=ascend を付けて作ると、上位タイプになる所の試しになる。本編と同じ街と道筋で、保存だけを分ける */
const rehearsal = __LAND__ === 'ascend';
const SAVE_KEY = visit || __TALE__ ? `mmorobot.${visit || `tale${__TALE__}`}` : 'mmorobot.save';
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
  if (attract.active) return;
  try {
    localStorage.setItem(SAVE_KEY, serialize(game.inv));
  } catch {
    // 保存できない環境でも、そのまま遊べるようにする
  }
}

/** LAND=kanade か LAND=mikaboshi を付けて作ると、上位タイプの技だけを試すページになる（docs/memo/kanade.md、mikaboshi.md）。本編の保存には触らない */
const TRIALS = { kanade: { ...kanadeTrial, card: KANADE_CARD, arms: TRIAL.arms as Arms[] }, mikaboshi: { ...mikaboshiTrial, card: MIKABOSHI_CARD, arms: SKY.arms as Arms[] } };
const trial = TRIALS[__LAND__ as keyof typeof TRIALS] ?? null;
/** 景色を見に来た人の持ち物。機体作りと案内は飛ばす */
function visitor(map: MapId) {
  const { dungeon } = mapDef(map);
  const inv = Object.assign(createInventory(), { created: true, guide: DONE, human: { ...PRESETS[0] }, place: { map, at: [0, dungeon ? -118 : -150, 0] } });
  // ダンジョンは戦いを見てもらうので、その土地へ来る頃の強さにする
  if (dungeon) {
    inv.arts.level = 30;
    for (const p of inv.parts) p.level = 7;
    // 落ちるのを待たずに触れるように、新しい装備を所持品に入れておく
    for (const item of ['hookClaw', 'chokeScatter', 'tubePack', 'tieThread', 'petalSkirt', 'caliper', 'anchor', 'saws', 'boomRifle', 'hexRack', 'furnaceDoor'] as ItemId[]) {
      inv.cargo.parts.push({ uid: inv.nextUid++, item, roll: 0, level: 7, sockets: 1, chips: [] });
    }
  }
  return inv;
}
const saved = trial ? trial.inventory() : rehearsal ? load() ?? SAMPLES[0].make() : visit ? visitor(visit as MapId) : __TALE__ ? trialInv('grown') : load();
if (saved && !trial) {
  giveTrial(saved);
  if (saved.created) trackOnce('continue');
}
const game = createGame(Date.now(), saved ?? createInventory());
trial?.start(game);
const player = game.player;
const stage = createStage();
const rig = new CameraRig(stage.scene);
const fx = new Effects(stage.scene);
const storyView = new StoryView(app);
const clock = new Clock();
/** 自機の近くに、まだ戦っている敵がいる */
clock.busy = () => player.hp > 0 && game.enemies.some((e) => e.mode === 'fight' && Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) < 120);
const sound = new Sound();
const painter = new Painter(renderer);
const quality = new Quality(renderer, painter, app, matchMedia('(pointer: coarse)').matches, '__tool' in window);
const drone = new DroneView(stage.scene);
let jam = 0;
const artView = new ArtView(stage.scene, fx);
const debris = new Debris(stage.scene, fx, (p) => floorAt(game.world, p));
const halves = new Halves(stage.scene, fx);
const crushed = new Crushed(stage.scene, fx);
const fencer = new Fencer(stage.scene);
const afterimage = new Afterimage(stage.scene);
// 自機に重なる敵はくり抜く。砲口だけが自機の腰に貼り付いて見えるのを防ぐ
EnemyView.tune = peephole;
rig.camera.layers.enable(VEILED);
let ensemble: Ensemble | null = null;
let stars: StarView | null = null;
/** 上位タイプの残像と星。初めて要る時に1回だけ作り、ほかの人に替わったら使わない */
const upperKit: { ensemble?: Ensemble; stars?: StarView } = {};
function kitFor() {
  const { kanade, mikaboshi } = game;
  // 続けて当たるので、当たりの閃光で敵が白く飛ばないようにする
  fx.glare = kanade || mikaboshi ? 0.12 : 1;
  EnemyView.glare = kanade || mikaboshi ? 0.5 : 1;
  EnemyView.soft = !!mikaboshi;
  if (mikaboshi && !upperKit.stars) {
    const skins = [hurtable(toon(), 'toon'), skin()];
    skins.forEach(peephole);
    warm(stage.scene, [...skins, new THREE.MeshBasicMaterial()], ACTOR);
  }
  if (!kanade) ensemble?.clear();
  if (!mikaboshi) stars?.clear();
  ensemble = kanade ? (upperKit.ensemble ??= new Ensemble(stage.scene, fx, fencer)) : null;
  stars = mikaboshi ? (upperKit.stars ??= new StarView(stage.scene, fx)) : null;
}
kitFor();
// 試しのページは重さも見てもらうので、初めから速さの数字を出す
if (trial) quality.show();
const shotsView = new ShotsView(stage.scene, fx);
const armsView = new ArmsView(stage.scene);
const lootView = new LootView(stage.scene);
const shieldView = new ShieldView(stage.scene);
const zoneView = new ZoneView(stage.scene);
const berthView = new BerthView(stage.scene);
/** 機体を降りて歩いている自分 */
const walker = new Walker(stage.scene);
const lumps = new Lumps(stage.scene);

/** いまいる場所の地形、敵、目印を並べる */
function loadPlace() {
  kitFor();
  Object.assign(scene, { ensemble, stars });
  scene.enemies.forEach((v) => v.dispose());
  debris.clear();
  halves.clear();
  crushed.clear();
  fencer.clear();
  afterimage.clear();
  kanadeReset(scene);
  starReset(scene);
  fx.smoke.clear();
  fx.sparks.clear();
  drone.clear();
  artView.clear();
  clock.clear();
  stage.load(game.map, game.world);
  berthView.load(game);
  rig.rim = game.world.safe ? game.world.radius + 2.5 : Infinity;
  walker.dress(humanOf(game.inv, game.inv.slot));
  lootView.load(game.world, game.inv.sites.includes(game.map), !!game.inv.place.felled, game.inv.sites.length > 0);
  scene.enemies = game.enemies.map((e) => new EnemyView(stage.scene, fx, debris, e));
}

/** 装備に合わせて自機を組む */
function assemble() {
  const m = buildPlayer(game.inv.body, outfitOf(game.inv), kindOf(game.inv));
  stage.scene.add(asActor(m.root));
  return m;
}
/** 左肩に担いでいる部品。敵からもいだ形のまま見せる */
let carried: THREE.Object3D | null = null;
/** 街を出てから、いちばん傷んだときの度合い。回復しても傷は残る */
let battered = 0;

halves.onThud = debris.onThud = (p, heavy) => {
  sound.thud(heavy, p);
  fx.ring(p, heavy ? 8 : 2, heavy ? 8 : 4, heavy ? 1.8 : 1);
  if (heavy) rig.shake(0.15 * scene.near(p));
};

const controls = new Controls(app);
const nums = new SumText(app, (id) => {
  const e = game.enemies.find((k) => k.id === id);
  if (!e) return null;
  const { parts, scale } = enemyDef(e);
  const high = Math.max(...Object.values(parts).map((p) => p.offset[1] + p.radius)) * scale;
  return { top: { x: e.pos.x, y: e.pos.y + high + 0.6, z: e.pos.z }, main: id === game.lock.enemy };
});
const spreadMark = new SpreadMark(app);
const hud = new Hud(app);
const captiveDoll = new CaptiveDoll(app);
/** 出来事の演出が触る物。演出は play/ の3つに分けてある */
const firstMech = assemble();
const scene: Scene = {
  game, player, fx, rig, sound, hud, nums, debris, halves, crushed, fencer, artView, lootView, stage, shieldView, clock,
  muzzle: { armR: new THREE.Vector3(), armL: new THREE.Vector3() },
  mech: firstMech,
  wounds: new Wounds(firstMech.root),
  enemies: [],
  ensemble: null,
  stars: null,
  pressed: new Set(),
  severed: new Set(),
  near: (p) => Math.max(0, 1 - Math.hypot(p.x - player.pos.x, p.z - player.pos.z) / 150),
  mote, save, refit, showCarry,
  board: () => relieve(),
  // 見た目を選べなかったころの保存では、主人公が映る第1話の前に決めてもらう
  tell: (id, tags) => {
    // 話を1つでも見た人には、塔の画面を先に出す。塔守と話すか、上位タイプの道を見るかを、自分で選ぶ
    if (!tags && game.world.safe && storyOf(game.inv) && id === taleAt(game.inv) && !inTower) return tower.open();
    return (id === 'tower' && !game.inv.human ? reflect(game.inv.slot, () => director.start(id, tags)) : director.start(id, tags));
  },
  meetSelf: () => void (game.inv.human ? undefined : reflect(game.inv.slot)),
  walker,
  facing: () => wasYaw,
  tellLap: (step) => ask.open(`${mapDef(game.map).name} 制圧`, `このままコロニーへ帰ることも、続けて周回することもできます。1周ごとに、ドロップ率が${Math.round(step * 100)}%ずつ上がります。外へ出るか大破すると、元に戻ります。`, () => {}, 'わかった', ''),
  askLap: (next, left) => ask.open(mapDef(game.map).name, (left ? `床に残した物が${left}個あります。` : '') + `次の周回は、ドロップ率が${Math.round(next * 100)}%向上します。もう1周しますか？`, () => lapAgain(game), 'もう1周'),
  askGate: (to, deadly) => ask.open(mapDef(to.map).name, deadly ? '敵がとても強い土地です。入りますか？' : '入りますか？', () => (game.leaving = to)),
  openShop: (id) => {
    if (!settings.isOpen && !maker && !title) garage.visit(id);
  },
  showGuide: () => showGuide(),
  enter() {
    loadPlace();
    fade.classList.remove('show');
    void fade.offsetWidth;
    fade.classList.add('show');
  },
};
let wasYaw = 0;
const { muzzle } = scene;
const director: Director = new Director(scene, storyView, painter, (on) => pause(on));
const handlers: Handlers = { ...onMove(scene), ...onFight(scene), ...onGoods(scene), ...onArms(scene, armsView) };
const handle = (e: GameEvent) => {
  (handlers[e.type] as (e: GameEvent) => void)(e);
  if (trial && e.type === 'cleared') clock.after(4, () => hud.note('右上の「説明」から、もう一度戦えます'));
};
/** 最初の画面の後ろで流す見せ場。動きを減らす設定の人には流さない */
const icons = new Icons(renderer);
// 通信の窓。絵は1か所で作り、話の帯と戦いの声の両方で使う
const faces = new CommFaces(renderer);
hud.comm = new CommWindow(faces);
storyView.wire(new CommWindow(faces));
const attract = new Attract({
  game, fx,
  reel: new Reel(app, icons),
  load: () => loadPlace(),
  cast: (list) => {
    fencer.clear();
    clock.clear();
    fx.clear();
    debris.clear();
    halves.clear();
    crushed.clear();
    scene.enemies.forEach((v) => v.dispose());
    game.enemies = list;
    scene.enemies = list.map((e) => new EnemyView(stage.scene, fx, debris, e));
  },
  refit: () => refit(),
  shake: (k) => rig.shake(k),
  rush: (on) => { clock.rush = on; },
});
const showy = !saved && !matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!showy) loadPlace();
const rite = new Rite(app, scene);
const artButtons = new ArtButtons(app);
artButtons.onPress = (i) => controls.pressArt(i);
if (trial) addMarks(document.querySelector('.art-bar')!, game.inv.arts.set);
const tempo = new TempoMeter(document.querySelector('.art-bar')!);
const supplyButtons = new SupplyButtons(app);
supplyButtons.onPress = (i) => controls.pressSupply(i);
controls.onView = hud.onView = () => {
  rig.mode = rig.mode === 'chase' ? 'cockpit' : 'chase';
};
controls.onDrone = hud.onDrone = () => {
  if (droneOn(game)) hud.toggleDrone();
  else if (launchDrone(game)) sound.drone();
  else sound.deny();
};
hud.onAction = (a: Action) => act(game, a).forEach(handle);
controls.onChoose = (d) => hud.picks(game) && hud.choose(d);
controls.onAction = () => {
  const a = hud.chosen(game);
  if (!a) return;
  if (a.do === 'build' && !a.ok) return sound.deny();
  act(game, a).forEach(handle);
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
hud.onFoe = (enemy) => controls.pick({ enemy, part: null });
controls.onTap = (x, y, slack) => {
  const to = game.world.safe || game.foot ? null : pickAt(game, rig.camera, x, y, slack);
  if (to) controls.pick(to);
};
hud.onPart = (part) => {
  const e = game.enemies.find((k) => k.id === game.lock.enemy);
  if (e && alive(e, part)) {
    game.lock.part = part;
    sound.tick();
  }
};
hangSkin();
const tint = () => wearSkin(game.inv.type, pilotType(game.inv.type).color);
tint();
const garage = new Menu(app, game.inv, icons);
const booth = new Booth();
spin(garage.window, booth);
const dress = () => booth.show(buildStatue(game.inv.body, outfitOf(game.inv), false, kindOf(game.inv)));
garage.onLook = (p) => booth.show(buildStatue(p.body, outfitOf(p), false, kindOf(p)));
/** 乗り手が替わったので、街に立たせ直す */
function board() {
  startAt(game, game.inv.place);
  scene.enter();
  refit();
  player.hp = player.maxHp;
  dress();
  sound.bank();
  hud.call(game.inv.name, `${callOf(game.inv)} Lv ${game.inv.arts.level}`);
  save();
}
/** 交代。街で話しかけても、メニューから選んでも同じ */
function relieve() {
  track('pilot_swap', { type: game.inv.type });
  board();
}
garage.onSwap = () => {
  garage.close();
  relieve();
};
garage.onCreate = (slot) => {
  garage.close();
  recruit(slot);
};
const ask = new Ask(app);
const tower = new Tower(app, game.inv, icons);
/** 塔の画面から、塔守の話へ進む途中 */
let inTower = false;
tower.onTalk = () => {
  inTower = true;
  scene.tell(taleAt(game.inv));
  inTower = false;
};
tower.onRise = () => ask.open(`${pilotType(game.inv.type).name}から ${upperDef(upperFor(game.inv.type)!).name}へ`, '本当になるんだな？', () => {
  const id = ascend(game.inv);
  if (!id) return;
  track('ascend', { type: id });
  // 降りていたら乗り直し、塔を背にして立つ
  if (game.foot) climb(player, game.foot);
  const door = towerDoor();
  startAt(game, { map: 'town', at: [door.x, door.z + 5, 0] });
  scene.enter();
  refit();
  player.hp = player.maxHp;
  save();
  sound.start();
  pause(true);
  rite.start(id);
}, 'はい', 'まだいい');
// 終わったら、現れた技をそのまま見られるよう、育成を開く
rite.onEnd = () => {
  pause(false);
  const { arts } = game.inv;
  garage.showArt(artsOf(game.inv.type, arts.upper).find((a) => artDef(a).type === arts.upper)!);
};
const rateCard = new RateCard(app);
// Xに書く文に、いまの強さと進みを入れる
liveFeedback(() => deedsOf(game.inv));
// 話の区切りで感想を聞く。一度答えた人には出ない
const RATED: Partial<Record<TaleId, [string, string]>> = { valleyEnd: ['第2話', 'story2'], sameEnd: ['第3話', 'story3'], partEnd: ['第4話', 'story4'] };
director.onEnd = (id, next) => {
  const r = RATED[id];
  // いまある話の最後まで来た人に、続きがまだ無いことを伝える
  const then = id !== 'partEnd' ? next : () => ask.open('第4話 おわり', 'ストーリーは、ここまでです。この先の話は、まだできていません。狩りとダンジョンは、このまま続けられます。', next, 'わかった', '');
  if (r) rateCard.open(...r, then);
  else then();
};
const settings = new Settings(app, () => ({ style: painter.style, view: rig.mode, wish: quality.wish, meter: quality.meter }));
let mirror: Mirror | null = null;
/** 乗り手を作る画面。name を渡すと、名前も決めてもらう。back を渡すと、機体作りへ戻れる */
function portray(opt: MirrorOptions, human: Human, done: (h: Human, name: string) => void, back?: (h: Human) => void) {
  const ui = new Mirror(app, human, opt, icons);
  mirror = ui;
  pause(true);
  document.body.classList.add('in-garage', 'in-mirror');
  ui.onDress = () => {
    booth.near = ui.close;
    booth.showPerson(new HumanView(ui.human).root, (statureOf(ui.human) - statureOf({ ...ui.human, tall: 'mid' })) / 100);
  };
  booth.angle = 0.35;
  spin(ui.window, booth);
  ui.onDress();
  const shut = () => {
    ui.remove();
    mirror = null;
    booth.near = false;
    document.body.classList.remove('in-mirror');
  };
  ui.onDone = () => {
    shut();
    done(ui.human, ui.called);
  };
  if (back) ui.onBack = () => {
    shut();
    back(ui.human);
  };
  ui.refresh();
}
/** いまいる乗り手の見た目を選び直す */
function reflect(slot: number, then = () => {}) {
  const p = pilotAt(game.inv, slot);
  if (!p || mirror) return;
  portray({ title: p.name, lead: '乗り手の見た目です。性能は変わりません。', done: 'これにする' }, humanOf(p, slot), (h) => {
    setHuman(game.inv, slot, h);
    if (garage.isOpen) garage.refresh();
    else {
      pause(false);
      document.body.classList.remove('in-garage');
    }
    walker.dress(humanOf(game.inv, game.inv.slot));
    berthView.load(game);
    save();
    then();
  });
}
garage.onMirror = (slot) => reflect(slot);
const panel = trial ? new TrialPanel(app, trial.card) : null;
const samples = rehearsal ? new Samples(app, SAMPLES) : null;
const free = () => !panel?.isOpen && !samples?.isOpen && !tower.isOpen && !rite.active && !director.active && !ask.isOpen && !rateCard.isOpen && !settings.isOpen && !maker && !mirror && !title;
const openMenu = (page: Page) => {
  if (panel) return panel.open();
  if (!free()) return;
  // 案内で腕を付ける段では、迷わないよう左腕の装備を開く
  if (stepOf(game.inv) === 'equip') garage.open('gear', true, 'armL');
  // 試しのページでは、コロニーへ帰らなくても付け替えられる
  else garage.open(page, (!!visit && !rehearsal) || !!game.world.safe);
};
hud.onMenu = () => openMenu('bag');
controls.onTab = () => {
  if (!free()) return false;
  if (garage.isOpen) garage.close();
  else openMenu(garage.last);
  return true;
};
// 前は I、G、K で開いていた。しばらくの間、押した人に新しいキーを知らせる（慣れたころに消す）
let told = 0;
controls.onMenu = (page: Page) => {
  if (garage.isOpen) return garage.turn(page);
  if (!free() || performance.now() - told < 2600) return;
  told = performance.now();
  hud.note('メニューは Tab キーで開きます');
};
garage.onSettings = () => settings.toggle();
controls.onSettings = hud.onSettings = () => {
  if (!director.active && !tower.isOpen && !rite.active && !ask.isOpen && !rateCard.isOpen && !garage.isOpen && !maker && !mirror && !title) settings.toggle();
};
controls.onEscape = () => {
  if (garage.isOpen) garage.close();
  else if (settings.isOpen) settings.toggle();
};
const pause = (open: boolean) => {
  controls.release();
  controls.paused = open;
};
settings.onToggle = pause;
ask.onToggle = rateCard.onToggle = tower.onToggle = pause;
garage.onToggle = (open) => {
  pause(open);
  document.body.classList.toggle('in-garage', open);
  if (open) dress();
  else tint();
};
settings.onChange = (c) => {
  if (c.wish) quality.set({ wish: c.wish });
  if (c.meter !== undefined) quality.set({ meter: c.meter });
  if (c.style) {
    painter.style = c.style;
    rememberStyle();
  }
  if (c.view) rig.mode = c.view;
};
settings.onVolume = (p, done) => {
  sound.start();
  sound.tune();
  // 効果音は、指を離したときに1つ鳴らして確かめてもらう
  if (p === 'sfx' && done) sound.play('rifle', { gain: 0.6 });
};
/** 付け替えた装備を、性能と見た目に反映する */
function refit() {
  applyLoadout(game);
  stage.scene.remove(scene.mech.root);
  dispose(scene.mech.root);
  scene.mech = assemble();
  scene.wounds = new Wounds(scene.mech.root);
  battered = 0;
  carried = null;
  showCarry();
}
garage.onChange = () => {
  refit();
  berthView.load(game);
  dress();
  sound.bank();
  save();
};
garage.onGrow = () => {
  // 壊れて外れた装備は、街へ戻るまで外れたまま
  const lost = game.player.lost;
  applyLoadout(game);
  game.player.lost = lost;
  sound.bank();
  save();
};
garage.onWant = () => {
  sound.tick();
  save();
};
garage.onHammer = () => sound.hammer();
garage.onForge = (how) => {
  sound.forge(how);
  refit();
  dress();
  save();
};
garage.onDiscard = () => {
  showCarry();
  sound.tick();
  save();
};
garage.onSell = () => {
  berthView.load(game);
  sound.bank();
  save();
};
settings.onReset = () => {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // 保存がなければ消すものもない
  }
  location.reload();
};
// 初めて遊ぶときは、機体を作るところから始める
let maker: Outfitter | null = null;
let title: Title | null = null;
const guide = new GuideView(app);
const showGuide = () => guide.show(stepOf(game.inv), game.inv.guide ?? 0, STEPS.length, drillOf(game.inv, stepOf(game.inv)));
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
    title = new Title(app, showy ? attract.lines : []);
    spin(title.window, booth);
    const still = () => {
      attract.end();
      refit();
      title?.still();
      dress();
    };
    if (showy) {
      attract.onSay = (n) => title?.say(n);
      attract.onSlow = still;
      attract.begin();
    } else dress();
    const close = () => {
      attract.end();
      nums.clear();
      rig.camera.clearViewOffset();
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
      game.inv.name = tr(freshName([]));
      game.inv.human = { ...PRESETS[Math.floor(Math.random() * PRESETS.length)] };
      sortie();
    };
  }
}
function make() {
  const worn = picksOf(game.inv);
  const ui = new Outfitter(app, game.inv.body, worn, {
    title: '機体をつくる',
    lead: saved ? '持ち物はそのまま残ります。' : '人が乗る機体「マガネ」を組みます。素体は見た目、装備は性能、スキルは乗り手の技です。素体とスキルは街でいつでも変えられます。選ばなかった装備は、敵が落とすまで手に入りません。',
    finish: 'start',
    pool: (s) => [...new Set([...starters(s), ...(worn[s] ? [worn[s]] : [])])],
  });
  maker = ui;
  ui.type = game.inv.type;
  ui.arts = structuredClone(game.inv.arts);
  ui.refresh();
  ui.onDress = () => booth.show(buildStatue(ui.body, outfitOfPicks(ui.picks), ui.aim, ui.type));
  spin(ui.window, booth);
  ui.onDress();
  // 機体のあと、続けて乗る人を作る
  let who = humanOf(game.inv, game.inv.slot);
  ui.onStart = () => portray({ title: '乗り手をつくる', lead: 'この機体に乗る人です。見た目も名前も、あとから格納庫で変えられます。', done: 'この人で始める', name: saved ? game.inv.name : tr(freshName([])) }, who, (human, name) => {
    // 新しく始めるときは、選んだ装備だけを持たせる
    if (!saved) Object.assign(game.inv, createInventory(ui.body, ui.picks, ui.type));
    dressUp(game.inv, ui.body, ui.picks);
    Object.assign(game.inv, { type: ui.type, arts: ui.arts, name, human });
    ui.root.remove();
    maker = null;
    sortie();
  }, (h) => {
    who = h;
    ui.onDress();
  });
}
/** 空いている所に、2人目からの乗り手を作る */
function recruit(slot: number) {
  const rest = PILOT_TYPES.filter((t) => pilotType(t).ready).find((t) => !Array.from({ length: PILOT_SLOTS }, (_, i) => pilotAt(game.inv, i)?.type).includes(t));
  const ui = new Outfitter(app, { ...game.inv.body }, startPicks(), {
    title: '新しい乗り手', lead: '倉庫とお金は、いまの乗り手と共有します。強い装備は、作ったあとに倉庫から付け替えられます。', finish: 'start', pool: starters,
  });
  maker = ui;
  pause(true);
  document.body.classList.add('in-garage');
  if (rest) {
    ui.type = rest;
    ui.arts = createBook(rest);
  }
  const close = () => {
    ui.root.remove();
    maker = null;
    pause(false);
    document.body.classList.remove('in-garage');
  };
  let who = randomHuman();
  ui.onCancel = close;
  ui.refresh();
  ui.onDress = () => booth.show(buildStatue(ui.body, outfitOfPicks(ui.picks), ui.aim, ui.type));
  spin(ui.window, booth);
  ui.onDress();
  ui.onStart = () => portray({ title: '乗り手をつくる', lead: 'この機体に乗る人です。見た目も名前も、あとから格納庫で変えられます。', done: 'この人に決める', name: tr(freshName(namesOf(game.inv))) }, who, (human, name) => {
    if (!addPilot(game.inv, slot, ui.type, ui.body, ui.picks, ui.arts, name)) return;
    setHuman(game.inv, slot, human);
    track('pilot_new', { type: ui.type });
    close();
    board();
    hud.call(game.inv.name, `${pilotType(ui.type).name}の乗り手`);
  }, (h) => {
    who = h;
    ui.onDress();
  });
}
showCarry();
showGuide();
if (__TALE__) {
  const choose = trialDoor(app, scene, (on) => pause(on));
  choose();
  const { onEnd } = director;
  // 話が終わるたびに、ほかの場面を選べるようにする
  director.onEnd = (id, next) => (['partEnd', 'rest4'].includes(id) ? choose() : onEnd(id, next));
}
if (panel && trial) {
  document.body.classList.add('trial');
  document.body.dataset.trial = __LAND__;
  const b = Object.assign(document.createElement('button'), { textContent: '説明' });
  b.addEventListener('click', () => { b.blur(); panel.open(); });
  document.querySelector('.hud .menu')!.append(b);
  panel.onToggle = (open) => {
    pause(open);
    if (!open) sound.start();
  };
  panel.onFoes = (to) => {
    trial.move(game, to);
    refit();
    player.hp = player.maxHp;
  };
  let [arms, set] = [0, 0];
  const change = () => {
    const { place } = game.inv;
    Object.assign(game.inv, trial.inventory(trial.arms[arms], trial.card.sets[set].set), { place });
    addMarks(document.querySelector('.art-bar')!, game.inv.arts.set);
    refit();
    player.hp = player.maxHp;
  };
  panel.onArms = (i) => {
    arms = i;
    change();
  };
  panel.onSet = (i) => {
    set = i;
    change();
  };
  panel.open();
}
if (rehearsal) {
  const b = Object.assign(document.createElement('button'), { textContent: '試し' });
  b.addEventListener('click', () => { b.blur(); if (free()) samples!.show(true); });
  document.querySelector('.hud .menu')!.append(b);
  samples!.onToggle = pause;
  samples!.onPick = (s) => {
    Object.assign(game.inv, s.make());
    board();
    sound.start();
  };
  samples!.show(true);
}
controls.onFirstInput = () => sound.start();
controls.onHelp = () => hud.toggleHelp();

function resize() {
  quality.fit();
}
addEventListener('resize', resize);
resize();

const tmp = new THREE.Vector3();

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
  const power = player.dashTime > 0 ? ((game.kanade?.chain.age ?? 9) < 0.5 ? 0 : 3) : player.boosting ? 1 : 0;
  if (power === 0 && !player.rising) return;
  for (const n of scene.mech.nozzles) {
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
    scene.mech.muzzleR.getWorldPosition(muzzle.armR);
    scene.mech.muzzleL.getWorldPosition(muzzle.armL);
  }
}

function showCarry() {
  if (carried) {
    carried.parent?.remove(carried);
    dispose(carried);
    carried = null;
  }
  const part = game.inv.cargo.hand;
  if (!part) return;
  carried = asActor(buildCarried(part.item));
  scene.mech.upper.add(carried);
}

/** 主を追い込んだか、自分が危ないか。BGMが厚くなる */
const cornered = () => player.hp < player.maxHp * 0.3 || (!!game.duel && game.duel.left < 30) || game.enemies.some((e) => e.once && e.mode === 'fight' && lifeRatio(e) < 0.4);

/** 拾える物の縁の太さ（ドット） */
const RIM = 1.3;
const SOOT = new THREE.Color('#5c5048');
/** 撃ったあと、しばらく構えを保つ残り秒数 */
const AIM_HOLD = 1.6;
let aimLeft = 0;
/** 体にかかる重さ。浮揚が止まると 1 に近づく */
let burden = 0;
/** 土地の端に触れていて、もう知らせた */
let stopped = false;
/** 前のコマの噴射の強さ。点いた瞬間を見つけるため */
let thrustWas = 0;
/** 前のコマの、すぼめ散弾の閉じ具合。閉じきった瞬間に知らせるため */
let tightWas = 0;
let last = performance.now();
let time = 0;
function frame(now: number) {
  const real = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  quality.tick((now - last) / 1000);
  last = now;
  const bay = mirror ?? (attract.active ? null : title) ?? maker ?? (garage.isOpen ? garage : null);
  if (bay) {
    sound.music({ on: garage.isOpen, quiet: true });
    sound.still();
    if (bay !== garage || garage.showsMech) booth.render(renderer, painter, bay.window.getBoundingClientRect());
    return;
  }
  if (director.active) {
    time += real;
    // 話の中ではカメラが別の所にあるので、隠した敵を戻しておく
    peepAt(player.pos, false, rig.camera, scene.enemies, null);
    director.frame(real, time);
    return;
  }
  const dt = settings.isOpen || rateCard.isOpen || panel?.isOpen ? 0 : real * clock.scale(real) * paceOf(game);
  if (!settings.isOpen && !attract.active) trackPlay(real, () => ({ map: game.map, right: equipped(game.inv, 'armR')?.item ?? '', left: equipped(game.inv, 'armL')?.item ?? '', style: painter.style }));
  time += dt;

  controls.locked = game.lock.enemy !== null;
  const { part, enemy: foe } = game.lock;
  const input = attract.active ? attract.read(real) : rite.active ? emptyInput() : controls.read(real);
  trial?.keep(game);
  const events = settings.isOpen || ask.isOpen || tower.isOpen || rateCard.isOpen || panel?.isOpen ? [] : stepGame(game, input, dt);
  if ((part !== game.lock.part || foe !== game.lock.enemy) && (input.partX || input.partY || input.partStep || input.side || input.pick)) sound.tick();
  scene.severed = new Set(events.flatMap((e) => (e.type === 'enemyDown' && (e.cut || e.crush) ? [e.enemy] : [])));
  scene.pressed = new Set(events.flatMap((e) => (e.type === 'mikaboshi' && e.cue === 'star' ? [`${e.enemy}:${e.part}`] : [])));
  events.forEach(handle);
  artView.aim(game.casting.blink ? blinkTo(game, input) : null, now / 1000);
  document.body.classList.toggle('hush', !!game.casting.blink);
  wasYaw = player.yaw;

  const { mech, wounds } = scene;
  // 降りている間、機体は停めた所で待つ
  const { foot } = game;
  document.body.classList.toggle('on-foot', !!foot);
  mech.root.visible = (rig.mode === 'chase' || !!foot || rig.afoot > 0.02) && player.down <= 0;
  if (foot) mech.root.position.set(foot.mech.x, foot.mech.y ?? 0, foot.mech.z);
  else mech.root.position.set(player.pos.x, player.pos.y, player.pos.z);
  mech.root.rotation.y = foot ? foot.mech.yaw : player.yaw + (ensemble?.turn(dt) ?? 0);
  // 街、工場の中、動く床の街は硬い床。ほかは土
  const paved = !!(game.world.safe || game.world.ceiling || game.world.belts);
  const under = surfaceAt(game.world, player.pos.x, player.pos.z);
  if (walker.update(game, dt, time)) sound.walk(paved && under !== 'soil', under === 'bridge');
  const s = Math.sin(player.yaw);
  const c = Math.cos(player.yaw);
  aimLeft = input.fire || game.lock.enemy !== null ? AIM_HOLD : aimLeft - dt;
  burden += ((player.overheated ? 1 : Math.min(0.6, Math.max(0, loadOf(player) - 1))) - burden) * Math.min(1, dt * 7);
  const stepped = animateMech(mech, {
    forward: foot ? 0 : player.vel.x * s + player.vel.z * c,
    right: foot ? 0 : -player.vel.x * c + player.vel.z * s,
    // 遅くなっても歩幅は縮めず、一歩ずつ踏みしめる
    walkSpeed: playerCfg.walkSpeed * player.speed * loadEffect('speed', loadOf(player)),
    grounded: !!foot || player.grounded,
    boosting: player.boosting,
    rising: player.rising,
    pitch: foot ? 0 : player.pitch,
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
  fencer.oneHand = !!carried;
  fencer.update(mech, dt, player.grounded);
  rite.pose(mech);
  if (stepped && burden > 0.4) {
    rig.punch(3 + burden * 5);
    rig.shake(0.12 + burden * 0.22);
    sound.heavyStep(paved && under !== 'soil');
    fx.ring(player.pos, 9, 8, 2.4);
  } else if (stepped) {
    rig.punch(0.9);
    sound.step(paved && under !== 'soil', under === 'bridge');
    fx.ring(player.pos, 2, 3, 1.4);
  }
  mech.root.updateWorldMatrix(true, true);
  armsView.update(dt, game, mech, rig.camera);
  if (game.tight >= 1 && tightWas < 1 && !settings.isOpen) sound.play('chokeLock', { gain: 0.5 });
  tightWas = game.tight;
  afterimage.update(dt, game, mech, events, mech.root.visible && !foot);
  ensemble?.pacer.step(real, !!game.kanade && ghostsOf(game.kanade) > 0, quality.spent);
  ensemble?.update(dt, game, mech, events, mech.root.visible);
  stars?.update(dt, time, game, rig.camera, scene.enemies);
  if (player.down <= 0 && !foot) thrusters();
  // 雷の乗り手は、板と板の間でときどき放電する
  if (game.inv.type === 'thunder' && rig.mode === 'chase' && player.down <= 0 && Math.random() < dt * 1.6) {
    const tip = (x: number, y: number, z: number) => mech.parts.core.localToWorld(tmp.set(x, y, z)).clone();
    const q = Math.random() < 0.5 ? 1 : -1;
    artView.arc(tip(0.6 * q, 2.2, -1.9), Math.random() < 0.4 ? tip(-0.6 * q, 2.2, -1.9) : tip(1.15 * q, 1.58, -2), 0.06, 0.12);
  }
  if (!foot) motes();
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
  // 水路と滝のそばだけ。街の外では、いつも 0
  sound.hold('stream', settings.isOpen ? 0 : waterNear(game.world, player.pos) * 0.07, 0.5);
  sound.hold('hover', game.drone.left > 0 && !settings.isOpen ? 0.03 : 0, 0.6);
  const { music } = mapDef(game.map);
  sound.music({ on: !!(game.duel || music), scene: game.duel ? 'duel' : (music as SceneId | undefined), tense: game.enemies.some((e) => e.mode === 'fight'), peak: cornered() });
  clock.run(dt);
  artView.update(dt, game.casting, player.pos, time);
  artButtons.update(game);
  tempo.update(game);
  supplyButtons.update(game);

  captiveOf(scene)?.update(dt);
  for (const v of scene.enemies) {
    const aimed = v.enemy.id === game.lock.enemy ? game.lock.part : null;
    if (!v.update(dt, time, aimed, player.pos)) continue;
    const { scale, size } = enemyDef(v.enemy);
    if (isBig(v.enemy)) fx.ring(v.mech.foot ?? v.enemy.pos, 3 * scale, 4 * scale, 1.6);
    // 大きい敵は、姿が霧に隠れていても足音と揺れで分かる
    const k = scene.near(v.enemy.pos);
    if (size === 'large' && k > 0) {
      sound.stomp(k, v.enemy.pos);
      rig.shake(0.3 * k);
    }
  }

  // 第4話の戦いでは、手前の機械がヒナノの機体を隠さないよう、高い所から見る
  rig.lift = game.duel?.captive && game.duel.phase === 'fight' ? 4 : 0;
  rig.back = game.mikaboshi?.ring ? 7 : 0;
  rig.update(player, dt, real, time, game.lock.enemy !== null, !!foot);
  peepAt(player.pos, mech.root.visible && !foot && !attract.active, rig.camera, scene.enemies, game.lock.enemy);
  if (attract.active) attract.film(rig.camera);
  rite.frame(dt, rig.camera);
  berthView.update(dt, time);
  findMuzzles();
  shieldView.update(player.pos, dt);
  shieldView.cover(game.casting.dome, time);
  zoneView.update(game.zones, time);
  shotsView.update(game.shots, muzzle, game.casting.enchant?.attr ?? null, { armR: hueOf(game.stats.armR), armL: hueOf(game.stats.armL) });
  // 早業の間は、両腕から緑の火花が散る
  if (game.casting.volley && rig.mode === 'chase' && player.down <= 0) for (const a of ['armR', 'armL'] as const) if (Math.random() < dt * 26) fx.sparks.emit({ x: muzzle[a].x + rnd(0.4), y: muzzle[a].y + rnd(0.4), z: muzzle[a].z + rnd(0.4), vx: rnd(6), vy: 2 + Math.random() * 6, vz: rnd(6), size: 0.45, grow: 0.1, life: 0.2, color: '#8ff08a' });
  // 武器にまとわせた炎や氷を、両腕の先に見せる
  if (game.casting.enchant && rig.mode === 'chase' && player.down <= 0) for (const a of ['armR', 'armL'] as const) if (Math.random() < dt * 40) fx.sparks.emit({ x: muzzle[a].x + rnd(0.5), y: muzzle[a].y + rnd(0.5), z: muzzle[a].z + rnd(0.5), vx: rnd(1.5), vy: 3 + Math.random() * 3, vz: rnd(1.5), size: 0.8, grow: 0.1, life: 0.3, color: game.casting.enchant.attr === 'fire' ? '#ff8a3c' : '#c8f4ff' });
  debris.update(dt);
  halves.update(dt);
  crushed.update(dt);
  setRim(painter.dot * RIM, rig.camera.aspect);
  lootView.update(game.loot, player.pos, dt, time);
  fx.update(dt, painter.height);
  // 集まりきった光は、せり上がる間に引いていく
  const { gather } = game.heat;
  const up = gather ? undefined : game.enemies.find((e) => (e.under ?? 0) > 0 && e.arrive > 0 && e.mode !== 'dead');
  feelHeat(game.heat.level, gather?.pos ?? up?.pos ?? null, gather ? 1 - gather.left / heatCfg.gather.time : up ? up.arrive / heatCfg.rising : 0, dt);
  stage.update(rig.camera.position, time, painter.height, player.pos, rig.afoot);
  const rest = game.world.radius - Math.hypot(player.pos.x, player.pos.z);
  if (rest < 0.5 && !stopped && !game.world.safe && !game.world.ceiling) hud.note('ここから先へは進めない', 'warn');
  stopped = rest < 0.5 || (stopped && rest < 12);
  nums.update(rig.camera, dt);
  spreadMark.update(game, game.enemies.find((e) => e.id === game.lock.enemy) ?? null, rig.camera);
  hud.update(game, game.enemies.find((e) => e.id === game.lock.enemy) ?? null, rig.camera, real);
  captiveDoll.update(game, rig.camera);
  fx.layered = painter.layered;
  painter.before = () => {
    lumps.sync([mech.root, ...scene.enemies.map((v) => v.mech.root)]);
    stage.sift(rig.camera);
  };
  painter.render(stage.scene, rig.camera, foot ? 1.5 : 1);
  painter.before = null;

  const level = game.stats.jamProof || !droneOn(game) ? 0 : jamAt(game.enemies, player.pos);
  if (level >= 1 !== jam >= 1) sound.jam(level >= 1);
  jam = level;
  hud.setDrone(game, jam);
  if (droneOn(game) && !attract.active) drone.render(renderer, game, hud.droneRect, hud.droneLarge, jam, real, time);
}
renderer.setAnimationLoop(frame);

// 開発中だけ、確認用にコンソールから触れるようにする
// 確認の道具（tools/）は、先に __tool を置いてから開く
if (import.meta.env.DEV || '__tool' in window) Object.assign(window, { __hit: handle, armsView, game, renderer, garage, painter, booth, save, frame, sound, controls, rig, hud, refit, scene, loadPlace, stage, player, fx, halves, fencer, afterimage, nums, director, ensemble, stars, panel, rateCard, walker, reflect, HumanView, attract, rite, tower, samples, jump: (...a: Parameters<typeof jump> extends [unknown, ...infer R] ? R : never) => jump(scene, ...a) });
