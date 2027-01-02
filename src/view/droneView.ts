import * as THREE from 'three';
import { cratesOf } from '../core/crates';
import cfg from '../data/drone.json';
import { enemyDef } from '../core/enemy';
import { outdone } from '../core/storage';
import { isLair } from '../core/world';
import { PLACE_COLOR } from './lootView';
import type { Game } from '../core/game';
import { damp } from '../core/math';
import { ACTOR, GLOW, MARKS, maskOf } from './layers';

const MAX_DOTS = 160;
const matrix = new THREE.Matrix4();
const scaleV = new THREE.Vector3();
const tint = new THREE.Color();

/** 上空から見下ろした補助画面。粗い解像度と低いコマ数で描き、主画面の上に重ねる */
export class DroneView {
  private readonly cam = new THREE.PerspectiveCamera(cfg.fov, 1, 10, 900);
  private readonly target: THREE.WebGLRenderTarget;
  private readonly screen = new THREE.Scene();
  private readonly flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly mat: THREE.ShaderMaterial;
  private readonly marks: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  private readonly self: THREE.Mesh;
  private readonly markGeo: THREE.BufferGeometry;
  private readonly at = new THREE.Vector3();
  /** 軌跡、拾える物、移動ポイントなどの四角い印。1回の描画でまとめて出す */
  private readonly dots: THREE.InstancedMesh;
  private dotCount = 0;
  private readonly trails = new Map<number, { x: number; z: number }[]>();
  private trailWait = 0;
  private height = 290;
  private yaw = 0;
  private wait = 0;
  private size = 0;

  constructor(private readonly scene: THREE.Scene) {
    this.target = new THREE.WebGLRenderTarget(cfg.resolution, cfg.resolution, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
    this.cam.layers.mask = maskOf(0, MARKS, ACTOR, GLOW);
    this.mat = new THREE.ShaderMaterial({
      depthTest: false,
      uniforms: { map: { value: this.target.texture }, time: { value: 0 }, jam: { value: 0 }, res: { value: cfg.resolution } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        varying vec2 u; uniform sampler2D map; uniform float time, jam, res;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){
          vec2 cell = floor(u * res);
          float t = floor(time * 15.0);
          float line = hash(vec2(floor(cell.y / 5.0), t));
          float tear = (step(0.965, line) * 0.03 + jam * (line - 0.5) * 0.5);
          vec3 c = texture2D(map, fract(vec2(u.x + tear, u.y))).rgb;
          c = pow(c, vec3(0.4545));
          float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
          // 地形は1色の濃淡にまとめ、色の強い目印だけ元の色を残す
          float g = floor(dot(c, vec3(0.3, 0.59, 0.11)) * 9.0 + 0.5) / 9.0;
          vec3 mono = g * vec3(0.66, 0.8, 0.7);
          c = mix(mono, c, step(0.42, sat));
          c = mix(c, vec3(1.0), step(0.96, g));
          c *= 0.9 + 0.1 * mod(cell.y, 2.0);
          float n = hash(cell + t);
          c += (n - 0.5) * 0.05;
          c = mix(c, vec3(n * 0.68), jam);
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    quad.frustumCulled = false;
    this.screen.add(quad);

    // 矢じりの形。向いている方向が分かる
    const shape = new THREE.Shape([new THREE.Vector2(0, 1.3), new THREE.Vector2(0.95, -0.9), new THREE.Vector2(0, -0.35), new THREE.Vector2(-0.95, -0.9)]);
    this.markGeo = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).rotateY(Math.PI);
    this.self = this.mark('#7ff2d8');
    this.dots = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ fog: false, depthTest: false, side: THREE.DoubleSide }),
      MAX_DOTS,
    );
    this.dots.frustumCulled = false;
    this.dots.layers.set(MARKS);
    this.dots.renderOrder = 19;
    scene.add(this.dots);
  }

  private mark(color: string) {
    const m = new THREE.Mesh(this.markGeo, new THREE.MeshBasicMaterial({ color, fog: false, depthTest: false, side: THREE.DoubleSide }));
    m.layers.set(MARKS);
    m.renderOrder = 20;
    this.scene.add(m);
    return m;
  }

  /** 場所を移ったとき、前の場所の印を消す */
  clear() {
    this.trails.clear();
    this.marks.forEach((m) => (m.visible = false));
    this.wait = 0;
  }

  private dot(x: number, z: number, size: number, color: string) {
    if (this.dotCount >= MAX_DOTS) return;
    matrix.makeRotationY(this.yaw).scale(scaleV.set(size, 1, size)).setPosition(x, 14, z);
    this.dots.setMatrixAt(this.dotCount, matrix);
    this.dots.setColorAt(this.dotCount, tint.set(color));
    this.dotCount++;
  }

  /** 映像の外にある物は、縁に寄せて方向だけ示す */
  private edgeDot(p: { x: number; z: number }, size: number, color: string) {
    const lim = this.height * Math.tan((cfg.fov * Math.PI) / 360) * 0.94;
    const s = Math.sin(this.yaw);
    const c = Math.cos(this.yaw);
    const dx = p.x - this.at.x;
    const dz = p.z - this.at.z;
    const side = dx * c - dz * s;
    const front = dx * s + dz * c;
    const k = Math.min(1, lim / Math.max(Math.abs(side), Math.abs(front), 1));
    this.dot(this.at.x + (side * c + front * s) * k, this.at.z + (-side * s + front * c) * k, size, color);
  }

