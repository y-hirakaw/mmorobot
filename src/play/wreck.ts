import * as THREE from 'three';
import { enemyDef } from '../core/enemy';
import { CAST, humanOf } from '../core/human';
import { turnToward, vec } from '../core/math';
import { ahead, duelSpot, stand } from '../core/story';
import { dispose } from '../view/debris';
import type { EnemyView } from '../view/enemyView';
import { HumanView, type Gesture } from '../view/human';
import type { Mood } from '../view/humanFace';
import { asActor } from '../view/layers';
import { buildMech } from '../view/mechModel';
import type { Painter } from '../view/painter';
import { armor, solid, toon } from '../view/shapes';
import type { Film, P3, Shot, StorySet } from '../view/story/film';
import { Field } from './field';
import { burn } from './foes/rival';
import type { Scene } from './scene';

/** 機械の列が歩く道。こちらへまっすぐ来て手前で曲がり、次にヒナノへ向かって、やはり手前で曲がる。[前, 横] */
const PATH = [[78, 62], [48, 40], [26, 23], [13, 10], [8, 3], [8, -5], [13, -9], [18, -8], [25, -9], [31, -6], [36, 3], [52, 18], [84, 40]];
/** 列の間隔と速さ（m、m/秒） */
const GAP = 21;
const PACE = 9;
/** 操縦席から出した体の置き場所（機体から見て前、横、高さ） */
const SEAT = [0.5, 0, 7.0];

/** o より下の面。skip から先は見ない */
function meshes(o: THREE.Object3D, skip: THREE.Object3D | null = null): THREE.Mesh[] {
  if (o === skip) return [];
  return [...(o instanceof THREE.Mesh ? [o] : []), ...o.children.flatMap((k) => meshes(k, skip))];
}

/** 腕だけを、ヒナノのコロニーの色に塗り替える。作りは同じなので、形を入れ替えれば済む */
function dye(view: EnemyView, colors: { main: string; sub: string; frame: string }) {
  const { root } = view.mech;
  if (root.userData.dyed) return;
  root.userData.dyed = true;
  const look = enemyDef(view.enemy).look;
  const other = buildMech({ ...look, colors: { ...look.colors, ...colors } });
  // 握っている太刀は、機械が後から付けた物なので塗らない
  const from = meshes(other.parts.armR, other.muzzleR.parent);
  meshes(view.mech.parts.armR, view.mech.muzzleR.parent).forEach((m, i) => {
    [m.geometry, from[i].geometry] = [from[i].geometry, m.geometry];
  });
  // 骨組みだけの腕なので、遠くからでも色で分かるよう、肩と前腕の覆いを付ける。腕と一緒にもげる
  view.mech.parts.armR.add(asActor(sleeve(colors)));
  dispose(other.root);
}
const sleeve = (c: { main: string; sub: string }) => solid([armor(c.main, 0.95, 1.0, 1.05, -0.28, 0.12, 0, 0.78), armor(c.sub, 0.3, 1.04, 0.5, -0.66, 0.1, 0, 0.9), armor(c.main, 0.62, 0.85, 0.66, -0.16, -0.85, 0, 0.85, 0.85)], toon());

/** いちばん低く寝る向きを探して、地面に転がす */
function lay(o: THREE.Object3D, p: { x: number; z: number }) {
  const b = new THREE.Box3();
  const size = new THREE.Vector3();
  let best = { h: Infinity, x: 0, z: 0 };
  for (let x = 0; x < Math.PI; x += 0.26) for (let z = 0; z < Math.PI; z += 0.26) {
    o.rotation.set(x, 0, z);
    o.updateMatrixWorld(true);
    const h = b.setFromObject(o, true).getSize(size).y;
    if (h < best.h) best = { h, x, z };
  }
  o.rotation.set(best.x, 0, best.z);
  o.updateMatrixWorld(true);
  b.setFromObject(o, true);
  const c = b.getCenter(new THREE.Vector3());
  o.position.set(p.x - c.x, -b.min.y - 0.1, p.z - c.z);
}

/** 機械が運ぶ、落ちた外装の束 */
const scrap = (a: string, b: string) => asActor(solid([armor(a, 2.2, 0.45, 1.6, 0, 0.1, 0, 0.8), armor(b, 1.5, 0.4, 2.1, 0.3, 0.5, 0.1, 0.7), armor('#5a554d', 1.1, 0.9, 0.8, -0.6, 0.6, -0.3, 0.7), armor(a, 0.9, 0.3, 1.5, -0.2, 0.95, 0.2, 0.6)], toon()));

