import * as THREE from 'three';
import { callOf, pilotType, upperDef, type UpperId } from '../core/arts';
import { addStar } from '../core/mikaboshi';
import { bothHands, poseArm } from '../view/hold';
import { rnd, type Scene } from './scene';
import mikaboshi from '../data/mikaboshi.json';

/** 力が集まる、満ちる、名前を見せる、の区切り（秒）。暗転が明けるまでの分だけ、前から始める */
const AT = { start: -0.45, burst: 1.35, name: 1.6, end: 4.1 };
/** 始めてすぐは、「はい」を押した指が当たるので飛ばさない（秒） */
const HOLD = 0.35;
/** 名前が出る間の星の並び。頭の上へ左右対称の弧に並べる（右、上、前。m） */
const ARCH = [-70, -42, -14, 14, 42, 70].map((d) => [Math.sin((d * Math.PI) / 180) * 7.2, 6.2 + Math.cos((d * Math.PI) / 180) * 7, -1]);
/** 星になる欠片の色。コロニーの塔の前にある物の色 */
const TONES = ['#8f9a90', '#d8d6c6', '#6f7f78', '#b9bcae', '#a08a68', '#5f6c66'];

/**
 * 上位タイプになった瞬間。塔の前で機体に光が集まり、弾けて、機体の光が強くなり、名前が出る。
 * 弾けたあとは、カナデなら残像が左右に並び、ミカボシなら星が浮く。どこを押しても飛ばせる
 */
export class Rite {
  active = false;
  /** 終わった時と、飛ばした時 */
  onEnd = () => {};
  private t = 0;
  private id: UpperId = 'kanade';
  private done = false;
  private readonly root = document.createElement('div');
  private readonly pillar: THREE.Mesh;
  /** 名前が出ている間、機体の後ろに立つ光の輪 */
  private readonly halo: THREE.Mesh;
  private readonly glow = new THREE.Color();
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private base: { m: THREE.MeshToonMaterial; c: THREE.Color }[] = [];

