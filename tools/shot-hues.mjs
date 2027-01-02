/**
 * npm run shot -- loot hues [名前…]
 * 攻撃は今ある武器と同じで、形と光の色（weapon.hue）が違う武器（src/view/arms/hued.ts、docs/memo/hues.md）。
 * 1つにつき、格納庫、構え、攻撃中、スマホの縦の4枚。全部を shots/hues-view/all.png に、番号と名前を付けて並べる
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const ITEMS = JSON.parse(readFileSync(new URL('../src/data/items.json', import.meta.url), 'utf8'));
const CLASSES = JSON.parse(readFileSync(new URL('../src/data/armClasses.json', import.meta.url), 'utf8'));
/** 番号、光の色の言い方、写す機体の配色 */
const LIST = {
  caliper: { no: 1, color: '墨の帯に、白い刃先', scheme: 'ash' },
  anchor: { no: 2, color: 'くすんだ群青の帯に、薄紅の刃先', scheme: 'ink' },
  saws: { no: 3, color: '紅紫', scheme: 'moss' },
  boomRifle: { no: 4, color: '白に、灰青の縁', scheme: 'night' },
  hexRack: { no: 5, color: '深い青緑の煙', scheme: 'ink' },
  furnaceDoor: { no: 6, color: '翠の壁', scheme: 'bone' },
};
for (const [id, k] of Object.entries(LIST)) Object.assign(k, { name: ITEMS[id].name, slot: ITEMS[id].slot, class: CLASSES[ITEMS[id].arm] });
const OUT = new URL('../shots/hues-view/', import.meta.url);
/** 構えを写すカメラ。機体から見た [右, 上, 前] の、置く所と見る所。絵の向きは武器ごとに、形のいちばん分かる側を選ぶ */
const SIDE = { armR: [[7, 7.2, 6.5], [1.6, 5.2, 1.8]], armL: [[-7, 7.2, 6.5], [-1.6, 5.2, 1.8]] };
const VIEW = {
  caliper: [[9.5, 7.6, 6.5], [1.7, 6, 3.6]], anchor: [[-13, 8.6, 4.5], [-1.6, 6.6, 1.6]], saws: [[6.5, 6.8, 5.6], [1.6, 4.9, 2]],
  boomRifle: [[10.5, 7.6, 4.5], [1.7, 5.3, 4]], furnaceDoor: [[-8, 7, 5], [-1.6, 4.9, 1.8]],
};
/** 攻撃中の絵は、いつもの視点の絵から、機体と弾のあたりを切り出す */
const CROP = { near: { x: 0, y: 110, width: 705, height: 470 }, far: { x: 170, y: 230, width: 480, height: 320 } };
const SIZE = { width: 900, height: 600 };

