import './style.css';
import * as THREE from 'three';
import playerCfg from './data/player.json';
import mechs from './data/mechs.json';
import type { GameEvent } from './core/events';
import { createPlayer, stepPlayer } from './core/player';
import { createWorld } from './core/world';
import { Controls } from './input/controls';
import { Hud } from './ui/hud';
import { CameraRig } from './view/cameraRig';
import { buildMech } from './view/mechModel';
import { animateMech } from './view/mechMotion';
import { Particles } from './view/particles';
import { createStage } from './view/stage';

const app = document.getElementById('app')!;
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
app.append(renderer.domElement);
document.body.classList.toggle('uses-touch', matchMedia('(pointer: coarse)').matches);

const world = createWorld();
const player = createPlayer();
const stage = createStage(world);
const rig = new CameraRig(stage.scene);
const mech = buildMech(mechs.player);
const smoke = new Particles(700, false);
const sparks = new Particles(900, true);
stage.scene.add(mech.root, smoke.points, sparks.points);

const controls = new Controls(app);
const hud = new Hud(app);
const toggleView = () => {
  rig.mode = rig.mode === 'chase' ? 'cockpit' : 'chase';
};
controls.onView = hud.onView = toggleView;
controls.onFirstInput = () => {
  setTimeout(() => app.querySelectorAll('.help').forEach((h) => h.classList.add('gone')), 9000);
  controls.onFirstInput = () => {};
};

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();

const rnd = (a: number) => (Math.random() - 0.5) * 2 * a;
function dust(n: number, spread: number, size: number) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    smoke.emit({
      x: player.pos.x + Math.sin(a) * 1.5, y: player.pos.y + 0.5, z: player.pos.z + Math.cos(a) * 1.5,
      vx: Math.sin(a) * spread, vy: 1 + Math.random() * 3, vz: Math.cos(a) * spread,
      size: size * (0.6 + Math.random()), grow: 2.4, life: 0.6 + Math.random() * 0.6, color: '#b39d6c', alpha: 0.5, drag: 3,
    });
  }
}

const tmp = new THREE.Vector3();
function thrusters() {
  const power = player.dashTime > 0 ? 3 : player.boosting ? 1 : 0;
  if (power === 0 && !player.rising) return;
  for (const n of mech.nozzles) {
    n.getWorldPosition(tmp);
    const down = player.rising ? -26 : -5;
    const back = power * -9;
    for (let i = 0; i < 1 + power; i++) {
      sparks.emit({
        x: tmp.x + rnd(0.2), y: tmp.y + rnd(0.2), z: tmp.z + rnd(0.2),
        vx: player.vel.x * 0.75 + Math.sin(player.yaw) * back + rnd(2),
        vy: player.vel.y + down + rnd(2),
        vz: player.vel.z * 0.75 + Math.cos(player.yaw) * back + rnd(2),
        size: 1.1 + power * 0.25, grow: 0.2, life: 0.12 + Math.random() * 0.12, color: i % 2 ? '#7ff2d8' : '#fff3c4',
      });
    }
  }
  if (player.grounded && player.boosting && Math.random() < 0.6) dust(1, 4, 1.8);
}

function handle(e: GameEvent) {
  switch (e.type) {
    case 'dash':
      rig.kickFov(13);
      rig.shake(0.22);
      if (player.grounded) dust(12, 13, 2.2);
      break;
    case 'land':
      rig.punch(4 + e.impact * 17);
      rig.shake(e.impact * 0.75);
      mech.crouchVel += 6 + e.impact * 15;
      dust(8 + Math.round(e.impact * 24), 8 + e.impact * 16, 2.4);
      break;
    case 'overheat':
      break;
  }
}

let last = performance.now();
let time = 0;
function frame(now: number) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  time += dt;

  const events: GameEvent[] = [];
  stepPlayer(player, controls.read(dt), dt, world, events);
  events.forEach(handle);

  mech.root.visible = rig.mode === 'chase';
  mech.root.position.set(player.pos.x, player.pos.y, player.pos.z);
  mech.root.rotation.order = 'YXZ';
  mech.root.rotation.y = player.yaw;
  const s = Math.sin(player.yaw);
  const c = Math.cos(player.yaw);
  const stepped = animateMech(mech, {
    forward: player.vel.x * s + player.vel.z * c,
    right: -player.vel.x * c + player.vel.z * s,
    walkSpeed: playerCfg.walkSpeed,
    grounded: player.grounded,
    boosting: player.boosting,
    pitch: player.pitch,
  }, dt);
  if (stepped) {
    rig.punch(0.9);
    dust(2, 3, 1.4);
  }
  mech.root.updateWorldMatrix(true, true);
  thrusters();

  rig.update(player, world, dt, time);
  const h = renderer.domElement.height;
  smoke.update(dt, h);
  sparks.update(dt, h);
  stage.update(rig.camera.position, time);
  hud.update(player);
  renderer.render(stage.scene, rig.camera);
}
renderer.setAnimationLoop(frame);