  constructor(app: HTMLElement, private readonly s: Scene) {
    this.root.className = 'rite';
    this.root.hidden = true;
    this.root.setAttribute('role', 'status');
    app.append(this.root);
    // 中は透けて、縁だけが濃い光の柱。機体を隠さない
    this.pillar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { color: { value: new THREE.Color() }, k: { value: 0 } },
      vertexShader: 'varying float y, edge; void main(){ y = position.y; vec4 p = modelViewMatrix * vec4(position, 1.0); edge = 1.0 - abs(normalize(normalMatrix * normal).z); gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform vec3 color; uniform float k; varying float y, edge; void main(){ gl_FragColor = vec4(color, k * (0.1 + 0.75 * pow(edge, 3.0)) * pow(1.0 - y, 1.4)); }',
    }));
    this.pillar.visible = this.pillar.frustumCulled = false;
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { color: { value: new THREE.Color() }, k: { value: 0 }, turn: { value: 0 } },
      vertexShader: 'varying vec2 at; void main(){ at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 color; uniform float k, turn; varying vec2 at;
        void main(){
          float r = length(at);
          float a = atan(at.y, at.x) + turn;
          // 中の淡い光、細い輪、外へ伸びる筋。どれも縁をはっきり切り、ドットの絵柄に合わせる
          float ray = step(0.5, fract(a * 2.5465)) * smoothstep(1.0, 0.74, r) * step(0.74, r);
          float hoop = step(0.66, r) * step(r, 0.71);
          float v = max(max((1.0 - smoothstep(0.1, 0.66, r)) * 0.55, hoop), ray * 0.55);
          if (v < 0.03) discard;
          gl_FragColor = vec4(mix(color, vec3(1.0), hoop * 0.6), v * k);
          #include <colorspace_fragment>
        }`,
    }));
    this.halo.visible = false;
    s.stage.scene.add(this.pillar, this.halo);
    const skip = (e: Event) => {
      if (!this.active) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (!(e instanceof KeyboardEvent && e.repeat) && this.t > AT.start + HOLD) this.finish();
    };
    addEventListener('keydown', skip, true);
    this.root.addEventListener('pointerdown', skip);
  }

  start(id: UpperId) {
    const { s } = this;
    const { inv } = s.game;
    Object.assign(this, { active: true, t: AT.start, id, done: false });
    const { glow } = pilotType(inv.type);
    this.glow.set(glow);
    (this.pillar.material as THREE.ShaderMaterial).uniforms.color.value.set(glow);
    (this.halo.material as THREE.ShaderMaterial).uniforms.color.value.set(glow);
    this.root.style.setProperty('--c', glow);
    this.root.innerHTML = `<p><b>${upperDef(id).name}</b><small>${pilotType(inv.type).name}の上位タイプ</small></p><u>押すと飛ばす</u>`;
    this.root.className = 'rite';
    this.root.hidden = false;
    document.body.classList.add('in-rite');
    s.stage.crowd(false);
    this.base = [...new Set(Object.values(s.mech.materials))].map((m) => ({ m, c: m.emissive.clone() }));
    s.sound.play(id === 'kanade' ? 'kanadeGather' : 'starPress', { gain: 1, rate: 0.8 });
  }

  /** カメラを決めたあとに毎コマ呼ぶ。カメラも、ここで置き直す */
  frame(dt: number, cam: THREE.PerspectiveCamera) {
    if (!this.active) return;
    const { s, t } = this;
    const { fx, rig, player } = s;
    this.t += dt;
    const p = player.pos;
    if (t < AT.burst) {
      // 足元と周りから、光の粒が機体へ吸い込まれる。だんだん速く、多くする
      const k = Math.max(0, t) / AT.burst;
      for (let i = 0; i < 2 + k * 7; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 7 + Math.random() * 8;
        const life = 0.55 - 0.25 * k;
        const y = Math.random() * 3;
        fx.sparks.emit({ x: p.x + Math.sin(a) * r, y: p.y + y, z: p.z + Math.cos(a) * r, vx: (-Math.sin(a) * r) / life, vy: (4.6 - y) / life, vz: (-Math.cos(a) * r) / life, size: 0.34 + 0.3 * k, grow: 0.2, life, color: i % 3 ? this.tint : '#ffffff' });
      }
      s.mech.crouchVel += dt * 26 * k;
      rig.shake(0.1 + 0.2 * k);
      this.light(k * k * 0.5);
    } else if (!this.done) this.burst();
    else this.light(0.16 + 0.05 * Math.sin(t * 7) + 0.8 * Math.exp(-(t - AT.burst) * 2.2));
    const open = Math.max(0, t - AT.burst);
    const wide = 1 - Math.exp(-open * 9);
    this.pillar.visible = this.done && open < 1.3;
    this.pillar.position.set(p.x, p.y, p.z);
    this.pillar.scale.set(3 + 3.2 * wide, 46, 3 + 3.2 * wide);
    (this.pillar.material as THREE.ShaderMaterial).uniforms.k.value = Math.max(0, 1 - open / 1.3) ** 1.6;
    if (this.done && t < AT.end && Math.random() < 0.7) s.mote(2);
    this.film(cam, open);
    this.back(cam, open);
    if (t >= AT.name) this.root.classList.add('named');
    if (t >= AT.end) this.finish();
  }
  /** 機体の後ろの光と、星の光の玉。カメラを決めたあとに置く */
  private back(cam: THREE.PerspectiveCamera, open: number) {
    const { s, halo } = this;
    halo.visible = this.done;
    const p = s.player.pos;
    const u = (halo.material as THREE.ShaderMaterial).uniforms;
    u.k.value = Math.min(1, open * 4);
    u.turn.value = this.calm ? 0 : open * 0.35;
    halo.scale.setScalar(8.2 * (1 - 0.35 * Math.exp(-open * 6)));
    // 機体のすぐ後ろで、カメラへ向ける
    const away = new THREE.Vector3(p.x - cam.position.x, 0, p.z - cam.position.z).normalize();
    halo.position.set(p.x + away.x * 3.4, p.y + 6.6, p.z + away.z * 3.4);
    halo.quaternion.copy(cam.quaternion);
    if (this.id !== 'mikaboshi' || !this.done) return;
    for (const star of s.game.mikaboshi!.stars) {
      const at = s.stars!.at(star.id);
      if (!at) continue;
      s.fx.sparks.emit({ x: at.x, y: at.y, z: at.z, size: 3, grow: 0.2, life: 0.07, color: '#b98cff' });
      if (Math.random() < 0.5) s.fx.sparks.emit({ x: at.x, y: at.y, z: at.z, vx: rnd(5), vy: rnd(5), vz: rnd(5), size: 0.5, grow: 0.1, life: 0.4, color: '#ffffff' });
    }
  }
  /** 胸を張って見上げ、カナデは右手の得物を、ミカボシは左手を空へ上げる。歩きの形を決めたあとに呼ぶ */
  pose(mech: Scene['mech']) {
    if (!this.active || !this.done) return;
    const q = Math.min(1, Math.max(0, (this.t - AT.burst) / 0.45));
    const k = q * q * (3 - 2 * q);
    mech.parts.head.rotation.x -= 0.34 * k;
    mech.upper.rotation.x -= 0.1 * k;
    if (!mech.arms) return;
    const great = mech.arms.R.hold === 'great';
    const side = great || this.id === 'kanade' ? 'R' : 'L';
    poseArm(mech.arms[side], k, (side === 'R' ? -1.25 : -1.5) * k);
    // 素手は、ひじを伸ばして星へ差し出す。曲げたままだと、手を振って見える
    if (side === 'L') {
      mech.arms.L.fore.rotation.x *= 1 - 0.75 * k;
      mech.arms.L.shoulder.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.95 * k));
    }
    if (great) bothHands(mech.arms);
  }
  private get tint() {
    return `#${this.glow.getHexString()}`;
  }

  /** 弾ける */
  private burst() {
    const { s, id } = this;
    const { fx, rig, sound, player: { pos: p }, game } = s;
    this.done = true;
    rig.shake(0.7);
    s.mech.crouchVel -= 9;
    fx.ring(p, 26, 30, 2.4, '#b9bcae');
    for (let i = 0; i < 110; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 8 + Math.random() * 22;
      fx.sparks.emit({ x: p.x, y: p.y + 2 + Math.random() * 5, z: p.z, vx: Math.sin(a) * v, vy: 4 + Math.random() * 24, vz: Math.cos(a) * v, size: 0.4 + Math.random() * 0.5, grow: 0.2, life: 0.5 + Math.random() * 0.8, color: i % 3 ? this.tint : '#ffffff', gravity: 16, drag: 1.2 });
    }
    sound.play('blast', { gain: 0.7, rate: 0.75 });
    if (id === 'kanade') {
      sound.play('kanadeStep', { gain: 0.8, rate: 0.9, steady: true });
      // 残像が2体付く調子にして、並んで立つ姿を見せる
      Object.assign(game.kanade!, { tempo: 100, hold: AT.end });
      s.ensemble!.present(AT.end - AT.burst - 0.5);
    } else {
      sound.play('starForm', { gain: 1, rate: 0.9 });
      const m = game.mikaboshi!;
      s.stars!.present(ARCH);
      TONES.slice(0, mikaboshi.stars).forEach((tone, i) => {
        // カメラの前をふさがないよう、機体の横から後ろにかけて出す
        const a = s.player.yaw + Math.PI + ((i + 0.5) / TONES.length - 0.5) * 2.2;
        const at = { x: p.x + Math.sin(a) * 8, y: p.y + 4 + rnd(0.6), z: p.z + Math.cos(a) * 8 };
        const star = addStar(m, 1.6 - i * 0.16, tone, at, []);
        s.stars!.born(star.id, star.weight, tone, at, 0.02 + i * 0.05, 0.12);
      });
    }
  }

  /** 機体の内から光が漏れる */
  private light(k: number) {
    for (const { m, c } of this.base) m.emissive.copy(c).lerp(this.glow, Math.min(0.75, k));
  }

  /** 正面の低い所から寄り、弾けた瞬間に引いて見上げる。縦の画面では、左右の残像が入るまで下がる */
  private film(cam: THREE.PerspectiveCamera, open: number) {
    const { pos: p, yaw } = this.s.player;
    const tall = innerWidth < innerHeight;
    const near = (tall ? 21 : 15) - (Math.max(0, this.t) / AT.burst) * (this.calm ? 0 : 3);
    const far = tall ? 33 : 24;
    const k = this.done ? 1 - Math.exp(-open * (this.calm ? 30 : 7)) : 0;
    const d = near + (far - near) * k;
    const a = yaw + 0.42 - 0.5 * k - open * 0.03;
    // 揺れは、いつものカメラが足した傾きを借りる
    const jolt = this.calm ? 0 : cam.rotation.z;
    cam.position.set(p.x + Math.sin(a) * d, p.y + 1.6 + 1.3 * k, p.z + Math.cos(a) * d);
    cam.lookAt(p.x, p.y + 4.6 + (tall ? 0.8 : 0.5) * k, p.z);
    cam.rotateZ(jolt * 0.5);
    cam.fov = tall ? 46 : 42;
    cam.updateProjectionMatrix();
  }

  private finish() {
    this.halo.visible = false;
    const { s } = this;
    if (!this.done) this.burst();
    this.active = false;
    this.pillar.visible = false;
    this.root.hidden = true;
    for (const { m, c } of this.base) m.emissive.copy(c);
    document.body.classList.remove('in-rite');
    s.stage.crowd(true);
    // 見せるために付けた調子と星は、持ったまま狩りに出さない
    const { game } = s;
    if (game.kanade) Object.assign(game.kanade, { tempo: 0, hold: 0 });
    if (game.mikaboshi) game.mikaboshi.stars = [];
    s.ensemble?.present(0);
    s.ensemble?.clear();
    s.stars?.present(null);
    s.stars?.clear();
    s.hud.call(callOf(game.inv), `Lv ${game.inv.arts.level}`);
    this.onEnd();
  }
}
