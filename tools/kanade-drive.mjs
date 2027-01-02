/** ふだんの進み方を止め、手で1コマずつ進める。敵は動かさない */
export async function drive(page) {
  await page.evaluate(() => {
    if (panel.isOpen) document.querySelector('.trial-card .go').click();
    renderer.setAnimationLoop(null);
    const render = painter.render.bind(painter);
    const none = { moveX: 0, moveY: 0, lookX: 0, lookY: 0, boost: false, dash: false, rise: false, fire: false, partX: 0, partY: 0, partStep: 0, side: 0, pick: null, lock: false, about: false, art: -1, supply: -1 };
    let now = performance.now() + 1e5;
    globalThis.go = (n, input = {}, once = {}) => {
      for (let i = 0; i < n; i++) {
        controls.read = () => ({ ...none, ...input, ...(i ? {} : once) });
        painter.render = i === n - 1 && !globalThis.blind ? render : (s, c) => (s.updateMatrixWorld(), c.updateMatrixWorld());
        if (globalThis.fixed !== undefined) Object.assign(game.kanade ?? {}, { tempo: globalThis.fixed, hold: 4 });
        frame((now += 1000 / 60));
      }
    };
    /** 敵から gap 離れて向き合う。type の1体め */
    if (new URLSearchParams(location.search).has('glare')) fx.glare = 1;
    globalThis.face = (type, gap, hp = 1e3) => {
      const e = game.enemies.find((k) => k.type === type && k.mode !== 'dead');
      Object.assign(player, { hp: player.maxHp, energy: player.maxEnergy, yaw: 0, pitch: 0 });
      Object.assign(player.pos, { x: e.pos.x, y: 0, z: e.pos.z - gap });
      player.vel.x = player.vel.y = player.vel.z = 0;
      for (const k of game.enemies) Object.assign(k, { stun: 99 });
      // 倒れないよう、上限ごと硬くする。残りだけを増やすと、傷みの計算がマイナスになって真っ白に描かれる
      for (const k of game.enemies) if (!k.power.tough) {
        k.power = { ...k.power, hp: k.power.hp * hp, tough: true };
        for (const p in k.parts) k.parts[p] *= hp;
      }
      Object.assign(game.lock, { enabled: true, enemy: e.id, chosen: e.id, part: 'armR' });
      game.casting.wait = {};
      globalThis.fixed = undefined;
      go(50);
    };
  });
}
