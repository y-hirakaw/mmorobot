import './sounds.css';
import { RECIPES, SOUND_IDS, type SoundId } from './sound/recipes';
import { SCENE_IDS, sceneOf, type SceneId } from './sound/music';
import { makeRng } from './core/math';
import { TRIALS } from './sound/trials';
import { Sound } from './view/audio';

/** 効果音を1つずつ鳴らし、BGMを流して確かめるページ */
const sound = new Sound();
sound.dial = () => 1;
let scene: SceneId | '' = '';
let tense = false;
let peak = false;
setInterval(() => sound.music(scene ? { on: true, scene, tense, peak } : { on: false }), 50);
let far = 0;
const at = (side = 0) => (far ? { x: side * far, y: 0, z: far } : undefined);
const play = (id: SoundId, gain = 0.9, side = 0) => sound.play(id, { gain, at: at(side), late: true });
const LOOPS: SoundId[] = ['jet', 'hover', 'stream'];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** ゲームで続けて起きる場面 */
const slash3 = (id: SoundId, last: SoundId = id) => async () => {
  for (const [k, wait_] of [[id, 430], [id, 430], [last, 700]] as const) {
    sound.play('swing', { gain: k === 'chopHit' ? 1 : 0.7, rate: k === 'chopHit' ? 0.72 : 1.1 });
    sound.play(k, { gain: k === 'chopHit' ? 1.15 : 0.95 });
    await wait(k === 'chopHit' ? 900 : wait_);
  }
};
const SCENES: [string, () => Promise<void>][] = [
  ['3回打って、強化に成功する', async () => {
    for (let i = 0; i < 3; i++) {
      sound.hammer();
      await wait(260);
    }
    sound.forge('up');
    await wait(1800);
  }],
  ['部品、高%、チップ、ほしい物を順に落とす', async () => {
    sound.drop('part', { x: 0, y: 0, z: 6 });
    await wait(1400);
    sound.better();
    await wait(2200);
    sound.drop('chip', { x: 0, y: 0, z: 6 });
    await wait(2200);
    sound.wanted();
    await wait(1800);
  }],
  ['剣で3回斬る', slash3('clash')],
  ['斧で3回断つ', slash3('chopHit')],
  ['剣で2回、斧で締める', slash3('clash', 'chopHit')],
  ['軽機関銃を撃ち続けて当てる', async () => {
    for (let i = 0; i < 22; i++) {
      sound.play('smg', { gain: 0.5 });
      if (i % 2) setTimeout(() => sound.play('hit', { gain: 0.6, at: { x: 4, y: 0, z: 22 } }), 90);
      await wait(85);
    }
  }],
  ['砲で腕をもぐ', async () => {
    sound.play('cannon', { gain: 0.85 });
    await wait(170);
    sound.play('heavyHit', { gain: 0.9, at: { x: 0, y: 0, z: 25 } });
    sound.play('breakOff', { gain: 1, at: { x: 0, y: 0, z: 25 } });
    await wait(1100);
    sound.play('thud', { gain: 0.8, rate: 0.85, at: { x: -6, y: 0, z: 22 } });
  }],
  ['砲腕機を倒す', async () => {
    const p = { x: 5, y: 0, z: 30 };
    for (let i = 0; i < 3; i++) {
      sound.play('cannon', { gain: 0.85 });
      await wait(160);
      sound.play('heavyHit', { gain: 0.9, at: p });
      sound.play('tear', { gain: 0.75, at: p });
      await wait(620);
    }
    sound.play('explode', { gain: 1.2, at: p, late: true });
    for (let i = 0; i < 3; i++) {
      await wait(330);
      sound.play('pop', { gain: 0.6, at: { x: 5 + i * 4 - 4, y: 0, z: 30 }, late: true });
    }
  }],
  ['撃たれて、装甲が飛ぶ', async () => {
    sound.play('cannon', { gain: 1, at: { x: -25, y: 0, z: 60 } });
    await wait(500);
    sound.play('hurt', { gain: 1.1 });
    sound.play('tear', { gain: 0.8 });
    await wait(700);
    sound.play('thud', { gain: 0.6, at: { x: 8, y: 0, z: 3 } });
  }],
  ['ブーストして急加速する', async () => {
    sound.ignite();
    sound.hold('jet', 0.26, 0.62);
    await wait(1500);
    sound.dash();
    sound.hold('jet', 0.42, 1);
    await wait(420);
    sound.hold('jet', 0.26, 0.62);
    await wait(1100);
    sound.hold('jet', 0, 0);
    await wait(500);
  }],
  ['打ち上げて、撃ち込んで、落とす', async () => {
    const p = { x: 0, y: 0, z: 28 };
    sound.play('lift', { at: p });
    await wait(450);
    for (let i = 0; i < 16; i++) {
      sound.play('smg', { gain: 0.5 });
      if (i % 2) sound.play('hit', { gain: 0.6, at: p });
      if (i === 5 || i === 13) sound.play('cannon', { gain: 0.85 });
      await wait(80);
    }
    sound.play('press', { at: p });
    await wait(160);
    sound.burst(p, 1);
  }],
  ['ドローンを上げる', async () => {
    sound.drone();
    await wait(3300);
    sound.hold('hover', 0.1);
    await wait(2200);
    sound.hold('hover', 0);
  }],
];

