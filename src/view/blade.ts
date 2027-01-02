import * as THREE from 'three';
import { ACTOR, MAIN_ONLY, overlay, PARTICLE_DEPTH_HEAD, PARTICLE_DEPTH_TEST, particleDepth } from './layers';
import { JETS, JET_ROOT } from './jets';
import { blendArm, bothHands } from './hold';
import type { Mech } from './mechModel';
import { inks, type Hue } from './arms/hue';
import { between, bodies, during, MOVES, type Body, type MoveId } from './moves';
import { plant, type Foot } from './stance';

/** 術の刃の長さ */
const LENGTH = 7.4;
/** 振り切ってから止まるまで、そのまま残る時間、構えに戻る時間（秒） */
const SETTLE = 0.16;
const HOLD = 0.1;
const BACK = 0.34;
/** 残像が消えるまで */
const TRAIL = 0.2;
/** 銀の筋。残る時間と、刃のいちばん太い所の幅（残像の長さに対する割合）、描くのをやめる細さ、ならす回数、刃に付く側を丸める長さ */
const SILVER = { time: 0.26, wide: 0.34, thin: 0.1, smooth: 12, head: 9 };
const MAX = 60;
/** 爪の筋。残像の長さの中での、3本の根元と先 */
const NAILS = [[0.0, 0.2], [0.46, 0.68], [0.92, 1.16]];
/** 残像の濃さ。根元側と、刃先側。濃いと敵と部位が隠れる（本人「ちょっと透過できる？強すぎる気がして」） */
export const CLEAR = [0.06, 0.7];
const DOWN = new THREE.Vector3(0, -1, 0);
/** 大剣の炎。長さと太さ（m）、根元の濃さ */
const FLAME = { long: 5, wide: 0.44, opacity: 0.8 };

/**
 * 噴き出す炎1本。火が入った瞬間は橙で、力が上がると高温の青白い炎に変わる。芯には、強い噴射に出る明るい節が並ぶ。core が 1 なら中の白い芯、0 なら外の炎。
 * 根元は丸く膨らみ、先へいくほど細かくちぎれて揺れる。色は段で分けて、ドットの絵柄に合わせる。
 * 機体と同じ層では半透明にならないので、粒の層に描く。手前の物に隠れるかは自分で調べる
 */
