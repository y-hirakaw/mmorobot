import * as THREE from 'three';
import kanade from '../data/kanade.json';
import type { GameEvent } from '../core/events';
import type { Game } from '../core/game';
import { ghostsOf } from '../core/kanade';
import { enemyDef, partPos } from '../core/enemy';
import { toWorld, vec, type Vec3 } from '../core/math';
import { coarse, type Coarse } from './coarse';
import { CLEAR, type Fencer } from './blade';
import type { Effects } from './effects';
import { MAIN_ONLY, particleDepth } from './layers';
import type { Mech } from './mechModel';

/** 残像の色。縁と、振った刃の跡 */
export const CHOIR = { rim: '#b9ffd9', body: '#37a878', edge: '#eafff3' };
/** 一緒に攻撃する残像の立つ所（自機から見て、右と後ろ。m）。控えている時は離れ、攻撃の間は内へ寄る */
const STAND = [[6.4, -0.6], [-6.4, -0.6]];
const LEAN = 0.9;
/** 近くの敵を囲む向き（自機の側から測った角度） */
const FLANK = { turn: 1.75 };
/** 攻撃している時の濃さと、攻撃のあと消え始めるまでの秒数。控えている間は出さない */
const ALPHA = { act: 0.95, hold: 0.45 };
/** 総奏。囲む間の離れ、刃が届く所、斬り抜けた先、走り込む秒数、交わったままとどまる秒数、消える秒数 */
const RUSH = { near: kanade.finale.stand, blade: 9.5, past: 10, run: 0.13, stay: 0.12, fade: 0.2 };
/** 総奏の4人が立つ向き。前後に重ねず、左右へ開いて、自機と敵に隠れないようにする */
const SIDES = [1.0, 2.15, -2.15, -1.0];
/** 残像の姿を写し直す間隔（秒）。足元は毎コマ動くので、姿も同じ速さで写さないと、早い斬撃が細切れに見える。遅い端末では半分に落とす */
const BEAT = { usual: 1 / 60, slow: 1 / 30 };
/** 写しておく姿の数。いちばん遅れる残像の分が要る */
const KEPT = Math.ceil(Math.max(...kanade.echo.delay) / BEAT.usual) + 3;
/** 1体の面の数の上限（刃の跡も入れる）。ドットの絵柄では、これだけあれば人影と刃が読める */
const FACES = 800;
const RINGS = 64;
/** 使い回す斬り跡と輪の数 */
const POOL = { slit: 12, ring: 2 };
/** 覚える刃の跡の節の数と、いちばん太い所（m） */
const TRAIL = 12;
const EDGE = 1.5;
/** 刃の跡の濃さ。根元側と刃先側。自機の刃の跡（view/blade.ts）と同じ透け方にする */
const [THIN, FULL] = CLEAR.map((n) => n.toFixed(2));
/** これより細い斬り跡（m）は、端をぼかすと消えるので、幅いっぱいに塗る */
const HAIR = 0.6;

/** ある瞬間の姿。機体の足元を基準にした頂点をそのまま持つので、描く時に関節の計算が要らない */
interface Pose { t: number; geo: THREE.BufferGeometry; at: Float32Array; shade: Float32Array }
interface Step { t: number; pos: THREE.Vector3; yaw: number }
interface Figure { mesh: THREE.Mesh; alpha: number }
interface Flash { mesh: THREE.Mesh; u: Record<string, THREE.IUniform>; left: number; life: number; kind: 'slit' | 'ring'; alpha: number; wide: number; from: number; to: number }

const MASK = `
  if (useDepth) {
    ivec2 q = ivec2(gl_FragCoord.xy) * 2;
    if (gl_FragCoord.z > texelFetch(sceneDepth, q, 0).r) discard;
    if (behind && texelFetch(actors, q, 0).a > 0.48) discard;
  }`;
const HEAD = 'uniform sampler2D sceneDepth, actors; uniform bool useDepth, behind;';
const shared = () => ({ sceneDepth: particleDepth.map, actors: particleDepth.actors, useDepth: particleDepth.on });

/**
 * カナデの残像。自機の少し前の姿勢を写して、左右に並んで同じ攻撃をなぞる。速さのスキルの残像（view/afterimage.ts）は、
 * 通った跡に平らな1色で残る。こちらは跡ではなく並んで立つ人影で、上からの光で塗り分けた透ける体で描き、動き続ける
 */