const groups = [...new Set(SOUND_IDS.map((id) => RECIPES[id].group))];
const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <header><h1>音の聴き比べ</h1>
    <p>ボタンを押すと鳴ります。音ごとに数種類あり、押すたびに少し変わります。低い音はイヤホンで分かりやすくなります。</p>
    <div class="far" role="radiogroup" aria-label="距離">${[[0, 'すぐ近く'], [35, '35m先'], [90, '90m先']].map(([d, l]) => `<button role="radio" aria-checked="${d === 0}" data-far="${d}">${l}</button>`).join('')}</div>
    <div class="far" role="radiogroup" aria-label="音の高さ">${[[1, 'いまの高さ'], [0.85, '少し低く'], [0.7, 'かなり低く']].map(([d, l]) => `<button role="radio" aria-checked="${d === 1}" data-pitch="${d}">${l}</button>`).join('')}</div>
    <div class="far" role="radiogroup" aria-label="反響">${[[1, '反響あり'], [0, '反響なし']].map(([d, l]) => `<button role="radio" aria-checked="${d === 1}" data-reverb="${d}">${l}</button>`).join('')}</div>
    <p class="rate"></p>
  </header>
  <section><h2>BGM</h2>
    <p>狩り場は、戦うとキックと低音が入ります。場所ごとに速さと、合間に刺す音が変わります。流したまま下の「場面で聴く」を押すと、戦闘の音との釣り合いを確かめられます。</p>
    <div class="grid">${[...SCENE_IDS.map((id) => [id, `${sceneOf(id).label}（${sceneOf(id).bpm}）`]), ['', '止める']].map(([v, l]) => `<button data-mood="${v}" aria-pressed="${v === ''}">${l}</button>`).join('')}<button data-tense aria-pressed="false">戦闘中にする</button><button data-peak aria-pressed="false">追い込んだときの厚み</button></div></section>
  ${TRIALS.map((t, n) => `<section><h2>候補：${t.title}</h2><p>${t.note}</p><div class="far" role="radiogroup" aria-label="${t.title}">${t.picks.map((p, i) => `<button role="radio" aria-checked="${p.label.includes('いまの音')}" data-trial="${n}" data-pick="${i}">${p.label}</button>`).join('')}</div></section>`).join('')}
  <section><h2>場面で聴く</h2><div class="grid">${SCENES.map(([l], i) => `<button data-scene="${i}">${l}</button>`).join('')}</div></section>
  ${groups.map((g) => `<section><h2>${g}</h2><div class="grid">${SOUND_IDS.filter((id) => RECIPES[id].group === g).map((id) => `<button data-id="${id}" disabled>${RECIPES[id].label}</button>`).join('')}</div></section>`).join('')}`;

const timer = setInterval(() => {
  const ready = sound.ready;
  for (const id of ready) app.querySelector<HTMLButtonElement>(`[data-id="${id}"]`)!.disabled = false;
  if (ready.length === SOUND_IDS.length) clearInterval(timer);
}, 150);

/** 直す前は、44100Hz でない端末では反響が付いていなかった。どちらの端末で聴いているかを出す */
const tell = () => {
  const hz = sound.rate;
  app.querySelector('.rate')!.textContent = !hz ? '反響の入れ切りは、効果音だけに効きます。BGMには初めから反響が掛かりません。'
    : `この端末の音は ${hz}Hz です。${hz === 44100 ? '直す前から、反響が付いていました。' : '直す前は反響が付いていなかったので、「反響なし」がいままでの音です。'}反響はBGMには掛かりません。`;
};
tell();

let busy = false;
app.addEventListener('click', async (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (!b) return;
  sound.start();
  tell();
  if (b.dataset.far) {
    far = Number(b.dataset.far);
    app.querySelectorAll('[data-far]').forEach((k) => k.setAttribute('aria-checked', String(k === b)));
  } else if (b.dataset.mood !== undefined) {
    scene = b.dataset.mood as SceneId | '';
    app.querySelectorAll('[data-mood]').forEach((k) => {
      k.setAttribute('aria-pressed', String(k === b));
      k.classList.toggle('on', k === b && !!scene);
    });
  } else if (b.dataset.tense !== undefined) {
    tense = b.classList.toggle('on');
    b.setAttribute('aria-pressed', String(tense));
  } else if (b.dataset.peak !== undefined) {
    peak = b.classList.toggle('on');
    b.setAttribute('aria-pressed', String(peak));
  } else if (b.dataset.pitch) {
    sound.pitch = Number(b.dataset.pitch);
    app.querySelectorAll('[data-pitch]').forEach((k) => k.setAttribute('aria-checked', String(k === b)));
  } else if (b.dataset.trial) {
    const { waves } = TRIALS[Number(b.dataset.trial)].picks[Number(b.dataset.pick)];
    for (const [id, make] of Object.entries(waves)) sound.swap(id as SoundId, Array.from({ length: RECIPES[id as SoundId].takes }, (_, k) => make(makeRng(97 + k * 1009))));
    app.querySelectorAll(`[data-trial="${b.dataset.trial}"]`).forEach((k) => k.setAttribute('aria-checked', String(k === b)));
    if (waves.hammer) sound.hammer();
  } else if (b.dataset.reverb) {
    sound.reverb(b.dataset.reverb === '1');
    app.querySelectorAll('[data-reverb]').forEach((k) => k.setAttribute('aria-checked', String(k === b)));
  } else if (b.dataset.scene && !busy) {
    busy = true;
    b.classList.add('on');
    await SCENES[Number(b.dataset.scene)][1]();
    b.classList.remove('on');
    busy = false;
  } else if (b.dataset.id) {
    const id = b.dataset.id as SoundId;
    if (LOOPS.includes(id)) sound.hold(id, b.classList.toggle('on') ? 0.4 : 0);
    else play(id);
  }
});
Object.assign(window, { sound });