/** 決まった刻みで進める道具を、ページに入れる */
async function ready(page) {
  await page.evaluate(() => {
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
    globalThis.peer = (at, to) => {
      const cam = rig.camera.clone();
      const put = ([x, y, z]) => ({ x: player.pos.x + Math.sin(player.yaw) * z - Math.cos(player.yaw) * x, y: player.pos.y + y, z: player.pos.z + Math.cos(player.yaw) * z + Math.sin(player.yaw) * x });
      const [a, b] = [put(at), put(to)];
      cam.position.set(a.x, a.y, a.z);
      cam.lookAt(b.x, b.y, b.z);
      cam.updateMatrixWorld(true);
      render(stage.scene, cam);
    };
    globalThis.home = { x: player.pos.x, z: player.pos.z };
    globalThis.stand = (gap) => {
      Object.assign(player, { hp: 1e7, maxHp: 1e7, energy: 999, maxEnergy: 999, yaw: 0, pitch: 0, dashTime: 0, dashCooldown: 0 });
      Object.assign(player.pos, { x: home.x, y: 0, z: home.z });
      player.vel.x = player.vel.y = player.vel.z = 0;
      game.shots.length = 0;
      Object.assign(game.wait, { armR: 1e9, armL: 1e9 });
      for (const k of game.enemies) if (k !== foe) Object.assign(k, { mode: 'dead', respawn: 9999 });
      if (foe.power.hp < 50) foe.power = { ...foe.power, hp: foe.power.hp * 1000 };
      for (const k in foe.parts) foe.parts[k] = 1e7;
      Object.assign(foe, { mode: 'fight', stun: 999, respawn: 0, arrive: 0, yaw: Math.PI });
      Object.assign(foe.pos, { x: home.x, y: 0, z: home.z + gap });
      game.lock.enemy = foe.id;
      game.lock.part = 'core';
      fx.clear();
    };
    /** 右腕と左腕に付ける。見せない側は空けられないので、初めの銃にしておく */
    globalThis.put = (item, slot) => {
      const { inv } = game;
      inv.type = 'tuner';
      for (const [it, s] of [['rifle', 'armR'], ['cannon', 'armL'], [item, slot]]) {
        let p = inv.parts.find((k) => k.item === it);
        if (!p) inv.parts.push((p = { uid: inv.nextUid++, item: it, roll: 0, level: 0, sockets: 1, chips: [] }));
        inv.equip[s] = p.uid;
      }
      refit();
    };
    globalThis.repaint = (scheme) => { game.inv.body = { ...game.inv.body, scheme }; refit(); };
  });
}
/** 攻撃して、色がいちばん分かる所で止める */
const attack = (page, k) => page.evaluate(([slot, kind]) => {
    const near = kind === '剣' || kind === '爪' || kind === '重い武器';
    stand(near ? 13 : kind === '盾' ? 30 : 42);
    if (near) Object.assign(foe, { yaw: Math.PI + 0.9 }), (foe.pos.x -= 3);
    go(40);
    if (kind === '盾') {
      // 砲弾を1発受ける
      game.shots.push({ id: game.nextShot++, kind: 'rifle', pos: { x: player.pos.x, y: 5, z: player.pos.z + 14 }, vel: { x: 0, y: 0, z: -90 }, life: 3, damage: 160, aim: null, homing: 0, arm: null, blast: 0, size: 1 });
      for (let i = 0; i < 40 && game.shots.length; i++) go(1);
      return go(8);
    }
    game.wait[slot] = 0;
    if (near) {
      go(1, { fire: true });
      for (let i = 0; i < 60 && !(fencer.state === 'swing'); i++) go(1, { fire: true });
      return go(2, {});
    }
    // 決まった数だけ撃ち、最後の1発が出てから少し進めた所
    const [count, after] = { 連射銃: [9, 1], 長銃: [1, 1], 散弾: [1, 1], 砲: [1, 7], ミサイル: [3, 9], 導具: [1, 11] }[kind];
    for (let n = 0, i = 0; n < count && i < 400; i++) { const had = game.nextShot; go(1, { fire: true }); if (game.nextShot > had) n++; }
    go(after, {});
  }, [k.slot, k.class]);