export class Ensemble {
  private mech: Mech | null = null;
  private body: Coarse | null = null;
  private figures: Figure[] = [];
  private poses: Pose[] = [];
  private steps: Step[] = [];
  private beat = 0;
  readonly pacer = new Pacer();
  private time = 0;
  /** 攻撃してから、濃く見せておく残り秒数 */
  private busy = 0;
  /** 輪舞で体を回している残り */
  private spin = 0;
  /** 残像ごとの、敵の横へ回り込んだ割合（0〜1） */
  private readonly flank = [0, 0];
  private reach = 7;
  private finale: { at: THREE.Vector3; yaw: number; t: number } | null = null;
  private flashes: Flash[] = [];
  private tracer = 0;
  /** 輪舞の間、残像の姿を出さない残り秒数。輪の中では人影と読めないので、輪だけを見せる */
  private hush = 0;
  /** 斉射の間、敵の横へ回り込まずに並んで撃つ残り秒数 */
  private ranks = 0;
  /** 残像の輪。自分の輪が消え始めてから、外へ広がる */
  private band: { t: number; at: THREE.Vector3; from: number; to: number; f: Flash | null } | null = null;
  private readonly lens = lens();
  private readonly hoop = hoop();
  private readonly bodyMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    uniforms: { ...shared(), behind: { value: true }, alpha: { value: 0 }, rim: { value: new THREE.Color(CHOIR.rim) }, body: { value: new THREE.Color(CHOIR.body) } },
    vertexShader: `
      attribute float shade; varying float lit; varying float far;
      void main(){
        lit = shade;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        far = -mvPosition.z;
        gl_Position = projectionMatrix * mvPosition;
      }`,
    fragmentShader: `
      ${HEAD} uniform float alpha; uniform vec3 rim, body; varying float lit; varying float far;
      void main(){
        ${MASK}
        // 上からの光で3段に塗り分け、暗い段ほど透かす。細かい面の線を拾うと、遠くで模様に見えて人影と分からなくなる
        float line = lit > 0.55 ? 1.0 : lit > 0.0 ? 0.45 : 0.0;
        float a = alpha * smoothstep(6.0, 16.0, far) * (line > 0.9 ? 0.82 : line > 0.1 ? 0.62 : 0.46);
        // 2 を足した値は刃の跡の濃さ。体と同じ形に入れて、描く回数を増やさない
        if (lit > 1.5) a = alpha * smoothstep(6.0, 16.0, far) * (lit - 2.0);
        if (a < 0.02) discard;
        gl_FragColor = vec4(mix(body, rim, line) * a, a);
      }`,
  });
  private readonly cutMat = (color: string, behind: boolean, ring = false) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { ...shared(), behind: { value: behind }, color: { value: new THREE.Color(color) }, alpha: { value: 1 }, head: { value: 1 }, wide: { value: 1 }, radius: { value: 1 }, full: { value: 0 }, core: { value: 0 } },
    vertexShader: ring ? `
      uniform float head, wide, radius, full; varying float k, far, side;
      void main(){
        side = 1.0 - position.y;
        // 先頭が太く、尾は細いまま残る。走り切ると1周つながる
        k = head - position.x;
        float taper = k < 0.0 ? 0.0 : min(1.0, k * 16.0) * max(0.34, 1.0 - k * 1.5);
        taper = mix(taper, 1.0, full);
        float a = position.x * 6.28318;
        float r = radius - wide * taper * position.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(sin(a) * r, sin(a * 1.0 + 0.7) * 0.05 * radius, cos(a) * r, 1.0);
        far = gl_Position.w;
      }` : 'varying float k, far, side; void main(){ k = uv.x; side = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); far = gl_Position.w; }',
    fragmentShader: `
      ${HEAD} uniform vec3 color; uniform float alpha; ${ring ? 'uniform float full, core;' : 'uniform float wide, core;'} varying float k, far, side;
      void main(){
        ${MASK}
        // 輪は外の縁、線は芯だけを濃く残し、ほかは透かす。尾へ行くほど薄くする
        ${ring
    ? `if (k < 0.0) discard; float a = alpha * mix(${THIN}, ${FULL}, smoothstep(0.0, 0.7 - core, side)) * (1.0 + core) * mix(sqrt(max(0.0, 1.0 - k * 0.8)), 1.0, full);`
    : `float a = alpha * mix(${THIN}, ${FULL}, wide < ${HAIR.toFixed(1)} ? 1.0 : smoothstep(0.0, 0.7 - core, 1.0 - abs(side * 2.0 - 1.0))) * (1.0 + core) * (1.0 - 0.3 * k);`}
        // カメラのすぐ前を横切る分は消して、前をふさがない
        a *= ${ring ? 'mix(smoothstep(11.0, 17.0, far), smoothstep(13.0, 20.0, far), full)' : 'smoothstep(7.0, 12.0, far)'};
        gl_FragColor = vec4(mix(color, vec3(1.0), ${ring ? 'max(0.0, 1.0 - k * 9.0) * (1.0 - full)' : '0.0'}), a);
        #include <colorspace_fragment>
      }`,
  });

  constructor(private readonly scene: THREE.Scene, private readonly fx: Effects, private readonly fencer: Fencer) {}

  /** 体の向きに足す回り。輪舞の間だけ、機体がひと回りする */
  turn(dt: number): number {
    this.spin = Math.max(0, this.spin - dt);
    const k = 1 - this.spin / SPIN;
    return this.spin > 0 ? -Math.PI * 2 * (1 - (1 - k) ** 2) : 0;
  }
  clear() {
    for (const f of this.figures) f.mesh.visible = false;
    for (const f of this.flashes) f.mesh.visible = false;
    this.steps = [];
    this.beat = 0;
    this.hush = this.ranks = 0;
    this.band = null;
    this.finale = null;
    this.busy = this.spin = 0;
  }
  /** 攻撃していなくても、左右に並んだ姿を見せる（秒）。カナデになった瞬間だけ使う */
  present(seconds: number) {
    this.busy = seconds;
    // 明るい街でも体の色が残るよう、後ろを覆う重ね方にする
    this.solid(seconds > 0);
  }
  private solid(on: boolean) {
    this.bodyMat.blendEquation = on ? THREE.AddEquation : THREE.MaxEquation;
    this.bodyMat.blendDst = on ? THREE.OneMinusSrcAlphaFactor : THREE.OneFactor;
  }
  /** いま見えている体の数 */
  get count() {
    return this.figures.filter((f) => f.mesh.visible).length;
  }

  private adopt(mech: Mech) {
    for (const f of this.figures) this.scene.remove(f.mesh);
    for (const q of this.poses) q.geo.dispose();
    this.mech = mech;
    this.steps = [];
    this.body = coarse(mech, FACES, TRAIL);
    const { count, index } = this.body;
    this.poses = Array.from({ length: KEPT }, (): Pose => {
      const [at, shade] = [new Float32Array(count * 3), new Float32Array(count)];
      const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage)).setAttribute('shade', new THREE.BufferAttribute(shade, 1).setUsage(THREE.DynamicDrawUsage)).setIndex(index);
      return { t: -1, geo, at, shade };
    });
    // 左右の2体と、総奏の4体。総奏の間は左右の2体が消えるので、同時に出るのは4体まで
    this.figures = Array.from({ length: kanade.finale.cuts }, (): Figure => {
      const mesh = new THREE.Mesh(this.poses[0].geo, this.bodyMat);
      const f: Figure = { mesh, alpha: 0 };
      mesh.frustumCulled = mesh.visible = false;
      mesh.renderOrder = -1;
      mesh.layers.set(MAIN_ONLY);
      mesh.onBeforeRender = () => {
        this.bodyMat.uniforms.alpha.value = f.alpha;
        this.bodyMat.uniformsNeedUpdate = true;
      };
      this.scene.add(mesh);
      return f;
    });
  }

  /** 通った所は毎コマ、姿は間引いて覚える */
  private keep(mech: Mech, pos: Vec3, yaw: number, dt: number) {
    const s: Step = this.steps.length >= 48 ? this.steps.pop()! : { t: 0, pos: new THREE.Vector3(), yaw: 0 };
    s.t = this.time;
    s.pos.set(pos.x, pos.y, pos.z);
    s.yaw = yaw;
    this.steps.unshift(s);
    // コマの長さのわずかなゆらぎで1コマ飛ばさないよう、少し早めに写す
    if ((this.beat -= dt) > 0.002) return;
    this.beat = Math.max(0, this.beat) + (this.pacer.heavy ? BEAT.slow : BEAT.usual);
    const q = this.poses.pop()!;
    this.poses.unshift(q);
    q.t = this.time;
    const back = new THREE.Matrix4().makeRotationY(-yaw).multiply(new THREE.Matrix4().makeTranslation(-pos.x, -pos.y, -pos.z));
    this.body!.bake(mech.root, back, q.at, q.shade);
    // 刃の跡は、先の側だけを細い弧にして同じ形の中に入れる。別に描くと、描く回数が体の数だけ増える
    const { pos: trail, n } = this.fencer.ribbon;
    const show = n > 1 && !this.finale;
    const [tip, v] = [new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < TRAIL; i++) {
      const o = (this.body!.solid + i * 2) * 3;
      const k = Math.round((i / (TRAIL - 1)) * (n - 1));
      if (show) {
        tip.fromArray(trail, k * 6 + 3).applyMatrix4(back).toArray(q.at, o + 3);
        v.fromArray(trail, k * 6).applyMatrix4(back).sub(tip).clampLength(0, EDGE * (1 - i / (TRAIL - 1))).add(tip).toArray(q.at, o);
      } else q.at.fill(0, o, o + 6);
      const old = Math.sqrt(1 - i / (TRAIL - 1));
      q.shade[o / 3] = 2 + CLEAR[0] * old;
      q.shade[o / 3 + 1] = 2 + CLEAR[1] * old;
    }
    for (const k of ['position', 'shade']) q.geo.getAttribute(k).needsUpdate = true;
  }
  private at(delay: number): Step {
    return this.steps.find((f) => f.t <= this.time - delay) ?? this.steps[this.steps.length - 1];
  }
  /** 覚えた姿を、別の所に立たせる */
  private stand(f: Figure, delay: number, pos: THREE.Vector3, yaw: number, alpha: number) {
    f.alpha = alpha;
    f.mesh.visible = alpha > 0.03;
    if (!f.mesh.visible) return;
    f.mesh.geometry = (this.poses.find((q) => q.t >= 0 && q.t <= this.time - delay) ?? this.poses.filter((q) => q.t >= 0).pop() ?? this.poses[0]).geo;
    f.mesh.position.copy(pos);
    f.mesh.rotation.y = yaw;
  }

  /** 使い回しの跡を1つ取り出す。材質を毎回作ると、その場でシェーダーを組み立て直して止まることがある */
  private flash(kind: 'slit' | 'ring', color: string, life: number): Flash {
    if (!this.flashes.length) for (const k of ['slit', 'ring'] as const) for (let i = 0; i < POOL[k]; i++) {
      const mat = this.cutMat(color, false, k === 'ring');
      const mesh = new THREE.Mesh(k === 'ring' ? this.hoop : this.lens, mat);
      mesh.frustumCulled = mesh.visible = false;
      mesh.layers.set(MAIN_ONLY);
      this.scene.add(mesh);
      this.flashes.push({ mesh, u: mat.uniforms, left: 0, life: 1, kind: k, alpha: 1, wide: 1, from: 0, to: 0 });
    }
    const f = this.flashes.filter((q) => q.kind === kind).reduce((a, b) => (b.left < a.left ? b : a));
    f.left = f.life = life;
    f.u.color.value.set(color);
    f.u.alpha.value = f.alpha = 1;
    f.mesh.visible = true;
    return f;
  }
  /** 当たった所を横切る、細い斬り跡。dir は刃の進む向き。core は芯を太く濃くする分（0〜0.4） */
  slit(p: Vec3, dir: Vec3, long: number, tilt: number, life: number, color = CHOIR.edge, wide = long * 0.055, eye?: Vec3, core = 0) {
    const { mesh, ...f } = this.flash('slit', color, life);
    mesh.position.set(p.x, p.y, p.z);
    mesh.rotation.set(0, Math.atan2(dir.x, dir.z) + Math.PI / 2, 0);
    mesh.rotateZ(tilt);
    if (eye) {
      const x = new THREE.Vector3(1, 0, 0).applyQuaternion(mesh.quaternion);
      const y = new THREE.Vector3(eye.x - p.x, eye.y - p.y, eye.z - p.z).cross(x).normalize();
      mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
    }
    f.u.wide.value = wide;
    f.u.core.value = core;
    mesh.scale.set(long, wide, 1);
    mesh.userData.wide = wide;
    return f;
  }
  /** まっすぐ突き抜けた跡。from から to までの1本の線。eye（カメラ）を渡すと、どこから見ても同じ太さに見えるよう向ける */
  line(from: Vec3, to: Vec3, wide: number, life: number, color = CHOIR.edge, eye?: Vec3, core = 0) {
    const d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
    const flat = Math.hypot(d.x, d.z);
    this.slit({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, z: (from.z + to.z) / 2 }, d, Math.hypot(flat, d.y), -Math.atan2(d.y, flat), life, color, wide, eye, core);
  }
  /**
   * 輪舞。0 は自分の刃で、白い太い弧が1周を走る。1 からは残像で、自分の輪が消え始めてから、薄緑の帯が外へ広がる。
   * 残像が2体でも帯は1本にまとめ、そのぶん遠くまで広げる。何本も重ねると、画面の奥で細い線の集まりに見える
   */
  ring(p: Vec3, radius: number, n: number, yaw: number) {
    if (n) {
      if (this.band) this.band.to = radius;
      return;
    }
    const f = this.flash('ring', '#ffffff', OWN);
    // スマホの縦では、輪の縁が1ドットの線になって地面に紛れるので、太くする
    const slim = innerWidth < 560;
    f.u.core.value = slim ? 0.3 : 0;
    Object.assign(f, { wide: slim ? 5.4 : 3.4, from: radius, to: radius });
    f.u.full.value = 0;
    f.mesh.position.set(p.x, p.y + 4, p.z);
    // 右手の前から、体の回りに合わせて走り出す
    f.mesh.rotation.y = yaw - Math.PI / 2;
    this.spin = SPIN;
    this.hush = OWN + BAND;
    this.band = { t: 0, at: new THREE.Vector3(p.x, p.y, p.z), from: radius, to: 0, f: null };
  }
  private spread(dt: number) {
    const b = this.band;
    if (!b) return;
    b.t += dt;
    const k = (b.t - OWN * 0.72) / BAND;
    if (k >= 1) this.band = null;
    if (k < 0 || k >= 1 || !b.to) return;
    if (!b.f) {
      b.f = this.flash('ring', CHOIR.rim, BAND * (1 - k));
      b.f.u.full.value = 1;
      b.f.u.core.value = 0;
      b.f.u.head.value = 1;
      b.f.mesh.position.set(b.at.x, b.at.y + 2.6, b.at.z);
    }
    const { u } = b.f;
    // 帯の外の縁が、残像の刃の届く所でちょうど止まる
    u.radius.value = b.from + (b.to - b.from) * (1 - (1 - Math.min(1, k / 0.7)) ** 2) + 0.6;
    u.wide.value = 3.2 * (k < 0.7 ? 1 : 1 - ((k - 0.7) / 0.3) * 0.7);
    u.alpha.value = Math.ceil(Math.min(1, (1 - k) * 3) * 3) / 3;
  }
  /** 斉射の束。自機から3本、残像から1本ずつ、平行な線を同じ瞬間に狙った所へ伸ばす */
  bundle(game: Game, eye: Vec3, blade: boolean) {
    const { player: p, lock } = game;
    const foe = game.enemies.find((e) => e.id === lock.enemy && e.mode !== 'dead');
    const to = foe ? partPos(foe, lock.part) : toWorld(p.pos, p.yaw, vec(0, 5, 60));
    const yaw = Math.atan2(to.x - p.pos.x, to.z - p.pos.z);
    const n = game.kanade ? ghostsOf(game.kanade) : 0;
    this.ranks = 0.6;
    const far = Math.hypot(to.x - p.pos.x, to.z - p.pos.z) + 5;
    for (const [x, own] of [[-3.4, true], [0, true], [3.4, true], [-7.4, false], [7.4, false]] as const) {
      if (!own && n < (x < 0 ? 1 : 2)) continue;
      const from = toWorld(p.pos, yaw, vec(x, own ? 5.2 : 4.9, 3.5));
      // 先は少しだけ寄せる。平行に見えて、狙った部位のあたりに集まる
      const end = toWorld({ ...p.pos, y: 0 }, yaw, vec(x * 0.5, 0, far));
      this.line(from, { x: end.x, y: to.y, z: end.z }, blade ? 1 : 1.3, 0.3, own ? (blade ? '#ffffff' : '#fff3cf') : CHOIR.rim, eye, 0.2);
    }
  }
  /** 総奏の1人分の、まっすぐ突き抜けた線。i は何人めか */
  pierce(i: number, high: number) {
    const c = this.finale;
    if (!c) return;
    const a = c.yaw + SIDES[i % SIDES.length];
    const at = (d: number) => ({ x: c.at.x + Math.sin(a) * d, y: c.at.y + high, z: c.at.z + Math.cos(a) * d });
    // 外の高い所から、中心を通って、反対側の足元へ。画面では中心で交わる線に見える
    const [top, low] = [at(RUSH.near - 3), at(3 - RUSH.near)];
    this.line({ ...top, y: c.at.y + high * 2.3 }, { ...low, y: c.at.y + 0.4 }, 2.1, 0.46, i % 2 ? CHOIR.rim : CHOIR.edge, undefined, 0.35);
  }
  /** 総奏で囲む */
  gather(at: Vec3, yaw: number) {
    this.finale = { at: new THREE.Vector3(at.x, at.y, at.z), yaw, t: 0 };
  }

  /** 機体の姿勢と斬る動きが決まったあとに呼ぶ */
  update(dt: number, game: Game, mech: Mech, events: GameEvent[], shown: boolean) {
    this.time += dt;
    for (const f of this.flashes) {
      if (!f.mesh.visible) continue;
      if ((f.left -= dt) <= 0) {
        f.mesh.visible = false;
        continue;
      }
      const k = 1 - f.left / f.life;
      if (f.kind === 'ring') {
        // 残像の帯は spread が進める
        if (f.u.full.value) continue;
        // 半分の時間で1周を走り切り、すぐ細って消える
        f.u.head.value = Math.min(1.001, k / 0.55);
        f.u.alpha.value = Math.ceil(Math.min(1, (1 - k) * 3.5) * 3) / 3;
        f.u.wide.value = f.wide * Math.min(1, (1 - k) * 3);
        f.u.radius.value = f.to;
      } else {
        // 3段で細って消える
        const s = Math.ceil((1 - k) * 3) / 3;
        f.mesh.scale.y = f.mesh.userData.wide * s;
        f.u.alpha.value = 0.4 + 0.6 * s;
      }
    }
    this.spread(dt);
    this.hush = Math.max(0, this.hush - dt);
    this.ranks = Math.max(0, this.ranks - dt);
    if (!game.kanade) return;
    const n = this.finale ? 0 : ghostsOf(game.kanade);
    /** 姿を出す数。重い端末では、2体めを斬り跡だけにする */
    const bodies = this.pacer.bodies(n);
    if (!shown || game.player.down > 0) {
      for (const f of this.figures) f.mesh.visible = false;
      return;
    }
    if (!n && !this.finale && this.busy <= 0 && !this.count) {
      this.steps.length = 0;
      return;
    }
    if (mech !== this.mech) this.adopt(mech);
    if (dt <= 0) return;
    const { player } = game;
    this.keep(mech, player.pos, player.yaw, dt);
    const act = events.some((e) => e.type === 'fire' || e.type === 'swing' || (e.type === 'cast' && e.art !== 'finale' && e.art !== 'rondo') || (e.type === 'kanade' && e.cue === 'volley'));
    this.busy = act ? ALPHA.hold : Math.max(0, this.busy - dt);
    const melee = game.stats.armR.melee;
    this.reach = melee ? melee.reach * 0.8 : 8;
    const foe = game.enemies.find((e) => e.id === game.lock.enemy && e.mode !== 'dead');
    const mark = foe && partPos(foe, game.lock.part);
    if (this.finale) this.close(dt, foe ? foe.pos : null);
    else for (let i = 0; i < this.figures.length; i++) {
      const f = this.figures[i];
      const delay = kanade.echo.delay[i] ?? 0;
      const frame = this.at(delay);
      const want = i < bodies && this.busy > 0 ? ALPHA.act : 0;
      const alpha = f.mesh.visible || want ? f.alpha + (want - f.alpha) * Math.min(1, dt * (want > f.alpha ? 18 : 6)) : 0;
      if (i >= 2 || alpha < 0.03 || this.hush > 0) {
        f.mesh.visible = false;
        f.alpha = 0;
        continue;
      }
      const k = this.busy > 0 ? LEAN : 1;
      const [right, back] = STAND[i];
      let p = toWorld(vec(frame.pos.x, frame.pos.y, frame.pos.z), frame.yaw, vec(-right * k, 0, back));
      if (foe && mark) {
        // 近くで斬り合う時は、敵の左右へ回り込んで斬る。自機の横だと、画面の下で切れて人影に見えない
        const d = Math.hypot(foe.pos.x - frame.pos.x, foe.pos.z - frame.pos.z);
        const near = Math.max(0, Math.min(1, (26 - d) / 8)) * (this.busy > 0 && this.ranks <= 0 ? 1 : 0);
        this.flank[i] += (near - this.flank[i]) * Math.min(1, dt * 16);
        const size = enemyDef(foe).radius * enemyDef(foe).scale;
        const a = Math.atan2(frame.pos.x - foe.pos.x, frame.pos.z - foe.pos.z) + (i ? -1 : 1) * FLANK.turn;
        const r = size + this.reach;
        const q = { x: foe.pos.x + Math.sin(a) * r, y: frame.pos.y, z: foe.pos.z + Math.cos(a) * r };
        const w = this.flank[i];
        p = { x: p.x + (q.x - p.x) * w, y: p.y, z: p.z + (q.z - p.z) * w };
      }
      // 狙う敵があれば、そちらへ体を向ける。並んで同じ方を向くだけより、囲んで斬っているように見える
      const yaw = mark ? Math.atan2(mark.x - p.x, mark.z - p.z) : frame.yaw;
      this.stand(f, delay, new THREE.Vector3(p.x, p.y, p.z), yaw, alpha);
    }
    this.shoot(dt, events, n, mark ?? toWorld(player.pos, player.yaw, vec(0, 5, 70)));
  }

  /** 残像も撃つ。弾の代わりに細い光の粒を飛ばす。連射する武器では間引く */
  private shoot(dt: number, events: GameEvent[], n: number, to: Vec3) {
    this.tracer = Math.max(0, this.tracer - dt);
    if (this.tracer > 0 || !n || this.ranks > 0 || !events.some((e) => e.type === 'fire')) return;
    this.tracer = 0.12;
    for (let i = 0; i < n; i++) {
      const f = this.figures[i];
      if (!f?.mesh.visible) continue;
      const q = new THREE.Vector3(i % 2 ? 1.6 : -1.6, 4.9, 3).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(to.x - this.steps[0].pos.x, to.z - this.steps[0].pos.z)));
      const [right] = STAND[i];
      const p = toWorld(vec(this.steps[0].pos.x, this.steps[0].pos.y, this.steps[0].pos.z), this.steps[0].yaw, vec(-right * LEAN, 0, 0));
      const from = { x: p.x + q.x, y: p.y + q.y, z: p.z + q.z };
      const d = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) || 1;
      const v = 210;
      this.fx.sparks.emit({ ...from, size: 1.1, grow: 0.2, life: 0.07, color: CHOIR.rim });
      for (let k = 0; k < 5; k++) {
        const a = (k * 0.55) / d;
        this.fx.sparks.emit({ x: from.x + (to.x - from.x) * a, y: from.y + (to.y - from.y) * a, z: from.z + (to.z - from.z) * a, vx: ((to.x - from.x) / d) * v, vy: ((to.y - from.y) / d) * v, vz: ((to.z - from.z) / d) * v, size: 0.3 + k * 0.08, grow: 0.6, life: d / v, color: k > 2 ? CHOIR.edge : CHOIR.rim });
      }
    }
  }

  /** 総奏。四方に現れて構え、1人ずつわずかにずれて斬り抜ける */
  private close(dt: number, foe: Vec3 | null) {
    const c = this.finale!;
    const { wind, gap, cuts } = kanade.finale;
    c.t += dt;
    if (foe) c.at.set(foe.x, foe.y, foe.z);
    // 4人とも同じ瞬間に踏み込む。刃が交わった所で一瞬とどまってから、反対側へ抜ける
    const meet = wind - RUSH.run * 0.5;
    const ease = (v: number) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };
    const into = ease((c.t - meet) / RUSH.run);
    const out = ease((c.t - wind - gap * (cuts - 1) - RUSH.stay) / RUSH.run);
    const gone = Math.max(0, c.t - wind - gap * (cuts - 1) - RUSH.stay - RUSH.run * 0.4) / RUSH.fade;
    for (let i = 0; i < cuts; i++) {
      const d = RUSH.near - 1.6 * Math.min(1, c.t / wind) - (RUSH.near - 1.6 - RUSH.blade) * into - (RUSH.blade + RUSH.past) * out;
      const a = c.yaw + SIDES[i % SIDES.length];
      this.stand(this.figures[i], 0, new THREE.Vector3(c.at.x + Math.sin(a) * d, c.at.y, c.at.z + Math.cos(a) * d), a + Math.PI, Math.min(1, c.t / 0.14) * Math.max(0, 1 - gone));
    }
    if (c.t > wind + gap * cuts + RUSH.stay + RUSH.run + RUSH.fade) {
      this.finale = null;
      for (const f of this.figures) {
        f.mesh.visible = false;
        f.alpha = 0;
      }
    }
  }
}
/** 輪舞。自分の輪が出て消えるまでと、残像の帯が広がって消えるまでの秒数 */
const OWN = 0.34;
const BAND = 0.44;
/** 輪舞で1周する秒数 */
const SPIN = 0.42;
/** 2点ずつ並んだ帯の、面の並び */
const strip = (n: number) => Array.from({ length: n - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat();
/** 幅1の、両端が尖った斬り跡。高さは外から縮める */
function lens() {
  const N = 16;
  const pos: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i <= N; i++) {
    const x = (i / N) * 2 - 1;
    const y = (1 - Math.abs(x) ** 1.6) * 0.5;
    pos.push(x * 0.5, y, 0, x * 0.5, -y, 0);
    uv.push(i / N, 1, i / N, 0);
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)).setIndex(strip(N + 1));
}
/** 輪。x は1周のどこか（0〜1）、y は内側か。形は頂点の計算で決める */
function hoop() {
  const pos = Array.from({ length: RINGS + 1 }, (_, i) => [i / RINGS, 0, 0, i / RINGS, 1, 0]).flat();
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setIndex(strip(RINGS + 1));
}

