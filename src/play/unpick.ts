import * as THREE from 'three';
import { vec } from '../core/math';
import { stand } from '../core/story';
import { buildPod } from '../view/captive';
import { dispose } from '../view/debris';
import { halfOf } from '../view/foes/halfling';
import { reelOf } from '../view/foes/reeler';
import { asActor } from '../view/layers';
import type { Painter } from '../view/painter';
import { armor, box, solid, toon } from '../view/shapes';
import type { Film, P3, Shot, StorySet } from '../view/story/film';
import { moving } from '../view/yard';
import { captiveOf } from './captive';
import { Field } from './field';
import { rnd, type Scene } from './scene';

/** 街の帯の速さ（m/秒）。土地のデータの yard.speed と同じ */
const PACE = 9;
/** 枠の立つ所と、内側の半分の幅、高さ */
const GATE = -26;
const [WIDE, TALL] = [2.5, 8.5];
/** 押し出された先の、となりの帯 */
const NEXT = -14;

/** 寸法を見る枠。帯の上に下りていて、合わない物があると光が赤くなる */
function gate() {
  const root = new THREE.Group();
  const [A, B, C] = ['#dcdcc6', '#66756a', '#27332c'];
  root.add(solid([
    ...[-1, 1].flatMap((s) => [armor(A, 1.5, TALL + 1.4, 2.2, s * (WIDE + 0.8), (TALL + 1.4) / 2, 0), box(C, 0.5, TALL, 1.2, s * (WIDE + 0.12), TALL / 2, 0), armor(B, 2.4, 1.6, 3, s * (WIDE + 1), 0.8, 0)]),
    armor(A, WIDE * 2 + 3.2, 1.8, 2.2, 0, TALL + 1, 0), box(C, WIDE * 2, 0.5, 1.2, 0, TALL + 0.12, 0), armor(B, 3.6, 7, 1.8, 0, TALL + 5, 0), box(C, 1.4, 12, 1.2, 0, TALL + 13, 0),
  ], toon()));
  const light = new THREE.MeshBasicMaterial({ color: '#d8f06a' });
  const lit = new THREE.Mesh(solid([...[-1, 1].flatMap((s) => [-1, 1].map((z) => box('#ffffff', 0.16, TALL - 0.6, 0.2, s * (WIDE - 0.14), TALL / 2, z * 0.5))), ...[-1, 1].map((z) => box('#ffffff', WIDE * 2 - 0.6, 0.16, 0.2, 0, TALL - 0.14, z * 0.5))], toon()).geometry, light);
  root.add(lit);
  // 横から出て、合わない物を押し出す板
  const plate = solid([armor('#97a58a', 1.1, 5.4, 4.6, 0, 3.4, 0), armor(B, 0.7, 4.4, 3.6, -0.5, 3.4, 0), box(C, 9, 1.1, 1.1, 4.8, 3.4, 0)], toon());
  root.add(plate);
  root.position.z = GATE;
  return { root: asActor(root), light, plate };
}

