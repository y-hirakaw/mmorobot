/** ページの中で先に動かす。乱数と時計を決まった並びにし、描く命令を画面ごとに数える */
export function pageCode(save) {
  localStorage.setItem('mmorobot.save', save);
  window.__tool = true;
  let seed = 7;
  const reseed = (n) => void (seed = n);
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const real = performance.now.bind(performance);
  Date.now = () => 1.75e12;
  // 開いてからの時間で流れる物の位置が変わらないよう、時計を止め、コマは step でだけ進める
  let now = 1000;
  performance.now = () => now;
  window.requestAnimationFrame = () => 0;
  let count = {};
  let pass = 'ほか';
  const note = (n, mode) => {
    const c = (count[pass] ??= [0, 0]);
    c[0]++;
    c[1] += mode === 4 ? n / 3 : 0;
  };
  const P = WebGL2RenderingContext.prototype;
  for (const [k, f] of Object.entries({ drawArrays: (a) => note(a[2], a[0]), drawElements: (a) => note(a[1], a[0]), drawArraysInstanced: (a) => note(a[2] * a[3], a[0]), drawElementsInstanced: (a) => note(a[1] * a[4], a[0]) })) {
    const was = P[k];
    P[k] = function (...a) {
      f(a);
      // 数と計算の時間だけを見るので、塗らない。GPU の無い所では、塗ると1コマに何秒もかかる
      if (window.draws?.ink) return was.apply(this, a);
    };
  }
  const step = (n = 1, ms = 16) => {
    for (let i = 0; i < n; i++) {
      // 物を1つ作るたびに乱数が進む（three の名札）ので、コマごとに並びを戻して、前後の絵を比べられるようにする
      reseed(now);
      frame((now += ms));
    }
  };
  /** 絵は描かずに進める */
  const skip = (n, ms = 16) => {
    const was = painter.render;
    painter.render = () => {};
    step(n, ms);
    painter.render = was;
  };
  window.draws = {
    step, skip, reseed, now: real,
    ready() {
      if (!globalThis.game || !globalThis.painter || !globalThis.renderer) return false;
      renderer.setAnimationLoop(null);
      const shadow = renderer.shadowMap.render;
      renderer.shadowMap.render = (...a) => {
        const was = pass;
        pass = '影';
        shadow.apply(renderer.shadowMap, a);
        pass = was;
      };
      const set = renderer.setRenderTarget.bind(renderer);
      renderer.setRenderTarget = (t, ...a) => {
        if (pass !== '影') pass = t === painter.smooth ? '背景' : t === painter.target ? '動く物' : t === painter.grains ? '粒' : 'ほか';
        set(t, ...a);
      };
      const render = renderer.render.bind(renderer);
      renderer.render = (s, c) => {
        const was = pass;
        if (s.overrideMaterial) pass = '奥行き';
        // ドローンの小窓は、数コマに1回だけ描く。目印の層はここにしか写らない
        if (c.layers.mask !== -1 && c.layers.mask & 2) pass = 'ドローン';
        render(s, c);
        pass = was;
      };
      return true;
    },
    /** その土地の開けた所に立ち、敵を n 体、目の前に置く */
    place(map, n = 6, near = 16, types = null) {
      reseed(7);
      game.leaving = { map, at: [0, 4, 0] };
      skip(3);
      let best = { room: -1, x: 0, z: 0 };
      const R = game.world.radius * 0.8;
      for (let x = -R; x <= R; x += 12) for (let z = -R; z <= R; z += 12) {
        if (Math.max(Math.hypot(x, z), Math.hypot(x, z + 60)) > R) continue;
        const room = Math.min(40, ...[0, 15, 30, 45].flatMap((d) => game.world.blocks.map((b) => Math.max(Math.abs(b.x - x) - b.hx, Math.abs(b.z - z - d) - b.hz))));
        if (room > best.room) best = { room, x, z };
      }
      Object.assign(player, { yaw: 0, hp: 1e7, maxHp: 1e7 });
      Object.assign(player.pos, { x: best.x, y: 0, z: best.z });
      Object.assign(player.vel, { x: 0, y: 0, z: 0 });
      // その土地の型を、1体ずつ順に混ぜる
      const kinds = [...new Set(game.enemies.map((e) => e.type))].filter((t) => !types || types.includes(t)).map((t) => game.enemies.filter((e) => e.type === t));
      const list = Array.from({ length: 30 }, (_, i) => kinds.flatMap((k) => k[i] ?? [])).flat().slice(0, n);
      for (const e of game.enemies) if (!list.includes(e)) Object.assign(e, { mode: 'dead', respawn: 9999 });
      list.forEach((e, i) => {
        // 縦長の画面にも6体とも収まるよう、2体ずつ3列
        const row = Math.floor(i / 2);
        const at = { x: best.x + (i % 2 ? 1 : -1) * (5 + row * 2), z: best.z + near + row * 12 };
        Object.assign(e, { mode: 'idle', respawn: 0, arrive: 0, yaw: Math.PI * 0.85, stun: 9999 });
        Object.assign(e.pos, { ...at, y: 0 });
        Object.assign(e.home, at);
      });
      game.lock.enemy = list[0]?.id ?? null;
      if (game.heat) Object.assign(game.heat, { gap: 1e9, calm: -1e9 });
      globalThis.foes = list;
      // 組んだときの乱数で決まる、揺れの位相をそろえる
      for (const v of scene.enemies) Object.assign(v.mech, { breath: 0, phase: 0 });
      skip(60);
      return list.map((e) => e.type);
    },
    /** 1コマの数。影は、描き直すコマの分 */
    measure(map) {
      const who = draws.place(map);
      // 機体の形は1コマに1体ずつまとめていくので、済むまで進める
      step(40);
      count = {};
      const n = 6;
      step(n);
      const r = Object.fromEntries(Object.entries(count).map(([k, [a, b]]) => [k, [a / (k === '影' ? n / (painter.shadowEvery ?? 1) : n), b / (k === '影' ? n / (painter.shadowEvery ?? 1) : n)]]));
      return { r, who };
    },
    /** どの敵にも傷を付け、腕を1本もぐ。まとめて描く形から、正しく抜けるかを見る */
    hurt() {
      step(12);
      scene.enemies.filter((v) => v.enemy.mode !== 'dead').forEach((v, i) => {
        const { x, y, z } = v.enemy.pos;
        const h = v.enemy.parts;
        for (let k = 0; k < 10; k++) {
          reseed(i * 100 + k);
          const a = Math.PI + (Math.random() - 0.5) * 2;
          v.wound('core', { x: x + (Math.random() - 0.5) * 3, y: y + 2 + Math.random() * 6, z: z - 2 }, { x: Math.sin(a) * -0.4, y: 0, z: 1 }, 60 + k * 25);
        }
        const arm = h.armL > 0 ? 'armL' : h.armR > 0 ? 'armR' : null;
        reseed(i * 100 + 50);
        if (arm) {
          h[arm] = 0;
          v.break(arm, { x: 0, y: 0, z: 1 });
        }
        reseed(i * 100 + 60);
        v.shed('core', 1, { x: 0, y: 0, z: 1 });
        v.hit('legs', true);
      });
      // 目の前の建物を3つ崩し、先頭の敵をカメラと自機の間へ動かす
      const ahead = game.world.blocks.filter((b) => b.id !== undefined && !b.kind && b.z > player.pos.z + 10 && Math.abs(b.x - player.pos.x) < (b.z - player.pos.z) * 0.4 + 10);
      ahead.sort((a, b) => a.z - b.z).slice(0, 3).forEach((b) => stage.fall(b));
      const e = foes[1];
      Object.assign(e.pos, { x: player.pos.x + 1, z: player.pos.z - 9 });
      // 自機にも傷と、外れた装備
      for (let k = 0; k < 8; k++) {
        reseed(k);
        scene.wounds.batter(1, 0.5);
      }
      const gear = Object.values(scene.mech.gear ?? {}).find((l) => l?.length);
      gear?.forEach((m) => (m.visible = false));
      step(80);
    },
    /** 塗った絵を1枚返す。影も描き直すよう、2コマ進める */
    shoot() {
      draws.ink = true;
      step(painter.shadowEvery ?? 1);
      const url = renderer.domElement.toDataURL();
      draws.ink = false;
      return url;
    },
    /** 1コマの計算の時間（ミリ秒）。ほかの仕事が割り込むので、まん中の値を取る */
    time(n) {
      const was = painter.render;
      const mid = (a) => +a.sort((x, y) => x - y)[a.length >> 1].toFixed(2);
      const [all, draw] = [[], []];
      painter.render = (...a) => {
        const t = real();
        was.apply(painter, a);
        draw.push(real() - t);
      };
      for (let i = 0; i < n; i++) {
        const t = real();
        step();
        all.push(real() - t);
      }
      painter.render = was;
      return `1コマ ${mid(all)}ms、うち描く用意 ${mid(draw)}ms`;
    },
  };
}