/**
 * 重い端末で、2体めの残像の姿を斬り跡だけにする。画面の細かさ（view/quality.ts）が最後まで下がっても、まだ遅い時だけ。
 * 1体めは調子の手応えそのものなので、どれだけ遅くても消さない。威力も数字も変わらない
 */
export class Pacer {
  /** 2体めの姿を出していないか */
  spare = false;
  private mean = 1 / 60;
  private slow = 0;
  private fast = 0;
  /** real は実際のコマの秒数。shown は残像が出ているか、spent は画面をもうこれ以上軽くできないか */
  step(real: number, shown: boolean, spent: boolean) {
    // 読み込みや画面の切り替えで1回だけ長くなった分は数えない
    if (real <= 0 || real > 0.2) return;
    this.mean += (real - this.mean) * 0.06;
    this.slow = shown && spent && this.mean > LOAD.slow ? this.slow + real : 0;
    this.fast = this.mean < LOAD.fast ? this.fast + real : 0;
    if (this.slow > LOAD.down) this.spare = true;
    else if (this.fast > LOAD.up) this.spare = false;
  }
  /** 1秒40コマを下回っているか */
  get heavy() {
    return this.mean > 1 / 40;
  }
  bodies(n: number) {
    return this.spare ? Math.min(1, n) : n;
  }
}
/** 1コマがこれより長いと重い（1秒30コマ。上限が30コマの設定では数えないよう、少し余らせる）、これより短いと軽いとみなす秒数と、落とす、戻すまでの秒数 */
const LOAD = { slow: 1 / 29, fast: 1 / 50, down: 2, up: 20 };
