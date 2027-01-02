/**
 * npm run shot -- loot arms [装備の名前…]
 * 後ろに layer と付けると、敷き手が板を結ぶ糸だけを撮る
 * 使い方の違う武器（core/arms/）。1つにつき、格納庫の前と後ろ、構え（斜め前と後ろから寄って）、使っている途中、スマホの縦。
 * 決まった刻みで進めるので、いつも同じ瞬間が撮れる
 */
const ARMS = { hookClaw: 'armR', chokeScatter: 'armR', tubePack: 'armR', tieThread: 'armL' };
export const ARM_NAMES = Object.keys(ARMS);

export async function shootArms({ open, snap, stageUp, want, label }) {
  const list = want.length ? want.filter((k) => ARMS[k]) : ARM_NAMES;
  const wear = (page, item) => page.evaluate(([item, slot]) => {
    const { inv } = game;
    inv.type = 'tuner';
    for (const [it, s] of [['rifle', 'armR'], ['cannon', 'armL'], [item, slot]]) {
      let p = inv.parts.find((k) => k.item === it);
      if (!p) inv.parts.push((p = { uid: inv.nextUid++, item: it, roll: 0, level: 0, sockets: 1, chips: [] }));
      inv.equip[s] = p.uid;
    }
    refit();
  }, [item, ARMS[item]]);
  const drive = (page) => page.evaluate(() => {
    renderer.setAnimationLoop(null);
    const render = painter.render.bind(painter);
    const none = { moveX: 0, moveY: 0, lookX: 0, lookY: 0, boost: false, dash: false, rise: false, fire: false, partX: 0, partY: 0, partStep: 0, side: 0, pick: null, lock: false, about: false, art: -1, supply: -1 };
    let now = performance.now() + 1e5;
    globalThis.go = (n, input = {}) => {
      for (let i = 0; i < n; i++) {
        controls.read = () => ({ ...none, ...input });
        painter.render = i === n - 1 ? render : (s, c) => (s.updateMatrixWorld(), c.updateMatrixWorld());
        frame((now += 1000 / 60));
      }
    };
    /** 機体から見た [右, 上, 前] にカメラを置き、胸のあたりを写す */
    globalThis.peer = (at, to) => {
      const cam = rig.camera.clone();
      const put = ([x, y, z]) => ({ x: player.pos.x + Math.sin(player.yaw) * z - Math.cos(player.yaw) * x, y: player.pos.y + y, z: player.pos.z + Math.cos(player.yaw) * z + Math.sin(player.yaw) * x });
      const [a, b] = [put(at), put(to)];
      cam.position.set(a.x, a.y, a.z);
      cam.lookAt(b.x, b.y, b.z);
      cam.updateMatrixWorld(true);
      render(stage.scene, cam);
    };
    /** 敵を [右, 前] に並べる。1体目が狙う相手 */
    globalThis.foes = (spots, type = 'howitzer', air = 0) => {
      const pool = [foe, ...game.enemies.filter((k) => k !== foe && !k.power.rank && !['colossus', 'strider', 'carrier', 'hornet'].includes(k.type))];
      globalThis.cast = spots.map(([x, z], i) => {
        const e = pool[i];
        Object.assign(e, { mode: 'fight', stun: 999, respawn: 0, arrive: 0, group: foe.group, yaw: Math.PI });
        Object.assign(e.pos, { x: player.pos.x - x, y: 0, z: player.pos.z + z });
        if (e.power.hp < 50) {
          e.power = { ...e.power, hp: e.power.hp * 100 };
          for (const k in e.parts) e.parts[k] *= 100;
        }
        return e;
      });
      game.lock.enemy = foe.id;
    };
    globalThis.stand = () => {
      Object.assign(player, { hp: 1e7, maxHp: 1e7, energy: 999, maxEnergy: 999, yaw: 0, pitch: 0, dashTime: 0, dashCooldown: 0 });
      Object.assign(player.pos, { x: foe.home.x, y: 0, z: foe.home.z - 50 });
      player.vel.x = player.vel.y = player.vel.z = 0;
      game.shots.length = 0;
      Object.assign(game.wait, { armR: 0, armL: 1e9 });
      for (const k of game.enemies) if (k !== foe) Object.assign(k, { mode: 'dead', respawn: 9999 });
      document.querySelector('.notes')?.replaceChildren();
      fx.clear();
    };
  });
  const go = async (page, n, input) => { await page.evaluate(([n, input]) => go(n, input), [n, input]); await snap(page); };
  const run = (page, n, input) => page.evaluate(([n, input]) => go(n, input), [n, input]);
  const place = (page, spots) => page.evaluate((spots) => { stand(); foes(spots); go(50); }, spots);

  // 敷き手が起こした板を、留めるまで結んでおく糸
  if (want[0] === 'layer') {
    const page = await open(960, 600);
    await stageUp(page, 'layer', 'lane', 20);
    await wear(page, 'tieThread');
    await drive(page);
    await page.evaluate(async () => {
      const { raise } = await import('/src/core/plates.ts');
      Object.assign(foe, { mode: 'fight', stun: 0 });
      const { x, z } = player.pos;
      Object.assign(foe.pos, { x, z: z + 24 });
      for (const [dx, dz, ux, uz] of [[-7, 14, 1, 0], [0, 20, 0, -1], [7, 14, -1, 0]]) raise(game.world, { by: foe.id, role: 'wall', x: x + dx, z: z + dz, ux, uz, half: 4.5, h: 6, mark: 0.05, left: 9, hp: 400, damage: 0, fling: 0 }, []);
      go(16);
    });
    await snap(page);
    await page.evaluate(() => { for (const p of game.world.plates) p.pinned = true; go(3); });
    await snap(page);
    return page.close();
  }
  for (const item of list) {
    const bay = await open(900, 560);
    await wear(bay, item);
    for (const angle of [-0.55, 2.5, -1.57]) {
      await bay.evaluate((angle) => { booth.angle = angle; garage.visit('hangar'); }, item === 'tieThread' ? -angle : angle);
      await bay.waitForTimeout(700);
      await snap(bay);
      await bay.evaluate(() => garage.close());
    }
    await bay.close();
    // 説明の画面。武器の種類と、この武器だけの数値。背の低いPC、ふつうのPC、スマホの縦で
    for (const [w, h] of [[900, 560], [1280, 800], [390, 844]]) {
      const p = await open(w, h);
      if (w < 900) await p.evaluate(() => document.body.classList.add('uses-touch'));
      await wear(p, item);
      await p.keyboard.press('Tab');
      await p.keyboard.press('g');
      await p.waitForTimeout(500);
      await p.click(`.slots [data-arg=${ARMS[item]}]`);
      await p.waitForTimeout(900);
      await snap(p);
      await p.close();
    }
    for (const [w, h] of [[960, 600], [390, 844]]) {
      const tate = w < 900;
      const page = await open(w, h);
      await stageUp(page, 'howitzer', 'waste', 50);
      if (tate) await page.evaluate(() => document.body.classList.add('uses-touch'));
      await wear(page, item);
      await drive(page);
      const fire = { fire: true };
      if (!tate) {
        await place(page, [[0, 50]]);
        const s = item === 'tieThread' ? -1 : 1;
        for (const [at, to] of [[[7 * s, 6.5, 7], [1.5 * s, 5, 2]], [[5.5 * s, 7.5, -5], [1.5 * s, 5.2, 3]]]) {
          await page.evaluate(([at, to]) => peer(at, to), [at, to]);
          await snap(page);
        }
      }
      if (item === 'hookClaw') {
        await place(page, [[3, 46]]);
        await run(page, 1, fire);
        await go(page, 8, fire);
        if (!tate) {
          await go(page, 14, fire);
          await go(page, 9, fire);
          await page.evaluate(() => { for (let i = 0; i < 90 && !(game.swing.armR.recover > 0); i++) go(1, { fire: true }); });
          await go(page, 3, {});
        } else await go(page, 16, fire);
      } else if (item === 'chokeScatter') {
        await place(page, [[0, 40]]);
        await run(page, 30, { moveX: 1 });
        await go(page, 1, { moveX: 1, ...fire });
        if (!tate) await go(page, 3, { moveX: 1 });
        await run(page, 75, {});
        await go(page, 1, {});
        await page.evaluate(() => (game.wait.armR = 0));
        await go(page, 3, fire);
        if (!tate) {
          await page.evaluate(() => peer([5, 7.2, -4], [1.5, 5.4, 5]));
          await snap(page);
          await run(page, 30, { moveX: 1 });
          await page.evaluate(() => peer([5, 7.2, -4], [1.5, 5.4, 5]));
          await snap(page);
        }
      } else if (item === 'tubePack') {
        await place(page, [[0, 46], [-16, 42], [14, 38], [8, 58], [-7, 62]]);
        await run(page, 1, fire);
        await go(page, 14, {});
        if (!tate) {
          await page.evaluate(() => peer([5, 7.5, -4], [1.5, 5.4, 5]));
          await snap(page);
        }
        await go(page, 20, {});
        if (!tate) {
          await go(page, 14, {});
          await place(page, [[0, 40]]);
          await run(page, 1, fire);
          await go(page, 36, {});
        }
      } else {
        await page.evaluate(() => { stand(); foes([[-6, 34], [13, 42]]); Object.assign(game.wait, { armL: 1e9, armR: 1e9 }); go(50); game.wait.armL = 0; });
        await run(page, 1, fire);
        await page.evaluate(() => { for (let i = 0; i < 60 && !armsView.pluck; i++) go(1); });
        await go(page, 4, {});
        await page.evaluate(() => { game.wait.armL = 1e9; game.wait.armR = 0; });
        await go(page, 26, fire);
        if (!tate) {
          await page.evaluate(() => { stand(); foes([[0, 32]]); Object.assign(game.wait, { armL: 1e9, armR: 1e9 }); game.lock.part = 'armR'; go(50); game.wait.armL = 0; go(1, { fire: true }); for (let i = 0; i < 60 && !armsView.pluck; i++) go(1); game.wait.armL = 1e9; game.wait.armR = 0; });
          await go(page, 20, fire);
        }
      }
      await page.close();
    }
    label?.(item);
  }
}