export async function shootHues({ open, stageUp, want, browser }) {
  if (!want.length) rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const ids = Object.keys(LIST).filter((k) => !want.length || want.includes(k));
  const page = await open(SIZE.width, SIZE.height);
  const phone = await open(390, 844);
  await phone.evaluate(() => document.body.classList.add('uses-touch'));
  for (const p of [page, phone]) {
    await stageUp(p, 'howitzer', 'waste', 40);
    await ready(p);
  }
  await page.addStyleTag({ content: 'body > *:not(#app), #app > *:not(canvas) { visibility: hidden !important }' });
  await page.evaluate(() => { for (const c of document.querySelectorAll('canvas')) if (c !== renderer.domElement) c.style.setProperty('visibility', 'hidden', 'important'); });
  const save = async (name, clip) => writeFileSync(new URL(`${name}.png`, OUT), await page.screenshot({ clip }));
  const bay = await open(SIZE.width, SIZE.height);
  await bay.evaluate(() => {
    globalThis.wearIt = (item, slot, scheme) => {
      const { inv } = game;
      inv.type = 'tuner';
      inv.body = { ...inv.body, scheme };
      for (const [it, s] of [['rifle', 'armR'], ['cannon', 'armL'], [item, slot]]) {
        let p = inv.parts.find((k) => k.item === it);
        if (!p) inv.parts.push((p = { uid: inv.nextUid++, item: it, roll: 0, level: 0, sockets: 1, chips: [] }));
        inv.equip[s] = p.uid;
      }
      refit();
    };
  });
  for (const id of ids) {
    const k = LIST[id];
    await page.evaluate(([id, slot, scheme]) => { put(id, slot); repaint(scheme); stand(46); go(50); }, [id, k.slot, k.scheme]);
    const [at, to] = VIEW[id] ?? SIDE[k.slot];
    await page.evaluate(([at, to]) => peer(at, to), [at, to]);
    await save(`${k.no}-${id}-2`);
    await attack(page, k);
    await save(`${k.no}-${id}-3`, CROP[['剣', '爪', '重い武器', '盾'].includes(k.class) ? 'near' : 'far']);
    await phone.evaluate(([id, slot, scheme]) => { put(id, slot); repaint(scheme); stand(46); go(50); }, [id, k.slot, k.scheme]);
    await attack(phone, k);
    writeFileSync(new URL(`${k.no}-${id}-4.png`, OUT), await phone.screenshot());
    // 格納庫。休めの姿で、武器のある側を前にする
    await bay.evaluate(([id, slot, scheme]) => { wearIt(id, slot, scheme); booth.angle = slot === 'armR' ? -0.6 : 0.6; garage.visit('hangar'); }, [id, k.slot, k.scheme]);
    await bay.waitForTimeout(900);
    writeFileSync(new URL(`${k.no}-${id}-1.png`, OUT), await bay.screenshot({ clip: { x: 135, y: 0, width: 268, height: 600 } }));
    await bay.evaluate(() => garage.close());
    // 弧が敵の前を通る瞬間。続けて3回振り、それぞれの振り始めの次のコマ
    if (k.class === '剣' || k.class === '爪') {
      await page.evaluate(([slot]) => { stand(13); go(40); game.wait[slot] = 0; }, [k.slot]);
      for (let n = 1; n <= 3; n++) {
        await page.evaluate(() => { for (let i = 0; i < 90 && fencer.state === 'swing'; i++) go(1, { fire: true }); for (let i = 0; i < 90 && fencer.state !== 'swing'; i++) go(1, { fire: true }); go(1, { fire: true }); });
        await save(`${k.no}-${id}-arc${n}`, CROP.near);
      }
    }
    // 当たった直後と、0.3秒後
    if (k.class === 'ミサイル') {
      await page.evaluate(([slot]) => { stand(42); go(40); game.wait[slot] = 0; const had = game.nextShot; while (game.nextShot === had) go(1, { fire: true }); while (game.shots.length) go(1); go(2); }, [k.slot]);
      await save(`${k.no}-${id}-hit1`, CROP.far);
      await page.evaluate(() => go(17));
      await save(`${k.no}-${id}-hit2`, CROP.far);
    }
    // スマホで、弾が飛んでいる所
    if (k.class === '長銃') {
      await phone.evaluate(([slot]) => { stand(70); foe.pos.x -= 12; go(60); game.wait[slot] = 0; const had = game.nextShot; while (game.nextShot === had) go(1, { fire: true }); go(2); }, [k.slot]);
      writeFileSync(new URL(`${k.no}-${id}-fly.png`, OUT), await phone.screenshot());
    }
    console.log(`${k.no} ${k.name}`);
  }
  for (const p of [page, phone, bay]) await p.close();
  // 並べた1枚。番号、種類、名前、色の名前を入れる
  const src = (f) => `data:image/png;base64,${readFileSync(new URL(f, OUT)).toString('base64')}`;
  const cell = ([id, k]) => `<section><h2><b>${k.no}</b>${k.name}<i>${k.class}　${k.color}</i></h2><div>${[1, 2, 3, 4].map((i) => `<img src="${src(`${k.no}-${id}-${i}.png`)}">`).join('')}</div></section>`;
  const sheet = await browser.newPage({ viewport: { width: 2300, height: 1000 } });
  await sheet.setContent(`<style>body{margin:0;background:#15181c;color:#f2efe6;font-family:"Noto Sans CJK JP",sans-serif}main{display:grid;gap:26px;padding:24px}h2{margin:0 0 8px;font-size:38px;line-height:1.2;display:flex;align-items:baseline;gap:16px}b{font-size:52px;color:#ffcf5c}i{font-style:normal;font-weight:400;font-size:28px;color:#c3c8cf}div{display:flex;gap:6px}img{height:560px;display:block}</style><main>${Object.entries(LIST).filter(([id]) => ids.includes(id)).map(cell).join('')}</main>`);
  await sheet.screenshot({ path: new URL(`${ids.length === Object.keys(LIST).length ? 'all' : 'part'}.png`, OUT).pathname, fullPage: true });
}