function flame(size: typeof FLAME, clock: { value: number }, power: { value: number }, seed: number, core: 0 | 1) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { sceneDepth: particleDepth.map, useDepth: particleDepth.on, time: clock, power, seed: { value: seed }, opacity: { value: size.opacity }, size: { value: new THREE.Vector2(size.wide * (core ? 0.5 : 1), size.long * (core ? 0.62 : 1)) } },
    vertexShader: `
      uniform float time, seed; uniform vec2 size; varying vec3 at;
      void main(){
        float k = position.y;
        at = vec3(position.x, k, position.z);
        // 口のすぐ外で膨らんでから、先へ細る
        float r = size.x * (0.62 + 0.9 * k) * pow(1.0 - k, 0.6) * 1.35;
        vec3 p = vec3(position.x * r, k * size.y, position.z * r);
        p.x += sin(time * 31.0 + seed * 5.0 - k * 7.0) * 0.2 * k * k;
        p.z += sin(time * 23.0 + seed * 3.0 - k * 6.0) * 0.34 * k * k;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      ${PARTICLE_DEPTH_HEAD}
      uniform float time, seed, opacity, power; varying vec3 at;
      float rand(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.72))) * 43758.5); }
      float noise(vec3 p){
        vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        vec4 a = vec4(rand(i), rand(i + vec3(1, 0, 0)), rand(i + vec3(0, 1, 0)), rand(i + vec3(1, 1, 0)));
        vec4 b = vec4(rand(i + vec3(0, 0, 1)), rand(i + vec3(1, 0, 1)), rand(i + vec3(0, 1, 1)), rand(i + vec3(1, 1, 1)));
        vec4 m = mix(a, b, f.z); vec2 n = mix(m.xz, m.yw, f.x);
        return mix(n.x, n.y, f.y);
      }
      void main(){
        ${PARTICLE_DEPTH_TEST}
        float k = at.y;
        // 縦に伸びた模様が、口から先へ流れる
        float n = noise(vec3(at.x * 1.7, k * 4.5 - time * 13.0, at.z * 1.7) + seed * 7.0);
        // 全開では勢いが強く、口の近くはまっすぐで、先だけがちぎれる
        float heat = 1.0 - k * 1.05 + (n - 0.5) * (0.25 + k * 1.3) * mix(1.0, 0.8, power);
        float hot = smoothstep(0.46, 0.54, power - k * 0.14);
        if (heat < 0.16) discard;
        ${core
    ? `float knot = step(0.35, sin(k * 26.0 - 1.0));
        vec3 c = mix(heat > 0.45 ? vec3(1.0, 0.97, 0.84) : vec3(1.0, 0.82, 0.38), knot > 0.5 || k < 0.12 ? vec3(1.0) : vec3(0.62, 0.88, 1.0), hot);
        float a = 0.9;`
    : `vec3 warm = heat > 0.72 ? vec3(1.0, 0.7, 0.2) : heat > 0.42 ? vec3(1.0, 0.36, 0.06) : vec3(0.72, 0.12, 0.03);
        vec3 blue = heat > 0.72 ? vec3(0.42, 0.78, 1.0) : heat > 0.42 ? vec3(0.1, 0.42, 1.0) : vec3(0.16, 0.16, 0.78);
        vec3 c = mix(warm, blue, hot);
        float a = opacity * (heat > 0.42 ? 1.0 : heat > 0.27 ? 0.75 : 0.5);`}
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12, 10, true).translate(0, 0.5, 0), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3 + core;
  return mesh;
}
/** 残像の色。根元側と、刃先側 */
const TRAIL_COLOR = { choir: [[0.16, 0.55, 0.38], [0.66, 1, 0.8]], art: [[0.12, 0.4, 0.95], [0.35, 0.68, 1]], steel: [[0.62, 0.6, 0.56], [0.96, 0.93, 0.84]], silver: [[0.36, 0.46, 0.62], [0.82, 0.91, 1]], burner: [[0.16, 0.42, 1], [0.78, 0.92, 1]], heavy: [[0.75, 0.26, 0.07], [1, 0.72, 0.34]], fire: [[1, 0.3, 0.05], [1, 0.8, 0.3]], ice: [[0.3, 0.72, 0.95], [0.85, 0.98, 1]] };

export interface Stroke {
  move: MoveId;
  side: 'L' | 'R';
  color: keyof typeof TRAIL_COLOR;
  /** 握りから見た、残像の始まりと終わり */
  span: [number, number];
  /** 術の刃を腕の先に出す */
  art?: boolean;
  /** 溜めの長さ（秒）。過ぎたら振る。省くと strike を待つ */
  wind?: number;
  /** 大剣の加速器を噴かす */
  jets?: boolean;
  /** 刃の跡を引かない */
  bare?: boolean;
  /** 武器ごとの帯の色（data/hues.json）。書くと color より優先し、帯を縁の色と刃先の色の2本に塗り分ける */
  hue?: Hue | null;
  /** 重さに負けて、震えながら振る。残像は出ない */
  tired?: boolean;
}

/** 全身で斬る動きと残像。縮地の刃と近接武器で使う */
export class Fencer {
  private readonly blade = new THREE.Group();
  private state: 'off' | 'ready' | 'swing' = 'off';
  private stroke: Stroke = { move: 'rise', side: 'R', color: 'art', span: [1, 8] };
  private t = 0;
  private grown = 0;
  /** いまの体の形と、溜め始めたときの形。連続で振るとき、構えに戻らず次へつなぐ */
  private now: Body | null = null;
  private from: Body | null = null;
  /** 歩きや構えの姿勢に、斬る動きを混ぜる割合 */
  private weight = 0;
  private silver = false;
  /** 前に残像を足したときの、機体の場所と向き */
  private was: { pos: THREE.Vector3; yaw: number } | null = null;
  private trail: { a: THREE.Vector3; b: THREE.Vector3; age: number }[] = [];
  /** 大剣の峰から噴く炎と、その強さ */
  private readonly jets = new THREE.Group();
  private readonly clock = { value: 0 };
  private readonly heat = { value: 0 };
  power = 0;
  private readonly sweep: THREE.Mesh;
  private readonly pos = new Float32Array(MAX * 6 * NAILS.length);
  private readonly col = new Float32Array(MAX * 8 * NAILS.length);

  constructor(scene: THREE.Scene) {
    // 薄いひし形の刃。芯を白く、外を青くする
    const leaf = (w: number, d: number, color: string, l: number) => {
      const g = new THREE.CylinderGeometry(w, w * 0.55, l, 4, 1).rotateY(Math.PI / 4).scale(d / w, 1, 1).translate(0, -l / 2, 0);
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) if (p.getY(i) < -l * 0.99) p.setXYZ(i, p.getX(i) * 0.1, p.getY(i), p.getZ(i) * 0.1 + w * 0.5);
      return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, fog: false, side: THREE.DoubleSide }));
    };
    this.blade.add(leaf(0.46, 0.12, '#7fc4ff', LENGTH), leaf(0.24, 0.17, '#ffffff', LENGTH * 0.93));
    this.blade.traverse((o) => o.layers.set(ACTOR));
    for (const y of JETS) {
      const f = new THREE.Group();
      f.position.set(0, 0.28 - JET_ROOT, y + 0.6);
      f.add(flame(FLAME, this.clock, this.heat, y, 0), flame(FLAME, this.clock, this.heat, y, 1));
      f.traverse((o) => o.layers.set(MAIN_ONLY));
      this.jets.add(f);
    }
    this.jets.visible = false;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 4));
    const index: number[] = [];
    for (let j = 0; j < NAILS.length; j++) for (let i = j * MAX; i < (j + 1) * MAX - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(index);
    this.sweep = new THREE.Mesh(g, overlay(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: false })));
    this.sweep.frustumCulled = false;
    this.sweep.renderOrder = 2;
    // 機体と同じ層では透けないので、粒の層に描く
    this.sweep.layers.set(MAIN_ONLY);
    scene.add(this.sweep);
  }

  /** 構えたばかりの振りの、刃の跡の幅を縮める。k は残す割合で、0 なら跡を引かない */
  narrow(k: number) {
    const [a, b] = this.stroke.span;
    this.stroke = { ...this.stroke, span: [b - (b - a) * k, b], bare: k <= 0 };
  }
  /** いま引いている刃の跡。カナデの残像が写す */
  get ribbon(): { pos: Float32Array; n: number } {
    return { pos: this.pos, n: this.sweep.visible ? this.trail.length : 0 };
  }

  /** 溜める */
  ready(stroke: Stroke) {
    this.from = this.state !== 'off' && stroke.side === this.stroke.side ? this.now : null;
    if (stroke.side !== this.stroke.side) this.weight *= 0.5;
    this.state = 'ready';
    this.stroke = stroke;
    this.t = this.grown = 0;
  }
  /** 斬る。当たった瞬間に時間を止めるので、当たったときは刃が敵に届いた所から始める */
  strike(mech: Mech, hit: boolean) {
    if (this.state !== 'ready' || !mech.arms) return;
    this.state = 'swing';
    // 前の振りの筋とつなげない
    if (this.isSilver(mech)) this.trail = [];
    this.grown = 1;
    this.t = 0;
    if (hit) this.advance(mech, MOVES[this.stroke.move].time * 0.5);
  }
  /** 術の刃を構えて、踏み込んでいる途中か */
  get waiting() {
    return this.state === 'ready' && this.stroke.wind === undefined;
  }
  clear() {
    this.state = 'off';
    this.now = null;
    this.weight = 0;
    this.trail = [];
    this.blade.visible = this.sweep.visible = false;
  }

  /** いまの時刻の体の形 */
  private shape(): Body {
    const { move, side, wind } = this.stroke;
    const list = bodies(move, side);
    if (this.state === 'ready') {
      // 溜めは早めに作り、斬る直前まで少しずつ絞り続ける
      const k = Math.min(1, this.t / (Math.max(0.1, wind ?? 0.12) * 0.8));
      const p = between(this.from ?? list[0], list[0], k * k * (3 - 2 * k), Math.sin((k * Math.PI) / 2));
      if (this.stroke.tired) {
        // 持ち上がらず、切っ先と腰が震える
        const q = Math.sin(this.t * 47) * 0.5 + Math.sin(this.t * 31) * 0.5;
        p.fist.y += q * 0.1;
        p.low += q * 0.012;
        p.lean += Math.sin(this.t * 23) * 0.03;
      }
      p.chest *= 1 + 0.1 * Math.min(1, this.t / (wind ?? 0.4));
      return p;
    }
    const { time } = MOVES[move];
    if (this.t < time) {
      // 当たる瞬間に最も速い
      const k = this.t / time;
      return during(list, k < 0.5 ? 2 * k * k * (0.5 + k) : 0.5 + (1 - (2 - 2 * k) ** 1.7) / 2);
    }
    const s = 1 - (1 - Math.min(1, (this.t - time) / SETTLE)) ** 2;
    return between(list[2], list[3], s);
  }

  private pose(mech: Mech, grounded: boolean) {
    const { side } = this.stroke;
    const w = this.weight;
    const p = (this.now = this.shape());
    const { upper, lower } = mech;
    const base = upper.quaternion.clone();
    upper.rotation.y += (p.chest - upper.rotation.y) * w;
    upper.rotation.x += (p.lean - upper.rotation.x) * w;
    upper.rotation.z = p.roll * w;
    const arms = mech.arms!;
    blendArm(arms[side], arms[side].reach(p.fist, p.elbow, p.weapon), w);
    // 顔は敵に向けたままにする
    const { head } = mech.parts;
    head.rotation.y += (-p.chest * 0.8 - head.rotation.y) * w;
    head.rotation.x -= p.lean * 0.6 * w;

    const other = arms[side === 'L' ? 'R' : 'L'];
    if (other.hold === 'axe') blendArm(other, other.rest, w);
    else if (other.hold === 'sword') {
      // 斧を振る間、剣は後ろへ流しておく
      const out = side === 'L' ? -1 : 1;
      const aim = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0.45 * out, -0.18, -0.87).normalize());
      blendArm(other, other.reach(new THREE.Vector3(0.85 * out, -1.75, -0.55), new THREE.Vector3(0.5 * out, 0.2, -1), aim), w);
    } else {
      // 銃は、体がひねれても前へ向けておく
      const turn = upper.quaternion.clone().invert().multiply(base);
      other.shoulder.quaternion.premultiply(new THREE.Quaternion().slerp(turn, 0.85));
    }

    lower.rotation.y += (p.hip - lower.rotation.y) * w;
    if (grounded) plant(mech, this.feet(), p.low, w * this.footing);
  }

  /** 踏み出す足は振るたびに入れ替わる */
  private feet(): Record<'L' | 'R', Foot> {
    const { move, side } = this.stroke;
    const { step, stride } = MOVES[move];
    const front = (step === 'same') === (side === 'L') ? 'L' : 'R';
    const foot = (q: 'L' | 'R'): Foot => (q === front ? { fore: stride, out: 0.1, turn: 0.1 } : { fore: -stride * 0.95, out: 0.16, turn: 0.75 });
    return { L: foot('L'), R: foot('R') };
  }
  /** 足を踏み出した割合。溜めの後半から出る */
  private get footing() {
    if (this.state === 'swing') return 1;
    const { wind } = this.stroke;
    return wind ? Math.min(1, Math.max(0, this.t / wind - 0.35) / 0.65) : 0.6;
  }

  private isSilver(mech: Mech) {
    return mech.trail === 'silver' && this.stroke.side === 'R' && this.stroke.color === 'steel';
  }

  /** 振りを細かく進め、刃の通った跡を残す */
  private advance(mech: Mech, dt: number) {
    const n = Math.max(1, Math.ceil(dt / 0.007));
    const { x, y, z } = mech.upper.rotation;
    const { time } = MOVES[this.stroke.move];
    const [near, far] = this.stroke.span;
    const arm = mech.arms![this.stroke.side];
    // 銀の筋は長く残るので、踏み込みで進んだ分も細かく分ける。分けないと、コマの境目で段になる
    const { position: to, rotation: face } = mech.root;
    const goal = to.clone();
    const yaw = face.y;
    const slide = this.isSilver(mech) && !!this.was && this.was.pos.distanceTo(goal) < 12;
    const spin = slide ? Math.atan2(Math.sin(yaw - this.was!.yaw), Math.cos(yaw - this.was!.yaw)) : 0;
    for (let i = 0; i < n; i++) {
      if (slide) {
        const k = (i + 1) / n;
        to.lerpVectors(this.was!.pos, goal, k);
        face.y = yaw - spin * (1 - k);
      }
      this.t += dt / n;
      if (this.stroke.tired || this.stroke.bare || this.t > time + SETTLE * (this.isSilver(mech) ? 1 : 0.4)) continue;
      const p = this.shape();
      mech.upper.rotation.set(p.lean, p.chest, p.roll);
      blendArm(arm, arm.reach(p.fist, p.elbow, p.weapon), 1);
      mech.root.updateWorldMatrix(true, true);
      this.trail.unshift({ a: arm.grip.localToWorld(new THREE.Vector3(0, 0, near)), b: arm.grip.localToWorld(new THREE.Vector3(0, 0, far)), age: (dt / n) * (n - 1 - i) });
    }
    to.copy(goal);
    face.y = yaw;
    this.was = { pos: goal, yaw };
    mech.upper.rotation.set(x, y, z);
  }

  /** animateMech のあとに呼び、全身を上書きする */
  update(mech: Mech, dt: number, grounded = true) {
    if (!mech.arms) return;
    for (const s of this.trail) s.age += dt;
    const { time } = MOVES[this.stroke.move];
    if (this.state === 'swing') this.advance(mech, dt);
    else if (this.state === 'ready') {
      this.was = { pos: mech.root.position.clone(), yaw: mech.root.rotation.y };
      this.t += dt;
      this.grown = Math.min(1, this.grown + dt / 0.12);
      // 知らせが来なくても、溜めたまま固まらないようにする
      if (this.stroke.wind !== undefined && this.t > this.stroke.wind + 0.1) this.strike(mech, false);
    }
    // 術で刃に炎や氷をまとわせている間は、その色のまま
    this.silver = this.isSilver(mech);
    this.clawed = mech.trail === 'claw' && this.stroke.side === 'R';
    this.trail = this.trail.filter((s) => s.age < (this.silver ? SILVER.time : TRAIL)).slice(0, MAX);
    const rest = this.t - time - SETTLE - HOLD;
    if (this.state === 'swing' && rest > 0) {
      const k = Math.min(1, rest / BACK);
      this.weight = 1 - k * k * (3 - 2 * k);
      if (k >= 1) this.state = 'off';
    } else if (this.state !== 'off') this.weight = this.state === 'swing' ? 1 : Math.min(1, this.weight + dt / 0.11);
    const on = this.state !== 'off';
    if (on) this.pose(mech, grounded);
    else {
      this.now = null;
      this.weight = 0;
      mech.upper.rotation.z = 0;
    }
    // 振り切ったら、術の刃は根元へ縮んで消える
    const gone = this.state === 'swing' ? Math.max(0, Math.min(1, (this.t - time - SETTLE) / 0.12)) : 0;
    const size = this.grown * (1 - gone);
    this.blade.visible = on && !!this.stroke.art && size > 0.02;
    if (this.blade.visible) {
      const { grip } = mech.arms[this.stroke.side];
      if (this.blade.parent !== grip) grip.add(this.blade);
      this.blade.position.set(0, 0, 0.5);
      this.blade.quaternion.setFromUnitVectors(DOWN, new THREE.Vector3(0, 0, 1));
      this.blade.scale.set(1, size, 1);
    }
    this.burn(mech, dt, time);
    if (mech.arms.R.hold === 'great' && !this.oneHand) bothHands(mech.arms);
    this.sweep.visible = this.trail.length > 1;
    if (this.sweep.visible) this.draw();
  }

  /** 炎の強さの上限。0.45 までに抑えると、青くならず橙のまま噴く */
  most = 1;
  /** 左手で荷を抱えているので、柄に添えられない */
  oneHand = false;
  /** 溜めの後半で火が入り、振り抜くまで噴く */
  private burn(mech: Mech, dt: number, time: number) {
    const { jets, wind = 0.3 } = this.stroke;
    const want = !jets || this.state === 'off' ? 0 : this.state === 'ready' ? (this.t > wind * 0.45 ? 0.75 : 0.12) : this.t < time * 1.1 ? 1 : 0;
    this.clock.value += dt;
    this.power += (want * this.most - this.power) * (1 - Math.exp(-dt * (want > this.power ? 26 : 14)));
    this.heat.value = this.power;
    this.jets.visible = this.power > 0.04 && mech.arms!.R.hold === 'great';
    if (!this.jets.visible) return;
    const { grip } = mech.arms!.R;
    if (this.jets.parent !== grip) grip.add(this.jets);
    for (const f of this.jets.children) f.scale.set(0.7 + this.power * 0.4, this.power * (0.7 + Math.random() * 0.5), 0.7 + this.power * 0.4);
  }

  private clawed = false;
  /** 3本の筋を、残像と同じ入れ物に並べて書く。使わない所は最後の点に畳む。描く点の数を返す */
  private nails(near: number[], far: number[]): number {
    const { trail, pos } = this;
    const p = new THREE.Vector3();
    NAILS.forEach(([from, to], j) => {
      for (let i = 0; i < MAX; i++) {
        const s = trail[Math.min(i, trail.length - 1)];
        const k = Math.min(1, s.age / TRAIL);
        // 真ん中は保ち、古い所ほど両側から細くする
        const mid = (from + to) / 2;
        const half = ((to - from) / 2) * (1 - k) ** 0.7 * (i < 2 ? 0.6 : 1);
        const at = (j * MAX + i) * 6;
        p.lerpVectors(s.a, s.b, mid - half).toArray(pos, at);
        p.lerpVectors(s.a, s.b, mid + half).toArray(pos, at + 3);
        this.tint(j * MAX + i, near, far, k);
      }
    });
    return NAILS.length * MAX;
  }

  /**
   * 武器ごとの色の帯。身の側を縁の色、刃先を芯の色に塗り分け、境目を残す。
   * 透け方はほかの帯と同じで、根元ほど薄く、刃先だけを濃くする。濃さは帯の中の位置で決まる
   */
  private bands(hue: Hue): number {
    const { trail, pos } = this;
    const { deep, main, edge } = inks(hue);
    const p = new THREE.Vector3();
    NAILS.forEach((_, j) => {
      // 線を引く組は、身を1色にし、刃先との間に線を置く
      const c = (hue.line ? [main, deep, edge] : [deep, main, edge])[j];
      const [from, to] = (hue.line ? [[0, 0.58], [0.58, 0.81], [0.81, 1]] : [[0, 0.3], [0.3, 0.8], [0.8, 1]])[j];
      for (let i = 0; i < MAX; i++) {
        const s = trail[Math.min(i, trail.length - 1)];
        const k = Math.min(1, s.age / TRAIL);
        const wide = Math.max(0.01, (1 - k) * 0.65);
        const at = j * MAX + i;
        const a = (1 - k) ** 0.5;
        ([from, to] as const).forEach((t, q) => {
          p.lerpVectors(s.a, s.b, 1 - wide * (1 - t)).toArray(pos, (at * 2 + q) * 3);
          this.col.set([...c, (hue.line && j === 1 ? hue.line : CLEAR[0] + (CLEAR[1] - CLEAR[0]) * t) * a], (at * 2 + q) * 4);
        });
      }
    });
    return NAILS.length * MAX;
  }

  /** 振ったばかりの刃先は白く光り、古い所と根元側ほど透ける */
  private tint(i: number, near: number[], far: number[], k: number) {
    // 武器ごとの色は、白へ寄せすぎると分からなくなる
    const w = (1 - k) ** 2 * (this.stroke.hue ? 0.25 : 1);
    const a = (1 - k) ** 0.5;
    // 透けた所がくすんで煙に見えないように、根元側の色も刃先へ寄せる
    this.col.set([...near.map((c, j) => c + (far[j] - c) * 0.6), CLEAR[0] * a], i * 8);
    this.col.set([...far.map((c) => c + (1 - c) * w), CLEAR[1] * a], i * 8 + 4);
  }

  /** 古い所ほど細く、薄くする */
  private draw() {
    const { trail, pos } = this;
    const { hue } = this.stroke;
    const [near, far] = hue ? [inks(hue).main, inks(hue).main] : TRAIL_COLOR[this.silver ? 'silver' : this.stroke.color];
    const p = new THREE.Vector3();
    let n = trail.length;
    // コマごとに腰の高さや傾きが変わる分の段をならし、1本のなめらかな弧にする。刃に付いた先は動かさない
    const line = this.silver ? trail.map((s) => ({ a: s.a.clone(), b: s.b.clone(), age: s.age })) : trail;
    if (this.silver) for (let k = 0; k < SILVER.smooth; k++) for (let i = 1; i < n - 1; i++) for (const e of ['a', 'b'] as const) line[i][e].multiplyScalar(0.5).addScaledVector(line[i - 1][e], 0.25).addScaledVector(line[i + 1][e], 0.25);
    line.forEach((s, i) => {
      const k = s.age / (this.silver ? SILVER.time : TRAIL);
      // 銀は、刃から尾へ向けて必ず細くなる1本の弧にする。見えない細さになったら、そこで終える
      const wide = this.silver ? SILVER.wide * (1 - i / (trail.length - 1)) ** 0.8 * (1 - k) ** 0.6 * (0.3 + 0.7 * Math.sin(Math.min(1, i / SILVER.head) * Math.PI * 0.5)) : Math.max(0.01, (1 - k) * 0.65);
      if (this.silver && i > SILVER.head && wide < SILVER.thin) n = Math.min(n, i + 1);
      p.lerpVectors(s.a, s.b, 1 - wide).toArray(pos, i * 6);
      s.b.toArray(pos, i * 6 + 3);
      this.tint(i, near, far, k);
    });
    if (this.clawed) n = this.nails(near, far);
    else if (hue) n = this.bands(hue);
    const g = this.sweep.geometry;
    g.setDrawRange(0, Math.max(0, n - 1) * 6);
    g.getAttribute('position').needsUpdate = g.getAttribute('color').needsUpdate = true;
  }
}
