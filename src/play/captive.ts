import * as THREE from 'three';
import { BOUTS, type Duel } from '../core/story';
import { CAPTIVE_PARTS, nextOff, type CaptivePart } from '../core/unpick';
import { Bound, buildClamps } from '../view/captive';
import { dispose } from '../view/debris';
import { halfOf } from '../view/foes/halfling';
import { reelOf } from '../view/foes/reeler';
import { asActor, MAIN_ONLY, overlay } from '../view/layers';
import type { Mech } from '../view/mechModel';
import { armor, axle, solid, toon } from '../view/shapes';
import { raised } from '../view/yard';
import { rnd, type Scene } from './scene';

/** 外れた部位が、帯の上を先に流れていく速さ（m/秒） */
const DRIFT = 3.4;
/** 口のある所。帯繰りから何m手前か */
const MOUTH = 6;
/** 床の帯の、上の面 */
const TOP = 0.15;

interface Loose { o: THREE.Object3D; age: number; side: number; from: THREE.Vector3; yaw: number; low: number }
const box = new THREE.Box3();

/** 合わない物として集められた部品。曲がった腕、長すぎる脚、ふくらんだ胴。彼女と同じ帯に載って、先に口へ入っていく */
function misfits(): THREE.Mesh[] {
  const [A, B, C, D] = ['#46544c', '#7f8f76', '#27332c', '#6f5a3c'];
  const mat = toon();
  const forms = [
    // 途中で折れた腕
    [armor(D, 1.1, 1.0, 3.0, 0, 0.5, 0), armor(D, 2.4, 0.9, 1.0, 0.9, 0.5, 1.7), armor(C, 1.3, 1.2, 0.5, 0, 0.55, -1.2)],
    // 長すぎる脚
    [armor(A, 0.9, 0.8, 7.2, 0, 0.45, 0), armor(B, 0.5, 0.5, 3.4, 0, 0.55, 4.2), armor(C, 1.8, 0.7, 1.4, 0, 0.4, -3.7)],
    // ふくらんだ胴
    [armor(A, 4.2, 2.4, 3.4, 0, 1.2, 0, 0.7), armor(B, 4.6, 0.5, 3.8, 0, 1.1, 0), axle(C, 0.5, 5.2, 0, 1.3, 0)],
    [armor(D, 2.9, 0.9, 1.9, 0, 0.5, 0), armor(C, 0.7, 0.7, 4.4, 0.7, 0.4, 0.6)],
  ];
  return forms.map((g) => asActor(solid(g, mat)));
}
/** 彼女の体の真ん中から見た、部品の置き場 [横, 前後, 向き, 形] */
const PLACES: [number, number, number, number][] = [[-1.7, -7.6, 0.5, 0], [1.8, -10.5, 0.1, 1], [-1.2, -13.6, 0.25, 2], [1.9, -18, 2.2, 3], [-1.6, -20.5, 1.2, 0], [0.9, -25, 0.3, 2], [-1.5, -31, 0.1, 1]];

function halo(): THREE.Mesh {
  const [w, l] = [3.9, 7.8];
  const out = new THREE.Shape([[-w, -l + 1.4], [-w + 1.4, -l], [w - 1.4, -l], [w, -l + 1.4], [w, l - 1.4], [w - 1.4, l], [-w + 1.4, l], [-w, l - 1.4]].map(([x, y]) => new THREE.Vector2(x, y)));
  const k = 0.76;
  out.holes.push(new THREE.Path(out.getPoints().map((p) => new THREE.Vector2(p.x * k, p.y * (1 - (1 - k) * (w / l)))).reverse()));
  const m = new THREE.Mesh(new THREE.ShapeGeometry(out).rotateX(-Math.PI / 2), overlay(new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, depthWrite: false, fog: false })));
  m.position.y = 0.14;
  m.layers.set(MAIN_ONLY);
  return m;
}

/** 動けないヒナノの機体を、戦いと話の両方で見せる。状態は core/unpick.ts が持つ */
export class CaptiveView {
  readonly bound: Bound;
  readonly clamps = buildClamps();
  /** 留め具の閉じ具合。話の中で起こす */
  clamp = 1;
  /** 話の中で、自分の好きな姿勢を取らせている間は false */
  lying = true;
  /** 帯を流すか。止めると、帯を出したまま止まる */
  flowing = true;
  private readonly junk: THREE.Mesh[];
  private readonly loose: Loose[] = [];
  /** 戦いの間、彼女の機体を囲む帯の上の光。遠くからでも居場所が分かる */
  private readonly halo = halo();
  private readonly hold = new THREE.Group();
  private time = 0;
  private beat = 1;