  /** rect は補助画面を出す場所（CSSピクセル） */
  render(renderer: THREE.WebGLRenderer, g: Game, rect: DOMRect, large: boolean, jam: number, dt: number, time: number) {
    const p = g.player;
    this.height += (g.stats.droneHeight - this.height) * damp(3, dt);
    const k = damp(cfg.follow, dt);
    const to = new THREE.Vector3(p.pos.x + Math.sin(p.yaw) * cfg.lead, 0, p.pos.z + Math.cos(p.yaw) * cfg.lead);
    if (this.at.distanceTo(to) > 200) this.at.copy(to);
    this.at.lerp(to, k);
    this.yaw += Math.atan2(Math.sin(p.yaw - this.yaw), Math.cos(p.yaw - this.yaw)) * damp(7, dt);

    this.trailWait -= dt;
    if (this.trailWait <= 0) {
      this.trailWait = cfg.trail.interval;
      for (const e of g.enemies) {
        const t = this.trails.get(e.id) ?? [];
        t.unshift({ x: e.pos.x, z: e.pos.z });
        t.length = Math.min(t.length, cfg.trail.count);
        this.trails.set(e.id, e.mode === 'dead' ? [] : t);
      }
    }

    this.wait -= dt;
    // 完全に妨害されている間は、見えない映像を描かない
    if (this.wait <= 0 && jam < 1) {
      this.wait = 1 / cfg.fps;
      const res = large ? cfg.resolutionLarge : cfg.resolution;
      if (res !== this.size) {
        this.size = res;
        this.target.setSize(res, res);
        this.mat.uniforms.res.value = res;
      }
      this.placeMarks(g);
      this.cam.position.set(this.at.x, this.height, this.at.z);
      // 自機の正面が常に上になる
      this.cam.up.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      this.cam.lookAt(this.at.x, 0, this.at.z);
      const fog = this.scene.fog as THREE.Fog;
      const { near, far } = fog;
      fog.near = this.height * 1.1;
      fog.far = this.height * 4;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(this.target);
      renderer.render(this.scene, this.cam);
      renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = true;
      fog.near = near;
      fog.far = far;
    }

    this.mat.uniforms.time.value = time;
    this.mat.uniforms.jam.value = jam;
    const y = innerHeight - rect.bottom;
    renderer.autoClear = false;
    renderer.setViewport(rect.left, y, rect.width, rect.height);
    renderer.render(this.screen, this.flat);
    renderer.setViewport(0, 0, innerWidth, innerHeight);
    renderer.autoClear = true;
  }

  private placeMarks(g: Game) {
    const p = g.player;
    // 高さが変わっても、画面上の大きさが変わらないようにする
    const unit = this.height * Math.tan((cfg.fov * Math.PI) / 360) * 0.05;
    this.dotCount = 0;
    for (const p of g.world.portals ?? []) this.edgeDot(p, unit * 1.7, isLair(p.to) && !g.inv.place.felled ? PLACE_COLOR.lair : '#ffe600');
    if (g.world.site) this.edgeDot(g.world.site, unit * 1.7, g.inv.sites.includes(g.map) ? '#28e0b0' : '#1c8f74');
    for (const b of cratesOf(g)) this.dot(b.x, b.z, unit * 1.1, '#f4efe0');
    for (const l of g.loot) if (l.kind !== 'mat') this.dot(l.pos.x, l.pos.z, unit * 1.5, l.kind !== 'part' ? '#20c8ff' : l.part.item === g.inv.want ? '#ffd34d' : outdone(g.inv, l.part) ? '#3dff84' : '#ff4fe0');
    this.self.visible = p.down <= 0;
    this.self.position.set(p.pos.x, 16, p.pos.z);
    this.self.rotation.y = p.yaw;
    this.self.scale.setScalar(unit * 1.25);
    g.enemies.forEach((e, i) => {
      const m = (this.marks[i] ??= this.mark('#ffffff') as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>);
      m.visible = e.mode !== 'dead';
      if (!m.visible) return;
      const size = unit * (0.62 + enemyDef(e).scale * 0.42);
      const color = e.id === g.lock.enemy ? '#ffffff' : e.mode === 'fight' ? '#ff5a2b' : '#ffd34d';
      m.position.set(e.pos.x, 16, e.pos.z);
      m.rotation.y = e.yaw;
      m.scale.setScalar(size);
      m.material.color.set(color);
      // 動いた跡を点で残し、止まっている敵と見分けられるようにする
      (this.trails.get(e.id) ?? []).forEach((t, k) => {
        if (Math.hypot(t.x - e.pos.x, t.z - e.pos.z) > size * 1.1) this.dot(t.x, t.z, size * (0.75 - k * 0.17), color);
      });
    });
    this.dots.count = this.dotCount;
    this.dots.instanceMatrix.needsUpdate = true;
    if (this.dots.instanceColor) this.dots.instanceColor.needsUpdate = true;
  }
}