/** 第3話の舞台。倒れた巨砲の前で、ヒナノと会う */
export function wreck(s: Scene, painter: Painter, film: Film): StorySet {
  const f = new Field(s, painter, film);
  const { game, player, stage, fx, sound } = s;
  const { d, mine } = f;
  const after = d.later === null;
  const her = game.enemies[d.friend!];
  const graft = game.enemies[after ? d.foe : d.later!];
  const herView = s.enemies[her.id];
  const graftView = s.enemies[graft.id];
  const { colors } = enemyDef(her).look;
  const line = d.escorts.map((i) => game.enemies[i]);
  const his = (far: number, side: number, y: number) => f.his(her, far, side, y);
  const its = (far: number, side: number, y: number) => f.his(graft, far, side, y);
  const armed = (on: boolean) => (herView.mech.root.userData.armed = on);
  const props = new THREE.Group();
  stage.scene.add(props);

  const coat = { main: colors.main, sub: colors.sub, frame: '#d09a28' };
  dye(graftView, coat);
  line.forEach((e, i) => {
    const { mech } = s.enemies[e.id];
    if (mech.root.userData.load) return;
    const load = scrap(i % 2 ? colors.main : s.mech.spec.colors.main, i % 2 ? colors.sub : '#59646b');
    load.position.set(0, 2.1, -0.2);
    mech.parts.core.add(load);
    mech.root.userData.load = load;
  });
  /** 継ぎ武者の荷。撃たれると下ろす */
  const pack = scrap('#6c6558', colors.main);
  pack.position.set(0.5, 0.9, -1.8);
  pack.rotation.x = -1.3;

  const girl = new HumanView(CAST.hinano, true);
  const hero = new HumanView(humanOf(game.inv, game.inv.slot), true);
  girl.root.visible = hero.root.visible = false;
  // 跳ね上げた操縦席のふた
  const lid = asActor(solid([armor(colors.main, 1.0, 0.12, 0.8, 0, 0.42, -0.62, 0.9).rotateX(-0.35), armor(colors.dark, 0.8, 0.05, 0.62, 0, 0.44, -0.54, 0.9).rotateX(-0.35)], toon()));
  lid.visible = false;
  props.add(girl.root, hero.root, lid);
  /** もいだ腕が握っている太刀 */
  let blade: THREE.Object3D | null = null;
  /** 走ってくる先。着いたら止まる */
  let goal: { x: number; z: number } | null = null;
  const feel = (mood: Mood, act: Gesture = 'none') => {
    girl.feel(mood);
    girl.act = act;
  };

  const way = new THREE.CatmullRomCurve3(PATH.map(([far, side]) => new THREE.Vector3(...mine(far, side, 0))));
  const long = way.getLength();
  /** 列の先頭が進んだ距離。null は、まだ来ていない */
  let gone: number | null = null;
  const march = (dt: number) => {
    if (gone === null) return;
    gone += PACE * dt;
    line.forEach((e, i) => {
      const at = gone! - i * GAP;
      if (at < 0) return void Object.assign(e, { mode: 'dead', respawn: Infinity });
      // 終わりまで来たら、また初めから。列は途切れない
      const k = (at % Math.max(long, line.length * GAP)) / long;
      if (k > 1) return void Object.assign(e, { mode: 'dead', respawn: Infinity });
      const p = way.getPointAt(k);
      const t = way.getTangentAt(k);
      Object.assign(e, { mode: 'idle', vel: vec(t.x * PACE, 0, t.z * PACE), yaw: Math.atan2(t.x, t.z), float: 0, stun: 0, alt: 0 });
      Object.assign(e.pos, { x: p.x, y: 0, z: p.z });
    });
  };
  const clear = () => {
    gone = null;
    for (const e of line) Object.assign(e, { mode: 'dead', respawn: Infinity });
  };

  if (after) {
    stand(her, ahead(d.at, 17, 5), d.at.yaw + Math.PI);
    stand(graft, ahead(d.at, 30, -9), d.at.yaw + 0.5);
  }
  f.onStep = (e) => {
    if (e === her || e === graft) sound.play('step', { gain: 0.7, rate: e === her ? 1.05 : 0.9, at: e.pos });
    else if (line.includes(e) && Math.random() < 0.25) sound.play('step', { gain: 0.3, rate: 1.3, at: e.pos });
  };
  f.onRush = (e, dir) => e === her && burn(s, herView.mech, dir, 2, '#8ff5c0');
  f.onLand = (e) => {
    fx.ring(e.pos, 22, 14, 2.6);
    sound.play('thud', { gain: 1, at: e.pos });
    herView.mech.crouchVel += 9;
  };

  const onFoot = { hero: ahead(d.at, 7, 3.2), girl: ahead(d.at, 8.7, 2.9), arm: ahead(d.at, 13.5, -4) };
  /** 足で立っている所のまわり。前は機体の向き */
  const camp = (far: number, side: number, y: number): P3 => mine(7.9 + far, 3 + side, y);
  const face = (): Shot => ({ from: his(SEAT[0] + 2.5, -0.85, SEAT[2] + 0.72), to: his(SEAT[0], 0.05, SEAT[2] + 0.52), drift: [0, 0.008, 0], fov: 34 });
  return {
    scene: stage.scene,
    shots: {
      gate: () => ({ from: mine(-13, 6, 7), to: mine(40, 0, 8.5), drift: [0, -0.04, 0], fov: 38 }),
      scope: () => ({ from: his(10, -4.4, 3.4), to: his(0, -0.4, 5.9), fov: 38 }),
      her: () => ({ from: his(8.6, 4.2, 5.2), to: his(0, 0.5, 6.5), drift: [0.02, 0, 0], fov: 38 }),
      low: () => ({ from: his(15, 6, -7), to: his(0, 0.4, 4.6), drift: [0, 0.03, 0], fov: 46 }),
      land: () => ({ from: mine(20, 9, 2.2), to: [her.pos.x, her.pos.y + 4.6, her.pos.z], fov: 46 }),
      near: () => ({ from: his(9.4, 3.4, 4.6), to: his(0, 0.5, 6.5), drift: [0.02, 0, 0], fov: 38 }),
      me: () => ({ from: mine(10, -3.4, 3.4), to: mine(0, 0, 6), fov: 38 }),
      line: () => ({ from: mine(6, -3, 2), to: mine(30, 25, 3), drift: [0, 0.03, 0], fov: 34 }),
      facing: () => ({ from: mine(11, 24, 3.4), to: mine(12, 0, 4.4), drift: [0, 0.03, 0], fov: 44 }),
      nearR: () => ({ from: his(8.4, -3.6, 3), to: his(0, 0.3, 6.2), drift: [-0.02, 0, 0], fov: 40 }),
      pass: () => ({ from: mine(-9, -7, 8.5), to: mine(8, 0.5, 2.6), drift: [0, 0.04, 0], fov: 50 }),
      passHer: () => ({ from: mine(11, 7.5, 5), to: mine(23, -2.4, 3.8), fov: 50 }),
      hatch: () => ({ from: his(5.4, -0.5, 7.9), to: his(0.9, 0.1, 7.45), fov: 36 }),
      ignore: () => ({ from: mine(13, 16, 8), to: mine(22, -3, 3.4), drift: [-0.05, 0.02, 0], fov: 48 }),
      face,
      graft: () => ({ from: its(9, -8, 3.4), to: its(0.4, -0.2, 5.4), fov: 42 }),
      turn: () => ({ from: mine(19, 9, 2.4), to: mine(36, 16, 5), fov: 42 }),
      away: () => ({ from: mine(10, -2, 3), to: [graft.pos.x, 4.6, graft.pos.z], fov: 42 }),
      both: () => ({ from: camp(0.4, 10.5, 1.5), to: camp(0.4, -2, 3.3), drift: [0, 0, 0], fov: 50 }),
      girl: () => ({ from: camp(-1.6, 1.25, 1.55), to: camp(0.75, -0.12, 1.22), drift: [0.01, 0, 0], fov: 36 }),
      girlNear: () => ({ from: camp(-0.75, 0.5, 1.5), to: camp(0.8, -0.1, 1.42), drift: [0.005, 0, 0.005], fov: 32 }),
      // 返事を選ぶ間の、主人公の顔。降りる前は、機体を写す
      you: () => (hero.root.visible ? { from: camp(0.75, 0.62, 1.5), to: camp(-0.9, 0.2, 1.42), drift: [-0.006, 0, 0], fov: 33 } : { from: mine(9, 3.6, 3.6), to: mine(0, 0, 6), fov: 36 }),
      arm: () => ({ from: camp(-0.6, 4.6, 2.3), to: camp(3.1, -2.6, 0.8), fov: 44 }),
      leave: () => ({ from: mine(2.6, 5.4, 2.1), to: [her.pos.x, 4.4, her.pos.z], fov: 44 }),
    },
    cues: {
      perch: () => void (her.yaw = d.at.yaw + Math.PI),
      aim: () => {
        armed(true);
        sound.play('sniperAim', { gain: 0.6, at: her.pos });
      },
      drop: () => {
        sound.play('dash', { gain: 0.9, at: her.pos });
        f.send(her, duelSpot(d, 'near'), 34);
      },
      stop: () => void armed(false),
      line: () => (gone = long * 0.36),
      pass: () => (gone = long * 0.52),
      passHer: () => (gone = long * 0.86),
      hatch: () => {
        girl.root.visible = true;
        const [x, y, z] = his(SEAT[0], SEAT[1], SEAT[2] - 0.72);
        girl.at(x, z, her.yaw, y);
        lid.visible = true;
        lid.position.set(...his(SEAT[0], SEAT[1], SEAT[2] + 0.05));
        lid.rotation.y = her.yaw;
        feel('glad', 'wave');
      },
      calm: () => feel('calm'),
      smile: () => feel('smile'),
      oh: () => feel('oh'),
      glad: () => feel('glad', after ? 'fists' : 'none'),
      doubt: () => feel('doubt'),
      sorry: () => feel('sorry', 'sorry'),
      cry: () => feel('sorry'),
      graft: () => {
        clear();
        stand(graft, ahead(d.at, 32, 20), d.at.yaw - Math.PI / 2);
        graftView.mech.parts.core.add(pack);
        f.send(graft, ahead(d.at, 32, -60), 4.5);
      },
      turn: () => {
        armed(true);
        f.halt(graft);
        stand(graft, ahead(d.at, 36, 16), 0);
        graft.yaw = Math.atan2(player.pos.x - graft.pos.x, player.pos.z - graft.pos.z) - 0.9;
        f.send(graft, { x: graft.pos.x, z: graft.pos.z }, 1);
        const at = { x: graft.pos.x, y: 6, z: graft.pos.z };
        sound.play('sniperShot', { gain: 0.8, at });
        fx.hit(at, { x: 0, y: 0, z: 1 }, true);
        graftView.mech.crouchVel += 5;
        s.debris.throw(pack, { x: 5, y: 7, z: 3 }, 4, 0, 60);
      },
      away: () => {
        graftView.mech.parts.core.add(pack);
        f.send(graft, ahead(d.at, 150, 60), 7);
      },
      camp: () => {
        hero.root.visible = girl.root.visible = true;
        hero.at(onFoot.hero.x, onFoot.hero.z, d.at.yaw - 0.17);
        const from = ahead(d.at, 15, 4.2);
        girl.at(from.x, from.z, d.at.yaw + Math.PI);
        goal = onFoot.girl;
        // もいだ腕。太刀を握ったまま転がっている
        s.debris.clear();
        const donor = buildMech({ ...enemyDef(graft).look, colors: { ...enemyDef(graft).look.colors, ...coat } });
        const arm = donor.parts.armR;
        blade = donor.muzzleR.parent;
        const plain = meshes(buildMech(enemyDef(graft).look).muzzleR.parent!);
        meshes(blade!).forEach((m, i) => (m.geometry = plain[i].geometry));
        arm.removeFromParent();
        arm.add(sleeve(coat));
        arm.scale.setScalar(enemyDef(graft).scale);
        arm.position.set(0, 0, 0);
        props.add(asActor(arm));
        lay(arm, onFoot.arm);
        arm.name = 'arm';
      },
      leave: () => {
        girl.root.visible = false;
        hero.at(onFoot.hero.x, onFoot.hero.z, d.at.yaw);
        const arm = props.getObjectByName('arm');
        if (arm) {
          // 太刀は置いていく
          blade?.traverse((o) => (o.visible = false));
          // 腕を背に担ぐ
          const { upper } = herView.mech;
          arm.scale.setScalar(0.92);
          arm.position.set(-1.5, 2.6, -1.5);
          arm.rotation.set(0.25, 0, 1.25);
          upper.add(arm);
        }
        f.send(her, ahead(d.at, 170, -30), 9);
      },
    },
    update: (dt, time) => {
      march(dt);
      f.update(dt, time);
      let pace = 0;
      if (goal) {
        const { position: p, rotation: r } = girl.root;
        const [x, z] = [goal.x - p.x, goal.z - p.z];
        const l = Math.hypot(x, z);
        if (l < 0.08) goal = null;
        else {
          pace = Math.min(5.2, l * 3 + 0.6);
          p.x += (x / l) * Math.min(l, pace * dt);
          p.z += (z / l) * Math.min(l, pace * dt);
          r.y = turnToward(r.y, Math.atan2(x, z), 9 * dt);
        }
      } else if (hero.root.visible && girl.root.visible) girl.root.rotation.y = turnToward(girl.root.rotation.y, d.at.yaw + Math.PI - 0.17, 6 * dt);
      girl.update(dt, time, pace);
      hero.update(dt, time);
      f.settle(dt, time);
    },
    dispose: () => {
      clear();
      stage.scene.remove(props);
      dispose(props);
    },
  };
}