  constructor(private readonly s: Scene, readonly d: Duel, readonly mech: Mech) {
    this.bound = new Bound(mech);
    const forms = misfits();
    this.junk = PLACES.map(([, , yaw, k]) => {
      const m = new THREE.Mesh(forms[k].geometry, forms[k].material);
      m.castShadow = m.receiveShadow = true;
      m.rotation.y = yaw;
      return asActor(m);
    });
    this.hold.add(this.clamps.root, this.halo, ...this.junk);
    s.stage.scene.add(this.hold);
    // 敵の見た目（enemyView）が毎コマ呼ぶ所で、寝た姿勢に替える。立っている間は、人の乗る機体の動きのまま
    const stand = mech.walk!;
    const pose: Mech['walk'] = (m, motion, dt) => {
      if (this.lying) {
        this.bound.lay({ x: this.her.pos.x, y: TOP, z: this.her.pos.z }, this.her.yaw, dt);
        return false;
      }
      const stepped = stand(m, motion, dt);
      mech.walk = pose;
      return stepped;
    };
    mech.walk = pose;
  }
  get her() {
    return this.s.game.enemies[this.d.captive!.id];
  }
  private get reel() {
    return BOUTS[this.d.bout].captive!.reel;
  }

  /** 部位が外れて、帯へ転がる */
  shed(part: CaptivePart) {
    const o = this.bound.take(part, this.s.stage.scene);
    if (!o) return;
    const { fx, sound, debris, rig } = this.s;
    // 部位の原点は付け根の外にあることがあるので、見た目の真ん中を軸にした入れ物で運ぶ
    const c = box.setFromObject(o).getCenter(new THREE.Vector3());
    const wrap = new THREE.Group();
    wrap.position.copy(c);
    this.s.stage.scene.add(wrap);
    wrap.attach(o);
    fx.light({ ...c }, 4);
    sound.play('breakOff', { gain: 0.7, rate: 1.25, at: { ...c } });
    sound.play('latch', { gain: 1.1, rate: 0.55, at: { ...c } });
    debris.chips({ ...c }, { x: 0, y: -1, z: 0 }, part === 'fan' || part.startsWith('ear') ? '#edb431' : '#39405a', 4, 0.7);
    for (let i = 0; i < 26; i++) fx.sparks.emit({ x: c.x + rnd(0.8), y: c.y, z: c.z + rnd(0.8), vx: rnd(12), vy: 4 + Math.random() * 11, vz: rnd(12), size: 0.6, grow: 0.3, life: 0.5, color: i % 3 ? '#ffd34d' : '#fff6d8', gravity: 30 });
    rig.shake(0.12);
    // 左右の端へ寄せて、彼女の体のわきを通す
    const left = part.endsWith('L') || part === 'fan';
    this.loose.push({ o: wrap, age: 0, side: this.her.pos.x + (left ? -2.8 : 2.8), from: c, yaw: left ? -0.5 : 0.5, low: Math.max(0.3, c.y - box.min.y) });
  }

  private flow(dt: number) {
    const mouth = this.reel[1] + MOUTH;
    for (const l of [...this.loose]) {
      l.age += dt;
      // 小さく跳ねて、帯の面へ落ち、寝たまま口へ流れる
      const up = Math.min(1, l.age / 0.7);
      const lie = TOP + l.low;
      l.o.position.x += (l.side - l.o.position.x) * Math.min(1, dt * 6);
      l.o.position.y = Math.max(lie, l.from.y + (lie - l.from.y) * up * up + Math.sin(up * Math.PI) * 1.3);
      l.o.rotation.y = l.yaw * up;
      if (up >= 1 && this.flowing) l.o.position.z -= DRIFT * dt;
      if (l.o.position.z > mouth) continue;
      // 口に入って、砕かれる
      const p = l.o.position;
      this.s.sound.play('latch', { gain: 0.9, rate: 0.4, at: { ...p } });
      for (let i = 0; i < 18; i++) this.s.fx.sparks.emit({ x: p.x + rnd(1), y: 1.4, z: p.z, vx: rnd(9), vy: 3 + Math.random() * 9, vz: 4 + rnd(6), size: 0.6, grow: 0.3, life: 0.4, color: i % 2 ? '#ffb347' : '#fff6d8', gravity: 30 });
      l.o.removeFromParent();
      this.loose.splice(this.loose.indexOf(l), 1);
    }
  }

