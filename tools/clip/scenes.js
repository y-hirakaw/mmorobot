(() => {
  const FPS = 30;
  renderer.setAnimationLoop(null);
  const p = game.player;
  const none = () => ({ moveX: 0, moveY: 0, lookX: 0, lookY: 0, boost: false, dash: false, rise: false, fire: false, lock: false, partX: 0, partY: 0, art: -1 });
  const base = controls.read(0.033);
  let input = {};
  controls.read = () => ({ ...base, moveX: 0, moveY: 0, boost: false, rise: false, fire: false, art: -1, ...input });
  // 案内と、撮影に関係ない札を隠す
  game.inv.guide = 99;
  const css = document.createElement('style');
  css.textContent = `.guide,.menu,.help,.cargo,.signs,.drone,.acts-bar,.touch,.doll,.mark,.garage .panel{display:none!important}
    .garage{display:block!important}.garage[hidden]{display:none!important}.garage .bay{position:absolute;inset:0}
    .cap{position:absolute;left:44px;top:40px;z-index:9;font-size:46px;font-weight:900;color:#f4efe0;text-shadow:0 3px 0 #1c201b,0 0 22px #1c201b;line-height:1.2}
    .end{position:absolute;inset:0;z-index:20;background:#262d2a;display:grid;place-content:center;justify-items:center;gap:14px;color:#f4efe0}
    .end b{font-size:150px;font-weight:900;line-height:1}.end span{font-size:36px;font-weight:700}.end i{font-style:normal;font-size:30px;font-weight:700;color:#7ff2d8;margin-top:22px}`;
  document.head.append(css);
  const cap = document.createElement('div');
  cap.className = 'cap';
  document.querySelector('#app').append(cap);

  // 音の呼び出しを、時刻つきで控える
  const log = [];
  let now = 0;
  for (const f of ['play', 'hold', 'listen', 'tone', 'hiss']) {
    sound[f] = (...a) => { log.push({ t: now, f, a: JSON.parse(JSON.stringify(a)) }); };
  }
  const far = (keep = []) => game.enemies.forEach((e) => { if (!keep.includes(e)) { e.pos.x += 600; e.home.x += 600; e.goal.x += 600; e.stun = 1e6; } });
  const put = (e, x, z) => { Object.assign(e.pos, { x, y: 0, z }); e.home = { ...e.pos }; e.goal = { ...e.pos }; e.stun = 0; };
  const go = (map, x, z) => { game.leaving = { map, at: [x, z, 0] }; };
  const say = (t) => { cap.textContent = t; };
  let foe, pack;

  /** 場面。at は始まる秒。enter は最初のコマ、tick は毎コマ（場面内の秒 t） */
  const scenes = [
    { at: 0, enter() {
      go('waste', 0, -2);
    }, late() {
      foe = game.enemies.find((e) => e.type === 'howitzer');
      far([foe]); put(foe, 5, 64);
      foe.parts.armR = 520;
      say('敵の腕をもいで');
    }, tick(t) {
      input = { moveY: t < 1.15 ? 1 : 0, boost: t < 1.05, moveX: t > 1.15 ? 0.7 : 0, fire: t > 0.6 && t < 4 };
    } },
    { at: 4.8, enter() { go('waste', 0, -2); }, late() {
      foe = game.enemies.find((e) => e.type === 'howitzer');
      pack = game.enemies.filter((e) => e.type === 'crawler').slice(0, 7);
      far([foe, ...pack]);
      put(foe, 0, 34);
      foe.shellWait = foe.missileWait = 9;
      pack.forEach((e, i) => { const a = (i / 7) * 6.28; put(e, Math.sin(a) * 15, 36 + Math.cos(a) * 11); });
      game.stats.bonus = { float: 1.2, gravity: 0.4 };
      game.casting.wait = {};
      p.energy = 100;
      game.lock.enemy = foe.id;
      foe.parts.armR *= 3;
      say('集めて、浮かせて、叩き落とす');
    }, tick(t, first) {
      input = { moveX: t > 0.6 ? 0.3 : 0, fire: t > 1.9 && t < 3.8 };
      pack.forEach((e) => { if (e.mode !== 'dead' && t < 1.5) e.ramWait = 2; });
      if (first(0.35)) input.art = 0;
      if (first(1.5)) input.art = 1;
      if (first(3.75)) input.art = 2;
      if (t < 3.8) p.energy = Math.max(p.energy, 70);
    } },
    { at: 10.6, booth: true, enter() {
      game.stats.bonus = {};
      const g = game.inv;
      if (!g.parts.some((q) => q.item === 'colossusArm')) g.parts.push({ uid: 9001, item: 'colossusArm', roll: 0, level: 0, sockets: 0, chips: [] });
      g.equip.armL = 9001;
      g.arts.exp = -1e9;
      refit();
      garage.toggle(true);
      say('自分の武器にする');
      sound.play('latch', { gain: 1 });
      sound.hold('jet', 0, 0);
    }, tick(t) { booth.angle = 1.25 - t * 0.38; } },
    { at: 12.7, enter() {
      garage.toggle(true);
      go('waste', 0, -2);
    }, late() {
      pack = game.enemies.filter((e) => e.type === 'crawler');
      far(pack);
      pack.forEach((e, i) => put(e, ((i % 5) - 2) * 6, 46 + Math.floor(i / 5) * 8));
      game.wait.armL = 1.0;
      game.enemies.forEach((e) => { if (e.type === 'crawler') e.ramWait = 9; });
    }, tick(t) {
      input = { fire: t > 0.35 && t < 3 };
    } },
    { at: 16.4, enter() {
      say('');
      input = {};
      const d = document.createElement('div');
      d.className = 'end';
      d.innerHTML = '<b>ロボ狩り</b><span>スマホでもPCでも、開いてすぐ遊べます（試作）</span><i>y-hirakaw.github.io/mmorobot</i>';
      document.querySelector('#app').append(d);
      sound.play('slam', { gain: 0.6 });
      sound.hold('jet', 0, 0);
    }, tick() {} },
  ];
  const total = Math.round(19 * FPS);
  let cur = -1;
  let clock = performance.now();
  const done = new Set();
  window.clip = {
    total, log,
    step(i) {
      now = Math.round((i / FPS) * 1e5) / 1e5;
      const t = i / FPS;
      const n = scenes.findLastIndex((s) => t >= s.at - 1e-6);
      if (n !== cur) {
        cur = n;
        done.clear();
        const s = scenes[n];
        s.enter();
        if (s.late) {
          // 場所を切り替える1コマを、撮る前に済ませる
          const keep = log.length;
          input = {};
          clock += 33; frame(clock);
          game.stats.wired = false; // ドローンの映像は撮らない
          s.late();
          log.length = keep;
          document.querySelectorAll('.log i,.nums > div').forEach((k) => k.remove());
          document.querySelector('.call').classList.remove('show');
          document.querySelector('.fade').classList.remove('show');
          for (let k = 0; k < 12; k++) { clock += 33; frame(clock); }
          log.length = keep;
        }
      }
      const s = scenes[n];
      const lt = t - s.at;
      const first = (at) => lt >= at && !done.has(at) && done.add(at);
      s.tick(lt, first);
      if (n < scenes.length - 1) {
        clock += 1000 / FPS;
        frame(clock);
      }
      input.art = -1;
      // 画面の文字の動きも、コマに合わせて進める
      for (const a of document.getAnimations()) {
        a.pause();
        a.__t = (a.__t ?? 0) + 1000 / FPS;
        a.currentTime = a.__t;
      }
    },
  };
})()