/** 第4話の舞台。鳴り町の帯に乗り、より分けられ、外されはじめるまでと、戦いのすぐあと */
export function unpick(s: Scene, painter: Painter, film: Film): StorySet {
  const f = new Field(s, painter, film);
  const { game, stage, fx, sound, player } = s;
  const { d, mine } = f;
  const c = d.captive!;
  const view = captiveOf(s)!;
  const { bound } = view;
  const her = game.enemies[c.id];
  const mech = view.mech;
  const drum = game.enemies[c.drum];
  const hands = c.hands.map((h) => game.enemies[h.foe]);
  const husks = c.husks.map((i) => game.enemies[i]);
  const after = d.phase === 'over';
  const spot = { x: her.pos.x, z: her.pos.z };
  const his = (far: number, side: number, y: number) => f.his(her, far, side, y);
  const gone = (e: typeof her) => Object.assign(e, { mode: 'dead', respawn: Infinity, aside: false });
  const props = new THREE.Group();
  const frame = gate();
  const next = moving([{ x: NEXT, z: GATE - 12, hx: 4, hz: 46, vz: -3 }]);
  const pod = buildPod();
  pod.root.scale.setScalar(1.24);
  frame.root.visible = next.visible = pod.root.visible = false;
  props.add(frame.root, next, pod.root);
  stage.scene.add(props);
  const wait = new Set<number>();
  /** 話がとばされたあとまで、遅れて動く物を残さない */
  const later = (sec: number, go: () => void) => void wait.add(window.setTimeout(go, sec * 1000));

  /** いまの場面。ride は2機とも帯に乗っている、gate は枠の前、fall は倒れていく */
  let scene: 'stand' | 'ride' | 'gate' | 'lie' = after ? 'lie' : 'stand';
  let time = 0;
  /** 場面が替わってからの秒数と、2機の乗っている所 */
  let age = 0;
  let along = 150;
  let limit = -Infinity;
  let giggle = false;
  /** 帯を指さす腕の上がり具合 */
  let point = 0;
  let pointing = false;
  /** 揺れている部位。枠につかえた耳、叩かれている耳 */
  let quake: 'stuck' | 'ear' | null = null;
  let twitch = false;
  /** 枠につかえた耳と扇の、押し曲げられ具合 */
  let fold = 0;
  let clamp = after && d.how === 'win' ? 1 : 0;
  let want = clamp;
  let haul = after;
  /** 押し出されてからの秒数 */
  let push = -1;
  let roll = -1;
  let rattle = false;
  /** 組みかけが、ひざを折って身をかがめている度合い */
  let squat = after ? 1 : 0;
  const halves = hands.map((e) => halfOf(s.enemies[e.id].mech));
  for (const h of halves) h.squat = squat;
  const since = { at: 0 };
  const mark = () => void (since.at = time);
  const old = () => time - since.at;
  const clank = (gain: number, rate: number, at: { x: number; y: number; z: number } = { x: her.pos.x, y: 2, z: her.pos.z }) => sound.play('latch', { gain, rate, at });
  const thump = (gain = 0.8) => {
    sound.play('thud', { gain, rate: 1.5, at: her.pos });
    bound.jolt = 1;
  };
  const dust = (x: number, z: number, n: number) => {
    for (let i = 0; i < n; i++) fx.puffs({ x: x + rnd(4), y: 0.5 + Math.random(), z: z + rnd(4) }, 1, 1.4, 1.2, '#8c9683', 1.4);
  };
  const sparks = (p: { x: number; y: number; z: number }, n: number, v = 12) => {
    for (let i = 0; i < n; i++) fx.sparks.emit({ x: p.x + rnd(0.5), y: p.y + rnd(0.5), z: p.z + rnd(0.5), vx: rnd(v), vy: 2 + Math.random() * v, vz: rnd(v), size: 0.6, grow: 0.3, life: 0.45, color: i % 3 ? '#ffd34d' : '#fff6d8', gravity: 30 });
  };

  const put = () => {
    Object.assign(player.pos, { x: 0, y: 0, z: along + 15 });
    player.yaw = Math.PI;
    Object.assign(her.pos, { x: 0, y: 0, z: along });
    her.yaw = Math.PI;
  };
  /** 2機を、帯の外へ並べて立たせる */
  const shore = () => {
    Object.assign(player.pos, { x: 15, y: 0, z: 214 });
    player.yaw = Math.PI + 0.25;
    stand(her, { x: 10.6, z: 203 }, Math.PI + 0.3);
  };
  const lie = () => {
    scene = 'lie';
    push = roll = -1;
    quake = null;
    bound.hatch.door.rotation.x = 0;
    view.lying = true;
    frame.root.visible = next.visible = false;
    stand(her, spot, Math.PI);
    Object.assign(player.pos, { x: d.at.x, y: 0, z: d.at.z });
    player.yaw = d.at.yaw;
    husks.forEach(gone);
  };

  if (after) {
    view.flowing = false;
    husks.forEach(gone);
    if (d.how === 'win') {
      // 槌を失った2体は、まだそばに居る。しゃがんだ所から立って、歩いていく
      hands.forEach((e, i) => {
        stand(e, { x: her.pos.x + (i ? 1 : -1) * 5.5, z: her.pos.z + 2 }, (i ? -1 : 1) * (Math.PI / 2));
        Object.assign(e, { mode: 'dead', respawn: Infinity, aside: true });
      });
    } else {
      view.hide();
      hands.forEach(gone);
    }
  } else {
    view.lying = false;
    view.clamp = 0;
    hands.forEach(gone);
    shore();
    husks.forEach((e, i) => stand(e, { x: 0, z: 196 - i * 17 }, Math.PI));
  }
  f.onStep = (e) => (e === her || hands.includes(e)) && sound.play('step', { gain: 0.5, rate: e === her ? 1.05 : 1.25, at: e.pos });

  /** 横たわった機体の、胸の扉の所 */
  const H = (x: number, y: number, z: number): P3 => [spot.x + x, 2.3 + y, spot.z + 2.1 + z];
  const L = (x: number, y: number, z: number): P3 => [her.pos.x + x, y, her.pos.z + z];
  const hatch = (): Shot => ({ from: H(0.7, 2.5, 1.9), to: H(0, 0, -0.15), drift: [-0.03, -0.02, 0], fov: 40 });
  const mouth = BITE(drum.pos.z);
  return {
    scene: stage.scene,
    shots: {
      town: () => ({ from: [7.4, 7.2, 234], to: [5, 9.5, 160], drift: [-0.1, 0.05, -0.2], fov: 52 }),
      ears: () => ({ from: his(7.4, 3.2, 6.4), to: his(0, -0.2, 8.6), drift: [0.02, 0.02, 0], fov: 40 }),
      husks: () => ({ from: [10.4, 3.1, 186], to: [-0.6, 3.2, 168], drift: [-0.05, 0, 0], fov: 38 }),
      her: () => ({ from: his(11, -4.6, 5.4), to: his(0, 0.9, 6.7), drift: [-0.03, 0, 0], fov: 44 }),
      // 2機を横の前から。棟が後ろへ流れていく
      ride: () => ({ from: [13.5, 4.2, along - 11], to: [-1, 6.4, along + 6], drift: [0, 0.05, 0], fov: 50 }),
      back: () => ({ from: [2.6, 9.6, along + 10.5], to: [-0.4, 7.6, along - 4], fov: 44 }),
      backNear: () => ({ from: [-2.6, 8.8, along + 6], to: [0.1, 8, along], fov: 42 }),
      gate: () => ({ from: [6.8, 5.6, GATE + 25], to: [-0.6, 5.6, GATE], drift: [-0.05, 0, -0.1], fov: 46 }),
      // 来る側の斜め後ろから。耳の先と、左肩の扇が、枠の上と横からはみ出す
      gateHer: () => ({ from: [-7.6, 9.6, GATE + 14.5], to: [-0.5, 7.7, GATE + 1.5], drift: [0.05, 0, -0.08], fov: 42 }),
      stuck: () => ({ from: [-5.4, 10.4, GATE + 8.6], to: [-0.7, 8.3, GATE + 1.2], drift: [0.03, 0, -0.02], fov: 40 }),
      push: () => ({ from: [-10.5, 7.4, GATE - 24], to: [-6.5, 4, GATE + 1], fov: 48 }),
      above: () => ({ from: [spot.x + 7.5, 13.5, spot.z + 9], to: [spot.x - 0.4, 0, spot.z - 9], drift: [-0.05, -0.1, 0], fov: 50 }),
      clamp: () => ({ from: L(7.2, 4.8, 9), to: L(0, 1.6, 0.5), drift: [-0.04, 0, 0], fov: 44 }),
      hatch,
      knock: () => ({ from: L(1.6, 5.4, 14.5), to: L(0, 1.9, 0), drift: [0, 0.02, -0.08], fov: 46 }),
      earOff: () => ({ from: L(0.6, 8.6, 12.4), to: L(-1.3, 1.2, 1.6), drift: [0, 0, -0.04], fov: 33 }),
      // 両わきの槌、次に帯の先で口を開けた帯繰り
      mouth: () => (old() < 2.1 ? { from: L(-1, 6.2, 14), to: L(0, 2.2, 0), fov: 42 } : { from: [drum.pos.x + 3.6, 2.6, drum.pos.z + 22], to: [drum.pos.x - 0.2, 4.1, drum.pos.z], fov: 40 }),
      eye: () => ({ from: mine(2.5, -1.4, 7.8), to: L(0, 1.6, 0), fov: 44 }),
      stopped: () => ({ from: L(7, 5.2, 13), to: L(-0.6, 2, 0), drift: [0.05, 0.04, 0], fov: 46 }),
      bite: () => ({ from: [drum.pos.x + 7.4, 3, mouth + 11], to: [drum.pos.x - 0.3, 3.2, mouth - 1], fov: 46 }),
      pod: () => ({ from: [pod.root.position.x + 3.4, 2.9, pod.root.position.z + 4.2], to: [pod.root.position.x, 1.2, pod.root.position.z], drift: [-0.03, 0, 0], fov: 40 }),
      you: () => (scene === 'ride' ? { from: [3.4, 7.4, along + 4.5], to: [0, 7, along + 15], fov: 40 } : { from: f.his({ pos: player.pos, yaw: player.yaw } as never, 9, 3.6, 4.6), to: [player.pos.x, 6.4, player.pos.z], fov: 38 }),
    },
    cues: {
      arrive: () => void sound.play('storyBuzz', { gain: 0.25, rate: 0.7 }),
      hear: () => {
        twitch = true;
        for (const [i, k] of [0.5, 0.35, 0.28].entries()) later(i * 0.7, () => sound.play('storyBuzz', { gain: k, rate: 0.7 + i * 0.12 }));
      },
      point: () => {
        pointing = true;
        sound.play('servo', { gain: 0.5, at: her.pos });
      },
      ride: () => {
        scene = 'ride';
        twitch = pointing = false;
        point = 0;
        bound.pieces.fan.rotation.set(0, 0, 0);
        along = 150;
        limit = -150;
        husks.forEach((e, i) => stand(e, { x: 0, z: 0 }, i < 2 ? Math.PI : 0));
        put();
      },
      giggle: () => void (giggle = true),
      gate: () => {
        scene = 'gate';
        giggle = false;
        frame.root.visible = next.visible = true;
        along = GATE + 60;
        limit = GATE + 60;
      },
      near: () => {
        scene = 'gate';
        frame.root.visible = next.visible = true;
        age = 0;
        along = GATE + 15;
        limit = GATE + 1.9;
      },
      red: () => {
        along = limit = GATE + 1.9;
        frame.light.color.set('#ff3a24');
        sound.play('latch', { gain: 0.9, rate: 0.5, at: { x: 0, y: 9, z: GATE } });
        quake = 'stuck';
      },
      push: () => {
        along = limit = GATE + 1.9;
        frame.light.color.set('#ff3a24');
        push = 0;
      },
      fallen: () => {
        lie();
        haul = true;
        hands.forEach(gone);
      },
      clamp: () => {
        want = 1;
        for (const t of [0.12, 0.3]) later(t, () => {
          clank(1.1, 0.55);
          bound.jolt = 1;
        });
      },
      latch: () => {
        for (const [t, r] of [[0.3, 1.5], [0.75, 1.3], [1.2, 1.7]]) later(t, () => clank(0.6, r));
      },
      jam: () => {
        for (const t of [0.25, 1.15]) later(t, () => {
          roll = 0;
          clank(0.9, 0.7);
          sparks({ x: spot.x + 0.55, y: 2.6, z: spot.z + 1.6 }, 7, 5);
        });
      },
      knock: () => {
        for (const t of [0.35, 0.75]) later(t, () => thump());
        hands.forEach((e, i) => {
          const k = i ? 1 : -1;
          stand(e, { x: spot.x + k * 13, z: spot.z + 6 }, -k * (Math.PI / 2));
          f.send(e, { x: spot.x + k * 5.2, z: spot.z + 3.2 }, 6.5);
        });
        later(1.15, () => {
          squat = 1;
          for (const e of hands) sound.play('servo', { gain: 0.5, rate: 0.8, at: e.pos });
        });
      },
      knock1: () => void later(0.2, () => thump(0.6)),
      earOff: () => {
        hands.forEach((e, i) => {
          f.halt(e);
          stand(e, { x: spot.x + (i ? 5.5 : -4.7), z: spot.z + 3 }, (i ? -1 : 1) * (Math.PI / 2));
        });
        const [half] = halves;
        squat = half.squat = halves[1].squat = 1;
        quake = 'ear';
        for (const t of [0.15, 0.6, 1.0]) {
          later(t, () => void (half.hammer = 0.8));
          later(t + 0.2, () => {
            half.hammer = -0.6;
            clank(1, 1.1);
            sparks({ x: spot.x - 1.4, y: 2.2, z: spot.z + 4.6 }, 10);
          });
        }
        later(1.24, () => {
          half.hammer = 0;
          view.shed('earL');
          c.off.earL = true;
          quake = null;
        });
      },
      mouth: () => {
        mark();
        for (const e of hands) {
          const half = halfOf(s.enemies[e.id].mech);
          later(0.5, () => void (half.hammer = 1));
          later(0.9, () => {
            half.hammer = -0.7;
            clank(1, 0.9);
          });
          later(1.1, () => void (half.hammer = 0));
        }
      },
      ready: () => void sound.play('servo', { gain: 0.7 }),
      leave: () => {
        later(0.5, () => void (squat = 0));
        later(1.1, () => hands.forEach((e, i) => {
          sound.play('servo', { gain: 0.5, rate: 0.9, at: e.pos });
          Object.assign(e, { mode: 'idle' });
          f.send(e, { x: her.pos.x + (i ? 1 : -1) * 46, z: her.pos.z - 24 }, 6, true);
        }));
      },
      spit: () => {
        roll = -1;
        pod.root.visible = true;
        pod.root.position.set(drum.pos.x, 2.6, mouth - 2);
        pod.root.visible = false;
        reelOf(s.enemies[drum.id].mech).bite = 0.9;
        later(0.9, () => {
          pod.root.visible = true;
          push = 0;
          sound.play('cannon', { gain: 0.5, rate: 0.7, at: { x: drum.pos.x, y: 2, z: mouth } });
          sparks({ x: drum.pos.x, y: 2.4, z: mouth }, 22);
        });
      },
      rattle: () => {
        rattle = true;
        pod.root.visible = true;
        for (const t of [0.15, 0.5, 1.1]) later(t, () => sound.play('thud', { gain: 0.6, rate: 1.7, at: { ...pod.root.position } }));
      },
    },
    update: (dt, now) => {
      time = now;
      age += dt;
      if (scene === 'ride') {
        along -= PACE * dt;
        // 読み終わるまで待つ人には、初めの通りへ戻して、もう一度流す
        if (along < limit) along = 150;
        put();
        // 前を行く2体と、わきをすれ違う2体。どれも、こちらを見ない
        husks.forEach((e, i) => {
          if (i < 2) Object.assign(e.pos, { x: 0, z: along - 17 - i * 15 });
          else {
            const z = along - 60 + ((age * 15 + i * 37) % 120);
            Object.assign(e, { vel: vec(0, 0, 6), yaw: 0 });
            Object.assign(e.pos, { x: i === 2 ? -11.5 : 11.5, z });
          }
        });
      } else if (scene === 'stand') {
        husks.forEach((e) => {
          e.pos.z -= PACE * dt;
          if (e.pos.z < 110) e.pos.z += 90;
          Object.assign(e.pos, { x: 0 });
        });
      } else if (scene === 'gate') {
        const was = along;
        along = Math.max(limit, along - PACE * dt);
        if (was > limit && along === limit && limit < GATE + 5) {
          // 耳と扇がつかえる
          clank(1.2, 0.6, { x: 0, y: 9, z: GATE });
          sparks({ x: 1, y: 9.3, z: GATE + 0.6 }, 16);
          sparks({ x: -2.4, y: 8.4, z: GATE + 0.6 }, 16);
          bound.jolt = 1;
        }
        put();
        husks.forEach((e, i) => {
          const z = GATE + 22 - ((age * PACE + i * 15) % 60);
          Object.assign(e, { yaw: Math.PI, vel: vec() });
          // 彼女が枠に来たあとは、先へ行った分だけを見せる
          Object.assign(e.pos, { x: 0, z: limit < GATE + 5 ? GATE - 12 - i * 13 - age * PACE : z });
        });
      }
      const plate = frame.plate.position;
      plate.x = WIDE + 2.6;
      if (push >= 0 && !after) {
        push += dt;
        // 0.5秒で板が出きり、押された機体が宙へ浮いて、となりの帯へ落ちる
        const k = Math.min(1, push / 0.42);
        plate.x = WIDE + 2.6 - k * k * (WIDE + 2.8) + Math.max(0, push - 1) * 1.6;
        const t = Math.max(0, push - 0.3);
        const u = Math.min(1, t / 0.75);
        her.pos.x = u * (NEXT + 5.4);
        her.pos.y = Math.sin(u * Math.PI) * 1.6 + u * 1;
        if (u >= 1 && roll < 0) {
          roll = 0;
          sound.slam({ x: NEXT, y: 1, z: GATE });
          sound.play('clash', { gain: 0.6, rate: 0.7, at: { x: NEXT, y: 1, z: GATE } });
          dust(NEXT, GATE + 2, 16);
          sparks({ x: NEXT, y: 1.5, z: GATE + 2 }, 30, 16);
          fx.ring({ x: NEXT, y: 0.3, z: GATE + 2 }, 18, 12, 2.4);
          bound.hatch.door.rotation.x = 0.03;
        }
      }
      if (push >= 0 && after) {
        // 吐き出された操縦席。はねて、転がって止まる
        push += dt;
        const t = Math.min(1.5, push);
        const p = pod.root.position;
        p.set(drum.pos.x - t * 1.2, Math.max(1.02, 2.6 + 6 * t - 15 * t * t, t > 0.62 ? 1.02 + Math.abs(Math.sin((t - 0.62) * 4.6)) * (1.5 - t) * 1.1 : 0), mouth - 2 + t * 7.4);
        pod.root.rotation.set(-Math.PI / 2 - (1.5 - t) * 4.2, 0.25, Math.PI + (1.5 - t) * 1.4);
      }
      if (rattle) {
        if (push < 0) {
          pod.root.position.set(drum.pos.x - 1.8, 1.02, mouth + 9.1);
          pod.root.rotation.set(-Math.PI / 2, 0.25, Math.PI);
        }
        pod.root.rotation.z = Math.PI + Math.sin(now * 38) * 0.02 * (Math.sin(now * 5) > 0.2 ? 1 : 0);
      }
      for (const h of halves) h.squat += (squat - h.squat) * Math.min(1, dt * 6);
      want = scene === 'lie' ? want : 0;
      clamp += (want - clamp) * Math.min(1, dt * 11);
      view.clamp = clamp;
      view.update(dt);
      if (quake === 'ear') bound.shake.earL = 1;
      // 扉が、開きかけて止まる
      const { door } = bound.hatch;
      if (roll >= 0 && scene === 'lie' && !after) {
        roll += dt;
        door.rotation.y = -0.17 * Math.max(0, Math.sin(Math.min(1, roll / 0.5) * Math.PI));
      } else if (scene === 'lie') door.rotation.y = 0;
      if (haul) {
        if (!after) reelOf(s.enemies[drum.id].mech).haul({ x: drum.pos.x, y: 0, z: drum.pos.z + 3.4 }, 0, 60, 0.45);
        else if (d.how !== 'win') reelOf(s.enemies[drum.id].mech).haul({ x: drum.pos.x, y: 0, z: drum.pos.z + 3.4 }, 0, 60, 0.0001);
      }
      f.update(dt, now);
      if (scene !== 'lie') {
        const { upper, parts, arms, root } = mech;
        if (giggle) upper.rotation.z = Math.sin(now * 21) * 0.018 * (Math.sin(now * 3.1) > -0.2 ? 1 : 0);
        if (twitch) {
          // 片耳ずつ、あちこちへ向ける
          const turn = (a: number) => Math.round(Math.sin(now * a) * 1.4) * 0.17;
          bound.pieces.earL.rotation.set(turn(1.9), turn(2.7), 0);
          bound.pieces.earR.rotation.set(turn(2.3), -turn(1.6), 0);
          parts.head.rotation.y = Math.sin(now * 0.9) * 0.4;
        } else if (scene !== 'gate') {
          bound.pieces.earL.rotation.set(0, 0, 0);
          bound.pieces.earR.rotation.set(0, 0, 0);
        }
        // 帯を指さす
        point += ((scene === 'stand' && pointing ? 1 : 0) - point) * Math.min(1, dt * 5);
        if (point > 0.02 && arms) {
          arms.L.shoulder.rotation.set(-1.5 * point, -0.5 * point, 0.3);
          arms.L.fore.rotation.x = -0.12;
          // 扇は肩に付いているので、腕を上げても一緒に倒れないよう戻す
          bound.pieces.fan.quaternion.copy(arms.L.shoulder.quaternion).invert();
        }
        // 耳は枠の上の桁に当たって後ろへ折れ、扇は左の柱に当たって後ろへ押される
        const hit = scene === 'gate' && push < 0 && along < GATE + 3 ? 1 : 0;
        fold += (hit - fold) * Math.min(1, dt * 14);
        if (scene === 'gate') for (const k of ['earL', 'earR', 'fan'] as const) {
          const shiver = quake === 'stuck' && push < 0 ? Math.sin(now * 47 + k.length * 2) * 0.035 : 0;
          bound.pieces[k].rotation.set(k === 'fan' ? 0 : -0.46 * fold, k === 'fan' ? -0.42 * fold : 0, shiver);
        }
        if (push >= 0) {
          const u = Math.min(1, Math.max(0, push - 0.3) / 0.75);
          root.rotation.z = -u * (Math.PI / 2);
          root.rotation.x = -u * 0.2;
        }
      }
      f.settle(dt, now);
    },
    dispose: () => {
      for (const t of wait) clearTimeout(t);
      stage.scene.remove(props);
      dispose(props);
      for (const e of husks) gone(e);
      view.lying = true;
      view.clamp = 1;
    },
  };
}
const BITE = (z: number) => z + 6.4;