  update(dt: number) {
    const { d, bound, her } = this;
    const c = d.captive!;
    // 話をとばしたときなど、見せずに外れた分をそろえる
    for (const k of CAPTIVE_PARTS) if (c.off[k]) bound.drop(k);
    for (const k of CAPTIVE_PARTS) bound.shake[k] = 0;
    if (d.phase === 'fight' && !d.how) for (const h of c.hands) {
      const n = nextOff(d, h);
      if (n && h.wait <= 0) bound.shake[n.part] = n.left < 6 ? 1 : 0.25;
    }
    this.hold.visible = this.lying;
    this.hold.position.set(her.pos.x, TOP, her.pos.z);
    this.clamps.set(this.clamp);
    const mouth = this.reel[1] + MOUTH;
    this.junk.forEach((m, i) => {
      const [x, z] = PLACES[i];
      m.position.set(x, 0, z);
      m.visible = her.pos.z + z > mouth;
    });
    Object.assign(raised, { x: her.pos.x, z: her.pos.z, r: 34 });
    // 遠くで、たたいて、留める音。話の終わりに、彼女が「ずっと響いてた」と言う音
    if (d.phase === 'fight' && !d.how && (this.beat -= dt) <= 0) {
      this.beat = 2.9;
      for (const [t, id, gain, rate] of [[0, 'thud', 0.34, 0.7], [0.42, 'thud', 0.3, 0.72], [0.95, 'latch', 0.24, 0.5], [1.2, 'latch', 0.2, 0.52]] as const) this.s.clock.after(t, () => this.s.sound.play(id, { gain, rate }));
    }
    this.halo.visible = d.phase === 'fight' && !c.bitten;
    (this.halo.material as THREE.MeshBasicMaterial).opacity = 0.78 + Math.sin((this.time += dt) * 3.4) * 0.2;
    // 外されるほど、通信の像が荒れる。右の耳が無くなると、彼女には外の音が届かず、像もひときわ悪くなる
    const lost = CAPTIVE_PARTS.filter((k) => c.off[k]).length - 1;
    if (this.s.hud.comm) this.s.hud.comm.rough = d.phase === 'fight' && !d.how ? Math.min(0.8, lost * 0.1 + (c.off.earR ? 0.15 : 0)) : 0;
    this.flow(dt);
    for (const h of c.hands) {
      const e = this.s.game.enemies[h.foe];
      if (d.phase === 'fight') halfOf(this.s.enemies[h.foe].mech).squat = (e.mem.low ?? 0) / 1.35;
    }
    const reel = reelOf(this.s.enemies[c.drum].mech);
    if (!this.flowing || c.drumTorn) reel.freeze();
  }

  /** 口がくわえた。機体を隠して、火花を散らす */
  bite() {
    const { s } = this;
    const at = { x: this.her.pos.x, y: 2, z: this.reel[1] + MOUTH };
    reelOf(s.enemies[this.d.captive!.drum].mech).bite = 0.6;
    s.sound.slam(at);
    s.sound.play('clash', { gain: 0.8, rate: 0.6, at });
    s.rig.shake(0.5);
    for (let i = 0; i < 46; i++) s.fx.sparks.emit({ x: at.x + rnd(3), y: 1 + Math.random() * 3, z: at.z + rnd(2), vx: rnd(18), vy: 4 + Math.random() * 14, vz: rnd(14), size: 0.8, grow: 0.3, life: 0.5, color: i % 2 ? '#ffb347' : '#fff6d8', gravity: 34 });
    this.hide();
  }
  hide() {
    this.mech.upper.visible = this.mech.lower.visible = false;
    this.clamp = 0;
  }

  dispose() {
    raised.r = 0;
    if (this.s.hud.comm) this.s.hud.comm.rough = 0;
    for (const l of this.loose) {
      l.o.removeFromParent();
      dispose(l.o);
    }
    this.hold.removeFromParent();
    dispose(this.hold);
  }
}

let now: CaptiveView | null = null;
/** いまの戦いの、ヒナノの機体。無ければ作り、戦いが終わっていれば片付ける */
export function captiveOf(s: Scene): CaptiveView | null {
  const d = s.game.duel;
  const mech = d?.captive ? s.enemies[d.captive.id]?.mech : undefined;
  if (now && (now.d !== d || now.mech !== mech)) {
    now.dispose();
    now = null;
  }
  if (!now && d?.captive && mech) now = new CaptiveView(s, d, mech);
  return now;
}
